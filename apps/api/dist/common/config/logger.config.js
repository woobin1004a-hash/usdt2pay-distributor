"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loggerConfig = void 0;
const winston = require("winston");
const request_context_service_1 = require("../services/infrastructure/request-context.service");
const log_util_1 = require("../utils/log.util");
const requestContextFormat = winston.format((info) => {
    info.traceId = request_context_service_1.RequestContext.getTraceId();
    info.username = request_context_service_1.RequestContext.getUsername();
    return info;
});
const structuredFormat = winston.format.printf(({ timestamp, level, message, traceId, username, context, trace, ...meta }) => {
    const contextText = context
        ? ` [${typeof context === 'string' ? context : JSON.stringify(context)}]`
        : '';
    const metaText = Object.keys(meta).length > 0 ? ` | meta: ${JSON.stringify(meta)}` : '';
    const traceText = trace ? `\n${(0, log_util_1.stringifyLogValue)(trace)}` : '';
    return `${(0, log_util_1.stringifyLogValue)(timestamp)} ${(0, log_util_1.stringifyLogValue)(level)} - [${(0, log_util_1.stringifyLogValue)(traceId)}] [${(0, log_util_1.stringifyLogValue)(username)}]${contextText} ===> ${(0, log_util_1.stringifyLogValue)(message)}${metaText}${traceText}`;
});
const sharedFormat = winston.format.combine(winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston.format.errors({ stack: true }), requestContextFormat(), structuredFormat);
const logMaxSize = parseInt(process.env.LOG_MAX_SIZE_MB || '10', 10) * 1024 * 1024;
const logMaxFiles = parseInt(process.env.LOG_MAX_FILES || '50', 10);
exports.loggerConfig = {
    level: process.env.LOG_LEVEL || 'info',
    format: sharedFormat,
    defaultMeta: { service: 'partner-wallet-portal-api' },
    transports: [
        new winston.transports.Console({
            format: winston.format.combine(winston.format.colorize(), sharedFormat),
        }),
        new winston.transports.File({
            filename: 'logs/error.log',
            level: 'error',
            maxsize: logMaxSize,
            maxFiles: logMaxFiles,
        }),
        new winston.transports.File({
            filename: 'logs/combined.log',
            maxsize: logMaxSize,
            maxFiles: logMaxFiles,
        }),
    ],
};
//# sourceMappingURL=logger.config.js.map