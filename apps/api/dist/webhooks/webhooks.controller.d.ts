import type { Request } from 'express';
import { WebhooksService } from './webhooks.service';
type RawRequest = Request & {
    rawBody?: Buffer;
};
export declare class WebhooksController {
    private readonly webhooksService;
    constructor(webhooksService: WebhooksService);
    handleXTraderWebhook(payload: Record<string, unknown>, signature: string | undefined, event: string | undefined, request: RawRequest): Promise<{
        received: boolean;
    }>;
}
export {};
