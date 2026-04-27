import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type WalletAssignmentDocument = HydratedDocument<WalletAssignment>;

@Schema({ timestamps: true })
export class WalletAssignment {
  @Prop({ required: true, uppercase: true, trim: true })
  siteCode: string;

  @Prop({ required: true, trim: true })
  orderRef: string;

  @Prop({ required: true, trim: true })
  partnerShopperIdentifier: string;

  @Prop({ required: true, unique: true })
  walletIndex: number;

  @Prop({ required: true, trim: true, unique: true })
  walletAddress: string;

  @Prop({ required: true, default: 'BSC' })
  network: string;
}

export const WalletAssignmentSchema =
  SchemaFactory.createForClass(WalletAssignment);
WalletAssignmentSchema.index({ siteCode: 1, orderRef: 1 }, { unique: true });
WalletAssignmentSchema.index({ createdAt: -1 });
WalletAssignmentSchema.index({ siteCode: 1, createdAt: -1 });
