import { ConflictException, NotFoundException } from '@nestjs/common';
import { BalanceService } from './balance.service';
import { BalanceEntity } from '../../entities/balance-snapshot.entity';
import { BalanceLedgerEntity } from '../../entities/balance-ledger.entity';

function makeBalanceRepo() {
  const store = new Map<string, BalanceEntity>();
  const key = (b: { employeeId: string; locationId: string; balanceType: string }) =>
    `${b.employeeId}|${b.locationId}|${b.balanceType}`;
  return {
    store,
    findOne: jest.fn(async ({ where }: { where: BalanceEntity }) => store.get(key(where)) ?? null),
    find: jest.fn(async ({ where }: { where: Partial<BalanceEntity> }) =>
      Array.from(store.values()).filter((b) =>
        Object.entries(where).every(([k, v]) => (b as never)[k] === v),
      ),
    ),
    create: jest.fn((data: BalanceEntity) => data),
    save: jest.fn(async (entity: BalanceEntity) => {
      store.set(key(entity), entity);
      return entity;
    }),
  };
}

function makeLedgerRepo() {
  const rows: BalanceLedgerEntity[] = [];
  return {
    rows,
    find: jest.fn(async () => rows.slice()),
    create: jest.fn((data: BalanceLedgerEntity) => data),
    save: jest.fn(async (entity: BalanceLedgerEntity) => {
      rows.push(entity);
      return entity;
    }),
  };
}

describe('BalanceService', () => {
  let balanceRepo: ReturnType<typeof makeBalanceRepo>;
  let ledgerRepo: ReturnType<typeof makeLedgerRepo>;
  let svc: BalanceService;

  beforeEach(() => {
    balanceRepo = makeBalanceRepo();
    ledgerRepo = makeLedgerRepo();
    svc = new BalanceService(
      balanceRepo as unknown as never,
      ledgerRepo as unknown as never,
    );
  });

  async function seed(total = 10) {
    await svc.load({
      employeeId: 'e1',
      locationId: 'l1',
      balanceType: 'ANNUAL',
      totalBalance: total,
      sourceSystem: 'WORKDAY',
      correlationId: 'c1',
    });
  }

  it('BR-001: balance is scoped by employee+location+type and load writes ledger', async () => {
    await seed(15);
    const b = await svc.getCurrent('e1', 'l1', 'ANNUAL');
    expect(b.totalBalance).toBe(15);
    expect(b.availableBalance).toBe(15);
    expect(ledgerRepo.rows.find((r) => r.operation === 'LOAD')).toBeDefined();
  });

  it('BR-004: reserve cannot exceed available balance', async () => {
    await seed(5);
    await expect(
      svc.reserve('e1', 'l1', 'ANNUAL', 6, 'c1', 'req-1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('reserve → consume → release invariants', async () => {
    await seed(10);

    await svc.reserve('e1', 'l1', 'ANNUAL', 3, 'c1', 'r1');
    let b = await svc.getCurrent('e1', 'l1', 'ANNUAL');
    expect(b.reservedBalance).toBe(3);
    expect(b.availableBalance).toBe(7);

    await svc.consume('e1', 'l1', 'ANNUAL', 3, 'c1', 'r1');
    b = await svc.getCurrent('e1', 'l1', 'ANNUAL');
    expect(b.reservedBalance).toBe(0);
    expect(b.usedBalance).toBe(3);
    expect(b.availableBalance).toBe(7);

    await svc.reserve('e1', 'l1', 'ANNUAL', 2, 'c1', 'r2');
    await svc.release('e1', 'l1', 'ANNUAL', 2, 'c1', 'r2');
    b = await svc.getCurrent('e1', 'l1', 'ANNUAL');
    expect(b.reservedBalance).toBe(0);
    expect(b.availableBalance).toBe(7);
  });

  it('consume requires a prior reservation', async () => {
    await seed(5);
    await expect(
      svc.consume('e1', 'l1', 'ANNUAL', 1, 'c1', 'r1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('release without reservation rejects', async () => {
    await seed(5);
    await expect(
      svc.release('e1', 'l1', 'ANNUAL', 1, 'c1', 'r1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('getCurrent throws NotFound when balance is missing', async () => {
    await expect(svc.getCurrent('ghost', 'l1', 'ANNUAL')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('BR-010: getWithFreshness attaches FRESH/RECENT/STALE/EXPIRED + confidence', async () => {
    await seed(8);
    const b = await svc.getWithFreshness('e1', 'l1', 'ANNUAL');
    expect(b.freshness).toMatch(/FRESH|RECENT|STALE|EXPIRED/);
    expect(b.confidence).toBeGreaterThanOrEqual(0);
    expect(b.confidence).toBeLessThanOrEqual(1);
  });

  it('optimistic version increments on every mutation', async () => {
    await seed(10);
    await svc.reserve('e1', 'l1', 'ANNUAL', 1, 'c1', 'r1');
    await svc.reserve('e1', 'l1', 'ANNUAL', 1, 'c1', 'r2');
    const b = await svc.getCurrent('e1', 'l1', 'ANNUAL');
    expect(b.version).toBeGreaterThan(1);
  });
});
