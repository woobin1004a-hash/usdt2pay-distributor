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
exports.SiteAccountController = void 0;
const common_1 = require("@nestjs/common");
const passport_1 = require("@nestjs/passport");
const current_user_decorator_1 = require("../common/current-user.decorator");
const roles_decorator_1 = require("../common/roles.decorator");
const roles_1 = require("../common/roles");
const roles_guard_1 = require("../common/roles.guard");
const dto_1 = require("./dto");
const sites_service_1 = require("./sites.service");
let SiteAccountController = class SiteAccountController {
    sitesService;
    constructor(sitesService) {
        this.sitesService = sitesService;
    }
    me(user) {
        return this.sitesService.getOwnSite(user.siteCode);
    }
    updateWallets(user, dto) {
        return this.sitesService.updateOwnWallets(user.siteCode, dto);
    }
};
exports.SiteAccountController = SiteAccountController;
__decorate([
    (0, common_1.Get)('me'),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.SITE),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SiteAccountController.prototype, "me", null);
__decorate([
    (0, common_1.Patch)('me/wallets'),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.SITE),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, dto_1.UpdateOwnWalletsDto]),
    __metadata("design:returntype", void 0)
], SiteAccountController.prototype, "updateWallets", null);
exports.SiteAccountController = SiteAccountController = __decorate([
    (0, common_1.Controller)('api/site'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt'), roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [sites_service_1.SitesService])
], SiteAccountController);
//# sourceMappingURL=site-account.controller.js.map