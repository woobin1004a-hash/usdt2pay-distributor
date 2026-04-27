import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import { WebhookEvent } from '../database/schemas/webhook-event.schema';
import { SessionsService } from '../sessions/sessions.service';
export declare class WebhooksService {
    private readonly webhookEventModel;
    private readonly sessionsService;
    private readonly apiKey;
    constructor(config: ConfigService, webhookEventModel: Model<WebhookEvent>, sessionsService: SessionsService);
    handle(input: {
        event: string;
        signature?: string;
        rawBody?: Buffer;
        payload: Record<string, unknown>;
    }): Promise<{
        received: boolean;
    }>;
    private verify;
}
