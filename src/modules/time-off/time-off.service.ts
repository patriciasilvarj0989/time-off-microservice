import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { TimeOffEntity } from '../../entities/time-off-request.entity';
import { BalanceService } from '../balance/balance.service';
import { AuditService } from '../audit/audit.service';
import { CorrelationContextService } from '../../reliability/correlation.context';
import { EventEnvelopeFactory } from '../../reliability/event-envelope.factory';
import { OutboxService } from '../../reliability/outbox.service';
import { IdempotencyService } from '../../reliability/idempotency.service';
import { TransactionRunner } from '../../reliability/transaction-runner';
import { fingerprint } from '../../reliability/fingerprint.util';
import { assertValidDimensions } from '../../domain/dimension.validator';
import {
  ApproveTimeOffDto,
  CancelTimeOffDto,
  CreateTimeOffDto,
  RejectTimeOffDto,
} from './dto/create-time-off.dto';

export const TIME_OFF_STATUS = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
  COMPLETED: 'COMPLETED',
} as const;

@Injectable()
export class TimeOffService {
  private readonly logger = new Logger(TimeOffService.name);
  private submitQueue: Promise<unknown> = Promise.resolve();

  constructor(
    @InjectRepository(TimeOffEntity)
    private readonly repo: Repository<TimeOffEntity>,
    private readonly balance: BalanceService,
    private readonly audit: AuditService,
    private readonly correlation: CorrelationContextService,
    private readonly envelopes: EventEnvelopeFactory,
    private readonly outbox: OutboxService,
    private readonly idempotency: IdempotencyService,
    private readonly transactions: TransactionRunner,
  ) {}

  async submit(
    dto: CreateTimeOffDto,
    idempotencyKey?: string,
  ): Promise<{ cached: boolean; request: TimeOffEntity }> {
    return this.enqueueSubmit(async () => {
      const ctx = this.correlation.getOrCreate();
      const key = idempotencyKey ?? fingerprint(dto);

      const result = await this.idempotency.execute(
        key,
        'time-off.submit',
        dto.requestedBy,
        dto,
        () => this.submitInner(dto, ctx.correlationId),
      );
      return { cached: result.cached, request: result.response };
    });
  }

  private enqueueSubmit<T>(work: () => Promise<T>): Promise<T> {
    const previous = this.submitQueue;
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.submitQueue = next;

    return previous.then(async () => {
      try {
        return await work();
      } finally {
        release();
      }
    });
  }

  private async submitInner(
    dto: CreateTimeOffDto,
    correlationId: string,
  ): Promise<TimeOffEntity> {
    assertValidDimensions({
      employeeId: dto.employeeId,
      locationId: dto.locationId,
      timeOffType: dto.timeOffType,
    });
    if (new Date(dto.startDate) > new Date(dto.endDate)) {
      throw new BadRequestException('startDate must be on or before endDate');
    }
    const durationDays = this.calcDays(dto.startDate, dto.endDate);
    if (durationDays <= 0) throw new BadRequestException('duration must be > 0');

    return this.transactions.run(async (manager) => {
      const repo = manager.getRepository(TimeOffEntity);
      const overlap = await repo
        .createQueryBuilder('r')
        .where('r.employeeId = :eid', { eid: dto.employeeId })
        .andWhere('r.status IN (:...active)', {
          active: [
            TIME_OFF_STATUS.SUBMITTED,
            TIME_OFF_STATUS.APPROVED,
          ],
        })
        .andWhere('r.startDate <= :end AND r.endDate >= :start', {
          start: dto.startDate,
          end: dto.endDate,
        })
        .getOne();
      if (overlap) {
        throw new ConflictException(
          `Overlaps existing request ${overlap.id} (${overlap.startDate}..${overlap.endDate})`,
        );
      }

      const updated = await this.balance.reserve(
        dto.employeeId,
        dto.locationId,
        dto.timeOffType,
        durationDays,
        correlationId,
        'pending',
        manager,
      );

      const id = uuidv4();
      const entity = repo.create({
        id,
        employeeId: dto.employeeId,
        locationId: dto.locationId,
        timeOffType: dto.timeOffType,
        startDate: dto.startDate,
        endDate: dto.endDate,
        durationDays,
        status: TIME_OFF_STATUS.SUBMITTED,
        requestedAt: new Date().toISOString(),
        requestedBy: dto.requestedBy,
        approvedAt: null,
        approvedBy: null,
        rejectionReason: null,
        cancelledAt: null,
        cancelledBy: null,
        version: 1,
        reservedBalanceId: updated.id,
      });
      const saved = await repo.save(entity);

      await this.audit.record(
        {
          eventType: 'TimeOffSubmitted',
          aggregateId: id,
          aggregateType: 'TimeOffRequest',
          actorId: dto.requestedBy,
          action: 'submit',
          changes: { dto, durationDays },
          correlationId,
        },
        manager,
      );

      const envelope = this.envelopes.create({
        eventType: 'TimeOffSubmitted',
        aggregateId: id,
        aggregateType: 'TimeOffRequest',
        payload: {
          id,
          employeeId: dto.employeeId,
          startDate: dto.startDate,
          endDate: dto.endDate,
          durationDays,
        },
        correlationId,
      });
      await this.outbox.append(envelope, manager);

      return saved;
    });
  }

