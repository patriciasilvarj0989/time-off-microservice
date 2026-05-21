import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OutboxEventEntity } from '../entities/outbox-event.entity';
import { IdempotencyRecordEntity } from '../entities/idempotency-record.entity';
import { CorrelationContextService } from './correlation.context';
import { EventEnvelopeFactory } from './event-envelope.factory';
import { IdempotencyService } from './idempotency.service';
import { OutboxService } from './outbox.service';
import { OutboxDispatcher } from './outbox.dispatcher';
import { TransactionRunner } from './transaction-runner';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([OutboxEventEntity, IdempotencyRecordEntity]),
  ],
  providers: [
    CorrelationContextService,
    EventEnvelopeFactory,
    IdempotencyService,
    OutboxService,
    OutboxDispatcher,
    TransactionRunner,
  ],
  exports: [
    CorrelationContextService,
    EventEnvelopeFactory,
    IdempotencyService,
    OutboxService,
    OutboxDispatcher,
    TransactionRunner,
  ],
})
export class ReliabilityModule {}
