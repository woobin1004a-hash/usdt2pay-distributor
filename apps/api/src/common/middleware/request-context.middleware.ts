import { randomBytes } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { RequestContext } from '../services/infrastructure/request-context.service';

export function requestContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const traceId =
    (req.headers['x-request-id'] as string | undefined) ||
    randomBytes(8).toString('hex');

  res.setHeader('X-Request-ID', traceId);

  RequestContext.run({ traceId, username: '-' }, () => {
    next();
  });
}
