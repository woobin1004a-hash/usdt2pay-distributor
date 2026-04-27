"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestContext = void 0;
const async_hooks_1 = require("async_hooks");
class RequestContext {
    static storage = new async_hooks_1.AsyncLocalStorage();
    static run(data, callback) {
        this.storage.run(data, callback);
    }
    static getTraceId() {
        return this.storage.getStore()?.traceId ?? 'NO_TRACE';
    }
    static getUsername() {
        return this.storage.getStore()?.username ?? '-';
    }
    static setUsername(username) {
        const store = this.storage.getStore();
        if (store) {
            store.username = username;
        }
    }
}
exports.RequestContext = RequestContext;
//# sourceMappingURL=request-context.service.js.map