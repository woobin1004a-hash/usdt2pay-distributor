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
exports.WalletController = void 0;
const common_1 = require("@nestjs/common");
const passport_1 = require("@nestjs/passport");
const roles_decorator_1 = require("../common/roles.decorator");
const roles_1 = require("../common/roles");
const roles_guard_1 = require("../common/roles.guard");
const wallet_service_1 = require("./wallet.service");
const current_user_decorator_1 = require("../common/current-user.decorator");
const dto_1 = require("./dto");
let WalletController = class WalletController {
    walletService;
    constructor(walletService) {
        this.walletService = walletService;
    }
    list(user, query) {
        return this.walletService.listAssignments({
            ...query,
            siteCode: user.role === roles_1.UserRole.SITE ? user.siteCode : query.siteCode,
        });
    }
    balance(user, id) {
        const scopedSiteCode = user.role === roles_1.UserRole.SITE ? user.siteCode : undefined;
        return this.walletService.getAssignmentBalance(id, scopedSiteCode);
    }
    exportPrivateKey(user, id, confirmation, password, walletAddress) {
        const scopedSiteCode = user.role === roles_1.UserRole.SITE ? user.siteCode : undefined;
        return this.walletService.exportPrivateKey({
            id,
            user,
            siteCode: scopedSiteCode,
            confirmation,
            password,
            walletAddress,
        });
    }
};
exports.WalletController = WalletController;
__decorate([
    (0, common_1.Get)('assignments'),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.ADMIN, roles_1.UserRole.SITE),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, dto_1.AssignmentListQueryDto]),
    __metadata("design:returntype", void 0)
], WalletController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('assignments/:id/balance'),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.ADMIN, roles_1.UserRole.SITE),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], WalletController.prototype, "balance", null);
__decorate([
    (0, common_1.Post)('assignments/:id/private-key'),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.ADMIN, roles_1.UserRole.SITE),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)('confirmation')),
    __param(3, (0, common_1.Body)('password')),
    __param(4, (0, common_1.Body)('walletAddress')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String]),
    __metadata("design:returntype", void 0)
], WalletController.prototype, "exportPrivateKey", null);
exports.WalletController = WalletController = __decorate([
    (0, common_1.Controller)('api/wallet'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt'), roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [wallet_service_1.WalletService])
], WalletController);
//# sourceMappingURL=wallet.controller.js.map