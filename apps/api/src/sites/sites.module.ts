import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Site, SiteSchema } from '../database/schemas/site.schema';
import { AuthModule } from '../auth/auth.module';
import { SiteAccountController } from './site-account.controller';
import { SitesController } from './sites.controller';
import { SitesService } from './sites.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([{ name: Site.name, schema: SiteSchema }]),
  ],
  controllers: [SitesController, SiteAccountController],
  providers: [SitesService],
  exports: [SitesService],
})
export class SitesModule {}
