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
exports.SettlementRecordSchema = exports.SettlementRecord = exports.SettlementStatus = void 0;
const mongoose_1 = require("@nestjs/mongoose");
var SettlementStatus;
(function (SettlementStatus) {
    SettlementStatus["DETECTED"] = "detected";
    SettlementStatus["FORWARDING"] = "forwarding";
    SettlementStatus["FORWARDED"] = "forwarded";
    SettlementStatus["FAILED"] = "failed";
    SettlementStatus["MANUAL_REQUIRED"] = "manual_required";
})(SettlementStatus || (exports.SettlementStatus = SettlementStatus = {}));
let SettlementRecord = class SettlementRecord {
    siteCode;
    orderRef;
    walletAssignmentId;
    xtraderSessionId;
    walletAddress;
    walletIndex;
    partnerSettlementWalletAddress;
    incomingTxHash;
    incomingLogIndex;
    detectedBlockNumber;
    confirmations;
    tokenAmountRaw;
    tokenAmountFormatted;
    tokenSymbol;
    tokenDecimals;
    status;
    sweepTxHash;
    gasTopUpTxHash;
    gasTopUpAmountWei;
    gasTopUpAt;
    gasTopUpCount;
    gasTopUpFailureReason;
    forwardedAt;
    retryCount;
    failureReason;
    lastAttemptedAt;
};
exports.SettlementRecord = SettlementRecord;
__decorate([
    (0, mongoose_1.Prop)({ required: true, uppercase: true, trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "siteCode", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "orderRef", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "walletAssignmentId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "xtraderSessionId", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "walletAddress", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], SettlementRecord.prototype, "walletIndex", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "partnerSettlementWalletAddress", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "incomingTxHash", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], SettlementRecord.prototype, "incomingLogIndex", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], SettlementRecord.prototype, "detectedBlockNumber", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", Number)
], SettlementRecord.prototype, "confirmations", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "tokenAmountRaw", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "tokenAmountFormatted", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'USDT' }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "tokenSymbol", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 18 }),
    __metadata("design:type", Number)
], SettlementRecord.prototype, "tokenDecimals", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: SettlementStatus, default: SettlementStatus.DETECTED }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "status", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "sweepTxHash", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "gasTopUpTxHash", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "gasTopUpAmountWei", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], SettlementRecord.prototype, "gasTopUpAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], SettlementRecord.prototype, "gasTopUpCount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "gasTopUpFailureReason", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], SettlementRecord.prototype, "forwardedAt", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: 0 }),
    __metadata("design:type", Number)
], SettlementRecord.prototype, "retryCount", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], SettlementRecord.prototype, "failureReason", void 0);
__decorate([
    (0, mongoose_1.Prop)(),
    __metadata("design:type", Date)
], SettlementRecord.prototype, "lastAttemptedAt", void 0);
exports.SettlementRecord = SettlementRecord = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true })
], SettlementRecord);
exports.SettlementRecordSchema = mongoose_1.SchemaFactory.createForClass(SettlementRecord);
exports.SettlementRecordSchema.index({ incomingTxHash: 1, incomingLogIndex: 1 }, { unique: true });
exports.SettlementRecordSchema.index({ siteCode: 1, status: 1, createdAt: -1 });
exports.SettlementRecordSchema.index({ walletAssignmentId: 1, createdAt: -1 });
//# sourceMappingURL=settlement-record.schema.js.map