import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    const correlationId = (request as any).correlationId || 'unknown';

    const errorResponse: any = {
      type: `urn:example:http:${status}`,
      title: exception.name,
      status,
      detail: exception.message,
      instance: request.url,
      timestamp: new Date().toISOString(),
      correlationId,
      traceId: (request as any).traceId || 'unknown',
    };

    if (typeof exceptionResponse === 'object' && 'message' in exceptionResponse) {
      errorResponse.errors = (exceptionResponse as any).message;
    }

    response.status(status).json(errorResponse);
  }
}
