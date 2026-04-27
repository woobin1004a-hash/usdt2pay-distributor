import { SitesService } from './sites.service';
import { CreateSiteDto, UpdateSiteDto } from './dto';
export declare class SitesController {
    private readonly sitesService;
    constructor(sitesService: SitesService);
    list(): Promise<{
        paymentLink: string;
    }[]>;
    create(dto: CreateSiteDto): Promise<{
        paymentLink: string;
    }>;
    update(code: string, dto: UpdateSiteDto): Promise<{
        paymentLink: string;
    }>;
}
