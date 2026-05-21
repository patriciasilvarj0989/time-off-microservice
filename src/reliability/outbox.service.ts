import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { OutboxEventEntity } from '../entities/outbox-event.entity';
import { EventEnvelope } from './correlation.types';

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);

  constructor(
    @InjectRepository(OutboxEventEntity)
    private readonly repo: Repository<OutboxEventEntity>,
  ) {}

  async append<T>(envelope: EventEnvelope<T>, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(OutboxEventEntity) : this.repo;
    const entity = repo.create({
      id: envelope.eventId ?? uuidv4(),
      aggregateId: envelope.aggregateId,
      aggregateType: envelope.aggregateType,
      eventType: envelope.eventType,
      eventPayload: envelope.payload,
      checksum: envelope.checksum,
      correlationId: envelope.correlationId,
      causationId: envelope.causationId ?? null,
      schemaVersion: envelope.schemaVersion,
      sourceSystem: envelope.sourceSystem,
      published: false,
      retryCount: 0,
    });
    await repo.save(entity);
    this.logger.debug(`Outbox appended: ${envelope.eventType} ${envelope.aggregateId}`);
  }

  async pending(limit = 20): Promise<OutboxEventEntity[]> {
    return this.repo.find({
      where: { published: false },
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }

  async markPublished(id: string): Promise<void> {
    await this.repo.update(id, {
      published: true,
      publishedAt: new Date().toISOString(),
    });
  }

  async markFailed(id: string): Promise<void> {
    const event = await this.repo.findOne({ where: { id } });
    if (!event) return;
    await this.repo.update(id, { retryCount: event.retryCount + 1 });
  }
}
