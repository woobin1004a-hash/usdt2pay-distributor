import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { ExternalPaymentClient } from '../external-payment/external-payment.client';
import { LocalSessionStatus, PaymentSession } from '../database/schemas/payment-session.schema';
import { SitesService } from '../sites/sites.service';
import { WalletService } from '../wallet/wallet.service';
import { CreatePortalSessionDto, CreatePublicPaySessionDto, SessionListQueryDto } from './dto';
import { SessionEventsService } from './session-events.service';
export declare class SessionsService {
    private readonly sessionModel;
    private readonly config;
    private readonly sitesService;
    private readonly walletService;
    private readonly externalPaymentClient;
    private readonly sessionEvents;
    constructor(sessionModel: Model<PaymentSession>, config: ConfigService, sitesService: SitesService, walletService: WalletService, externalPaymentClient: ExternalPaymentClient, sessionEvents: SessionEventsService);
    list(filter: SessionListQueryDto): Promise<{
        items: (import("mongoose").FlattenMaps<{
            xtraderSessionId: string;
            siteCode: string;
            orderRef: string;
            amount: number;
            fiatAmount?: number | undefined;
            fiatCurrency: string;
            partnerShopperIdentifier: string;
            buyerName?: string | undefined;
            xtraderShopperIdentifier: string;
            destinationWalletAddress: string;
            preferredNetwork: string;
            paymentUrl: string;
            expiresAt: Date;
            publicStatusToken: string;
            status: LocalSessionStatus;
            transactionHash?: string | undefined;
            completedAt?: Date | undefined;
            sweepTransactionHash?: string | undefined;
        }> & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        })[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    create(dto: CreatePortalSessionDto): Promise<{
        reused: boolean;
        session: import("mongoose").Document<unknown, {}, PaymentSession, {}, {}> & PaymentSession & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        };
    }>;
    private createSession;
    createFromPublicPay(siteCode: string, dto: CreatePublicPaySessionDto): Promise<{
        reused: boolean;
        session: {
            statusToken: string;
            xtraderSessionId: string;
            orderRef: string;
            amount: number;
            fiatAmount: number | undefined;
            fiatCurrency: string | undefined;
            preferredNetwork: string;
            paymentUrl: string;
            status: string;
            transactionHash: string | undefined;
            expiresAt: Date;
            completedAt: Date | undefined;
        };
    }>;
    getPublicStatus(publicStatusToken: string): Promise<{
        statusToken: string;
        xtraderSessionId: string;
        orderRef: string;
        amount: number;
        fiatAmount: number | undefined;
        fiatCurrency: string | undefined;
        preferredNetwork: string;
        paymentUrl: string;
        status: string;
        transactionHash: string | undefined;
        expiresAt: Date;
        completedAt: Date | undefined;
    }>;
    summary(filter: {
        siteCode?: string;
    }): Promise<{
        totalSessions: number;
        inProgressSessions: number;
        completedSessions: number;
        todayTotals: {
            usdtAmount: number;
            fiatAmount: number;
        };
        monthTotals: {
            usdtAmount: number;
            fiatAmount: number;
        };
        totalPartners: number;
    }>;
    applyWebhook(payload: {
        sessionId: string;
        status?: string;
        transactionHash?: string;
        completedAt?: string;
    }): Promise<(import("mongoose").FlattenMaps<{
        xtraderSessionId: string;
        siteCode: string;
        orderRef: string;
        amount: number;
        fiatAmount?: number | undefined;
        fiatCurrency: string;
        partnerShopperIdentifier: string;
        buyerName?: string | undefined;
        xtraderShopperIdentifier: string;
        destinationWalletAddress: string;
        preferredNetwork: string;
        paymentUrl: string;
        expiresAt: Date;
        publicStatusToken: string;
        status: LocalSessionStatus;
        transactionHash?: string | undefined;
        completedAt?: Date | undefined;
        sweepTransactionHash?: string | undefined;
    }> & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }) | null>;
    private webhookUpdate;
    private hasWebhookChanges;
    private resolveDestinationWallet;
    private buildSessionQuery;
    private resolvePreferredNetwork;
    private appendSenderName;
    private generateOrderRef;
    private toPublicSessionInput;
    private endOfDateFilter;
    private toPublicSession;
    private summaryStats;
}
