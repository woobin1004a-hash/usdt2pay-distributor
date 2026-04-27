import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { ExternalPaymentClient } from '../external-payment/external-payment.client';
import { DEFAULT_NETWORK, SupportedNetwork } from '../common/networks';
import { paginated, resolvePagination } from '../common/pagination';
import {
  LocalSessionStatus,
  PaymentSession,
} from '../database/schemas/payment-session.schema';
import { SitesService } from '../sites/sites.service';
import { WalletService } from '../wallet/wallet.service';
import {
  CreatePortalSessionDto,
  CreatePublicPaySessionDto,
  SessionListQueryDto,
} from './dto';
import { SessionEventsService } from './session-events.service';

type CreateSessionInput = {
  siteCode: string;
  orderRef: string;
  amount: number;
  fiatAmount?: number;
  fiatCurrency?: string;
  partnerShopperIdentifier: string;
  preferredNetwork?: SupportedNetwork;
  buyerName?: string;
  redirectUrl?: string;
  shopperEmail?: string;
};

@Injectable()
export class SessionsService {
  constructor(
    @InjectModel(PaymentSession.name)
    private readonly sessionModel: Model<PaymentSession>,
    private readonly config: ConfigService,
    private readonly sitesService: SitesService,
    private readonly walletService: WalletService,
    private readonly externalPaymentClient: ExternalPaymentClient,
    private readonly sessionEvents: SessionEventsService,
  ) {}

  async list(filter: SessionListQueryDto) {
    const query = this.buildSessionQuery(filter);
    const { page, limit, skip } = resolvePagination(filter);
    const [items, total] = await Promise.all([
      this.sessionModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.sessionModel.countDocuments(query),
    ]);
    return paginated(items, { page, limit, total });
  }

  async create(dto: CreatePortalSessionDto) {
    return this.createSession(dto);
  }

