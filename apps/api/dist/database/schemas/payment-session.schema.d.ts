import { HydratedDocument } from 'mongoose';
export type PaymentSessionDocument = HydratedDocument<PaymentSession>;
export declare enum LocalSessionStatus {
    PENDING = "pending",
    MATCHED = "matched",
    IN_PROGRESS = "in_progress",
    CONFIRMED = "confirmed",
    COMPLETED = "completed",
    EXPIRED = "expired",
    CANCELLED = "cancelled",
    FAILED = "failed"
}
export declare class PaymentSession {
    xtraderSessionId: string;
    siteCode: string;
    orderRef: string;
    amount: number;
    fiatAmount?: number;
    fiatCurrency: string;
    partnerShopperIdentifier: string;
    buyerName?: string;
    xtraderShopperIdentifier: string;
    destinationWalletAddress: string;
    preferredNetwork: string;
    paymentUrl: string;
    expiresAt: Date;
    publicStatusToken: string;
    status: LocalSessionStatus;
    transactionHash?: string;
    completedAt?: Date;
    sweepTransactionHash?: string;
}
export declare const PaymentSessionSchema: import("mongoose").Schema<PaymentSession, import("mongoose").Model<PaymentSession, any, any, any, import("mongoose").Document<unknown, any, PaymentSession, any, {}> & PaymentSession & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, PaymentSession, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<PaymentSession>, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").FlatRecord<PaymentSession> & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}>;
