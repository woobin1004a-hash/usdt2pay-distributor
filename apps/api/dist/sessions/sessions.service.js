"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const uuid_1 = require("uuid");
const external_payment_client_1 = require("../external-payment/external-payment.client");
const networks_1 = require("../common/networks");
const pagination_1 = require("../common/pagination");
const payment_session_schema_1 = require("../database/schemas/payment-session.schema");
const sites_service_1 = require("../sites/sites.service");
const wallet_service_1 = require("../wallet/wallet.service");
const session_events_service_1 = require("./session-events.service");
let SessionsService = class SessionsService {
    sessionModel;
    config;
    sitesService;
    walletService;
    externalPaymentClient;
    sessionEvents;
    constructor(sessionModel, config, sitesService, walletService, externalPaymentClient, sessionEvents) {
        this.sessionModel = sessionModel;
        this.config = config;
        this.sitesService = sitesService;
        this.walletService = walletService;
        this.externalPaymentClient = externalPaymentClient;
        this.sessionEvents = sessionEvents;
    }
    async list(filter) {
        const query = this.buildSessionQuery(filter);
        const { page, limit, skip } = (0, pagination_1.resolvePagination)(filter);
        const [items, total] = await Promise.all([
            this.sessionModel
                .find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            this.sessionModel.countDocuments(query),
        ]);
        return (0, pagination_1.paginated)(items, { page, limit, total });
    }
    async create(dto) {
        return this.createSession(dto);
    }
    async createSession(input) {
        const site = await this.sitesService.findActiveByCode(input.siteCode);
        const siteCode = site.code;
        const existing = await this.sessionModel.findOne({
            siteCode,
            orderRef: input.orderRef,
        });
        if (existing) {
            if (!existing.publicStatusToken) {
                existing.publicStatusToken = (0, uuid_1.v4)();
                await existing.save();
            }
            return { reused: true, session: existing };
        }
        const preferredNetwork = this.resolvePreferredNetwork(input.preferredNetwork, site.defaultNetwork);
        const destinationWalletAddress = await this.resolveDestinationWallet({
            preferredNetwork,
            siteCode,
            orderRef: input.orderRef,
            partnerShopperIdentifier: input.partnerShopperIdentifier,
            tronWalletAddress: site.tronWalletAddress,
        });
        const xtraderShopperIdentifier = (0, uuid_1.v4)();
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
        const paymentUrl = this.appendSenderName(xtraderSession.paymentUrl, input.buyerName);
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
                publicStatusToken: (0, uuid_1.v4)(),
                status: payment_session_schema_1.LocalSessionStatus.PENDING,
            });
            return { reused: false, session };
        }
        catch (error) {
            if (error?.code === 11000) {
                throw new common_1.ConflictException('Session orderRef already exists');
            }
            throw error;
        }
    }
    async createFromPublicPay(siteCode, dto) {
        const result = await this.createSession(this.toPublicSessionInput(siteCode, dto));
        return {
            reused: result.reused,
            session: this.toPublicSession(result.session),
        };
    }
    async getPublicStatus(publicStatusToken) {
        const session = await this.sessionModel.findOne({ publicStatusToken }).lean();
        if (!session)
            throw new common_1.NotFoundException('Session not found');
        return this.toPublicSession(session);
    }
    async summary(filter) {
        const now = new Date();
        const todayStart = new Date(now);
        todayStart.setHours(0, 0, 0, 0);
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const baseQuery = filter.siteCode
            ? { siteCode: filter.siteCode.toUpperCase() }
            : {};
        const inProgressStatuses = [
            payment_session_schema_1.LocalSessionStatus.PENDING,
            payment_session_schema_1.LocalSessionStatus.MATCHED,
            payment_session_schema_1.LocalSessionStatus.IN_PROGRESS,
            payment_session_schema_1.LocalSessionStatus.CONFIRMED,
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
    async applyWebhook(payload) {
        const update = this.webhookUpdate(payload);
        if (Object.keys(update).length === 0)
            return null;
        const existing = await this.sessionModel
            .findOne({ xtraderSessionId: payload.sessionId })
            .select('status transactionHash completedAt')
            .lean();
        if (!existing || !this.hasWebhookChanges(existing, update))
            return existing;
        const session = await this.sessionModel.findOneAndUpdate({ xtraderSessionId: payload.sessionId }, update, { new: true });
        if (session)
            this.sessionEvents.publishSessionUpdated(session);
        return session;
    }
    webhookUpdate(payload) {
        const update = {};
        if (payload.status)
            update.status = payload.status;
        if (payload.transactionHash)
            update.transactionHash = payload.transactionHash;
        if (payload.completedAt)
            update.completedAt = new Date(payload.completedAt);
        return update;
    }
    hasWebhookChanges(session, update) {
        if (update.status && update.status !== session.status)
            return true;
        if (update.transactionHash &&
            update.transactionHash !== session.transactionHash) {
            return true;
        }
        if (update.completedAt && !sameTime(update.completedAt, session.completedAt)) {
            return true;
        }
        return false;
    }
    async resolveDestinationWallet(input) {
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
        throw new common_1.ConflictException(`No destination wallet strategy configured for ${input.preferredNetwork}`);
    }
    buildSessionQuery(filter) {
        const query = {};
        if (filter.siteCode)
            query.siteCode = filter.siteCode.toUpperCase();
        if (filter.status)
            query.status = filter.status;
        const createdAt = {};
        if (filter.dateFrom)
            createdAt.$gte = new Date(filter.dateFrom);
        if (filter.dateTo)
            createdAt.$lte = this.endOfDateFilter(filter.dateTo);
        if (Object.keys(createdAt).length > 0)
            query.createdAt = createdAt;
        return query;
    }
    resolvePreferredNetwork(requested, siteDefault) {
        return (requested ||
            siteDefault ||
            this.config.get('DEFAULT_NETWORK') ||
            networks_1.DEFAULT_NETWORK);
    }
    appendSenderName(paymentUrl, buyerName) {
        if (!buyerName?.trim())
            return paymentUrl;
        const url = new URL(paymentUrl);
        url.searchParams.set('senderName', buyerName.trim());
        return url.toString();
    }
    generateOrderRef(siteCode) {
        return `${siteCode.toUpperCase()}-${Date.now()}-${(0, uuid_1.v4)().slice(0, 8)}`;
    }
    toPublicSessionInput(siteCode, dto) {
        return {
            siteCode,
            orderRef: dto.orderRef || this.generateOrderRef(siteCode),
            amount: dto.amount,
            fiatAmount: dto.fiatAmount,
            fiatCurrency: dto.fiatCurrency,
            partnerShopperIdentifier: dto.partnerShopperIdentifier || dto.buyerName || (0, uuid_1.v4)(),
            preferredNetwork: dto.preferredNetwork,
            buyerName: dto.buyerName,
            shopperEmail: dto.shopperEmail,
        };
    }
    endOfDateFilter(value) {
        if (value.includes('T'))
            return new Date(value);
        const date = new Date(value);
        date.setHours(23, 59, 59, 999);
        return date;
    }
    toPublicSession(session) {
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
    async summaryStats(match, input) {
        const [result] = await this.sessionModel.aggregate([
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
                            $cond: [{ $eq: ['$status', payment_session_schema_1.LocalSessionStatus.COMPLETED] }, 1, 0],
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
};
exports.SessionsService = SessionsService;
exports.SessionsService = SessionsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(payment_session_schema_1.PaymentSession.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        config_1.ConfigService,
        sites_service_1.SitesService,
        wallet_service_1.WalletService,
        external_payment_client_1.ExternalPaymentClient,
        session_events_service_1.SessionEventsService])
], SessionsService);
function sameTime(left, right) {
    return Boolean(right && left.getTime() === new Date(right).getTime());
}
//# sourceMappingURL=sessions.service.js.map