  private async createSession(input: CreateSessionInput) {
    const site = await this.sitesService.findActiveByCode(input.siteCode);
    const siteCode = site.code;
    const existing = await this.sessionModel.findOne({
      siteCode,
      orderRef: input.orderRef,
    });
    if (existing) {
      if (!existing.publicStatusToken) {
        existing.publicStatusToken = uuidv4();
        await existing.save();
      }
      return { reused: true, session: existing };
    }

    const preferredNetwork = this.resolvePreferredNetwork(
      input.preferredNetwork,
      site.defaultNetwork,
    );
    const destinationWalletAddress = await this.resolveDestinationWallet({
      preferredNetwork,
      siteCode,
      orderRef: input.orderRef,
      partnerShopperIdentifier: input.partnerShopperIdentifier,
      tronWalletAddress: site.tronWalletAddress,
    });
    const xtraderShopperIdentifier = uuidv4();
    const xtraderSession = await this.externalPaymentClient.createSession({
      orderRef: input.orderRef,
      amount: input.amount,
      fiatAmount: input.fiatAmount,
      fiatCurrency: input.fiatCurrency || 'KRW',
      destinationWalletAddress,
      shopperIdentifier: xtraderShopperIdentifier,
      preferredNetwork,
      redirectUrl: input.redirectUrl,
      shopperEmail: input.shopperEmail,
    });
    const paymentUrl = this.appendSenderName(
      xtraderSession.paymentUrl,
      input.buyerName,
    );

    try {
      const session = await this.sessionModel.create({
        xtraderSessionId: xtraderSession.sessionId,
        siteCode,
        orderRef: input.orderRef,
        amount: input.amount,
        fiatAmount: input.fiatAmount,
        fiatCurrency: input.fiatCurrency || 'KRW',
        partnerShopperIdentifier: input.partnerShopperIdentifier,
        buyerName: input.buyerName,
        xtraderShopperIdentifier,
        destinationWalletAddress,
        preferredNetwork,
        paymentUrl,
        expiresAt: new Date(xtraderSession.expiresAt),
        publicStatusToken: uuidv4(),
        status: LocalSessionStatus.PENDING,
      });
      return { reused: false, session };
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('Session orderRef already exists');
      }
      throw error;
    }
  }

  async createFromPublicPay(siteCode: string, dto: CreatePublicPaySessionDto) {
    const result = await this.createSession(
      this.toPublicSessionInput(siteCode, dto),
    );
    return {
      reused: result.reused,
      session: this.toPublicSession(result.session),
    };
  }

  async getPublicStatus(publicStatusToken: string) {
    const session = await this.sessionModel.findOne({ publicStatusToken }).lean();
    if (!session) throw new NotFoundException('Session not found');
    return this.toPublicSession(session);
  }

  async summary(filter: { siteCode?: string }) {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const baseQuery = filter.siteCode
      ? { siteCode: filter.siteCode.toUpperCase() }
      : {};
    const inProgressStatuses = [
      LocalSessionStatus.PENDING,
      LocalSessionStatus.MATCHED,
      LocalSessionStatus.IN_PROGRESS,
      LocalSessionStatus.CONFIRMED,
    ];

    const [stats, totalPartners] = await Promise.all([
      this.summaryStats(baseQuery, {
        inProgressStatuses,
        todayStart,
        monthStart,
      }),
      filter.siteCode ? Promise.resolve(1) : this.sitesService.count(),
    ]);

    return {
      totalPartners,
      ...stats,
    };
  }

  async applyWebhook(payload: {
    sessionId: string;
    status?: string;
    transactionHash?: string;
    completedAt?: string;
  }) {
    const update = this.webhookUpdate(payload);
    if (Object.keys(update).length === 0) return null;

    const existing = await this.sessionModel
      .findOne({ xtraderSessionId: payload.sessionId })
      .select('status transactionHash completedAt')
      .lean();
    if (!existing || !this.hasWebhookChanges(existing, update)) return existing;

    const session = await this.sessionModel.findOneAndUpdate(
      { xtraderSessionId: payload.sessionId },
      update,
      { new: true },
    );
    if (session) this.sessionEvents.publishSessionUpdated(session);
    return session;
  }

  private webhookUpdate(payload: {
    status?: string;
    transactionHash?: string;
    completedAt?: string;
  }) {
    const update: {
      status?: string;
      transactionHash?: string;
      completedAt?: Date;
    } = {};
    if (payload.status) update.status = payload.status;
    if (payload.transactionHash) update.transactionHash = payload.transactionHash;
    if (payload.completedAt) update.completedAt = new Date(payload.completedAt);
    return update;
  }

  private hasWebhookChanges(
    session: {
      status?: string;
      transactionHash?: string;
      completedAt?: Date;
    },
    update: {
      status?: string;
      transactionHash?: string;
      completedAt?: Date;
    },
  ) {
    if (update.status && update.status !== session.status) return true;
    if (
      update.transactionHash &&
      update.transactionHash !== session.transactionHash
    ) {
      return true;
    }
    if (update.completedAt && !sameTime(update.completedAt, session.completedAt)) {
      return true;
    }
    return false;
  }

  private async resolveDestinationWallet(input: {
    preferredNetwork: string;
    siteCode: string;
    orderRef: string;
    partnerShopperIdentifier: string;
    tronWalletAddress?: string;
  }) {
    if (input.preferredNetwork.toUpperCase() === 'BSC') {
      const assignment = await this.walletService.assignForSession({
        siteCode: input.siteCode,
        orderRef: input.orderRef,
        partnerShopperIdentifier: input.partnerShopperIdentifier,
        network: 'BSC',
      });
      return assignment.walletAddress;
    }
    if (input.preferredNetwork.toUpperCase() === 'TRON' && input.tronWalletAddress) {
      return input.tronWalletAddress;
    }
    throw new ConflictException(
      `No destination wallet strategy configured for ${input.preferredNetwork}`,
    );
  }

  private buildSessionQuery(filter: SessionListQueryDto) {
    const query: Record<string, unknown> = {};
    if (filter.siteCode) query.siteCode = filter.siteCode.toUpperCase();
    if (filter.status) query.status = filter.status;
    const createdAt: Record<string, Date> = {};
    if (filter.dateFrom) createdAt.$gte = new Date(filter.dateFrom);
    if (filter.dateTo) createdAt.$lte = this.endOfDateFilter(filter.dateTo);
    if (Object.keys(createdAt).length > 0) query.createdAt = createdAt;
    return query;
  }

  private resolvePreferredNetwork(
    requested?: SupportedNetwork,
    siteDefault?: string,
  ): SupportedNetwork {
    return (requested ||
      siteDefault ||
      this.config.get<string>('DEFAULT_NETWORK') ||
      DEFAULT_NETWORK) as SupportedNetwork;
  }

  private appendSenderName(paymentUrl: string, buyerName?: string) {
    if (!buyerName?.trim()) return paymentUrl;
    const url = new URL(paymentUrl);
    url.searchParams.set('senderName', buyerName.trim());
    return url.toString();
  }

  private generateOrderRef(siteCode: string) {
    return `${siteCode.toUpperCase()}-${Date.now()}-${uuidv4().slice(0, 8)}`;
  }

  private toPublicSessionInput(
    siteCode: string,
    dto: CreatePublicPaySessionDto,
  ): CreateSessionInput {
    return {
      siteCode,
      orderRef: dto.orderRef || this.generateOrderRef(siteCode),
      amount: dto.amount,
      fiatAmount: dto.fiatAmount,
      fiatCurrency: dto.fiatCurrency,
      partnerShopperIdentifier:
        dto.partnerShopperIdentifier || dto.buyerName || uuidv4(),
      preferredNetwork: dto.preferredNetwork,
      buyerName: dto.buyerName,
      shopperEmail: dto.shopperEmail,
    };
  }

  private endOfDateFilter(value: string) {
    if (value.includes('T')) return new Date(value);
    const date = new Date(value);
    date.setHours(23, 59, 59, 999);
    return date;
  }

  private toPublicSession(session: {
    xtraderSessionId: string;
    orderRef: string;
    amount: number;
    fiatAmount?: number;
    fiatCurrency?: string;
    preferredNetwork: string;
    paymentUrl: string;
    status: LocalSessionStatus | string;
    transactionHash?: string;
    expiresAt: Date;
    completedAt?: Date;
    publicStatusToken: string;
  }) {
    return {
      statusToken: session.publicStatusToken,
      xtraderSessionId: session.xtraderSessionId,
      orderRef: session.orderRef,
      amount: session.amount,
      fiatAmount: session.fiatAmount,
      fiatCurrency: session.fiatCurrency,
      preferredNetwork: session.preferredNetwork,
      paymentUrl: session.paymentUrl,
      status: session.status,
      transactionHash: session.transactionHash,
      expiresAt: session.expiresAt,
      completedAt: session.completedAt,
    };
  }

  private async summaryStats(
    match: Record<string, unknown>,
    input: {
      inProgressStatuses: LocalSessionStatus[];
      todayStart: Date;
      monthStart: Date;
    },
  ) {
    const [result] = await this.sessionModel.aggregate<{
      totalSessions: number;
      inProgressSessions: number;
      completedSessions: number;
      todayUsdtAmount: number;
      todayFiatAmount: number;
      monthUsdtAmount: number;
      monthFiatAmount: number;
    }>([
      { $match: match },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: 1 },
          inProgressSessions: {
            $sum: {
              $cond: [{ $in: ['$status', input.inProgressStatuses] }, 1, 0],
            },
          },
          completedSessions: {
            $sum: {
              $cond: [{ $eq: ['$status', LocalSessionStatus.COMPLETED] }, 1, 0],
            },
          },
          todayUsdtAmount: {
            $sum: {
              $cond: [{ $gte: ['$createdAt', input.todayStart] }, '$amount', 0],
            },
          },
          todayFiatAmount: {
            $sum: {
              $cond: [
                { $gte: ['$createdAt', input.todayStart] },
                { $ifNull: ['$fiatAmount', 0] },
                0,
              ],
            },
          },
          monthUsdtAmount: {
            $sum: {
              $cond: [{ $gte: ['$createdAt', input.monthStart] }, '$amount', 0],
            },
          },
          monthFiatAmount: {
            $sum: {
              $cond: [
                { $gte: ['$createdAt', input.monthStart] },
                { $ifNull: ['$fiatAmount', 0] },
                0,
              ],
            },
          },
        },
      },
    ]);
    return {
      totalSessions: result?.totalSessions || 0,
      inProgressSessions: result?.inProgressSessions || 0,
      completedSessions: result?.completedSessions || 0,
      todayTotals: {
        usdtAmount: result?.todayUsdtAmount || 0,
        fiatAmount: result?.todayFiatAmount || 0,
      },
      monthTotals: {
        usdtAmount: result?.monthUsdtAmount || 0,
        fiatAmount: result?.monthFiatAmount || 0,
      },
    };
  }
}

function sameTime(left: Date, right?: Date) {
  return Boolean(right && left.getTime() === new Date(right).getTime());
}
