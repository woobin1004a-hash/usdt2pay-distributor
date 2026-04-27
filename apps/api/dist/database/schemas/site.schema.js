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
exports.SiteSchema = exports.Site = void 0;
const mongoose_1 = require("@nestjs/mongoose");
const networks_1 = require("../../common/networks");
let Site = class Site {
    code;
    name;
    username;
    passwordHash;
    subdomain;
    tronWalletAddress;
    evmSettlementWalletAddress;
    defaultNetwork;
    isActive;
};
exports.Site = Site;
__decorate([
    (0, mongoose_1.Prop)({ required: true, unique: true, uppercase: true, trim: true }),
    __metadata("design:type", String)
], Site.prototype, "code", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, trim: true }),
    __metadata("design:type", String)
], Site.prototype, "name", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true, unique: true, trim: true }),
    __metadata("design:type", String)
], Site.prototype, "username", void 0);
__decorate([
    (0, mongoose_1.Prop)({ required: true }),
    __metadata("design:type", String)
], Site.prototype, "passwordHash", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true, lowercase: true, sparse: true, unique: true }),
    __metadata("design:type", String)
], Site.prototype, "subdomain", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], Site.prototype, "tronWalletAddress", void 0);
__decorate([
    (0, mongoose_1.Prop)({ trim: true }),
    __metadata("design:type", String)
], Site.prototype, "evmSettlementWalletAddress", void 0);
__decorate([
    (0, mongoose_1.Prop)({ enum: networks_1.SUPPORTED_NETWORKS, default: networks_1.DEFAULT_NETWORK }),
    __metadata("design:type", String)
], Site.prototype, "defaultNetwork", void 0);
__decorate([
    (0, mongoose_1.Prop)({ default: true }),
    __metadata("design:type", Boolean)
], Site.prototype, "isActive", void 0);
exports.Site = Site = __decorate([
    (0, mongoose_1.Schema)({ timestamps: true })
], Site);
exports.SiteSchema = mongoose_1.SchemaFactory.createForClass(Site);
exports.SiteSchema.index({ code: 1, isActive: 1 });
//# sourceMappingURL=site.schema.js.map