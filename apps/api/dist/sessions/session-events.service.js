"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionEventsService = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
const KEEPALIVE_INTERVAL_MS = 30000;
const SESSION_UPDATED_EVENT = 'session.updated';
const SETTLEMENT_UPDATED_EVENT = 'settlement.updated';
let SessionEventsService = class SessionEventsService {
    updates = new rxjs_1.Subject();
    stream(scope) {
        const updates = this.updates.asObservable().pipe((0, rxjs_1.filter)((event) => !scope.siteCode || event.siteCode === scope.siteCode), (0, rxjs_1.map)((event) => ({
            type: event.type,
            data: event,
        })));
        const keepalive = (0, rxjs_1.interval)(KEEPALIVE_INTERVAL_MS).pipe((0, rxjs_1.map)(() => ({
            type: 'ping',
            data: { at: new Date().toISOString() },
        })));
        return (0, rxjs_1.merge)(keepalive, updates);
    }
    publishSessionUpdated(session) {
        this.updates.next({
            type: SESSION_UPDATED_EVENT,
            siteCode: session.siteCode,
            sessionId: session.xtraderSessionId,
            status: session.status,
            transactionHash: session.transactionHash,
        });
    }
    publishSettlementUpdated(settlement) {
        this.updates.next({
            type: SETTLEMENT_UPDATED_EVENT,
            siteCode: settlement.siteCode,
            settlementId: String(settlement._id),
            walletAssignmentId: settlement.walletAssignmentId,
            orderRef: settlement.orderRef,
            status: settlement.status,
            sweepTxHash: settlement.sweepTxHash,
            gasTopUpTxHash: settlement.gasTopUpTxHash,
            failureReason: settlement.failureReason,
            forwardedAt: settlement.forwardedAt,
            lastAttemptedAt: settlement.lastAttemptedAt,
        });
    }
};
exports.SessionEventsService = SessionEventsService;
exports.SessionEventsService = SessionEventsService = __decorate([
    (0, common_1.Injectable)()
], SessionEventsService);
//# sourceMappingURL=session-events.service.js.map