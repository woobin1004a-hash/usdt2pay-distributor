import {
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  OnApplicationShutdown,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { ethers } from 'ethers';
import { Model } from 'mongoose';
import { BSC_NETWORK } from '../common/networks';
import { Counter } from '../database/schemas/counter.schema';
import { PaymentSession } from '../database/schemas/payment-session.schema';
import {
  SettlementRecord,
  SettlementStatus,
} from '../database/schemas/settlement-record.schema';
import { Site } from '../database/schemas/site.schema';
import { WalletAssignment } from '../database/schemas/wallet-assignment.schema';
import { SessionEventsService } from '../sessions/session-events.service';
import { SettlementListQueryDto } from './dto';

type TransferLog = ethers.Log & {
  args: ethers.Result & {
    from: string;
    to: string;
    value: bigint;
  };
};

const TRANSFER_EVENT = 'event Transfer(address indexed from, address indexed to, uint256 value)';
const SCAN_COUNTER_KEY = 'bscSettlementLastScannedBlock';
const LOG_TOPIC_CHUNK_SIZE = 100;
const DEFAULT_GAS_TOP_UP_AMOUNT_BNB = '0.001';
const DEFAULT_MIN_GAS_BALANCE_BNB = '0.0002';
const RETRYABLE_STATUSES = [
  SettlementStatus.DETECTED,
  SettlementStatus.FAILED,
  SettlementStatus.MANUAL_REQUIRED,
];

@Injectable()
export class SettlementsService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(SettlementsService.name);
  private readonly enabled: boolean;
  private readonly confirmations: number;
  private readonly pollIntervalMs: number;
  private readonly scanBatchSize: number;
  private readonly startBlock?: number;
  private readonly mnemonic?: string;
  private readonly gasSponsorEnabled: boolean;
  private readonly gasSponsorPrivateKey?: string;
  private readonly gasTopUpAmountWei: bigint;
  private readonly minGasBalanceWei: bigint;
  private readonly gasTopUpConfirmations: number;
  private readonly maxGasTopUpsPerSettlement: number;
  private readonly bscRpcUrl?: string;
  private readonly usdtContractAddress?: string;
  private readonly provider?: ethers.JsonRpcProvider;
  private readonly tokenInterface = new ethers.Interface([TRANSFER_EVENT]);
  private readonly tokenAbi = [
    TRANSFER_EVENT,
    'function balanceOf(address account) view returns (uint256)',
    'function decimals() view returns (uint8)',
    'function symbol() view returns (string)',
    'function transfer(address to, uint256 value) returns (bool)',
  ];
  private timer?: NodeJS.Timeout;
  private scanning = false;

  constructor(
    config: ConfigService,
    @InjectModel(Counter.name) private readonly counterModel: Model<Counter>,
    @InjectModel(PaymentSession.name)
    private readonly sessionModel: Model<PaymentSession>,
    @InjectModel(SettlementRecord.name)
    private readonly settlementModel: Model<SettlementRecord>,
    @InjectModel(Site.name) private readonly siteModel: Model<Site>,
    @InjectModel(WalletAssignment.name)
    private readonly assignmentModel: Model<WalletAssignment>,
    private readonly sessionEvents: SessionEventsService,
  ) {
    this.enabled = config.get<string>('AUTO_SWEEP_ENABLED') === 'true';
    this.confirmations = Number(config.get<string>('BSC_SETTLEMENT_CONFIRMATIONS')) || 3;
    this.pollIntervalMs =
      Number(config.get<string>('BSC_SETTLEMENT_POLL_INTERVAL_MS')) || 30000;
    this.scanBatchSize =
      Number(config.get<string>('BSC_SETTLEMENT_SCAN_BATCH_SIZE')) || 200;
    const startBlock = Number(config.get<string>('BSC_SETTLEMENT_START_BLOCK'));
    this.startBlock = Number.isFinite(startBlock) && startBlock > 0 ? startBlock : undefined;
    this.mnemonic = config.get<string>('WALLET_MNEMONIC') || undefined;
    this.gasSponsorEnabled = config.get<string>('GAS_SPONSOR_ENABLED') === 'true';
    this.gasSponsorPrivateKey = normalizePrivateKey(
      config.get<string>('MASTER_WALLET_PRIVATE_KEY'),
    );
    this.gasTopUpAmountWei = parseEtherConfig(
      config.get<string>('BSC_GAS_TOP_UP_AMOUNT_BNB'),
      DEFAULT_GAS_TOP_UP_AMOUNT_BNB,
    );
    this.minGasBalanceWei = parseEtherConfig(
      config.get<string>('BSC_MIN_GAS_BALANCE_BNB'),
      DEFAULT_MIN_GAS_BALANCE_BNB,
    );
    this.gasTopUpConfirmations =
      Number(config.get<string>('BSC_GAS_TOP_UP_CONFIRMATIONS')) || 1;
    this.maxGasTopUpsPerSettlement =
      Number(config.get<string>('BSC_MAX_GAS_TOP_UPS_PER_SETTLEMENT')) || 1;
    this.bscRpcUrl = config.get<string>('BSC_RPC_URL') || undefined;
    this.usdtContractAddress =
      config.get<string>('BSC_USDT_CONTRACT_ADDRESS') || undefined;
    if (this.bscRpcUrl) {
      this.provider = new ethers.JsonRpcProvider(this.bscRpcUrl);
    }
  }

  onApplicationBootstrap() {
    if (!this.enabled) {
      this.logger.log('Settlement auto-forwarding is disabled');
      return;
    }
    this.logger.log('Starting settlement auto-forwarding', {
      confirmations: this.confirmations,
      pollIntervalMs: this.pollIntervalMs,
      scanBatchSize: this.scanBatchSize,
      startBlock: this.startBlock,
      gasSponsorEnabled: this.gasSponsorEnabled,
      hasRpcUrl: !!this.provider,
      hasUsdtContract: !!this.usdtContractAddress,
      hasMnemonic: !!this.mnemonic,
    });
    if (!this.provider || !this.usdtContractAddress || !this.mnemonic) {
      this.logger.warn('Settlement auto-forwarding is enabled but BSC config is incomplete', {
        hasRpcUrl: !!this.provider,
        hasUsdtContract: !!this.usdtContractAddress,
        hasMnemonic: !!this.mnemonic,
      });
      return;
    }
    if (this.gasSponsorEnabled && !this.gasSponsorPrivateKey && !this.mnemonic) {
      this.logger.warn('Gas sponsor is enabled but no sponsor wallet is configured');
    }
    this.timer = setInterval(() => void this.scanOnce(), this.pollIntervalMs);
    void this.scanOnce();
  }

  onApplicationShutdown() {
    if (this.timer) {
      this.logger.log('Stopping settlement auto-forwarding');
      clearInterval(this.timer);
    }
  }

  async list(filter: SettlementListQueryDto) {
    const query: Record<string, unknown> = {};
    if (filter.siteCode) query.siteCode = filter.siteCode.toUpperCase();
    if (filter.status) query.status = filter.status;
    const limit = filter.limit || 100;
    return this.settlementModel
      .find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  async retryForward(id: string, siteCode?: string) {
    this.logger.log('Retrying settlement forwarding', { settlementId: id, siteCode });
    const query: Record<string, unknown> = { _id: id };
    if (siteCode) query.siteCode = siteCode.toUpperCase();
    const record = await this.claimForForwarding(query);
    if (!record) throw new NotFoundException('Settlement record not found');
    return this.forwardRecord(record);
  }

  private async scanOnce() {
    if (this.scanning) {
      this.logger.debug('Skipping settlement scan because previous scan is still running');
      return;
    }
    if (!this.provider || !this.usdtContractAddress) return;
    this.scanning = true;
    try {
      const latestBlock = await this.provider.getBlockNumber();
      const confirmedToBlock = latestBlock - this.confirmations;
      if (confirmedToBlock <= 0) {
        this.logger.debug('Skipping settlement scan because no confirmed block is available', {
          latestBlock,
          confirmations: this.confirmations,
        });
        return;
      }
      const fromBlock = await this.nextFromBlock(confirmedToBlock);
      if (fromBlock > confirmedToBlock) {
        this.logger.debug('Settlement scan is already caught up', {
          latestBlock,
          confirmedToBlock,
          nextFromBlock: fromBlock,
        });
        return;
      }
      const toBlock = Math.min(fromBlock + this.scanBatchSize - 1, confirmedToBlock);
      this.logger.debug('Scanning BSC settlement block range', {
        fromBlock,
        toBlock,
        latestBlock,
        confirmedToBlock,
      });
      await this.detectTransfers(fromBlock, toBlock, latestBlock);
      await this.counterModel.findOneAndUpdate(
        { key: SCAN_COUNTER_KEY },
        { key: SCAN_COUNTER_KEY, value: toBlock },
        { upsert: true },
      );
    } catch (error) {
      this.logger.error(
        error instanceof Error ? error.message : 'Settlement scan failed',
        error instanceof Error ? error.stack : undefined,
      );
    } finally {
      this.scanning = false;
    }
  }

  private async nextFromBlock(confirmedToBlock: number) {
    const counter = await this.counterModel.findOne({ key: SCAN_COUNTER_KEY }).lean();
    if (counter) return counter.value + 1;
    return this.startBlock || confirmedToBlock;
  }

  private async detectTransfers(
    fromBlock: number,
    toBlock: number,
    latestBlock: number,
  ) {
    const assignments = await this.assignmentModel
      .find({ network: BSC_NETWORK })
      .select('_id siteCode orderRef partnerShopperIdentifier walletIndex walletAddress network')
      .lean();
    if (assignments.length === 0) {
      this.logger.debug('No BSC wallet assignments to scan', { fromBlock, toBlock });
      return;
    }
    this.logger.debug('Loaded BSC wallet assignments for settlement scan', {
      fromBlock,
      toBlock,
      assignmentCount: assignments.length,
    });
    const assignmentsByAddress = new Map(
      assignments.map((assignment) => [
        assignment.walletAddress.toLowerCase(),
        assignment,
      ]),
    );
    const [sites, sessions] = await Promise.all([
      this.siteModel
        .find({ code: { $in: unique(assignments.map((item) => item.siteCode)) } })
        .lean(),
      this.sessionModel
        .find({
          $or: assignments.map((item) => ({
            siteCode: item.siteCode,
            orderRef: item.orderRef,
          })),
        })
        .select('siteCode orderRef xtraderSessionId')
        .lean(),
    ]);
    const sitesByCode = new Map(sites.map((site) => [site.code, site]));
    const sessionsByOrder = new Map(
      sessions.map((session) => [
        sessionKey(session.siteCode, session.orderRef),
        session,
      ]),
    );
    const token = this.tokenContract();
    const [tokenDecimalsRaw, tokenSymbol] = await Promise.all([
      token.decimals() as Promise<bigint | number>,
      token.symbol() as Promise<string>,
    ]);
    const tokenDecimals = Number(tokenDecimalsRaw);

    const recipientTopics = assignments.map((assignment) =>
      ethers.zeroPadValue(assignment.walletAddress, 32),
    );
    for (const topicChunk of chunks(recipientTopics, LOG_TOPIC_CHUNK_SIZE)) {
      this.logger.debug('Querying USDT Transfer logs for assignment chunk', {
        fromBlock,
        toBlock,
        tokenAddress: this.usdtContractAddress,
        recipientCount: topicChunk.length,
      });
      const logs = await this.provider!.getLogs({
        address: this.usdtContractAddress,
        fromBlock,
        toBlock,
        topics: [
          ethers.id('Transfer(address,address,uint256)'),
          null,
          topicChunk,
        ],
      });
      this.logger.debug('Fetched USDT Transfer logs for assignment chunk', {
        fromBlock,
        toBlock,
        tokenAddress: this.usdtContractAddress,
        recipientCount: topicChunk.length,
        logCount: logs.length,
      });
      for (const rawLog of logs) {
        const parsed = this.tokenInterface.parseLog(rawLog);
        if (!parsed) continue;
        const log = { ...rawLog, args: parsed.args } as TransferLog;
        const assignment = assignmentsByAddress.get(log.args.to.toLowerCase());
        if (!assignment) continue;
        this.logger.log('Detected inbound USDT transfer to assigned wallet', {
          siteCode: assignment.siteCode,
          orderRef: assignment.orderRef,
          walletIndex: assignment.walletIndex,
          walletAddress: assignment.walletAddress,
          txHash: log.transactionHash,
          logIndex: log.index,
          blockNumber: log.blockNumber,
          from: log.args.from,
          to: log.args.to,
          amountRaw: log.args.value.toString(),
          confirmations: latestBlock - log.blockNumber,
        });
        await this.createOrForwardRecord({
          assignment,
          log,
          latestBlock,
          site: sitesByCode.get(assignment.siteCode),
          session: sessionsByOrder.get(
            sessionKey(assignment.siteCode, assignment.orderRef),
          ),
          tokenDecimals,
          tokenSymbol,
        });
      }
    }
  }

  private async createOrForwardRecord(input: {
    assignment: WalletAssignment & { _id?: unknown };
    log: TransferLog;
    latestBlock: number;
    site?: Site;
    session?: PaymentSession;
    tokenDecimals: number;
    tokenSymbol: string;
  }) {
    const existing = await this.settlementModel.findOne({
      incomingTxHash: input.log.transactionHash,
      incomingLogIndex: input.log.index,
    });
    if (existing) {
      this.logger.debug('Skipping duplicate settlement transfer log', {
        settlementId: String(existing._id),
        txHash: input.log.transactionHash,
        logIndex: input.log.index,
        status: existing.status,
      });
      return;
    }

    const record = await this.settlementModel.create({
      siteCode: input.assignment.siteCode,
      orderRef: input.assignment.orderRef,
      walletAssignmentId: String(input.assignment._id),
      xtraderSessionId: input.session?.xtraderSessionId,
      walletAddress: input.assignment.walletAddress,
      walletIndex: input.assignment.walletIndex,
      partnerSettlementWalletAddress: input.site?.evmSettlementWalletAddress,
      incomingTxHash: input.log.transactionHash,
      incomingLogIndex: input.log.index,
      detectedBlockNumber: input.log.blockNumber,
      confirmations: input.latestBlock - input.log.blockNumber,
      tokenAmountRaw: input.log.args.value.toString(),
      tokenAmountFormatted: ethers.formatUnits(
        input.log.args.value,
        input.tokenDecimals,
      ),
      tokenSymbol: input.tokenSymbol,
      tokenDecimals: input.tokenDecimals,
      status: SettlementStatus.DETECTED,
    });
    this.logger.log('Created settlement record from inbound transfer', {
      settlementId: String(record._id),
      siteCode: record.siteCode,
      orderRef: record.orderRef,
      xtraderSessionId: record.xtraderSessionId,
      walletAddress: record.walletAddress,
      walletIndex: record.walletIndex,
      partnerSettlementWalletAddress: record.partnerSettlementWalletAddress,
      incomingTxHash: record.incomingTxHash,
      incomingLogIndex: record.incomingLogIndex,
      tokenAmountRaw: record.tokenAmountRaw,
      tokenAmountFormatted: record.tokenAmountFormatted,
      tokenSymbol: record.tokenSymbol,
    });
    const claimed = await this.claimForForwarding({ _id: record._id });
    if (claimed) await this.forwardRecord(claimed);
  }

  private async forwardRecord(record: SettlementRecord & { _id?: unknown }) {
    this.logger.log('Preparing settlement forward', {
      settlementId: String(record._id),
      siteCode: record.siteCode,
      orderRef: record.orderRef,
      walletAddress: record.walletAddress,
      walletIndex: record.walletIndex,
      incomingTxHash: record.incomingTxHash,
      tokenAmountRaw: record.tokenAmountRaw,
      partnerSettlementWalletAddress: record.partnerSettlementWalletAddress,
    });
    if (!this.provider || !this.usdtContractAddress || !this.mnemonic) {
      throw new ServiceUnavailableException('BSC settlement configuration is incomplete');
    }
    const site = await this.siteModel.findOne({ code: record.siteCode }).lean();
    const settlementWallet =
      site?.evmSettlementWalletAddress || record.partnerSettlementWalletAddress;
    if (!settlementWallet || !ethers.isAddress(settlementWallet)) {
      this.logger.warn('Settlement forward requires manual action: settlement wallet missing', {
        settlementId: String(record._id),
        siteCode: record.siteCode,
        orderRef: record.orderRef,
      });
      return this.markManual(record, 'Partner EVM settlement wallet is missing');
    }
    if (settlementWallet !== record.partnerSettlementWalletAddress) {
      await this.settlementModel.findByIdAndUpdate(record._id, {
        partnerSettlementWalletAddress: settlementWallet,
      });
      record.partnerSettlementWalletAddress = settlementWallet;
    }

    const amount = BigInt(record.tokenAmountRaw);
    const signer = this.deriveWallet(record.walletIndex).connect(this.provider);
    if (signer.address.toLowerCase() !== record.walletAddress.toLowerCase()) {
      this.logger.error('Settlement forward requires manual action: mnemonic mismatch', {
        settlementId: String(record._id),
        siteCode: record.siteCode,
        orderRef: record.orderRef,
        walletIndex: record.walletIndex,
        storedWalletAddress: record.walletAddress,
        derivedWalletAddress: signer.address,
      });
      return this.markManual(record, 'Configured mnemonic does not match sub-wallet');
    }
    const token = this.tokenContract(signer);
    const [tokenBalance, initialNativeBalance] = await Promise.all([
      token.balanceOf(record.walletAddress) as Promise<bigint>,
      this.provider.getBalance(record.walletAddress),
    ]);
    if (tokenBalance < amount) {
      this.logger.warn('Settlement forward requires manual action: token balance is too low', {
        settlementId: String(record._id),
        walletAddress: record.walletAddress,
        tokenBalanceRaw: tokenBalance.toString(),
        requiredAmountRaw: amount.toString(),
      });
      return this.markManual(record, 'Detected USDT is no longer available in sub-wallet');
    }

    try {
      const transfer = token.getFunction('transfer');
      const gasLimit = await transfer.estimateGas(settlementWallet, amount);
      const feeData = await this.provider.getFeeData();
      const gasPrice = feeData.gasPrice || ethers.parseUnits('3', 'gwei');
      const requiredGas = gasLimit * gasPrice;
      this.logger.log('Estimated settlement forward gas', {
        settlementId: String(record._id),
        walletAddress: record.walletAddress,
        settlementWallet,
        tokenAmountRaw: amount.toString(),
        tokenBalanceRaw: tokenBalance.toString(),
        nativeBalanceRaw: initialNativeBalance.toString(),
        gasLimit: gasLimit.toString(),
        gasPrice: gasPrice.toString(),
        requiredGasRaw: requiredGas.toString(),
      });
      let nativeBalance = initialNativeBalance;
      if (nativeBalance < requiredGas) {
        this.logger.warn('Sub-wallet has insufficient BNB for settlement forward', {
          settlementId: String(record._id),
          walletAddress: record.walletAddress,
          nativeBalanceRaw: nativeBalance.toString(),
          requiredGasRaw: requiredGas.toString(),
          gasSponsorEnabled: this.gasSponsorEnabled,
        });
        const topUpResult = await this.topUpGasIfEnabled(
          record,
          requiredGas,
          nativeBalance,
        );
        if (!topUpResult.toppedUp) {
          return this.markManual(
            record,
            topUpResult.reason || 'Sub-wallet has insufficient BNB for gas',
          );
        }
        nativeBalance = await this.provider.getBalance(record.walletAddress);
        if (nativeBalance < requiredGas) {
          return this.markManual(
            record,
            'Sub-wallet still has insufficient BNB after gas top-up',
          );
        }
      }

      this.logger.log('Sending settlement forward transaction', {
        settlementId: String(record._id),
        from: record.walletAddress,
        to: settlementWallet,
        tokenAddress: this.usdtContractAddress,
        amountRaw: amount.toString(),
      });
      const tx = await transfer.send(settlementWallet, amount);
      this.logger.log('Settlement forward transaction submitted', {
        settlementId: String(record._id),
        txHash: tx.hash,
        from: record.walletAddress,
        to: settlementWallet,
        amountRaw: amount.toString(),
      });
      await this.settlementModel.findByIdAndUpdate(record._id, {
        sweepTxHash: tx.hash,
        lastAttemptedAt: new Date(),
      });
      const receipt = await tx.wait(1);
      if (!receipt || receipt.status !== 1) {
        this.logger.error('Settlement forward transaction failed on-chain', {
          settlementId: String(record._id),
          txHash: tx.hash,
          receiptStatus: receipt?.status,
        });
        return this.markFailed(record, 'USDT forward transaction failed', tx.hash);
      }
      this.logger.log('Settlement forward transaction confirmed', {
        settlementId: String(record._id),
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      });
      const updated = await this.settlementModel
        .findByIdAndUpdate(
          record._id,
          {
            $set: {
              status: SettlementStatus.FORWARDED,
              sweepTxHash: tx.hash,
              forwardedAt: new Date(),
              lastAttemptedAt: new Date(),
            },
            $unset: {
              failureReason: 1,
              gasTopUpFailureReason: 1,
            },
          },
          { new: true },
        )
        .lean();
      if (updated) this.sessionEvents.publishSettlementUpdated(updated);
      if (record.xtraderSessionId) {
        await this.sessionModel.findOneAndUpdate(
          { xtraderSessionId: record.xtraderSessionId },
          { sweepTransactionHash: tx.hash },
        );
      }
      return updated;
    } catch (error) {
      this.logger.error(
        error instanceof Error ? error.message : 'USDT forward failed',
        error instanceof Error ? error.stack : undefined,
        {
          settlementId: String(record._id),
          siteCode: record.siteCode,
          orderRef: record.orderRef,
          walletAddress: record.walletAddress,
        },
      );
      return this.markFailed(
        record,
        error instanceof Error ? error.message : 'USDT forward failed',
      );
    }
  }

  private async markManual(
    record: SettlementRecord & { _id?: unknown },
    reason: string,
  ) {
    return this.updateFailure(record, SettlementStatus.MANUAL_REQUIRED, reason);
  }

  private async markFailed(
    record: SettlementRecord & { _id?: unknown },
    reason: string,
    sweepTxHash?: string,
  ) {
    return this.updateFailure(record, SettlementStatus.FAILED, reason, sweepTxHash);
  }

  private async updateFailure(
    record: SettlementRecord & { _id?: unknown },
    status: SettlementStatus,
    reason: string,
    sweepTxHash?: string,
  ) {
    this.logger.warn('Settlement marked manual', {
      settlementId: String(record._id),
      siteCode: record.siteCode,
      orderRef: record.orderRef,
      status,
      reason,
      sweepTxHash,
    });
    const updated = await this.settlementModel
      .findByIdAndUpdate(
        record._id,
        {
          status,
          ...(sweepTxHash ? { sweepTxHash } : {}),
          failureReason: reason,
          lastAttemptedAt: new Date(),
        },
        { new: true },
      )
      .lean();
    if (updated) this.sessionEvents.publishSettlementUpdated(updated);
    return updated;
  }

  private async topUpGasIfEnabled(
    record: SettlementRecord & { _id?: unknown },
    requiredGas: bigint,
    nativeBalance: bigint,
  ) {
    if (!this.gasSponsorEnabled) {
      this.logger.warn('Gas top-up skipped because sponsorship is disabled', {
        settlementId: String(record._id),
        walletAddress: record.walletAddress,
        requiredGasRaw: requiredGas.toString(),
        nativeBalanceRaw: nativeBalance.toString(),
      });
      return {
        toppedUp: false,
        reason: 'Sub-wallet has insufficient BNB for gas',
      };
    }
    const gasTopUpCount = record.gasTopUpCount || 0;
    if (gasTopUpCount >= this.maxGasTopUpsPerSettlement) {
      this.logger.warn('Gas top-up skipped because max attempts reached', {
        settlementId: String(record._id),
        walletAddress: record.walletAddress,
        gasTopUpCount,
        maxGasTopUpsPerSettlement: this.maxGasTopUpsPerSettlement,
      });
      return {
        toppedUp: false,
        reason: 'Sub-wallet has insufficient BNB after maximum gas top-ups',
      };
    }

    const sponsor = this.gasSponsorWallet();
    if (!sponsor) {
      this.logger.warn('Gas top-up skipped because sponsor wallet is not configured', {
        settlementId: String(record._id),
        walletAddress: record.walletAddress,
      });
      return {
        toppedUp: false,
        reason: 'Gas sponsor wallet is not configured',
      };
    }
    if (sponsor.address.toLowerCase() === record.walletAddress.toLowerCase()) {
      this.logger.warn('Gas top-up skipped because sponsor matches sub-wallet', {
        settlementId: String(record._id),
        walletAddress: record.walletAddress,
      });
      return {
        toppedUp: false,
        reason: 'Gas sponsor wallet matches the settlement sub-wallet',
      };
    }

    const connectedSponsor = sponsor.connect(this.provider!);
    const targetBalance = maxBigInt(requiredGas, this.minGasBalanceWei);
    const requiredTopUp = targetBalance > nativeBalance ? targetBalance - nativeBalance : 0n;
    const topUpAmount = maxBigInt(requiredTopUp, this.gasTopUpAmountWei);
    const sponsorBalance = await this.provider!.getBalance(connectedSponsor.address);
    const feeData = await this.provider!.getFeeData();
    const gasPrice = feeData.gasPrice || ethers.parseUnits('3', 'gwei');
    const sponsorRequiredGas = 21000n * gasPrice;
    this.logger.log('Preparing gas top-up transaction', {
      settlementId: String(record._id),
      sponsorAddress: connectedSponsor.address,
      targetWalletAddress: record.walletAddress,
      nativeBalanceRaw: nativeBalance.toString(),
      targetBalanceRaw: targetBalance.toString(),
      topUpAmountRaw: topUpAmount.toString(),
      sponsorBalanceRaw: sponsorBalance.toString(),
      gasPrice: gasPrice.toString(),
      sponsorRequiredGasRaw: sponsorRequiredGas.toString(),
    });
    if (sponsorBalance < topUpAmount + sponsorRequiredGas) {
      this.logger.warn('Gas top-up skipped because sponsor balance is insufficient', {
        settlementId: String(record._id),
        sponsorAddress: connectedSponsor.address,
        sponsorBalanceRaw: sponsorBalance.toString(),
        topUpAmountRaw: topUpAmount.toString(),
        sponsorRequiredGasRaw: sponsorRequiredGas.toString(),
      });
      await this.settlementModel.findByIdAndUpdate(record._id, {
        gasTopUpFailureReason: 'Gas sponsor has insufficient BNB',
        lastAttemptedAt: new Date(),
      });
      return {
        toppedUp: false,
        reason: 'Gas sponsor has insufficient BNB',
      };
    }

    try {
      const tx = await connectedSponsor.sendTransaction({
        to: record.walletAddress,
        value: topUpAmount,
      });
      this.logger.log('Gas top-up transaction submitted', {
        settlementId: String(record._id),
        txHash: tx.hash,
        sponsorAddress: connectedSponsor.address,
        targetWalletAddress: record.walletAddress,
        topUpAmountRaw: topUpAmount.toString(),
      });
      await this.settlementModel.findByIdAndUpdate(record._id, {
        $set: {
          gasTopUpTxHash: tx.hash,
          gasTopUpAmountWei: topUpAmount.toString(),
          gasTopUpAt: new Date(),
          lastAttemptedAt: new Date(),
        },
        $unset: { gasTopUpFailureReason: 1 },
        $inc: { gasTopUpCount: 1 },
      });
      const receipt = await tx.wait(this.gasTopUpConfirmations);
      if (!receipt || receipt.status !== 1) {
        this.logger.error('Gas top-up transaction failed on-chain', {
          settlementId: String(record._id),
          txHash: tx.hash,
          receiptStatus: receipt?.status,
        });
        await this.settlementModel.findByIdAndUpdate(record._id, {
          gasTopUpFailureReason: 'Gas top-up transaction failed',
          lastAttemptedAt: new Date(),
        });
        return {
          toppedUp: false,
          reason: 'Gas top-up transaction failed',
        };
      }
      this.logger.log('Gas top-up transaction confirmed', {
        settlementId: String(record._id),
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      });
      record.gasTopUpCount = gasTopUpCount + 1;
      return { toppedUp: true };
    } catch (error) {
      const reason =
        error instanceof Error ? error.message : 'Gas top-up transaction failed';
      this.logger.error(
        reason,
        error instanceof Error ? error.stack : undefined,
        {
          settlementId: String(record._id),
          walletAddress: record.walletAddress,
        },
      );
      await this.settlementModel.findByIdAndUpdate(record._id, {
        gasTopUpFailureReason: reason,
        lastAttemptedAt: new Date(),
      });
      return {
        toppedUp: false,
        reason: `Gas sponsor failed: ${reason}`,
      };
    }
  }

  private tokenContract(signer?: ethers.Signer) {
    return new ethers.Contract(
      this.usdtContractAddress!,
      this.tokenAbi,
      signer || this.provider,
    );
  }

  private deriveWallet(index: number) {
    const root = ethers.HDNodeWallet.fromPhrase(this.mnemonic!);
    return root.deriveChild(index);
  }

  private gasSponsorWallet() {
    if (this.gasSponsorPrivateKey) {
      return new ethers.Wallet(this.gasSponsorPrivateKey);
    }
    if (!this.mnemonic) return undefined;
    return ethers.HDNodeWallet.fromPhrase(this.mnemonic);
  }

  private async claimForForwarding(query: Record<string, unknown>) {
    const claimed = await this.settlementModel
      .findOneAndUpdate(
      {
        ...query,
        status: { $in: RETRYABLE_STATUSES },
      },
      {
        $set: {
          status: SettlementStatus.FORWARDING,
          lastAttemptedAt: new Date(),
        },
        $unset: { failureReason: 1 },
        $inc: { retryCount: 1 },
      },
      { new: true },
      )
      .lean();
    if (claimed) {
      this.logger.log('Claimed settlement for forwarding', {
        settlementId: String(claimed._id),
        siteCode: claimed.siteCode,
        orderRef: claimed.orderRef,
        retryCount: claimed.retryCount,
      });
      this.sessionEvents.publishSettlementUpdated(claimed);
    }
    return claimed;
  }
}

function chunks<T>(values: T[], size: number) {
  const result: T[][] = [];
  for (let index = 0; index < values.length; index += size) {
    result.push(values.slice(index, index + size));
  }
  return result;
}

function unique(values: string[]) {
  return Array.from(new Set(values));
}

function sessionKey(siteCode: string, orderRef: string) {
  return `${siteCode}:${orderRef}`;
}

function normalizePrivateKey(value?: string) {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`;
}

function parseEtherConfig(value: string | undefined, fallback: string) {
  const raw = value?.trim() || fallback;
  try {
    return ethers.parseEther(raw);
  } catch {
    return ethers.parseEther(fallback);
  }
}

function maxBigInt(left: bigint, right: bigint) {
  return left > right ? left : right;
}
