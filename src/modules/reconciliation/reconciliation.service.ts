import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ReconciliationJobEntity } from '../../entities/reconciliation-job.entity';
import { BalanceService } from '../balance/balance.service';
import { HcmClient } from '../hcm-sync/hcm.client';
import { CorrelationContextService } from '../../reliability/correlation.context';

export interface ReconciliationResult {
  job: ReconciliationJobEntity;
  drift: number;
}

@Injectable()
export class ReconciliationService {
  private readonly logger = new Logger(ReconciliationService.name);

  constructor(
    @InjectRepository(ReconciliationJobEntity)
    private readonly repo: Repository<ReconciliationJobEntity>,
    private readonly balance: BalanceService,
    private readonly hcm: HcmClient,
    private readonly correlation: CorrelationContextService,
  ) {}

  async reconcile(
    employeeId: string,
    locationId: string,
    balanceType: string,
    trigger: 'SCHEDULED' | 'MANUAL' | 'ALERT' = 'MANUAL',
  ): Promise<ReconciliationResult> {
    const correlationId = this.correlation.getOrCreate().correlationId;

    const local = await this.balance.getCurrent(
      employeeId,
      locationId,
      balanceType,
    );

    const hcmBalances = await this.hcm.fetchBalances(employeeId);
    const hcmMatch = hcmBalances.find(
      (b) => b.locationId === locationId && b.balanceType === balanceType,
    );

    const localTotal = Number(local.totalBalance);
    const hcmTotal = Number(hcmMatch?.totalBalance ?? 0);
    const drift = Math.abs(localTotal - hcmTotal);

    let severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    if (drift === 0) severity = 'LOW';
    else if (drift <= 1) severity = 'MEDIUM';
    else if (drift <= 3) severity = 'HIGH';
    else severity = 'CRITICAL';

    const status =
      drift === 0
        ? 'RESOLVED'
        : severity === 'CRITICAL'
          ? 'MANUAL_REVIEW'
          : 'CONFLICT';

    const job = this.repo.create({
      id: uuidv4(),
      employeeId,
      locationId,
      trigger,
      status,
      localBalance: localTotal,
      hcmBalance: hcmTotal,
      driftAmount: drift,
      driftSeverity: severity,
      resolutionStrategy:
        status === 'RESOLVED'
          ? 'AUTO_RESOLVE'
          : severity === 'CRITICAL'
            ? 'INVESTIGATE'
            : 'CONSERVATIVE',
      resolvedAt: status === 'RESOLVED' ? new Date().toISOString() : null,
      correlationId,
    });
    await this.repo.save(job);

    if (drift > 0) {
      local.syncStatus = 'DRIFTED';
      local.consistencyConfidence = Math.max(0, 1 - drift / Math.max(1, localTotal));
    }
    this.logger.log(
      `Reconcile employee=${employeeId} type=${balanceType} drift=${drift} severity=${severity}`,
    );

    return { job, drift };
  }

  async listJobs(limit = 20): Promise<ReconciliationJobEntity[]> {
    return this.repo.find({ order: { createdAt: 'DESC' }, take: limit });
  }

  async getJob(id: string): Promise<ReconciliationJobEntity | null> {
    return this.repo.findOne({ where: { id } });
  }
}
