import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_NETWORK, SUPPORTED_NETWORKS } from '../../common/networks';

export type SiteDocument = HydratedDocument<Site>;

@Schema({ timestamps: true })
export class Site {
  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  code: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, trim: true })
  username: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ trim: true, lowercase: true, sparse: true, unique: true })
  subdomain?: string;

  @Prop({ trim: true })
  tronWalletAddress?: string;

  @Prop({ trim: true })
  evmSettlementWalletAddress?: string;

  @Prop({ enum: SUPPORTED_NETWORKS, default: DEFAULT_NETWORK })
  defaultNetwork: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const SiteSchema = SchemaFactory.createForClass(Site);
SiteSchema.index({ code: 1, isActive: 1 });
