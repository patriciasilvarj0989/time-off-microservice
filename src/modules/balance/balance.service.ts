import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { BalanceEntity } from '../../entities/balance-snapshot.entity';
import { BalanceLedgerEntity } from '../../entities/balance-ledger.entity';

export type BalanceOperation =
  | 'LOAD'
  | 'RESERVE'
  | 'CONSUME'
  | 'RELEASE'
  | 'SYNC';

export interface LedgerEntry {
  employeeId: string;
  locationId: string;
  balanceType: string;
  operation: BalanceOperation;
  delta: number;
  reason?: string;
  correlationId: string;
  causationId?: string;
  requestId?: string;
}

@Injectable()
export class BalanceService {
  private readonly logger = new Logger(BalanceService.name);

  constructor(
    @InjectRepository(BalanceEntity)
    private readonly balanceRepo: Repository<BalanceEntity>,
    @InjectRepository(BalanceLedgerEntity)
    private readonly ledgerRepo: Repository<BalanceLedgerEntity>,
  ) {}

  async load(input: {
    employeeId: string;
    locationId: string;
    balanceType: string;
    totalBalance: number;
    sourceSystem?: string;
    correlationId: string;
  }): Promise<BalanceEntity> {
    const existing = await this.balanceRepo.findOne({
      where: {
        employeeId: input.employeeId,
        locationId: input.locationId,
        balanceType: input.balanceType,
      },
    });
    if (existing) {
      existing.totalBalance = Number(input.totalBalance);
      existing.availableBalance =
        existing.totalBalance -
        Number(existing.usedBalance) -
        Number(existing.reservedBalance);
      existing.syncStatus = 'IN_SYNC';
      existing.lastSyncTimestamp = new Date().toISOString();
      existing.version += 1;
      const saved = await this.balanceRepo.save(existing);
      await this.writeLedger({
        employeeId: input.employeeId,
        locationId: input.locationId,
        balanceType: input.balanceType,
        operation: 'LOAD',
        delta: Number(input.totalBalance),
        correlationId: input.correlationId,
        reason: 'Initial load / reload',
      });
      return saved;
    }
    const created = this.balanceRepo.create({
      id: uuidv4(),
      employeeId: input.employeeId,
      locationId: input.locationId,
      balanceType: input.balanceType,
      totalBalance: Number(input.totalBalance),
      usedBalance: 0,
      reservedBalance: 0,
      availableBalance: Number(input.totalBalance),
      lastSyncTimestamp: new Date().toISOString(),
      syncStatus: 'IN_SYNC',
      consistencyConfidence: 1.0,
      sourceSystem: input.sourceSystem ?? 'LOCAL',
      version: 1,
    });
    const saved = await this.balanceRepo.save(created);
    await this.writeLedger({
      employeeId: input.employeeId,
      locationId: input.locationId,
      balanceType: input.balanceType,
      operation: 'LOAD',
      delta: Number(input.totalBalance),
      correlationId: input.correlationId,
      reason: 'Initial load',
    });
    return saved;
  }

  async getCurrent(
    employeeId: string,
    locationId: string,
    balanceType: string,
  ): Promise<BalanceEntity> {
    const found = await this.balanceRepo.findOne({
      where: { employeeId, locationId, balanceType },
    });
    if (!found) {
      throw new NotFoundException(
        `No balance for employee=${employeeId} location=${locationId} type=${balanceType}`,
      );
    }
    return found;
  }

  async listForEmployee(employeeId: string): Promise<BalanceEntity[]> {
    return this.balanceRepo.find({ where: { employeeId } });
  }

  async listForScope(
    employeeId: string,
    locationId: string,
  ): Promise<Array<BalanceEntity & { freshness: string; confidence: number }>> {
    const list = await this.balanceRepo.find({
      where: { employeeId, locationId },
    });
    return list.map((b) => this.attachFreshness(b));
  }

  async getWithFreshness(
    employeeId: string,
    locationId: string,
    balanceType: string,
  ): Promise<BalanceEntity & { freshness: string; confidence: number }> {
    const found = await this.getCurrent(employeeId, locationId, balanceType);
    return this.attachFreshness(found);
  }

