import { HydratedDocument } from 'mongoose';
export type WalletAssignmentDocument = HydratedDocument<WalletAssignment>;
export declare class WalletAssignment {
    siteCode: string;
    orderRef: string;
    partnerShopperIdentifier: string;
    walletIndex: number;
    walletAddress: string;
    network: string;
}
export declare const WalletAssignmentSchema: import("mongoose").Schema<WalletAssignment, import("mongoose").Model<WalletAssignment, any, any, any, import("mongoose").Document<unknown, any, WalletAssignment, any, {}> & WalletAssignment & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, WalletAssignment, import("mongoose").Document<unknown, {}, import("mongoose").FlatRecord<WalletAssignment>, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").FlatRecord<WalletAssignment> & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}>;
