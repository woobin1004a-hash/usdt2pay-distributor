import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PaymentSession,
  PaymentSessionSchema,
} from '../database/schemas/payment-session.schema';
import { SitesModule } from '../sites/sites.module';
import { WalletModule } from '../wallet/wallet.module';
import { ExternalPaymentModule } from '../external-payment/external-payment.module';
import { SessionsController } from './sessions.controller';
import { SessionEventsService } from './session-events.service';
import { SessionsService } from './sessions.service';

@Module({
  imports: [
    SitesModule,
    WalletModule,
    ExternalPaymentModule,
    MongooseModule.forFeature([
      { name: PaymentSession.name, schema: PaymentSessionSchema },
    ]),
  ],
  controllers: [SessionsController],
  providers: [SessionsService, SessionEventsService],
  exports: [SessionsService, SessionEventsService],
})
export class SessionsModule {}
