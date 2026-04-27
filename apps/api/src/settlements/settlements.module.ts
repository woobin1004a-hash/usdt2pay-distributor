import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Counter, CounterSchema } from '../database/schemas/counter.schema';
import {
  PaymentSession,
  PaymentSessionSchema,
} from '../database/schemas/payment-session.schema';
import {
  SettlementRecord,
  SettlementRecordSchema,
} from '../database/schemas/settlement-record.schema';
import { Site, SiteSchema } from '../database/schemas/site.schema';
import {
  WalletAssignment,
  WalletAssignmentSchema,
} from '../database/schemas/wallet-assignment.schema';
import { SessionsModule } from '../sessions/sessions.module';
import { SettlementsController } from './settlements.controller';
import { SettlementsService } from './settlements.service';

@Module({
  imports: [
    ConfigModule,
    SessionsModule,
    MongooseModule.forFeature([
      { name: Counter.name, schema: CounterSchema },
      { name: PaymentSession.name, schema: PaymentSessionSchema },
      { name: SettlementRecord.name, schema: SettlementRecordSchema },
      { name: Site.name, schema: SiteSchema },
      { name: WalletAssignment.name, schema: WalletAssignmentSchema },
    ]),
  ],
  controllers: [SettlementsController],
  providers: [SettlementsService],
})
export class SettlementsModule {}
