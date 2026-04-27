import { AuthUser } from '../common/current-user.decorator';
import { SettlementListQueryDto } from './dto';
import { SettlementsService } from './settlements.service';
export declare class SettlementsController {
    private readonly settlementsService;
    constructor(settlementsService: SettlementsService);
    list(user: AuthUser, query: SettlementListQueryDto): Promise<(import("mongoose").FlattenMaps<{
        siteCode: string;
        orderRef: string;
        walletAssignmentId: string;
        xtraderSessionId?: string | undefined;
        walletAddress: string;
        walletIndex: number;
        partnerSettlementWalletAddress?: string | undefined;
        incomingTxHash: string;
        incomingLogIndex: number;
        detectedBlockNumber: number;
        confirmations: number;
        tokenAmountRaw: string;
        tokenAmountFormatted: string;
        tokenSymbol: string;
        tokenDecimals: number;
        status: import("../database/schemas/settlement-record.schema").SettlementStatus;
        sweepTxHash?: string | undefined;
        gasTopUpTxHash?: string | undefined;
        gasTopUpAmountWei?: string | undefined;
        gasTopUpAt?: Date | undefined;
        gasTopUpCount: number;
        gasTopUpFailureReason?: string | undefined;
        forwardedAt?: Date | undefined;
        retryCount: number;
        failureReason?: string | undefined;
        lastAttemptedAt?: Date | undefined;
    }> & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    retry(user: AuthUser, id: string): Promise<(import("mongoose").FlattenMaps<{
        siteCode: string;
        orderRef: string;
        walletAssignmentId: string;
        xtraderSessionId?: string | undefined;
        walletAddress: string;
        walletIndex: number;
        partnerSettlementWalletAddress?: string | undefined;
        incomingTxHash: string;
        incomingLogIndex: number;
        detectedBlockNumber: number;
        confirmations: number;
        tokenAmountRaw: string;
        tokenAmountFormatted: string;
        tokenSymbol: string;
        tokenDecimals: number;
        status: import("../database/schemas/settlement-record.schema").SettlementStatus;
        sweepTxHash?: string | undefined;
        gasTopUpTxHash?: string | undefined;
        gasTopUpAmountWei?: string | undefined;
        gasTopUpAt?: Date | undefined;
        gasTopUpCount: number;
        gasTopUpFailureReason?: string | undefined;
        forwardedAt?: Date | undefined;
        retryCount: number;
        failureReason?: string | undefined;
        lastAttemptedAt?: Date | undefined;
    }> & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }) | null>;
}
