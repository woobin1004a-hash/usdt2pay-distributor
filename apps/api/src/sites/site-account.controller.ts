import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { Roles } from '../common/roles.decorator';
import { UserRole } from '../common/roles';
import { RolesGuard } from '../common/roles.guard';
import { UpdateOwnWalletsDto } from './dto';
import { SitesService } from './sites.service';

@Controller('api/site')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class SiteAccountController {
  constructor(private readonly sitesService: SitesService) {}

  @Get('me')
  @Roles(UserRole.SITE)
  me(@CurrentUser() user: AuthUser) {
    return this.sitesService.getOwnSite(user.siteCode!);
  }

  @Patch('me/wallets')
  @Roles(UserRole.SITE)
  updateWallets(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateOwnWalletsDto,
  ) {
    return this.sitesService.updateOwnWallets(user.siteCode!, dto);
  }
}
