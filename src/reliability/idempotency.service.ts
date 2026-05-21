import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { IdempotencyRecordEntity } from '../entities/idempotency-record.entity';
import { fingerprint } from './fingerprint.util';

export interface IdempotencyOutcome<T> {
  cached: boolean;
  response: T;
}

@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);

  constructor(
    @InjectRepository(IdempotencyRecordEntity)
    private readonly repo: Repository<IdempotencyRecordEntity>,
  ) {}

  async execute<T>(
    key: string,
    operation: string,
    userId: string,
    requestPayload: unknown,
    handler: () => Promise<T>,
    ttlMs = 24 * 60 * 60 * 1000,
  ): Promise<IdempotencyOutcome<T>> {
    const existing = await this.repo.findOne({ where: { idempotencyKey: key } });
    if (existing) {
      const sameFingerprint =
        fingerprint(existing.requestPayload) === fingerprint(requestPayload);
      if (!sameFingerprint) {
        throw new ConflictException(
          `Idempotency key "${key}" was previously used with a different payload (replay protection)`,
        );
      }
      this.logger.log(`Replaying cached response for idempotency key ${key}`);
      return { cached: true, response: existing.responsePayload as T };
    }

    const response = await handler();

    const record = this.repo.create({
      id: uuidv4(),
      idempotencyKey: key,
      operation,
      userId,
      requestPayload,
      responsePayload: response,
      status: 'SUCCESS',
      expiresAt: new Date(Date.now() + ttlMs).toISOString(),
    });
    try {
      await this.repo.save(record);
    } catch (err) {
      this.logger.warn(`Failed to persist idempotency record: ${(err as Error).message}`);
    }
    return { cached: false, response };
  }
}
