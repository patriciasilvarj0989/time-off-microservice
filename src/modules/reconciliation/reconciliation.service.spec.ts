import { ReconciliationService } from './reconciliation.service';
import { ReconciliationJobEntity } from '../../entities/reconciliation-job.entity';
import { BalanceService } from '../balance/balance.service';
import { HcmClient } from '../hcm-sync/hcm.client';
import { CorrelationContextService } from '../../reliability/correlation.context';

function makeRepo() {
  const store: ReconciliationJobEntity[] = [];
  return {
    store,
    create: jest.fn((data: ReconciliationJobEntity) => data),
    save: jest.fn(async (entity: ReconciliationJobEntity) => {
      store.push(entity);
      return entity;
    }),
    find: jest.fn(async () => store.slice()),
    findOne: jest.fn(async ({ where }: { where: { id: string } }) =>
      store.find((j) => j.id === where.id) ?? null,
    ),
  };
}

function build(opts: {
  localTotal: number;
  hcmTotal?: number;
  hcmMissing?: boolean;
}) {
  const repo = makeRepo();
  const localBalance = {
    totalBalance: opts.localTotal,
    syncStatus: 'IN_SYNC',
    consistencyConfidence: 1.0,
  };
  const balance = {
    getCurrent: jest.fn(async () => localBalance),
  } as unknown as BalanceService;
  const hcm = {
    fetchBalances: jest.fn(async () =>
      opts.hcmMissing
        ? []
        : [
            {
              employeeId: 'e1',
              locationId: 'l1',
              balanceType: 'ANNUAL',
              totalBalance: opts.hcmTotal ?? opts.localTotal,
              source: 'WORKDAY',
            },
          ],
    ),
  } as unknown as HcmClient;
  const correlation = {
    getOrCreate: () => ({ correlationId: 'c-1', traceId: 't-1' }),
  } as unknown as CorrelationContextService;
  return {
    repo,
    localBalance,
    svc: new ReconciliationService(repo as unknown as never, balance, hcm, correlation),
  };
}

describe('ReconciliationService', () => {
  it('BR-008: zero drift → RESOLVED + LOW severity', async () => {
    const { svc, repo } = build({ localTotal: 10, hcmTotal: 10 });
    const { job, drift } = await svc.reconcile('e1', 'l1', 'ANNUAL');
    expect(drift).toBe(0);
    expect(job.status).toBe('RESOLVED');
    expect(job.driftSeverity).toBe('LOW');
    expect(repo.store).toHaveLength(1);
  });

  it('BR-012: small drift → CONFLICT + MEDIUM severity, downgrades confidence', async () => {
    const { svc, localBalance } = build({ localTotal: 10, hcmTotal: 9 });
    const { job, drift } = await svc.reconcile('e1', 'l1', 'ANNUAL');
    expect(drift).toBe(1);
    expect(job.status).toBe('CONFLICT');
    expect(job.driftSeverity).toBe('MEDIUM');
    expect(localBalance.syncStatus).toBe('DRIFTED');
    expect(localBalance.consistencyConfidence).toBeLessThan(1);
  });

  it('big drift → MANUAL_REVIEW + CRITICAL severity', async () => {
    const { svc } = build({ localTotal: 10, hcmTotal: 2 });
    const { job, drift } = await svc.reconcile('e1', 'l1', 'ANNUAL');
    expect(drift).toBe(8);
    expect(job.status).toBe('MANUAL_REVIEW');
    expect(job.driftSeverity).toBe('CRITICAL');
    expect(job.resolutionStrategy).toBe('INVESTIGATE');
  });

  it('treats HCM-missing dimension as drift against zero', async () => {
    const { svc } = build({ localTotal: 5, hcmMissing: true });
    const { job, drift } = await svc.reconcile('e1', 'l1', 'ANNUAL');
    expect(drift).toBe(5);
    expect(job.status).toBe('MANUAL_REVIEW');
  });
});
