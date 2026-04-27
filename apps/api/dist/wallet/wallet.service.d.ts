import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { AuthService } from '../auth/auth.service';
import { AuthUser } from '../common/current-user.decorator';
import { Counter } from '../database/schemas/counter.schema';
import { WalletAssignment, WalletAssignmentDocument } from '../database/schemas/wallet-assignment.schema';
export declare class WalletService {
    private readonly assignmentModel;
    private readonly counterModel;
    private readonly authService;
    private readonly logger;
    private readonly mnemonic?;
    private readonly bscRpcUrl?;
    private readonly bscUsdtContractAddress?;
    private readonly erc20Abi;
    constructor(config: ConfigService, assignmentModel: Model<WalletAssignment>, counterModel: Model<Counter>, authService: AuthService);
    listAssignments(query: AssignmentListFilter): Promise<{
        items: (import("mongoose").FlattenMaps<{
            siteCode: string;
            orderRef: string;
            partnerShopperIdentifier: string;
            walletIndex: number;
            walletAddress: string;
            network: string;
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
    assignForSession(input: {
        siteCode: string;
        orderRef: string;
        partnerShopperIdentifier: string;
        network: string;
    }): Promise<WalletAssignmentDocument>;
    getAssignmentBalance(id: string, siteCode?: string): Promise<{
        walletIndex: number;
        walletAddress: string;
        network: string;
        native: {
            symbol: string;
            raw: string;
            formatted: string;
        };
        token: {
            symbol: string;
            contractAddress: string;
            raw: string;
            formatted: string;
            decimals: number;
        };
    }>;
    exportPrivateKey(input: {
        id: string;
        user: AuthUser;
        siteCode?: string;
        confirmation?: string;
        password?: string;
        walletAddress?: string;
    }): Promise<{
        walletIndex: number;
        walletAddress: string;
        network: string;
        privateKey: string;
    }>;
    private findScopedAssignment;
    private deriveAddress;
    private deriveWallet;
}
type AssignmentListFilter = {
    siteCode?: string;
    page?: number;
    limit?: number;
};
export {};