  private attachFreshness(
    b: BalanceEntity,
  ): BalanceEntity & { freshness: string; confidence: number } {
    const last = new Date(b.lastSyncTimestamp).getTime();
    const ageMs = Date.now() - last;
    const ageHours = ageMs / (1000 * 60 * 60);
    let freshness: string;
    if (ageHours < 1) freshness = 'FRESH';
    else if (ageHours < 24) freshness = 'RECENT';
    else if (ageHours < 24 * 7) freshness = 'STALE';
    else freshness = 'EXPIRED';
    return Object.assign(b, {
      freshness,
      confidence: Number(b.consistencyConfidence ?? 1.0),
    });
  }

  async reserve(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
    correlationId: string,
    requestId: string,
    manager?: EntityManager,
  ): Promise<BalanceEntity> {
    return this.applyDelta({
      employeeId,
      locationId,
      balanceType,
      operation: 'RESERVE',
      amount,
      correlationId,
      requestId,
      manager,
    });
  }

  async consume(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
    correlationId: string,
    requestId: string,
    manager?: EntityManager,
  ): Promise<BalanceEntity> {
    return this.applyDelta({
      employeeId,
      locationId,
      balanceType,
      operation: 'CONSUME',
      amount,
      correlationId,
      requestId,
      manager,
    });
  }

  async release(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
    correlationId: string,
    requestId: string,
    manager?: EntityManager,
  ): Promise<BalanceEntity> {
    return this.applyDelta({
      employeeId,
      locationId,
      balanceType,
      operation: 'RELEASE',
      amount,
      correlationId,
      requestId,
      manager,
    });
  }

  private async applyDelta(args: {
    employeeId: string;
    locationId: string;
    balanceType: string;
    operation: BalanceOperation;
    amount: number;
    correlationId: string;
    requestId: string;
    manager?: EntityManager;
  }): Promise<BalanceEntity> {
    const repo = args.manager
      ? args.manager.getRepository(BalanceEntity)
      : this.balanceRepo;
    const balance = await repo.findOne({
      where: {
        employeeId: args.employeeId,
        locationId: args.locationId,
        balanceType: args.balanceType,
      },
    });
    if (!balance) {
      throw new NotFoundException(
        `No balance for ${args.employeeId}/${args.locationId}/${args.balanceType}`,
      );
    }
    const amount = Number(args.amount);
    if (amount <= 0) {
      throw new BadRequestException('amount must be > 0');
    }

    const total = Number(balance.totalBalance);
    const used = Number(balance.usedBalance);
    const reserved = Number(balance.reservedBalance);

    switch (args.operation) {
      case 'RESERVE':
        if (total - used - reserved < amount) {
          throw new ConflictException(
            `Insufficient balance: available=${total - used - reserved} requested=${amount}`,
          );
        }
        balance.reservedBalance = reserved + amount;
        break;
      case 'CONSUME':
        if (reserved < amount) {
          throw new ConflictException(
            `Cannot consume ${amount}, only ${reserved} reserved`,
          );
        }
        balance.reservedBalance = reserved - amount;
        balance.usedBalance = used + amount;
        break;
      case 'RELEASE':
        if (reserved < amount) {
          throw new ConflictException(
            `Cannot release ${amount}, only ${reserved} reserved`,
          );
        }
        balance.reservedBalance = reserved - amount;
        break;
      default:
        throw new BadRequestException(`Unsupported op ${args.operation}`);
    }
    balance.availableBalance =
      Number(balance.totalBalance) -
      Number(balance.usedBalance) -
      Number(balance.reservedBalance);
    balance.version += 1;
    const saved = await repo.save(balance);

    await this.writeLedger(
      {
        employeeId: args.employeeId,
        locationId: args.locationId,
        balanceType: args.balanceType,
        operation: args.operation,
        delta: amount,
        correlationId: args.correlationId,
        requestId: args.requestId,
      },
      args.manager,
    );
    return saved;
  }

  async writeLedger(
    entry: LedgerEntry,
    manager?: EntityManager,
  ): Promise<BalanceLedgerEntity> {
    const repo = manager
      ? manager.getRepository(BalanceLedgerEntity)
      : this.ledgerRepo;
    const created = repo.create({
      id: uuidv4(),
      ...entry,
    });
    return repo.save(created);
  }

  async listLedger(
    employeeId: string,
    limit = 50,
  ): Promise<BalanceLedgerEntity[]> {
    return this.ledgerRepo.find({
      where: { employeeId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
