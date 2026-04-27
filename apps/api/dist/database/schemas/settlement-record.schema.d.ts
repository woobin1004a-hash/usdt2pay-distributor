import { HydratedDocument } from 'mongoose';
export type SettlementRecordDocument = HydratedDocument<SettlementRecord>;
export declare enum SettlementStatus {
    DETECTED = "detected",
    FORWARDING = "forwarding",
    FORWARDED = "forwarded",
    FAILED = "failed",
    MANUAL_REQUIRED = "manual_required"
}
export declare class SettlementRecord {
    siteCode: string;
    orderRef: string;
    walletAssignmentId: string;
    xtraderSessionId?: string;
    walletAddress: string;
    walletIndex: number;
    partnerSettlementWalletAddress?: string;
    incomingTxHash: string;
    incomingLogIndex: number;
    detectedBlockNumber: number;
    confirmations: number;
    tokenAmountRaw: string;
    tokenAmountFormatted: string;
    tokenSymbol: string;
    tokenDecimals: number;
    status: SettlementStatus;
    sweepTxHash?: string;
    gasTopUpTxHash?: string;
    gasTopUpAmountWei?: string;
    gasTopUpAt?: Date;
    gasTopUpCount: number;
    gasTopUpFailureReason?: string;
    forwardedAt?: Date;
    retryCount: number;
    failureReason?: string;
    lastAttemptedAt?: Date;
}
export declare const SettlementRecordSchema: import("mongoose").Schema<SettlementRecord, import("mongoose").Model<SettlementRecord, any, any, any, import("mongoose").Document<unknown, any, SettlementRecord, any, {}> & SettlementRecord & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, SettlementRecord, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<SettlementRecord>, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").FlatRecord<SettlementRecord> & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}>;
