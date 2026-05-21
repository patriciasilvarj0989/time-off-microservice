import { Injectable } from '@nestjs/common';
import { Span, TracingPort } from '../../ports/observability.ports';

@Injectable()
export class NoopTracingAdapter implements TracingPort {
  startSpan(_name: string, _attributes?: Record<string, unknown>): Span {
    return {
      end: () => undefined,
    };
  }
}
