import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/roles.decorator';
import { UserRole } from '../common/roles';
import { RolesGuard } from '../common/roles.guard';
import { WalletService } from './wallet.service';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { AssignmentListQueryDto } from './dto';

@Controller('api/wallet')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('assignments')
  @Roles(UserRole.ADMIN, UserRole.SITE)
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: AssignmentListQueryDto,
  ) {
    return this.walletService.listAssignments({
      ...query,
      siteCode: user.role === UserRole.SITE ? user.siteCode : query.siteCode,
    });
  }

  @Get('assignments/:id/balance')
  @Roles(UserRole.ADMIN, UserRole.SITE)
  balance(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const scopedSiteCode = user.role === UserRole.SITE ? user.siteCode : undefined;
    return this.walletService.getAssignmentBalance(id, scopedSiteCode);
  }

  @Post('assignments/:id/private-key')
  @Roles(UserRole.ADMIN, UserRole.SITE)
  exportPrivateKey(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body('confirmation') confirmation?: string,
    @Body('password') password?: string,
    @Body('walletAddress') walletAddress?: string,
  ) {
    const scopedSiteCode = user.role === UserRole.SITE ? user.siteCode : undefined;
    return this.walletService.exportPrivateKey({
      id,
      user,
      siteCode: scopedSiteCode,
      confirmation,
      password,
      walletAddress,
    });
  }
}
