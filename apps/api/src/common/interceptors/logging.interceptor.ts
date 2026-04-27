import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { finalize, tap } from 'rxjs/operators';
import { AuthUser } from '../current-user.decorator';
import { RequestContext } from '../services/infrastructure/request-context.service';
import { truncateLogValue } from '../utils/log.util';

type RequestWithUser = Request & { user?: AuthUser };

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const response = context.switchToHttp().getResponse<Response>();
    const { method, originalUrl, url, body, user } = request;
    const requestUrl = originalUrl || url;
    const startTime = Date.now();
    const isSse = this.isSseRequest(request, requestUrl);

    if (user?.username) {
      RequestContext.setUsername(user.username);
    }

    this.logger.log(
      `>>> REQUEST ${method} ${requestUrl} | Body: ${truncateLogValue(body)}`,
    );

    if (isSse) {
      return next.handle().pipe(
        tap({
          error: (error: { status?: number; message?: string }) => {
            const duration = Date.now() - startTime;
            this.logger.error(
              `<<< SSE ERROR ${method} ${requestUrl} | Status: ${error.status || 500} | Duration: ${duration}ms | Error: ${error.message}`,
            );
          },
        }),
        finalize(() => {
          const duration = Date.now() - startTime;
          this.logger.log(
            `<<< SSE CLOSED ${method} ${requestUrl} | Status: ${response.statusCode} | Duration: ${duration}ms`,
          );
        }),
      );
    }

    return next.handle().pipe(
      tap({
        next: (responseBody) => {
          const duration = Date.now() - startTime;
          this.logger.log(
            `<<< RESPONSE ${method} ${requestUrl} | Status: ${response.statusCode} | Duration: ${duration}ms | Body: ${truncateLogValue(responseBody)}`,
          );
        },
        error: (error: { status?: number; message?: string }) => {
          const duration = Date.now() - startTime;
          this.logger.error(
            `<<< RESPONSE ${method} ${requestUrl} | Status: ${error.status || 500} | Duration: ${duration}ms | Error: ${error.message}`,
          );
        },
      }),
    );
  }

  private isSseRequest(request: Request, url: string): boolean {
    const accept = request.headers.accept || '';
    return accept.includes('text/event-stream') || url.endsWith('/sessions/events');
  }
}