  async approve(id: string, dto: ApproveTimeOffDto): Promise<TimeOffEntity> {
    const correlationId = this.correlation.getOrCreate().correlationId;
    return this.transactions.run(async (manager) => {
      const repo = manager.getRepository(TimeOffEntity);
      const req = await repo.findOne({ where: { id } });
      if (!req) throw new NotFoundException(`request ${id} not found`);
      if (req.status !== TIME_OFF_STATUS.SUBMITTED) {
        throw new ConflictException(
          `cannot approve from status ${req.status}`,
        );
      }

      await this.balance.consume(
        req.employeeId,
        req.locationId,
        req.timeOffType,
        req.durationDays,
        correlationId,
        req.id,
        manager,
      );

      req.status = TIME_OFF_STATUS.APPROVED;
      req.approvedAt = new Date().toISOString();
      req.approvedBy = dto.approvedBy;
      req.version += 1;
      const saved = await repo.save(req);

      await this.audit.record(
        {
          eventType: 'TimeOffApproved',
          aggregateId: id,
          aggregateType: 'TimeOffRequest',
          actorId: dto.approvedBy,
          action: 'approve',
          changes: { from: 'SUBMITTED', to: 'APPROVED' },
          correlationId,
        },
        manager,
      );

      const envelope = this.envelopes.create({
        eventType: 'TimeOffApproved',
        aggregateId: id,
        aggregateType: 'TimeOffRequest',
        payload: { id, approvedBy: dto.approvedBy },
        correlationId,
      });
      await this.outbox.append(envelope, manager);

      return saved;
    });
  }

  async reject(id: string, dto: RejectTimeOffDto): Promise<TimeOffEntity> {
    const correlationId = this.correlation.getOrCreate().correlationId;
    return this.transactions.run(async (manager) => {
      const repo = manager.getRepository(TimeOffEntity);
      const req = await repo.findOne({ where: { id } });
      if (!req) throw new NotFoundException(`request ${id} not found`);
      if (req.status !== TIME_OFF_STATUS.SUBMITTED) {
        throw new ConflictException(
          `cannot reject from status ${req.status}`,
        );
      }

      await this.balance.release(
        req.employeeId,
        req.locationId,
        req.timeOffType,
        req.durationDays,
        correlationId,
        req.id,
        manager,
      );

      req.status = TIME_OFF_STATUS.REJECTED;
      req.rejectionReason = dto.reason;
      req.version += 1;
      const saved = await repo.save(req);

      await this.audit.record(
        {
          eventType: 'TimeOffRejected',
          aggregateId: id,
          aggregateType: 'TimeOffRequest',
          actorId: dto.rejectedBy,
          action: 'reject',
          changes: { reason: dto.reason },
          correlationId,
        },
        manager,
      );

      const envelope = this.envelopes.create({
        eventType: 'TimeOffRejected',
        aggregateId: id,
        aggregateType: 'TimeOffRequest',
        payload: { id, reason: dto.reason },
        correlationId,
      });
      await this.outbox.append(envelope, manager);

      return saved;
    });
  }

  async cancel(id: string, dto: CancelTimeOffDto): Promise<TimeOffEntity> {
    const correlationId = this.correlation.getOrCreate().correlationId;
    return this.transactions.run(async (manager) => {
      const repo = manager.getRepository(TimeOffEntity);
      const req = await repo.findOne({ where: { id } });
      if (!req) throw new NotFoundException(`request ${id} not found`);
      if (
        req.status !== TIME_OFF_STATUS.SUBMITTED &&
        req.status !== TIME_OFF_STATUS.APPROVED
      ) {
        throw new ConflictException(
          `cannot cancel from status ${req.status}`,
        );
      }

      if (req.status === TIME_OFF_STATUS.SUBMITTED) {
        await this.balance.release(
          req.employeeId,
          req.locationId,
          req.timeOffType,
          req.durationDays,
          correlationId,
          req.id,
          manager,
        );
      }

      req.status = TIME_OFF_STATUS.CANCELLED;
      req.cancelledAt = new Date().toISOString();
      req.cancelledBy = dto.cancelledBy;
      req.version += 1;
      const saved = await repo.save(req);

      await this.audit.record(
        {
          eventType: 'TimeOffCancelled',
          aggregateId: id,
          aggregateType: 'TimeOffRequest',
          actorId: dto.cancelledBy,
          action: 'cancel',
          changes: { from: req.status },
          correlationId,
        },
        manager,
      );

      const envelope = this.envelopes.create({
        eventType: 'TimeOffCancelled',
        aggregateId: id,
        aggregateType: 'TimeOffRequest',
        payload: { id },
        correlationId,
      });
      await this.outbox.append(envelope, manager);

      return saved;
    });
  }

  async getById(id: string): Promise<TimeOffEntity> {
    const found = await this.repo.findOne({ where: { id } });
    if (!found) throw new NotFoundException(`request ${id} not found`);
    return found;
  }

  async listForEmployee(employeeId: string): Promise<TimeOffEntity[]> {
    return this.repo.find({
      where: { employeeId },
      order: { startDate: 'DESC' },
    });
  }

  private calcDays(start: string, end: string): number {
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    return Math.floor((e - s) / (1000 * 60 * 60 * 24)) + 1;
  }
}
