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
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const bcrypt = require("bcryptjs");
const admin_user_schema_1 = require("../database/schemas/admin-user.schema");
const site_schema_1 = require("../database/schemas/site.schema");
const roles_1 = require("../common/roles");
let AuthService = class AuthService {
    adminModel;
    siteModel;
    jwtService;
    config;
    constructor(adminModel, siteModel, jwtService, config) {
        this.adminModel = adminModel;
        this.siteModel = siteModel;
        this.jwtService = jwtService;
        this.config = config;
    }
    async onApplicationBootstrap() {
        const username = this.config.get('INITIAL_ADMIN_USERNAME');
        const password = this.config.get('INITIAL_ADMIN_PASSWORD');
        if (username && password) {
            const existing = await this.adminModel.exists({ username });
            if (!existing)
                await this.createInitialAdmin(username, password);
        }
    }
    async hashPassword(password) {
        return bcrypt.hash(password, 12);
    }
    async createInitialAdmin(username, password) {
        if (password.length < 12) {
            throw new common_1.BadRequestException('Initial admin password must be 12+ chars');
        }
        const passwordHash = await this.hashPassword(password);
        return this.adminModel.findOneAndUpdate({ username }, { username, passwordHash, role: roles_1.UserRole.ADMIN }, { upsert: true, new: true });
    }
    async loginAdmin(dto) {
        const user = await this.adminModel.findOne({ username: dto.username });
        if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        return this.issueToken({
            sub: String(user._id),
            username: user.username,
            role: user.role,
        });
    }
    async loginSite(dto) {
        const site = await this.siteModel.findOne({
            username: dto.username,
            isActive: true,
        });
        if (!site || !(await bcrypt.compare(dto.password, site.passwordHash))) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        return this.issueToken({
            sub: String(site._id),
            username: site.username,
            role: roles_1.UserRole.SITE,
            siteCode: site.code,
        });
    }
    async verifyCurrentPassword(input) {
        if (!input.password) {
            throw new common_1.UnauthorizedException('Password confirmation is required');
        }
        if (input.role === roles_1.UserRole.ADMIN) {
            const user = await this.adminModel.findById(input.userId);
            if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
                throw new common_1.UnauthorizedException('Invalid password confirmation');
            }
            return;
        }
        if (input.role === roles_1.UserRole.SITE) {
            const site = await this.siteModel.findOne({
                _id: input.userId,
                code: input.siteCode,
                isActive: true,
            });
            if (!site || !(await bcrypt.compare(input.password, site.passwordHash))) {
                throw new common_1.UnauthorizedException('Invalid password confirmation');
            }
            return;
        }
        throw new common_1.UnauthorizedException('Invalid role');
    }
    issueToken(payload) {
        return {
            accessToken: this.jwtService.sign(payload),
            user: payload,
        };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(admin_user_schema_1.AdminUser.name)),
    __param(1, (0, mongoose_1.InjectModel)(site_schema_1.Site.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map