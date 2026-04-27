"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const payment_session_schema_1 = require("../database/schemas/payment-session.schema");
const sites_module_1 = require("../sites/sites.module");
const wallet_module_1 = require("../wallet/wallet.module");
const external_payment_module_1 = require("../external-payment/external-payment.module");
const sessions_controller_1 = require("./sessions.controller");
const session_events_service_1 = require("./session-events.service");
const sessions_service_1 = require("./sessions.service");
let SessionsModule = class SessionsModule {
};
exports.SessionsModule = SessionsModule;
exports.SessionsModule = SessionsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            sites_module_1.SitesModule,
            wallet_module_1.WalletModule,
            external_payment_module_1.ExternalPaymentModule,
            mongoose_1.MongooseModule.forFeature([
                { name: payment_session_schema_1.PaymentSession.name, schema: payment_session_schema_1.PaymentSessionSchema },
            ]),
        ],
        controllers: [sessions_controller_1.SessionsController],
        providers: [sessions_service_1.SessionsService, session_events_service_1.SessionEventsService],
        exports: [sessions_service_1.SessionsService, session_events_service_1.SessionEventsService],
    })
], SessionsModule);
//# sourceMappingURL=sessions.module.js.map