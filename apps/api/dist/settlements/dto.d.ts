import { SettlementStatus } from '../database/schemas/settlement-record.schema';
export declare class SettlementListQueryDto {
    siteCode?: string;
    status?: SettlementStatus;
    limit?: number;
}
