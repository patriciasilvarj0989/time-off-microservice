import { HcmSyncService } from './hcm-sync.service';
import { HcmSyncJobEntity } from '../../entities/hcm-sync-job.entity';
import { BalanceService } from '../balance/balance.service';
import { HcmClient } from './hcm.client';
import { CorrelationContextService } from '../../reliability/correlation.context';

function makeJobsRepo() {
  const store = new Map<string, HcmSyncJobEntity>();
  return {
    store,
    create: jest.fn((data: HcmSyncJobEntity) => data),
    save: jest.fn(async (entity: HcmSyncJobEntity) => {
      store.set(entity.id, entity);
      return entity;
    }),
    find: jest.fn(async () => Array.from(store.values())),
    findOne: jest.fn(async ({ where }: { where: { id: string } }) => store.get(where.id) ?? null),
  };
}

describe('HcmSyncService', () => {
  function build(opts: {
    records?: Array<{
      employeeId: string;
      locationId: string;
      balanceType: string;
      totalBalance: number;
      source: string;
    }>;
    existingLocal?: { totalBalance: number } | null;
    loadImpl?: jest.Mock;
    fetchThrows?: boolean;
  }) {
    const jobsRepo = makeJobsRepo();
    const balance = {
      getCurrent: jest.fn(async () => opts.existingLocal ?? null),
      load:
        opts.loadImpl ??
        jest.fn(async () => ({}) as never),
    } as unknown as BalanceService;
    const client = {
      fetchBalances: jest.fn(async () => {
        if (opts.fetchThrows) throw new Error('hcm-down');
        return opts.records ?? [];
      }),
    } as unknown as HcmClient;
    const correlation = {
      getOrCreate: () => ({ correlationId: 'c1', traceId: 't1' }),
    } as unknown as CorrelationContextService;
    return {
      jobsRepo,
      balance,
      client,
      svc: new HcmSyncService(jobsRepo as unknown as never, client, balance, correlation),
    };
  }

  it('BR-002 + BR-007: BATCH sync flags drift via warning log without blindly overwriting policy', async () => {
    const records = [
      { employeeId: 'e1', locationId: 'l1', balanceType: 'ANNUAL', totalBalance: 5, source: 'WORKDAY' },
    ];
    const { svc } = build({ records, existingLocal: { totalBalance: 8 } });
    const logger = (svc as unknown as { logger: { warn: (msg: string) => void } }).logger;
    const spy = jest.spyOn(logger, 'warn');

    const job = await svc.runSync('BATCH');
    expect(job.status).toBe('COMPLETED');
    expect(job.balancesSynced).toBe(1);
    expect(spy).toHaveBeenCalledWith(expect.stringMatching(/Drift detected/));
  });

  it('BR-003: tolerant of partial failures — counts errors but completes the job', async () => {
    const records = [
      { employeeId: 'e1', locationId: 'l1', balanceType: 'ANNUAL', totalBalance: 5, source: 'WORKDAY' },
      { employeeId: 'e2', locationId: 'l1', balanceType: 'ANNUAL', totalBalance: 7, source: 'WORKDAY' },
    ];
    const loadImpl = jest
      .fn()
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('disk-full'));
    const { svc } = build({ records, loadImpl });
    const job = await svc.runSync('BATCH');
    expect(job.status).toBe('COMPLETED');
    expect(job.balancesSynced).toBe(1);
    expect(job.errorsCount).toBe(1);
    expect(job.errorDetails).toContain('disk-full');
  });

  it('marks the job FAILED when the HCM client throws fatally', async () => {
    const { svc } = build({ fetchThrows: true });
    const job = await svc.runSync('BATCH');
    expect(job.status).toBe('FAILED');
    expect(job.errorDetails).toContain('hcm-down');
  });
});
