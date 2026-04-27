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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhooksService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const crypto_1 = require("crypto");
const mongoose_2 = require("mongoose");
const webhook_event_schema_1 = require("../database/schemas/webhook-event.schema");
const sessions_service_1 = require("../sessions/sessions.service");
let WebhooksService = class WebhooksService {
    webhookEventModel;
    sessionsService;
    apiKey;
    constructor(config, webhookEventModel, sessionsService) {
        this.webhookEventModel = webhookEventModel;
        this.sessionsService = sessionsService;
        this.apiKey = config.get('XTRADER_API_KEY') || '';
    }
    async handle(input) {
        const signatureValid = this.verify(input.rawBody, input.signature);
        if (!signatureValid) {
            throw new common_1.UnauthorizedException('Invalid webhook signature');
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
    verify(rawBody, signature) {
        if (!rawBody || !signature || !this.apiKey)
            return false;
        const hashedKey = (0, crypto_1.createHash)('sha256').update(this.apiKey).digest('hex');
        const expected = (0, crypto_1.createHmac)('sha256', hashedKey).update(rawBody).digest('hex');
        try {
            return (0, crypto_1.timingSafeEqual)(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
        }
        catch {
            return false;
        }
    }
};
exports.WebhooksService = WebhooksService;
exports.WebhooksService = WebhooksService = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, mongoose_1.InjectModel)(webhook_event_schema_1.WebhookEvent.name)),
    __metadata("design:paramtypes", [config_1.ConfigService,
        mongoose_2.Model,
        sessions_service_1.SessionsService])
], WebhooksService);
//# sourceMappingURL=webhooks.service.js.map