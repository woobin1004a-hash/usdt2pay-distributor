"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stringifyLogValue = stringifyLogValue;
exports.sanitizeLogValue = sanitizeLogValue;
exports.truncateLogValue = truncateLogValue;
const security_constants_1 = require("../constants/security.constants");
function stringifyLogValue(value) {
    if (value instanceof Error) {
        return value.stack || value.message;
    }
    if (typeof value === 'string')
        return value;
    try {
        return JSON.stringify(value);
    }
    catch {
        return String(value);
    }
}
function sanitizeLogValue(value, seen = new WeakSet()) {
    if (Buffer.isBuffer(value))
        return `[Buffer ${value.length} bytes]`;
    if (!value || typeof value !== 'object')
        return value;
    if (seen.has(value))
        return '[Circular]';
    seen.add(value);
    const valueWithJson = value;
    const plain = typeof valueWithJson.toJSON === 'function' ? valueWithJson.toJSON() : value;
    if (Array.isArray(plain)) {
        return plain.map((item) => sanitizeLogValue(item, seen));
    }
    if (!plain || typeof plain !== 'object')
        return plain;
    const sanitized = {
        ...plain,
    };
    for (const [key, fieldValue] of Object.entries(sanitized)) {
        if (security_constants_1.SECURITY.SENSITIVE_BODY_FIELDS.includes(key)) {
            sanitized[key] = '[REDACTED]';
        }
        else if (typeof fieldValue === 'object' && fieldValue !== null) {
            sanitized[key] = sanitizeLogValue(fieldValue, seen);
        }
    }
    return sanitized;
}
function truncateLogValue(value) {
    if (value === undefined || value === null)
        return 'null';
    const sanitized = sanitizeLogValue(value);
    try {
        const result = JSON.stringify(sanitized);
        if (result.length > security_constants_1.SECURITY.LOG_MAX_BODY_LENGTH) {
            return `${result.substring(0, security_constants_1.SECURITY.LOG_MAX_BODY_LENGTH)}...[TRUNCATED]`;
        }
        return result;
    }
    catch {
        return '[Unserializable]';
    }
}
//# sourceMappingURL=log.util.js.map