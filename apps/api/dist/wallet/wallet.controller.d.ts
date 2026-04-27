import { WalletService } from './wallet.service';
import { AuthUser } from '../common/current-user.decorator';
import { AssignmentListQueryDto } from './dto';
export declare class WalletController {
    private readonly walletService;
    constructor(walletService: WalletService);
    list(user: AuthUser, query: AssignmentListQueryDto): Promise<{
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
    balance(user: AuthUser, id: string): Promise<{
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
    exportPrivateKey(user: AuthUser, id: string, confirmation?: string, password?: string, walletAddress?: string): Promise<{
        walletIndex: number;
        walletAddress: string;
        network: string;
        privateKey: string;
    }>;
}
