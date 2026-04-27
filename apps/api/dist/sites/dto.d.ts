import { SupportedNetwork } from '../common/networks';
export declare class CreateSiteDto {
    code: string;
    name: string;
    username: string;
    password: string;
    subdomain?: string;
    defaultNetwork?: SupportedNetwork;
}
export declare class UpdateSiteDto {
    name?: string;
    password?: string;
    defaultNetwork?: SupportedNetwork;
    isActive?: boolean;
}
export declare class UpdateOwnWalletsDto {
    tronWalletAddress?: string;
    evmSettlementWalletAddress?: string;
}
