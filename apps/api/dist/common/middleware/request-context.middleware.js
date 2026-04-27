"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestContextMiddleware = requestContextMiddleware;
const crypto_1 = require("crypto");
const request_context_service_1 = require("../services/infrastructure/request-context.service");
function requestContextMiddleware(req, res, next) {
    const traceId = req.headers['x-request-id'] ||
        (0, crypto_1.randomBytes)(8).toString('hex');
    res.setHeader('X-Request-ID', traceId);
    request_context_service_1.RequestContext.run({ traceId, username: '-' }, () => {
        next();
    });
}
//# sourceMappingURL=request-context.middleware.js.map