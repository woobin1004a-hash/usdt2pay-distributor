import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { AuthService } from '../auth/auth.service';
import { Site } from '../database/schemas/site.schema';
import { CreateSiteDto, UpdateOwnWalletsDto, UpdateSiteDto } from './dto';
export declare class SitesService {
    private readonly siteModel;
    private readonly authService;
    private readonly config;
    constructor(siteModel: Model<Site>, authService: AuthService, config: ConfigService);
    list(): Promise<{
        paymentLink: string;
    }[]>;
    count(): Promise<number>;
    findActiveByCode(code: string): Promise<import("mongoose").Document<unknown, {}, Site, {}, {}> & Site & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    create(dto: CreateSiteDto): Promise<{
        paymentLink: string;
    }>;
    update(code: string, dto: UpdateSiteDto): Promise<{
        paymentLink: string;
    }>;
    findByCodeForPublic(code: string): Promise<{
        paymentLink: string;
    }>;
    getOwnSite(siteCode: string): Promise<{
        paymentLink: string;
    }>;
    updateOwnWallets(siteCode: string, dto: UpdateOwnWalletsDto): Promise<{
        paymentLink: string;
    }>;
    private validateSettlementWallets;
    private withPaymentLink;
    private publicPortalUrl;
}
