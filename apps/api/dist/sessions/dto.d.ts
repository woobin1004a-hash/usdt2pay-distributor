import { SupportedNetwork } from '../common/networks';
import { PaginationQueryDto } from '../common/pagination';
import { LocalSessionStatus } from '../database/schemas/payment-session.schema';
export declare class CreatePortalSessionDto {
    siteCode: string;
    orderRef: string;
    amount: number;
    fiatAmount?: number;
    fiatCurrency?: string;
    partnerShopperIdentifier: string;
    preferredNetwork?: SupportedNetwork;
    buyerName?: string;
    redirectUrl?: string;
    shopperEmail?: string;
}
export declare class CreatePublicPaySessionDto {
    orderRef?: string;
    amount: number;
    fiatAmount?: number;
    fiatCurrency?: string;
    buyerName: string;
    partnerShopperIdentifier?: string;
    preferredNetwork?: SupportedNetwork;
    shopperEmail?: string;
}
export declare class SessionListQueryDto extends PaginationQueryDto {
    siteCode?: string;
    status?: LocalSessionStatus;
    dateFrom?: string;
    dateTo?: string;
}
