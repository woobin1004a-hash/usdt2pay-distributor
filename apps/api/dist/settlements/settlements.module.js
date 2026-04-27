"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettlementsModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const counter_schema_1 = require("../database/schemas/counter.schema");
const payment_session_schema_1 = require("../database/schemas/payment-session.schema");
const settlement_record_schema_1 = require("../database/schemas/settlement-record.schema");
const site_schema_1 = require("../database/schemas/site.schema");
const wallet_assignment_schema_1 = require("../database/schemas/wallet-assignment.schema");
const sessions_module_1 = require("../sessions/sessions.module");
const settlements_controller_1 = require("./settlements.controller");
const settlements_service_1 = require("./settlements.service");
let SettlementsModule = class SettlementsModule {
};
exports.SettlementsModule = SettlementsModule;
exports.SettlementsModule = SettlementsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule,
            sessions_module_1.SessionsModule,
            mongoose_1.MongooseModule.forFeature([
                { name: counter_schema_1.Counter.name, schema: counter_schema_1.CounterSchema },
                { name: payment_session_schema_1.PaymentSession.name, schema: payment_session_schema_1.PaymentSessionSchema },
                { name: settlement_record_schema_1.SettlementRecord.name, schema: settlement_record_schema_1.SettlementRecordSchema },
                { name: site_schema_1.Site.name, schema: site_schema_1.SiteSchema },
                { name: wallet_assignment_schema_1.WalletAssignment.name, schema: wallet_assignment_schema_1.WalletAssignmentSchema },
            ]),
        ],
        controllers: [settlements_controller_1.SettlementsController],
        providers: [settlements_service_1.SettlementsService],
    })
], SettlementsModule);
//# sourceMappingURL=settlements.module.js.map