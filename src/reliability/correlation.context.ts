import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import { CorrelationContext } from './correlation.types';

@Injectable()
export class CorrelationContextService {
  private readonly als = new AsyncLocalStorage<CorrelationContext>();

  run<T>(ctx: CorrelationContext, fn: () => T): T {
    return this.als.run(ctx, fn);
  }

  get(): CorrelationContext | undefined {
    return this.als.getStore();
  }

  getOrCreate(): CorrelationContext {
    return (
      this.als.getStore() ?? {
        correlationId: 'unknown',
        traceId: 'unknown',
      }
    );
  }
}
