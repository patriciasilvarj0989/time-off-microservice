import { Injectable, Logger } from '@nestjs/common';
import { EventEnvelope } from '../../reliability/correlation.types';
import { EventPublisherPort } from '../../ports/reliability.ports';

@Injectable()
export class InMemoryEventPublisher implements EventPublisherPort {
  private readonly logger = new Logger('InMemoryEventPublisher');
  private readonly buffer: EventEnvelope[] = [];

  async publish<T>(envelope: EventEnvelope<T>): Promise<void> {
    this.buffer.push(envelope as EventEnvelope);
    this.logger.log(
      `event.published type=${envelope.eventType} aggregate=${envelope.aggregateId} correlation=${envelope.correlationId}`,
    );
  }

  drain(): EventEnvelope[] {
    return this.buffer.splice(0, this.buffer.length);
  }

  peek(): ReadonlyArray<EventEnvelope> {
    return this.buffer;
  }
}
