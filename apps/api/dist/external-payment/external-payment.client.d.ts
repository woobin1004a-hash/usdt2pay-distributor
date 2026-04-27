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
export declare class ExternalPaymentClient {
    private readonly apiUrl;
    private readonly apiKey;
    constructor(config: ConfigService);
    createSession(input: CreateXTraderSessionInput): Promise<{
        sessionId: string;
        paymentUrl: string;
        expiresAt: string;
    }>;
}
