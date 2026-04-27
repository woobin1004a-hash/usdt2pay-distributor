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
exports.SessionsController = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
const passport_1 = require("@nestjs/passport");
const roles_decorator_1 = require("../common/roles.decorator");
const roles_1 = require("../common/roles");
const roles_guard_1 = require("../common/roles.guard");
const current_user_decorator_1 = require("../common/current-user.decorator");
const dto_1 = require("./dto");
const sessions_service_1 = require("./sessions.service");
const sites_service_1 = require("../sites/sites.service");
const session_events_service_1 = require("./session-events.service");
let SessionsController = class SessionsController {
    sessionsService;
    sitesService;
    sessionEvents;
    constructor(sessionsService, sitesService, sessionEvents) {
        this.sessionsService = sessionsService;
        this.sitesService = sitesService;
        this.sessionEvents = sessionEvents;
    }
    create(dto) {
        return this.sessionsService.create(dto);
    }
    list(user, query) {
        return this.sessionsService.list({
            ...query,
            siteCode: user.role === roles_1.UserRole.SITE ? user.siteCode : query.siteCode,
        });
    }
    summary(user, siteCode) {
        return this.sessionsService.summary({
            siteCode: user.role === roles_1.UserRole.SITE ? user.siteCode : siteCode,
        });
    }
    events(user) {
        return this.sessionEvents.stream({
            siteCode: user.role === roles_1.UserRole.SITE ? user.siteCode : undefined,
        });
    }
    payBootstrap(siteCode) {
        return this.sitesService.findByCodeForPublic(siteCode);
    }
    createPublicPaySession(siteCode, dto) {
        return this.sessionsService.createFromPublicPay(siteCode, dto);
    }
    publicStatus(statusToken) {
        return this.sessionsService.getPublicStatus(statusToken);
    }
};
exports.SessionsController = SessionsController;
__decorate([
    (0, common_1.Post)('external-payment/sessions'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dto_1.CreatePortalSessionDto]),
    __metadata("design:returntype", void 0)
], SessionsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)('sessions'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt'), roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.ADMIN, roles_1.UserRole.SITE),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, dto_1.SessionListQueryDto]),
    __metadata("design:returntype", void 0)
], SessionsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('dashboard/summary'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt'), roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.ADMIN, roles_1.UserRole.SITE),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('siteCode')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SessionsController.prototype, "summary", null);
__decorate([
    (0, common_1.Sse)('sessions/events'),
    (0, common_1.UseGuards)((0, passport_1.AuthGuard)('jwt'), roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(roles_1.UserRole.ADMIN, roles_1.UserRole.SITE),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", rxjs_1.Observable)
], SessionsController.prototype, "events", null);
__decorate([
    (0, common_1.Get)('pay/:siteCode/bootstrap'),
    __param(0, (0, common_1.Param)('siteCode')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SessionsController.prototype, "payBootstrap", null);
__decorate([
    (0, common_1.Post)('pay/:siteCode/sessions'),
    __param(0, (0, common_1.Param)('siteCode')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dto_1.CreatePublicPaySessionDto]),
    __metadata("design:returntype", void 0)
], SessionsController.prototype, "createPublicPaySession", null);
__decorate([
    (0, common_1.Get)('pay/sessions/:statusToken/status'),
    __param(0, (0, common_1.Param)('statusToken')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], SessionsController.prototype, "publicStatus", null);
exports.SessionsController = SessionsController = __decorate([
    (0, common_1.Controller)('api'),
    __metadata("design:paramtypes", [sessions_service_1.SessionsService,
        sites_service_1.SitesService,
        session_events_service_1.SessionEventsService])
], SessionsController);
//# sourceMappingURL=sessions.controller.js.map