import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type WebhookEventDocument = HydratedDocument<WebhookEvent>;

@Schema({ timestamps: true })
export class WebhookEvent {
  @Prop({ required: true })
  event: string;

  @Prop({ required: true })
  sessionId: string;

  @Prop({ required: true })
  signatureValid: boolean;

  @Prop({ type: Object, required: true })
  payload: Record<string, unknown>;
}

export const WebhookEventSchema = SchemaFactory.createForClass(WebhookEvent);
WebhookEventSchema.index({ sessionId: 1, createdAt: -1 });
