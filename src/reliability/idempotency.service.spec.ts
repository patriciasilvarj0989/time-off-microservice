import { ConflictException } from '@nestjs/common';
import { IdempotencyService } from './idempotency.service';
import { IdempotencyRecordEntity } from '../entities/idempotency-record.entity';

type Repo = {
  store: Map<string, IdempotencyRecordEntity>;
  findOne: jest.Mock;
  create: jest.Mock;
  save: jest.Mock;
};

function makeRepo(): Repo {
  const store = new Map<string, IdempotencyRecordEntity>();
  return {
    store,
    findOne: jest.fn(async ({ where }: { where: { idempotencyKey: string } }) =>
      store.get(where.idempotencyKey) ?? null,
    ),
    create: jest.fn((data: IdempotencyRecordEntity) => data),
    save: jest.fn(async (entity: IdempotencyRecordEntity) => {
      store.set(entity.idempotencyKey, entity);
      return entity;
    }),
  };
}

describe('IdempotencyService', () => {
  it('BR-005: caches the first response and replays it on duplicate key', async () => {
    const repo = makeRepo();
    const svc = new IdempotencyService(repo as unknown as never);
    const handler = jest.fn(async () => ({ id: 'req-1', status: 'SUBMITTED' }));

    const first = await svc.execute(
      'key-1',
      'time-off.submit',
      'user-1',
      { a: 1 },
      handler,
    );
    expect(first.cached).toBe(false);
    expect(handler).toHaveBeenCalledTimes(1);

    const second = await svc.execute(
      'key-1',
      'time-off.submit',
      'user-1',
      { a: 1 },
      handler,
    );
    expect(second.cached).toBe(true);
    expect(second.response).toEqual(first.response);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('BR-005 replay-protection: same key + different payload throws 409 ConflictException', async () => {
    const repo = makeRepo();
    const svc = new IdempotencyService(repo as unknown as never);
    await svc.execute('key-2', 'op', 'u1', { a: 1 }, async () => 'r1');

    await expect(
      svc.execute('key-2', 'op', 'u1', { a: 2 }, async () => 'r2'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('treats payloads with reordered keys as identical', async () => {
    const repo = makeRepo();
    const svc = new IdempotencyService(repo as unknown as never);
    await svc.execute(
      'key-3',
      'op',
      'u1',
      { a: 1, b: 2 },
      async () => 'ok',
    );
    const replay = await svc.execute(
      'key-3',
      'op',
      'u1',
      { b: 2, a: 1 },
      async () => {
        throw new Error('handler must not be re-run');
      },
    );
    expect(replay.cached).toBe(true);
    expect(replay.response).toBe('ok');
  });
});
