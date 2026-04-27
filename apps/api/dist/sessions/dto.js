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
exports.SessionListQueryDto = exports.CreatePublicPaySessionDto = exports.CreatePortalSessionDto = void 0;
const class_validator_1 = require("class-validator");
const networks_1 = require("../common/networks");
const pagination_1 = require("../common/pagination");
const payment_session_schema_1 = require("../database/schemas/payment-session.schema");
class CreatePortalSessionDto {
    siteCode;
    orderRef;
    amount;
    fiatAmount;
    fiatCurrency;
    partnerShopperIdentifier;
    preferredNetwork;
    buyerName;
    redirectUrl;
    shopperEmail;
}
exports.CreatePortalSessionDto = CreatePortalSessionDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], CreatePortalSessionDto.prototype, "siteCode", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], CreatePortalSessionDto.prototype, "orderRef", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.000001),
    __metadata("design:type", Number)
], CreatePortalSessionDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreatePortalSessionDto.prototype, "fiatAmount", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(8),
    __metadata("design:type", String)
], CreatePortalSessionDto.prototype, "fiatCurrency", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreatePortalSessionDto.prototype, "partnerShopperIdentifier", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsIn)(networks_1.SUPPORTED_NETWORKS),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], CreatePortalSessionDto.prototype, "preferredNetwork", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreatePortalSessionDto.prototype, "buyerName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUrl)(),
    __metadata("design:type", String)
], CreatePortalSessionDto.prototype, "redirectUrl", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], CreatePortalSessionDto.prototype, "shopperEmail", void 0);
class CreatePublicPaySessionDto {
    orderRef;
    amount;
    fiatAmount;
    fiatCurrency;
    buyerName;
    partnerShopperIdentifier;
    preferredNetwork;
    shopperEmail;
}
exports.CreatePublicPaySessionDto = CreatePublicPaySessionDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], CreatePublicPaySessionDto.prototype, "orderRef", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.000001),
    __metadata("design:type", Number)
], CreatePublicPaySessionDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreatePublicPaySessionDto.prototype, "fiatAmount", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(8),
    __metadata("design:type", String)
], CreatePublicPaySessionDto.prototype, "fiatCurrency", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreatePublicPaySessionDto.prototype, "buyerName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreatePublicPaySessionDto.prototype, "partnerShopperIdentifier", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsIn)(networks_1.SUPPORTED_NETWORKS),
    (0, class_validator_1.MaxLength)(20),
    __metadata("design:type", String)
], CreatePublicPaySessionDto.prototype, "preferredNetwork", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], CreatePublicPaySessionDto.prototype, "shopperEmail", void 0);
class SessionListQueryDto extends pagination_1.PaginationQueryDto {
    siteCode;
    status;
    dateFrom;
    dateTo;
}
exports.SessionListQueryDto = SessionListQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], SessionListQueryDto.prototype, "siteCode", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(payment_session_schema_1.LocalSessionStatus),
    __metadata("design:type", String)
], SessionListQueryDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], SessionListQueryDto.prototype, "dateFrom", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], SessionListQueryDto.prototype, "dateTo", void 0);
//# sourceMappingURL=dto.js.map