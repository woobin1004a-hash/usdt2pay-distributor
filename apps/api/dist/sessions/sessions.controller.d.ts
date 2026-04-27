import { MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';
import { AuthUser } from '../common/current-user.decorator';
import { CreatePortalSessionDto, CreatePublicPaySessionDto, SessionListQueryDto } from './dto';
import { SessionsService } from './sessions.service';
import { SitesService } from '../sites/sites.service';
import { SessionEventsService } from './session-events.service';
export declare class SessionsController {
    private readonly sessionsService;
    private readonly sitesService;
    private readonly sessionEvents;
    constructor(sessionsService: SessionsService, sitesService: SitesService, sessionEvents: SessionEventsService);
    create(dto: CreatePortalSessionDto): Promise<{
        reused: boolean;
        session: import("mongoose").Document<unknown, {}, import("../database/schemas/payment-session.schema").PaymentSession, {}, {}> & import("../database/schemas/payment-session.schema").PaymentSession & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        };
    }>;
    list(user: AuthUser, query: SessionListQueryDto): Promise<{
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
            status: import("../database/schemas/payment-session.schema").LocalSessionStatus;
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
    summary(user: AuthUser, siteCode?: string): Promise<{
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
    events(user: AuthUser): Observable<MessageEvent>;
    payBootstrap(siteCode: string): Promise<{
        paymentLink: string;
    }>;
    createPublicPaySession(siteCode: string, dto: CreatePublicPaySessionDto): Promise<{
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
    publicStatus(statusToken: string): Promise<{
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
}
