"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExternalPaymentClient = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
let ExternalPaymentClient = class ExternalPaymentClient {
    apiUrl;
    apiKey;
    constructor(config) {
        this.apiUrl = (config.get('XTRADER_API_URL') || '').replace(/\/$/, '');
        this.apiKey = config.get('XTRADER_API_KEY') || '';
    }
    async createSession(input) {
        const response = await fetch(`${this.apiUrl}/api/external-payment/sessions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': this.apiKey,
            },
            body: JSON.stringify(input),
        });
        const text = await response.text();
        let data;
        try {
            data = JSON.parse(text);
        }
        catch {
            throw new common_1.BadGatewayException('X-Trader returned a non-JSON response');
        }
        if (!response.ok) {
            throw new common_1.BadGatewayException(data?.message || 'X-Trader session failed');
        }
        return data;
    }
};
exports.ExternalPaymentClient = ExternalPaymentClient;
exports.ExternalPaymentClient = ExternalPaymentClient = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], ExternalPaymentClient);
//# sourceMappingURL=external-payment.client.js.map