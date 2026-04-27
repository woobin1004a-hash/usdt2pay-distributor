import { AuthUser } from '../common/current-user.decorator';
import { UpdateOwnWalletsDto } from './dto';
import { SitesService } from './sites.service';
export declare class SiteAccountController {
    private readonly sitesService;
    constructor(sitesService: SitesService);
    me(user: AuthUser): Promise<{
        paymentLink: string;
    }>;
    updateWallets(user: AuthUser, dto: UpdateOwnWalletsDto): Promise<{
        paymentLink: string;
    }>;
}
