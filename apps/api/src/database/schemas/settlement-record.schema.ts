import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SettlementRecordDocument = HydratedDocument<SettlementRecord>;

export enum SettlementStatus {
  DETECTED = 'detected',
  FORWARDING = 'forwarding',
  FORWARDED = 'forwarded',
  FAILED = 'failed',
  MANUAL_REQUIRED = 'manual_required',
}

@Schema({ timestamps: true })
export class SettlementRecord {
  @Prop({ required: true, uppercase: true, trim: true })
  siteCode: string;

  @Prop({ required: true, trim: true })
  orderRef: string;

  @Prop({ required: true, trim: true })
  walletAssignmentId: string;

  @Prop({ trim: true })
  xtraderSessionId?: string;

  @Prop({ required: true, trim: true })
  walletAddress: string;

  @Prop({ required: true })
  walletIndex: number;

  @Prop({ trim: true })
  partnerSettlementWalletAddress?: string;

  @Prop({ required: true, trim: true })
  incomingTxHash: string;

  @Prop({ required: true })
  incomingLogIndex: number;

  @Prop({ required: true })
  detectedBlockNumber: number;

  @Prop({ required: true })
  confirmations: number;

  @Prop({ required: true })
  tokenAmountRaw: string;

  @Prop({ required: true })
  tokenAmountFormatted: string;

  @Prop({ required: true, default: 'USDT' })
  tokenSymbol: string;

  @Prop({ required: true, default: 18 })
  tokenDecimals: number;

  @Prop({ enum: SettlementStatus, default: SettlementStatus.DETECTED })
  status: SettlementStatus;

  @Prop({ trim: true })
  sweepTxHash?: string;

  @Prop({ trim: true })
  gasTopUpTxHash?: string;

  @Prop({ trim: true })
  gasTopUpAmountWei?: string;

  @Prop()
  gasTopUpAt?: Date;

  @Prop({ default: 0 })
  gasTopUpCount: number;

  @Prop({ trim: true })
  gasTopUpFailureReason?: string;

  @Prop()
  forwardedAt?: Date;

  @Prop({ default: 0 })
  retryCount: number;

  @Prop({ trim: true })
  failureReason?: string;

  @Prop()
  lastAttemptedAt?: Date;
}

export const SettlementRecordSchema =
  SchemaFactory.createForClass(SettlementRecord);
SettlementRecordSchema.index(
  { incomingTxHash: 1, incomingLogIndex: 1 },
  { unique: true },
);
SettlementRecordSchema.index({ siteCode: 1, status: 1, createdAt: -1 });
SettlementRecordSchema.index({ walletAssignmentId: 1, createdAt: -1 });
