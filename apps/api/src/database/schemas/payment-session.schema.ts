import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PaymentSessionDocument = HydratedDocument<PaymentSession>;

export enum LocalSessionStatus {
  PENDING = 'pending',
  MATCHED = 'matched',
  IN_PROGRESS = 'in_progress',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
  FAILED = 'failed',
}

@Schema({ timestamps: true })
export class PaymentSession {
  @Prop({ required: true, unique: true })
  xtraderSessionId: string;

  @Prop({ required: true, uppercase: true, trim: true })
  siteCode: string;

  @Prop({ required: true, trim: true })
  orderRef: string;

  @Prop({ required: true })
  amount: number;

  @Prop()
  fiatAmount?: number;

  @Prop({ default: 'KRW' })
  fiatCurrency: string;

  @Prop({ required: true, trim: true })
  partnerShopperIdentifier: string;

  @Prop({ trim: true })
  buyerName?: string;

  @Prop({ required: true })
  xtraderShopperIdentifier: string;

  @Prop({ required: true, trim: true })
  destinationWalletAddress: string;

  @Prop({ required: true, default: 'BSC' })
  preferredNetwork: string;

  @Prop({ required: true })
  paymentUrl: string;

  @Prop({ required: true })
  expiresAt: Date;

  @Prop({ required: true, unique: true, sparse: true })
  publicStatusToken: string;

  @Prop({ enum: LocalSessionStatus, default: LocalSessionStatus.PENDING })
  status: LocalSessionStatus;

  @Prop()
  transactionHash?: string;

  @Prop()
  completedAt?: Date;

  @Prop()
  sweepTransactionHash?: string;
}

export const PaymentSessionSchema =
  SchemaFactory.createForClass(PaymentSession);
PaymentSessionSchema.index({ siteCode: 1, orderRef: 1 }, { unique: true });
PaymentSessionSchema.index({ siteCode: 1, status: 1 });
PaymentSessionSchema.index({ createdAt: -1 });
PaymentSessionSchema.index({ siteCode: 1, createdAt: -1 });
PaymentSessionSchema.index({ siteCode: 1, status: 1, createdAt: -1 });
