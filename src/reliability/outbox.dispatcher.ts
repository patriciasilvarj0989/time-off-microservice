import { Inject, Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { OutboxService } from './outbox.service';
import {
  EVENT_PUBLISHER_PORT,
  EventPublisherPort,
} from '../ports/reliability.ports';
import { EventEnvelope } from './correlation.types';

@Injectable()
export class OutboxDispatcher {
  private readonly logger = new Logger(OutboxDispatcher.name);
  private running = false;

  constructor(
    private readonly outbox: OutboxService,
    @Inject(EVENT_PUBLISHER_PORT)
    private readonly publisher: EventPublisherPort,
  ) {}

  @Interval(5000)
  async dispatch(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const pending = await this.outbox.pending(50);
      for (const event of pending) {
        try {
          const envelope: EventEnvelope = {
            eventId: event.id,
            eventType: event.eventType,
            aggregateId: event.aggregateId,
            aggregateType: event.aggregateType,
            payload: event.eventPayload,
            checksum: event.checksum,
            correlationId: event.correlationId,
            causationId: event.causationId ?? undefined,
            schemaVersion: event.schemaVersion,
            sourceSystem: event.sourceSystem,
            idempotencyKey: event.id,
            timestamp:
              event.createdAt?.toISOString?.() ?? new Date().toISOString(),
          };
          await this.publisher.publish(envelope);
          await this.outbox.markPublished(event.id);
        } catch (err) {
          this.logger.error(
            `Failed to publish event ${event.id}: ${(err as Error).message}`,
          );
          await this.outbox.markFailed(event.id);
        }
      }
    } finally {
      this.running = false;
    }
  }
}
