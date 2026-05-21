export interface CorrelationContext {
  correlationId: string;
  causationId?: string;
  traceId: string;
  spanId?: string;
  userId?: string;
}

export interface EventEnvelope<T = unknown> {
  eventId: string;
  eventType: string;
  aggregateId: string;
  aggregateType: string;
  schemaVersion: string;
  timestamp: string;
  correlationId: string;
  causationId?: string;
  idempotencyKey: string;
  sourceSystem: string;
  payload: T;
  checksum: string;
  metadata?: Record<string, unknown>;
}

export interface DomainEvent<T = unknown> {
  eventId: string;
  aggregateId: string;
  aggregateType: string;
  eventType: string;
  timestamp: string;
  correlationId: string;
  payload: T;
}
