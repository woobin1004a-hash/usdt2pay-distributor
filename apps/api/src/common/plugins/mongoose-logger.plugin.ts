import { Logger } from '@nestjs/common';
import mongoose from 'mongoose';
import { sanitizeLogValue } from '../utils/log.util';

const logger = new Logger('MongoDB');

export function mongooseLoggerPlugin(schema: mongoose.Schema): void {
  const isDebugEnabled = (): boolean => {
    const level = (process.env.LOG_LEVEL || 'info').toLowerCase();
    return level === 'debug' || level === 'verbose' || level === 'silly';
  };

  schema.pre(
    /^(find|update|delete|count|distinct|estimatedDocumentCount)/,
    function (this: any) {
      if (isDebugEnabled()) {
        this.__startTime = Date.now();
      }
    },
  );

  schema.post(
    /^(find|update|delete|count|distinct|estimatedDocumentCount)/,
    function (this: any) {
      if (!this.__startTime) return;

      const duration = Date.now() - this.__startTime;
      const op = this.op || 'unknown';
      const collection =
        this.model?.collection?.name ||
        this.mongooseCollection?.name ||
        'unknown';
      const filter = this.getFilter ? sanitizeLogValue(this.getFilter()) : {};
      const update = this.getUpdate
        ? sanitizeLogValue(this.getUpdate())
        : undefined;
      const options = this.getOptions ? this.getOptions() : {};

      const parts = [
        `${op} on [${collection}]`,
        `Filter: ${JSON.stringify(filter)}`,
      ];
      if (update) parts.push(`Update: ${JSON.stringify(update)}`);
      if (options.sort) parts.push(`Sort: ${JSON.stringify(options.sort)}`);
      if (options.limit) parts.push(`Limit: ${options.limit}`);
      if (options.skip) parts.push(`Skip: ${options.skip}`);
      parts.push(`Duration: ${duration}ms`);

      logger.debug(parts.join(' | '));
    },
  );

  schema.pre('aggregate', function (this: any) {
    if (isDebugEnabled()) {
      this.__startTime = Date.now();
    }
  });

  schema.post('aggregate', function (this: any) {
    if (!this.__startTime) return;

    const duration = Date.now() - this.__startTime;
    const collection = this._model?.collection?.name || 'unknown';
    const pipeline = this.pipeline ? sanitizeLogValue(this.pipeline()) : [];

    logger.debug(
      `aggregate on [${collection}] | Pipeline: ${JSON.stringify(pipeline)} | Duration: ${duration}ms`,
    );
  });

  schema.pre('save', function (this: any) {
    if (isDebugEnabled()) {
      this.__startTime = Date.now();
      this.__wasNew = this.isNew;
    }
  });

  schema.post('save', function (this: any) {
    if (!this.__startTime) return;

    const duration = Date.now() - this.__startTime;
    const collection = this.constructor?.collection?.name || 'unknown';

    logger.debug(
      `${this.__wasNew ? 'insert' : 'save'} on [${collection}] | Doc ID: ${this._id} | Duration: ${duration}ms`,
    );
  });
}
