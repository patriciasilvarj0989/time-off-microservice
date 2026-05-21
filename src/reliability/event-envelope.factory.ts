import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { EventEnvelope } from './correlation.types';
import { checksum } from './fingerprint.util';

export interface EnvelopeInput<T> {
  eventType: string;
  aggregateId: string;
  aggregateType: string;
  payload: T;
  correlationId: string;
  causationId?: string;
  idempotencyKey?: string;
  schemaVersion?: string;
  sourceSystem?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class EventEnvelopeFactory {
  create<T>(input: EnvelopeInput<T>): EventEnvelope<T> {
    const eventId = uuidv4();
    return {
      eventId,
      eventType: input.eventType,
      aggregateId: input.aggregateId,
      aggregateType: input.aggregateType,
      schemaVersion: input.schemaVersion ?? '1.0',
      timestamp: new Date().toISOString(),
      correlationId: input.correlationId,
      causationId: input.causationId,
      idempotencyKey: input.idempotencyKey ?? eventId,
      sourceSystem: input.sourceSystem ?? 'time-off-microservice',
      payload: input.payload,
      checksum: checksum(input.payload),
      metadata: input.metadata,
    };
  }
}
