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
exports.WalletAssignmentSchema = exports.WalletAssignment = void 0;
const mongoose_1 = require("@nestjs/mongoose");
let WalletAssignment = class WalletAssignment {
    siteCode;
    orderRef;
    partnerShopperIdentifier;
    walletIndex;
    walletAddress;
    network;
};
exports.WalletAssignment = WalletAssignment;
__decorate([
    (0, mongoose_1.Prop)({ required: true, uppercase: true, trim: true }),
    __metadata("design:type", String)
], WalletAssignment.prototype, "siteCode", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], WalletAssignment.prototype, "orderRef", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], WalletAssignment.prototype, "partnerShopperIdentifier", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, unique: true }),
    __metadata("design:type", Number)
], WalletAssignment.prototype, "walletIndex", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true, unique: true }),
    __metadata("design:type", String)
], WalletAssignment.prototype, "walletAddress", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, default: 'BSC' }),
    __metadata("design:type", String)
], WalletAssignment.prototype, "network", void 0);
exports.WalletAssignment = WalletAssignment = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true })
], WalletAssignment);
exports.WalletAssignmentSchema = mongoose_1.SchemaFactory.createForClass(WalletAssignment);
exports.WalletAssignmentSchema.index({ siteCode: 1, orderRef: 1 }, { unique: true });
exports.WalletAssignmentSchema.index({ createdAt: -1 });
exports.WalletAssignmentSchema.index({ siteCode: 1, createdAt: -1 });
//# sourceMappingURL=wallet-assignment.schema.js.map