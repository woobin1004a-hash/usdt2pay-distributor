import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { ethers } from 'ethers';
import { Model } from 'mongoose';
import { AuthService } from '../auth/auth.service';
import { AuthUser } from '../common/current-user.decorator';
import { paginated, resolvePagination } from '../common/pagination';
import { UserRole } from '../common/roles';
import { Counter } from '../database/schemas/counter.schema';
import {
  WalletAssignment,
  WalletAssignmentDocument,
} from '../database/schemas/wallet-assignment.schema';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);
  private readonly mnemonic?: string;
  private readonly bscRpcUrl?: string;
  private readonly bscUsdtContractAddress?: string;
  private readonly erc20Abi = [
    'function balanceOf(address account) view returns (uint256)',
    'function decimals() view returns (uint8)',
    'function symbol() view returns (string)',
  ];

  constructor(
    config: ConfigService,
    @InjectModel(WalletAssignment.name)
    private readonly assignmentModel: Model<WalletAssignment>,
    @InjectModel(Counter.name) private readonly counterModel: Model<Counter>,
    private readonly authService: AuthService,
  ) {
    this.mnemonic = config.get<string>('WALLET_MNEMONIC') || undefined;
    this.bscRpcUrl = config.get<string>('BSC_RPC_URL') || undefined;
    this.bscUsdtContractAddress =
      config.get<string>('BSC_USDT_CONTRACT_ADDRESS') || undefined;
  }

  async listAssignments(query: AssignmentListFilter) {
    const filter = query.siteCode ? { siteCode: query.siteCode.toUpperCase() } : {};
    const { page, limit, skip } = resolvePagination(query);
    const [items, total] = await Promise.all([
      this.assignmentModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.assignmentModel.countDocuments(filter),
    ]);
    return paginated(items, { page, limit, total });
  }

  async assignForSession(input: {
    siteCode: string;
    orderRef: string;
    partnerShopperIdentifier: string;
    network: string;
  }): Promise<WalletAssignmentDocument> {
    const siteCode = input.siteCode.toUpperCase();
    const existing = await this.assignmentModel.findOne({
      siteCode,
      orderRef: input.orderRef,
    });
    if (existing) {
      this.logger.log('Reusing existing wallet assignment', {
        siteCode,
        orderRef: input.orderRef,
        network: existing.network,
        walletIndex: existing.walletIndex,
        walletAddress: existing.walletAddress,
      });
      return existing;
    }

    if (!this.mnemonic) {
      this.logger.warn('Wallet assignment failed: WALLET_MNEMONIC is missing', {
        siteCode,
        orderRef: input.orderRef,
        network: input.network,
      });
      throw new ServiceUnavailableException(
        'WALLET_MNEMONIC is required for generated wallet assignment',
      );
    }

    const counter = await this.counterModel.findOneAndUpdate(
      { key: 'walletIndex' },
      { $inc: { value: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    const walletIndex = counter.value;
    const walletAddress = this.deriveAddress(walletIndex);
    this.logger.log('Derived wallet assignment address', {
      siteCode,
      orderRef: input.orderRef,
      network: input.network,
      walletIndex,
      walletAddress,
    });

    try {
      const created = await this.assignmentModel.create({
        siteCode,
        orderRef: input.orderRef,
        partnerShopperIdentifier: input.partnerShopperIdentifier,
        walletIndex,
        walletAddress,
        network: input.network,
      });
      this.logger.log('Created wallet assignment', {
        siteCode,
        orderRef: input.orderRef,
        network: input.network,
        walletIndex,
        walletAddress,
        assignmentId: String(created._id),
      });
      return created;
    } catch (error: any) {
      if (error?.code === 11000) {
        const duplicate = await this.assignmentModel.findOne({
          siteCode,
          orderRef: input.orderRef,
        });
        if (duplicate) {
          this.logger.warn('Wallet assignment duplicate detected; reusing record', {
            siteCode,
            orderRef: input.orderRef,
            network: duplicate.network,
            walletIndex: duplicate.walletIndex,
            walletAddress: duplicate.walletAddress,
          });
          return duplicate;
        }
      }
      this.logger.error(
        error instanceof Error ? error.message : 'Wallet assignment failed',
        error instanceof Error ? error.stack : undefined,
        {
          siteCode,
          orderRef: input.orderRef,
          network: input.network,
        },
      );
      throw error;
    }
  }

  async getAssignmentBalance(id: string, siteCode?: string) {
    const assignment = await this.findScopedAssignment(id, siteCode);
    if (assignment.network.toUpperCase() !== 'BSC') {
      this.logger.warn('Balance lookup rejected for non-BSC assignment', {
        assignmentId: id,
        siteCode,
        network: assignment.network,
        walletAddress: assignment.walletAddress,
      });
      throw new BadRequestException('Balance lookup is only configured for BSC');
    }
    if (!this.bscRpcUrl || !this.bscUsdtContractAddress) {
      this.logger.warn('Balance lookup failed: BSC config is incomplete', {
        assignmentId: id,
        siteCode,
        walletAddress: assignment.walletAddress,
        hasRpcUrl: !!this.bscRpcUrl,
        hasUsdtContract: !!this.bscUsdtContractAddress,
      });
      throw new ServiceUnavailableException(
        'BSC_RPC_URL and BSC_USDT_CONTRACT_ADDRESS are required for balance lookup',
      );
    }

    this.logger.log('Reading BSC wallet balances', {
      assignmentId: id,
      siteCode: assignment.siteCode,
      walletIndex: assignment.walletIndex,
      walletAddress: assignment.walletAddress,
      tokenAddress: this.bscUsdtContractAddress,
    });
    const provider = new ethers.JsonRpcProvider(this.bscRpcUrl);
    const token = new ethers.Contract(
      this.bscUsdtContractAddress,
      this.erc20Abi,
      provider,
    );
    const [nativeBalance, tokenBalance, tokenDecimalsRaw, tokenSymbol] =
      await Promise.all([
        provider.getBalance(assignment.walletAddress),
        token.balanceOf(assignment.walletAddress) as Promise<bigint>,
        token.decimals() as Promise<bigint | number>,
        token.symbol() as Promise<string>,
      ]);
    const tokenDecimals = Number(tokenDecimalsRaw);
    this.logger.log('Read BSC wallet balances', {
      assignmentId: id,
      siteCode: assignment.siteCode,
      walletIndex: assignment.walletIndex,
      walletAddress: assignment.walletAddress,
      nativeRaw: nativeBalance.toString(),
      nativeFormatted: ethers.formatEther(nativeBalance),
      tokenSymbol,
      tokenRaw: tokenBalance.toString(),
      tokenFormatted: ethers.formatUnits(tokenBalance, tokenDecimals),
      tokenDecimals,
    });

    return {
      walletIndex: assignment.walletIndex,
      walletAddress: assignment.walletAddress,
      network: assignment.network,
      native: {
        symbol: 'BNB',
        raw: nativeBalance.toString(),
        formatted: ethers.formatEther(nativeBalance),
      },
      token: {
        symbol: tokenSymbol,
        contractAddress: this.bscUsdtContractAddress,
        raw: tokenBalance.toString(),
        formatted: ethers.formatUnits(tokenBalance, tokenDecimals),
        decimals: tokenDecimals,
      },
    };
  }

  async exportPrivateKey(input: {
    id: string;
    user: AuthUser;
    siteCode?: string;
    confirmation?: string;
    password?: string;
    walletAddress?: string;
  }) {
    if (input.confirmation !== 'EXPORT_PRIVATE_KEY') {
      this.logger.warn('Private key export rejected: confirmation mismatch', {
        assignmentId: input.id,
        userId: input.user.sub,
        role: input.user.role,
        siteCode: input.siteCode,
      });
      throw new BadRequestException('Private key export confirmation is required');
    }
    if (!this.mnemonic) {
      this.logger.warn('Private key export failed: WALLET_MNEMONIC is missing', {
        assignmentId: input.id,
        userId: input.user.sub,
        role: input.user.role,
        siteCode: input.siteCode,
      });
      throw new ServiceUnavailableException(
        'WALLET_MNEMONIC is required for private key export',
      );
    }

    const assignment = await this.findScopedAssignment(input.id, input.siteCode);
    if (
      !input.walletAddress ||
      input.walletAddress.toLowerCase() !== assignment.walletAddress.toLowerCase()
    ) {
      this.logger.warn('Private key export rejected: wallet confirmation mismatch', {
        assignmentId: input.id,
        userId: input.user.sub,
        role: input.user.role,
        siteCode: input.siteCode,
        expectedWalletAddress: assignment.walletAddress,
      });
      throw new BadRequestException('Wallet address confirmation does not match');
    }

    await this.authService.verifyCurrentPassword({
      userId: input.user.sub,
      role: input.user.role as UserRole,
      siteCode: input.user.siteCode,
      password: input.password,
    });

    const wallet = this.deriveWallet(assignment.walletIndex);
    if (wallet.address.toLowerCase() !== assignment.walletAddress.toLowerCase()) {
      this.logger.error('Private key export failed: mnemonic address mismatch', {
        assignmentId: input.id,
        userId: input.user.sub,
        role: input.user.role,
        siteCode: input.siteCode,
        walletIndex: assignment.walletIndex,
        storedWalletAddress: assignment.walletAddress,
        derivedWalletAddress: wallet.address,
      });
      throw new ServiceUnavailableException(
        'Configured mnemonic does not match this wallet assignment',
      );
    }

    this.logger.warn('Private key exported', {
      assignmentId: input.id,
      userId: input.user.sub,
      role: input.user.role,
      siteCode: input.siteCode,
      walletIndex: assignment.walletIndex,
      walletAddress: assignment.walletAddress,
    });

    return {
      walletIndex: assignment.walletIndex,
      walletAddress: assignment.walletAddress,
      network: assignment.network,
      privateKey: wallet.privateKey,
    };
  }

  private async findScopedAssignment(id: string, siteCode?: string) {
    const filter: Record<string, unknown> = { _id: id };
    if (siteCode) filter.siteCode = siteCode.toUpperCase();
    const assignment = await this.assignmentModel.findOne(filter).lean();
    if (!assignment) {
      throw new NotFoundException('Wallet assignment not found');
    }
    return assignment;
  }

  private deriveAddress(index: number): string {
    return this.deriveWallet(index).address;
  }

  private deriveWallet(index: number): ethers.HDNodeWallet {
    const root = ethers.HDNodeWallet.fromPhrase(this.mnemonic!);
    return root.deriveChild(index);
  }
}

type AssignmentListFilter = {
  siteCode?: string;
  page?: number;
  limit?: number;
};
