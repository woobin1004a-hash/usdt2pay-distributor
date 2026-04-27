import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import { Roles } from '../common/roles.decorator';
import { UserRole } from '../common/roles';
import { RolesGuard } from '../common/roles.guard';
import { SettlementListQueryDto } from './dto';
import { SettlementsService } from './settlements.service';

@Controller('api/settlements')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class SettlementsController {
  constructor(private readonly settlementsService: SettlementsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.SITE)
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: SettlementListQueryDto,
  ) {
    const scopedSiteCode =
      user.role === UserRole.SITE ? user.siteCode : query.siteCode;
    return this.settlementsService.list({ ...query, siteCode: scopedSiteCode });
  }

  @Post(':id/retry')
  @Roles(UserRole.ADMIN, UserRole.SITE)
  retry(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const scopedSiteCode = user.role === UserRole.SITE ? user.siteCode : undefined;
    return this.settlementsService.retryForward(id, scopedSiteCode);
  }
}
