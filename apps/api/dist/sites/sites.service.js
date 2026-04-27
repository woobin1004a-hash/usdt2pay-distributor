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
exports.SitesService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mongoose_1 = require("@nestjs/mongoose");
const ethers_1 = require("ethers");
const mongoose_2 = require("mongoose");
const auth_service_1 = require("../auth/auth.service");
const networks_1 = require("../common/networks");
const site_schema_1 = require("../database/schemas/site.schema");
let SitesService = class SitesService {
    siteModel;
    authService;
    config;
    constructor(siteModel, authService, config) {
        this.siteModel = siteModel;
        this.authService = authService;
        this.config = config;
    }
    async list() {
        const sites = await this.siteModel
            .find()
            .select('-passwordHash')
            .sort({ createdAt: -1 })
            .lean();
        return sites.map((site) => this.withPaymentLink(site));
    }
    async count() {
        return this.siteModel.countDocuments();
    }
    async findActiveByCode(code) {
        const site = await this.siteModel.findOne({
            code: code.toUpperCase(),
            isActive: true,
        });
        if (!site)
            throw new common_1.NotFoundException('Active site not found');
        return site;
    }
    async create(dto) {
        const passwordHash = await this.authService.hashPassword(dto.password);
        try {
            const site = await this.siteModel.create({
                code: dto.code.toUpperCase(),
                name: dto.name,
                username: dto.username,
                passwordHash,
                subdomain: dto.subdomain?.toLowerCase(),
                defaultNetwork: dto.defaultNetwork || 'BSC',
            });
            const result = site.toObject();
            delete result.passwordHash;
            return this.withPaymentLink(result);
        }
        catch (error) {
            if (error?.code === 11000) {
                throw new common_1.ConflictException('Site code, username, or subdomain exists');
            }
            throw error;
        }
    }
    async update(code, dto) {
        const update = { ...dto };
        if (dto.password) {
            update.passwordHash = await this.authService.hashPassword(dto.password);
            delete update.password;
        }
        const site = await this.siteModel
            .findOneAndUpdate({ code: code.toUpperCase() }, update, { new: true })
            .select('-passwordHash');
        if (!site)
            throw new common_1.NotFoundException('Site not found');
        return this.withPaymentLink(site.toObject());
    }
    async findByCodeForPublic(code) {
        const site = await this.findActiveByCode(code);
        return this.withPaymentLink({
            code: site.code,
            name: site.name,
            defaultNetwork: site.defaultNetwork || 'BSC',
            isActive: site.isActive,
        });
    }
    async getOwnSite(siteCode) {
        const site = await this.siteModel
            .findOne({ code: siteCode.toUpperCase() })
            .select('-passwordHash')
            .lean();
        if (!site)
            throw new common_1.NotFoundException('Site not found');
        return this.withPaymentLink(site);
    }
    async updateOwnWallets(siteCode, dto) {
        this.validateSettlementWallets(dto);
        const update = {};
        if (Object.prototype.hasOwnProperty.call(dto, 'tronWalletAddress')) {
            update.tronWalletAddress = dto.tronWalletAddress?.trim() || undefined;
        }
        if (Object.prototype.hasOwnProperty.call(dto, 'evmSettlementWalletAddress')) {
            update.evmSettlementWalletAddress =
                dto.evmSettlementWalletAddress?.trim() || undefined;
        }
        const site = await this.siteModel
            .findOneAndUpdate({ code: siteCode.toUpperCase() }, update, { new: true })
            .select('-passwordHash')
            .lean();
        if (!site)
            throw new common_1.NotFoundException('Site not found');
        return this.withPaymentLink(site);
    }
    validateSettlementWallets(dto) {
        const evmAddress = dto.evmSettlementWalletAddress?.trim();
        if (evmAddress && !ethers_1.ethers.isAddress(evmAddress)) {
            throw new common_1.BadRequestException('Invalid EVM settlement wallet address');
        }
        const tronAddress = dto.tronWalletAddress?.trim();
        if (tronAddress && !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(tronAddress)) {
            throw new common_1.BadRequestException('Invalid TRON wallet address');
        }
    }
    withPaymentLink(site) {
        const visibleSite = { ...site };
        delete visibleSite.tronWalletAddress;
        if (!networks_1.VISIBLE_NETWORKS.includes(String(site['defaultNetwork']))) {
            visibleSite.defaultNetwork = networks_1.DEFAULT_NETWORK;
        }
        return {
            ...visibleSite,
            paymentLink: `${this.publicPortalUrl()}/pay/${String(site.code)}`,
        };
    }
    publicPortalUrl() {
        return (this.config.get('PUBLIC_PORTAL_URL') ||
            this.config.get('WEB_APP_URL') ||
            'http://localhost:4011').replace(/\/$/, '');
    }
};
exports.SitesService = SitesService;
exports.SitesService = SitesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(site_schema_1.Site.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        auth_service_1.AuthService,
        config_1.ConfigService])
], SitesService);
//# sourceMappingURL=sites.service.js.map