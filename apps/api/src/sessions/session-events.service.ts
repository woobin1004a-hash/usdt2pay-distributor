import { Injectable, MessageEvent } from '@nestjs/common';
import { filter, interval, map, merge, Observable, Subject } from 'rxjs';
import { PaymentSession } from '../database/schemas/payment-session.schema';
import { SettlementRecord } from '../database/schemas/settlement-record.schema';

const KEEPALIVE_INTERVAL_MS = 30000;
const SESSION_UPDATED_EVENT = 'session.updated';
const SETTLEMENT_UPDATED_EVENT = 'settlement.updated';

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

type DashboardEvent = SessionUpdatedEvent | SettlementUpdatedEvent;

@Injectable()
export class SessionEventsService {
  private readonly updates = new Subject<DashboardEvent>();

  stream(scope: { siteCode?: string }): Observable<MessageEvent> {
    const updates = this.updates.asObservable().pipe(
      filter((event) => !scope.siteCode || event.siteCode === scope.siteCode),
      map((event) => ({
        type: event.type,
        data: event,
      })),
    );
    const keepalive = interval(KEEPALIVE_INTERVAL_MS).pipe(
      map(() => ({
        type: 'ping',
        data: { at: new Date().toISOString() },
      })),
    );
    return merge(keepalive, updates);
  }

  publishSessionUpdated(session: PaymentSession) {
    this.updates.next({
      type: SESSION_UPDATED_EVENT,
      siteCode: session.siteCode,
      sessionId: session.xtraderSessionId,
      status: session.status,
      transactionHash: session.transactionHash,
    });
  }

  publishSettlementUpdated(settlement: SettlementRecord & { _id?: unknown }) {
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
}
