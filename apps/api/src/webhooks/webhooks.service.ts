import { UnauthorizedException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { Model } from 'mongoose';
import { WebhookEvent } from '../database/schemas/webhook-event.schema';
import { SessionsService } from '../sessions/sessions.service';

@Injectable()
export class WebhooksService {
  private readonly apiKey: string;

  constructor(
    config: ConfigService,
    @InjectModel(WebhookEvent.name)
    private readonly webhookEventModel: Model<WebhookEvent>,
    private readonly sessionsService: SessionsService,
  ) {
    this.apiKey = config.get<string>('XTRADER_API_KEY') || '';
  }

  async handle(input: {
    event: string;
    signature?: string;
    rawBody?: Buffer;
    payload: Record<string, unknown>;
  }) {
    const signatureValid = this.verify(input.rawBody, input.signature);
    if (!signatureValid) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    await this.webhookEventModel.create({
      event: input.event,
      sessionId: String(input.payload.sessionId || ''),
      signatureValid,
      payload: input.payload,
    });

    await this.sessionsService.applyWebhook({
      sessionId: String(input.payload.sessionId || ''),
      status: input.payload.status ? String(input.payload.status) : undefined,
      transactionHash: input.payload.transactionHash
        ? String(input.payload.transactionHash)
        : undefined,
      completedAt: input.payload.completedAt
        ? String(input.payload.completedAt)
        : undefined,
    });

    return { received: true };
  }

  private verify(rawBody?: Buffer, signature?: string) {
    if (!rawBody || !signature || !this.apiKey) return false;
    const hashedKey = createHash('sha256').update(this.apiKey).digest('hex');
    const expected = createHmac('sha256', hashedKey).update(rawBody).digest('hex');
    try {
      return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
    } catch {
      return false;
    }
  }
}
