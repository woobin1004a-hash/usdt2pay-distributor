import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/roles.decorator';
import { UserRole } from '../common/roles';
import { RolesGuard } from '../common/roles.guard';
import { SitesService } from './sites.service';
import { CreateSiteDto, UpdateSiteDto } from './dto';

@Controller('api/sites')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  list() {
    return this.sitesService.list();
  }

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateSiteDto) {
    return this.sitesService.create(dto);
  }

  @Patch(':code')
  @Roles(UserRole.ADMIN)
  update(@Param('code') code: string, @Body() dto: UpdateSiteDto) {
    return this.sitesService.update(code, dto);
  }
}
