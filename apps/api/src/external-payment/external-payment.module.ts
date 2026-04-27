import { Module } from '@nestjs/common';
import { ExternalPaymentClient } from './external-payment.client';

@Module({
  providers: [ExternalPaymentClient],
  exports: [ExternalPaymentClient],
})
export class ExternalPaymentModule {}
