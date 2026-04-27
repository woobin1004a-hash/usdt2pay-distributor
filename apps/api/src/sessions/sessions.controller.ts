import {
  Body,
  Controller,
  Get,
  MessageEvent,
  Param,
  Post,
  Query,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/roles.decorator';
import { UserRole } from '../common/roles';
import { RolesGuard } from '../common/roles.guard';
import { CurrentUser, AuthUser } from '../common/current-user.decorator';
import {
  CreatePortalSessionDto,
  CreatePublicPaySessionDto,
  SessionListQueryDto,
} from './dto';
import { SessionsService } from './sessions.service';
import { SitesService } from '../sites/sites.service';
import { SessionEventsService } from './session-events.service';

@Controller('api')
export class SessionsController {
  constructor(
    private readonly sessionsService: SessionsService,
    private readonly sitesService: SitesService,
    private readonly sessionEvents: SessionEventsService,
  ) {}

  @Post('external-payment/sessions')
  create(@Body() dto: CreatePortalSessionDto) {
    return this.sessionsService.create(dto);
  }

  @Get('sessions')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SITE)
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: SessionListQueryDto,
  ) {
    return this.sessionsService.list({
      ...query,
      siteCode: user.role === UserRole.SITE ? user.siteCode : query.siteCode,
    });
  }

  @Get('dashboard/summary')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SITE)
  summary(@CurrentUser() user: AuthUser, @Query('siteCode') siteCode?: string) {
    return this.sessionsService.summary({
      siteCode: user.role === UserRole.SITE ? user.siteCode : siteCode,
    });
  }

  @Sse('sessions/events')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SITE)
  events(@CurrentUser() user: AuthUser): Observable<MessageEvent> {
    return this.sessionEvents.stream({
      siteCode: user.role === UserRole.SITE ? user.siteCode : undefined,
    });
  }

  @Get('pay/:siteCode/bootstrap')
  payBootstrap(@Param('siteCode') siteCode: string) {
    return this.sitesService.findByCodeForPublic(siteCode);
  }

  @Post('pay/:siteCode/sessions')
  createPublicPaySession(
    @Param('siteCode') siteCode: string,
    @Body() dto: CreatePublicPaySessionDto,
  ) {
    return this.sessionsService.createFromPublicPay(siteCode, dto);
  }

  @Get('pay/sessions/:statusToken/status')
  publicStatus(@Param('statusToken') statusToken: string) {
    return this.sessionsService.getPublicStatus(statusToken);
  }
}
