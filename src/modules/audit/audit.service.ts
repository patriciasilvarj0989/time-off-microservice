import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { AuditEventEntity } from '../../entities/audit-event.entity';

export interface AuditEventInput {
  eventType: string;
  aggregateId: string;
  aggregateType: string;
  actorId: string;
  action: string;
  changes: unknown;
  correlationId: string;
  causationId?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditEventEntity)
    private readonly repo: Repository<AuditEventEntity>,
  ) {}

  async record(
    input: AuditEventInput,
    manager?: EntityManager,
  ): Promise<AuditEventEntity> {
    const repo = manager ? manager.getRepository(AuditEventEntity) : this.repo;
    const event = repo.create({
      id: uuidv4(),
      eventType: input.eventType,
      aggregateId: input.aggregateId,
      aggregateType: input.aggregateType,
      actorId: input.actorId,
      action: input.action,
      changes: input.changes,
      correlationId: input.correlationId,
      causationId: input.causationId ?? null,
    });
    return repo.save(event);
  }

  async listForAggregate(aggregateId: string): Promise<AuditEventEntity[]> {
    return this.repo.find({
      where: { aggregateId },
      order: { createdAt: 'ASC' },
    });
  }
}
