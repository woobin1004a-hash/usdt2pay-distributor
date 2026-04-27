"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mongooseLoggerPlugin = mongooseLoggerPlugin;
const common_1 = require("@nestjs/common");
const log_util_1 = require("../utils/log.util");
const logger = new common_1.Logger('MongoDB');
function mongooseLoggerPlugin(schema) {
    const isDebugEnabled = () => {
        const level = (process.env.LOG_LEVEL || 'info').toLowerCase();
        return level === 'debug' || level === 'verbose' || level === 'silly';
    };
    schema.pre(/^(find|update|delete|count|distinct|estimatedDocumentCount)/, function () {
        if (isDebugEnabled()) {
            this.__startTime = Date.now();
        }
    });
    schema.post(/^(find|update|delete|count|distinct|estimatedDocumentCount)/, function () {
        if (!this.__startTime)
            return;
        const duration = Date.now() - this.__startTime;
        const op = this.op || 'unknown';
        const collection = this.model?.collection?.name ||
            this.mongooseCollection?.name ||
            'unknown';
        const filter = this.getFilter ? (0, log_util_1.sanitizeLogValue)(this.getFilter()) : {};
        const update = this.getUpdate
            ? (0, log_util_1.sanitizeLogValue)(this.getUpdate())
            : undefined;
        const options = this.getOptions ? this.getOptions() : {};
        const parts = [
            `${op} on [${collection}]`,
            `Filter: ${JSON.stringify(filter)}`,
        ];
        if (update)
            parts.push(`Update: ${JSON.stringify(update)}`);
        if (options.sort)
            parts.push(`Sort: ${JSON.stringify(options.sort)}`);
        if (options.limit)
            parts.push(`Limit: ${options.limit}`);
        if (options.skip)
            parts.push(`Skip: ${options.skip}`);
        parts.push(`Duration: ${duration}ms`);
        logger.debug(parts.join(' | '));
    });
    schema.pre('aggregate', function () {
        if (isDebugEnabled()) {
            this.__startTime = Date.now();
        }
    });
    schema.post('aggregate', function () {
        if (!this.__startTime)
            return;
        const duration = Date.now() - this.__startTime;
        const collection = this._model?.collection?.name || 'unknown';
        const pipeline = this.pipeline ? (0, log_util_1.sanitizeLogValue)(this.pipeline()) : [];
        logger.debug(`aggregate on [${collection}] | Pipeline: ${JSON.stringify(pipeline)} | Duration: ${duration}ms`);
    });
    schema.pre('save', function () {
        if (isDebugEnabled()) {
            this.__startTime = Date.now();
            this.__wasNew = this.isNew;
        }
    });
    schema.post('save', function () {
        if (!this.__startTime)
            return;
        const duration = Date.now() - this.__startTime;
        const collection = this.constructor?.collection?.name || 'unknown';
        logger.debug(`${this.__wasNew ? 'insert' : 'save'} on [${collection}] | Doc ID: ${this._id} | Duration: ${duration}ms`);
    });
}
//# sourceMappingURL=mongoose-logger.plugin.js.map