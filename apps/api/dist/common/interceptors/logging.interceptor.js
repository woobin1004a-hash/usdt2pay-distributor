"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LoggingInterceptor = void 0;
const common_1 = require("@nestjs/common");
const operators_1 = require("rxjs/operators");
const request_context_service_1 = require("../services/infrastructure/request-context.service");
const log_util_1 = require("../utils/log.util");
let LoggingInterceptor = class LoggingInterceptor {
    logger = new common_1.Logger('HTTP');
    intercept(context, next) {
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();
        const { method, originalUrl, url, body, user } = request;
        const requestUrl = originalUrl || url;
        const startTime = Date.now();
        const isSse = this.isSseRequest(request, requestUrl);
        if (user?.username) {
            request_context_service_1.RequestContext.setUsername(user.username);
        }
        this.logger.log(`>>> REQUEST ${method} ${requestUrl} | Body: ${(0, log_util_1.truncateLogValue)(body)}`);
        if (isSse) {
            return next.handle().pipe((0, operators_1.tap)({
                error: (error) => {
                    const duration = Date.now() - startTime;
                    this.logger.error(`<<< SSE ERROR ${method} ${requestUrl} | Status: ${error.status || 500} | Duration: ${duration}ms | Error: ${error.message}`);
                },
            }), (0, operators_1.finalize)(() => {
                const duration = Date.now() - startTime;
                this.logger.log(`<<< SSE CLOSED ${method} ${requestUrl} | Status: ${response.statusCode} | Duration: ${duration}ms`);
            }));
        }
        return next.handle().pipe((0, operators_1.tap)({
            next: (responseBody) => {
                const duration = Date.now() - startTime;
                this.logger.log(`<<< RESPONSE ${method} ${requestUrl} | Status: ${response.statusCode} | Duration: ${duration}ms | Body: ${(0, log_util_1.truncateLogValue)(responseBody)}`);
            },
            error: (error) => {
                const duration = Date.now() - startTime;
                this.logger.error(`<<< RESPONSE ${method} ${requestUrl} | Status: ${error.status || 500} | Duration: ${duration}ms | Error: ${error.message}`);
            },
        }));
    }
    isSseRequest(request, url) {
        const accept = request.headers.accept || '';
        return accept.includes('text/event-stream') || url.endsWith('/sessions/events');
    }
};
exports.LoggingInterceptor = LoggingInterceptor;
exports.LoggingInterceptor = LoggingInterceptor = __decorate([
    (0, common_1.Injectable)()
], LoggingInterceptor);
//# sourceMappingURL=logging.interceptor.js.map