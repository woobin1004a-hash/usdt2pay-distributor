import { WinstonModuleOptions } from 'nest-winston';
import * as winston from 'winston';
import { RequestContext } from '../services/infrastructure/request-context.service';
import { stringifyLogValue } from '../utils/log.util';

const requestContextFormat = winston.format((info) => {
  info.traceId = RequestContext.getTraceId();
  info.username = RequestContext.getUsername();
  return info;
});

const structuredFormat = winston.format.printf(
  ({
    timestamp,
    level,
    message,
    traceId,
    username,
    context,
    trace,
    ...meta
  }) => {
    const contextText = context
      ? ` [${typeof context === 'string' ? context : JSON.stringify(context)}]`
      : '';
    const metaText =
      Object.keys(meta).length > 0 ? ` | meta: ${JSON.stringify(meta)}` : '';
    const traceText = trace ? `\n${stringifyLogValue(trace)}` : '';

    return `${stringifyLogValue(timestamp)} ${stringifyLogValue(level)} - [${stringifyLogValue(traceId)}] [${stringifyLogValue(username)}]${contextText} ===> ${stringifyLogValue(message)}${metaText}${traceText}`;
  },
);

const sharedFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  requestContextFormat(),
  structuredFormat,
);

const logMaxSize =
  parseInt(process.env.LOG_MAX_SIZE_MB || '10', 10) * 1024 * 1024;
const logMaxFiles = parseInt(process.env.LOG_MAX_FILES || '50', 10);

export const loggerConfig: WinstonModuleOptions = {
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
