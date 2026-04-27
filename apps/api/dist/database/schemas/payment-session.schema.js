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
exports.PaymentSessionSchema = exports.PaymentSession = exports.LocalSessionStatus = void 0;
const mongoose_1 = require("@nestjs/mongoose");
var LocalSessionStatus;
(function (LocalSessionStatus) {
    LocalSessionStatus["PENDING"] = "pending";
    LocalSessionStatus["MATCHED"] = "matched";
    LocalSessionStatus["IN_PROGRESS"] = "in_progress";
    LocalSessionStatus["CONFIRMED"] = "confirmed";
    LocalSessionStatus["COMPLETED"] = "completed";
    LocalSessionStatus["EXPIRED"] = "expired";
    LocalSessionStatus["CANCELLED"] = "cancelled";
    LocalSessionStatus["FAILED"] = "failed";
})(LocalSessionStatus || (exports.LocalSessionStatus = LocalSessionStatus = {}));
let PaymentSession = class PaymentSession {
    xtraderSessionId;
    siteCode;
    orderRef;
    amount;
    fiatAmount;
    fiatCurrency;
    partnerShopperIdentifier;
    buyerName;
    xtraderShopperIdentifier;
    destinationWalletAddress;
    preferredNetwork;
    paymentUrl;
    expiresAt;
    publicStatusToken;
    status;
    transactionHash;
    completedAt;
    sweepTransactionHash;
};
exports.PaymentSession = PaymentSession;
__decorate([
    (0, mongoose_1.Prop)({ required: true, unique: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "xtraderSessionId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, uppercase: true, trim: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "siteCode", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "orderRef", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], PaymentSession.prototype, "amount", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Number)
], PaymentSession.prototype, "fiatAmount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 'KRW' }),
    __metadata("design:type", String)
], PaymentSession.prototype, "fiatCurrency", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "partnerShopperIdentifier", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "buyerName", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "xtraderShopperIdentifier", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "destinationWalletAddress", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'BSC' }),
    __metadata("design:type", String)
], PaymentSession.prototype, "preferredNetwork", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "paymentUrl", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Date)
], PaymentSession.prototype, "expiresAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, unique: true, sparse: true }),
    __metadata("design:type", String)
], PaymentSession.prototype, "publicStatusToken", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: LocalSessionStatus, default: LocalSessionStatus.PENDING }),
    __metadata("design:type", String)
], PaymentSession.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], PaymentSession.prototype, "transactionHash", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], PaymentSession.prototype, "completedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", String)
], PaymentSession.prototype, "sweepTransactionHash", void 0);
exports.PaymentSession = PaymentSession = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true })
], PaymentSession);
exports.PaymentSessionSchema = mongoose_1.SchemaFactory.createForClass(PaymentSession);
exports.PaymentSessionSchema.index({ siteCode: 1, orderRef: 1 }, { unique: true });
exports.PaymentSessionSchema.index({ siteCode: 1, status: 1 });
exports.PaymentSessionSchema.index({ createdAt: -1 });
exports.PaymentSessionSchema.index({ siteCode: 1, createdAt: -1 });
exports.PaymentSessionSchema.index({ siteCode: 1, status: 1, createdAt: -1 });
//# sourceMappingURL=payment-session.schema.js.map