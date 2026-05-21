import { EventEnvelope } from '../reliability/correlation.types';

export const EVENT_PUBLISHER_PORT = Symbol('EventPublisherPort');
export const EVENT_STORE_PORT = Symbol('EventStorePort');
export const IDEMPOTENCY_STORE_PORT = Symbol('IdempotencyStorePort');
export const DEDUPLICATION_STORE_PORT = Symbol('DeduplicationStorePort');

export interface EventPublisherPort {
  publish<T>(envelope: EventEnvelope<T>): Promise<void>;
}

export interface StoredEvent {
  id: string;
  envelope: EventEnvelope;
  published: boolean;
  publishedAt?: string;
  retryCount: number;
  createdAt: Date;
}

export interface EventStorePort {
  append<T>(envelope: EventEnvelope<T>): Promise<void>;
  pending(limit?: number): Promise<StoredEvent[]>;
  markPublished(id: string): Promise<void>;
  markFailed(id: string): Promise<void>;
}

export interface IdempotencyRecord<T> {
  key: string;
  operation: string;
  userId: string;
  requestPayload: unknown;
  responsePayload: T;
  expiresAt: string;
  createdAt: Date;
}

export interface IdempotencyStorePort {
  find<T>(key: string): Promise<IdempotencyRecord<T> | null>;
  save<T>(record: Omit<IdempotencyRecord<T>, 'createdAt'>): Promise<void>;
}

export interface DeduplicationStorePort {
  seen(fingerprint: string): Promise<boolean>;
  remember(fingerprint: string, ttlMs?: number): Promise<void>;
}
