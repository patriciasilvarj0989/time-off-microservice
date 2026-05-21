import { ExceptionFilter, Catch, ArgumentsHost } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = 500;
    let message = 'Internal server error';
    let type = 'urn:example:error:internal-server-error';

    if (exception instanceof Error) {
      message = exception.message;
    }

    const correlationId = (request as any).correlationId || 'unknown';

    response.status(status).json({
      type,
      title: 'Internal Server Error',
      status,
      detail: message,
      instance: request.url,
      timestamp: new Date().toISOString(),
      correlationId,
      traceId: (request as any).traceId || 'unknown',
    });
  }
}
