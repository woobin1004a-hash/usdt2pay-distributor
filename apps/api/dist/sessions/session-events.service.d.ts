import { MessageEvent } from '@nestjs/common';
import { Observable } from 'rxjs';
import { PaymentSession } from '../database/schemas/payment-session.schema';
import { SettlementRecord } from '../database/schemas/settlement-record.schema';
declare const SESSION_UPDATED_EVENT = "session.updated";
declare const SETTLEMENT_UPDATED_EVENT = "settlement.updated";
export type SessionUpdatedEvent = {
    type: typeof SESSION_UPDATED_EVENT;
    siteCode: string;
    sessionId: string;
    status: string;
    transactionHash?: string;
};
export type SettlementUpdatedEvent = {
    type: typeof SETTLEMENT_UPDATED_EVENT;
    siteCode: string;
    settlementId: string;
    walletAssignmentId: string;
    orderRef: string;
    status: string;
    sweepTxHash?: string;
    gasTopUpTxHash?: string;
    failureReason?: string;
    forwardedAt?: Date;
    lastAttemptedAt?: Date;
};
export declare class SessionEventsService {
    private readonly updates;
    stream(scope: {
        siteCode?: string;
    }): Observable<MessageEvent>;
    publishSessionUpdated(session: PaymentSession): void;
    publishSettlementUpdated(settlement: SettlementRecord & {
        _id?: unknown;
    }): void;
}
export {};
