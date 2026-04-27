import { BadGatewayException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type CreateXTraderSessionInput = {
  orderRef: string;
  amount: number;
  fiatAmount?: number;
  fiatCurrency?: string;
  destinationWalletAddress: string;
  shopperIdentifier: string;
  preferredNetwork: string;
  redirectUrl?: string;
  shopperEmail?: string;
};

@Injectable()
export class ExternalPaymentClient {
  private readonly apiUrl: string;
  private readonly apiKey: string;

  constructor(config: ConfigService) {
    this.apiUrl = (config.get<string>('XTRADER_API_URL') || '').replace(/\/$/, '');
    this.apiKey = config.get<string>('XTRADER_API_KEY') || '';
  }

  async createSession(input: CreateXTraderSessionInput) {
    const response = await fetch(`${this.apiUrl}/api/external-payment/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey,
      },
      body: JSON.stringify(input),
    });
    const text = await response.text();
    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      throw new BadGatewayException('X-Trader returned a non-JSON response');
    }
    if (!response.ok) {
      throw new BadGatewayException(data?.message || 'X-Trader session failed');
    }
    return data as { sessionId: string; paymentUrl: string; expiresAt: string };
  }
}
