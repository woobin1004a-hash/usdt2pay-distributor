import { Body, Controller, Headers, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { WebhooksService } from './webhooks.service';

type RawRequest = Request & { rawBody?: Buffer };

@Controller('api/webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Post('xtrader')
  handleXTraderWebhook(
    @Body() payload: Record<string, unknown>,
    @Headers('x-xtraders-signature') signature: string | undefined,
    @Headers('x-xtraders-event') event: string | undefined,
    @Req() request: RawRequest,
  ) {
    return this.webhooksService.handle({
      event: event || String(payload.event || 'unknown'),
      signature,
      rawBody: request.rawBody,
      payload,
    });
  }
}
