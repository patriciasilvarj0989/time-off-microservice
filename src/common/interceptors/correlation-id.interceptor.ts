import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { Request, Response } from 'express';
import { CorrelationContextService } from '../../reliability/correlation.context';

@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  constructor(private readonly correlation: CorrelationContextService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    const correlationId =
      (request.headers['x-correlation-id'] as string | undefined) ?? uuidv4();
    const traceId =
      (request.headers['x-trace-id'] as string | undefined) ?? correlationId;
    const causationId = request.headers['x-causation-id'] as string | undefined;

    (request as Request & { correlationId?: string }).correlationId = correlationId;
    (request as Request & { traceId?: string }).traceId = traceId;

    response.setHeader('x-correlation-id', correlationId);
    response.setHeader('x-trace-id', traceId);

    return new Observable((subscriber) => {
      this.correlation.run(
        { correlationId, traceId, causationId },
        () => {
          next.handle().subscribe({
            next: (val) => subscriber.next(val),
            error: (err) => subscriber.error(err),
            complete: () => subscriber.complete(),
          });
        },
      );
    });
  }
}
