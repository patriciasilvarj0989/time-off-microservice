import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { HcmSyncJobEntity } from '../../entities/hcm-sync-job.entity';
import { BalanceService } from '../balance/balance.service';
import { CorrelationContextService } from '../../reliability/correlation.context';
import { HcmClient } from './hcm.client';

@Injectable()
export class HcmSyncService {
  private readonly logger = new Logger(HcmSyncService.name);

  constructor(
    @InjectRepository(HcmSyncJobEntity)
    private readonly jobs: Repository<HcmSyncJobEntity>,
    private readonly client: HcmClient,
    private readonly balance: BalanceService,
    private readonly correlation: CorrelationContextService,
  ) {}

  async runSync(
    syncType: 'REALTIME' | 'BATCH' | 'INCREMENTAL' = 'BATCH',
    employeeId?: string,
  ): Promise<HcmSyncJobEntity> {
    const correlationId = this.correlation.getOrCreate().correlationId;
    const id = uuidv4();
    const job = this.jobs.create({
      id,
      syncType,
      status: 'IN_PROGRESS',
      startedAt: new Date().toISOString(),
      completedAt: null,
      balancesSynced: 0,
      errorsCount: 0,
      errorDetails: null,
      correlationId,
    });
    await this.jobs.save(job);

    let synced = 0;
    let errors = 0;
    const errorList: string[] = [];

    try {
      const records = await this.client.fetchBalances(employeeId);
      for (const rec of records) {
        try {
          // BR-007: detect drift before overwriting local state on batch syncs
          if (syncType === 'BATCH') {
            const existing = await this.balance
              .getCurrent(rec.employeeId, rec.locationId, rec.balanceType)
              .catch(() => null);
            if (existing) {
              const drift = Math.abs(
                Number(existing.totalBalance) - Number(rec.totalBalance),
              );
              if (drift > 0) {
                this.logger.warn(
                  `Drift detected employee=${rec.employeeId} type=${rec.balanceType} local=${existing.totalBalance} hcm=${rec.totalBalance} delta=${drift}`,
                );
              }
            }
          }
          await this.balance.load({
            employeeId: rec.employeeId,
            locationId: rec.locationId,
            balanceType: rec.balanceType,
            totalBalance: rec.totalBalance,
            sourceSystem: rec.source,
            correlationId,
          });
          synced += 1;
        } catch (err) {
          errors += 1;
          errorList.push(
            `${rec.employeeId}/${rec.balanceType}: ${(err as Error).message}`,
          );
        }
      }
      job.status = errors > 0 ? 'COMPLETED' : 'COMPLETED';
      job.balancesSynced = synced;
      job.errorsCount = errors;
      job.errorDetails = errorList.length ? errorList.join('\n') : null;
      job.completedAt = new Date().toISOString();
      await this.jobs.save(job);
      this.logger.log(
        `HCM sync complete job=${id} synced=${synced} errors=${errors}`,
      );
    } catch (err) {
      job.status = 'FAILED';
      job.errorsCount = errors + 1;
      job.errorDetails = `${(err as Error).message}`;
      job.completedAt = new Date().toISOString();
      await this.jobs.save(job);
      this.logger.error(`HCM sync failed: ${(err as Error).message}`);
    }
    return job;
  }

  async getJob(id: string): Promise<HcmSyncJobEntity | null> {
    return this.jobs.findOne({ where: { id } });
  }

  async listJobs(limit = 20): Promise<HcmSyncJobEntity[]> {
    return this.jobs.find({ order: { createdAt: 'DESC' }, take: limit });
  }
}
