import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('concurrent submission (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
    await request(app.getHttpServer())
      .post('/api/v1/balances/load')
      .send({
        employeeId: 'emp-conc',
        locationId: 'loc-1',
        balanceType: 'ANNUAL',
        totalBalance: 5,
      })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('BR-004: parallel submissions never overspend balance', async () => {
    // 10 parallel non-overlapping requests asking 2 days each; balance is 5.
    // The total reserved across whichever ones succeed must never exceed 5,
    // and at least one must be rejected (since 10 × 2 > 5).
    const reqs = Array.from({ length: 10 }, (_, i) => {
      const month = String(i + 1).padStart(2, '0');
      return request(app.getHttpServer())
        .post('/api/v1/time-off/requests')
        .send({
          employeeId: 'emp-conc',
          locationId: 'loc-1',
          timeOffType: 'ANNUAL',
          startDate: `2026-${month}-01`,
          endDate: `2026-${month}-02`,
          requestedBy: `user-${i}`,
        });
    });
    const settled = await Promise.allSettled(reqs);
    const results = settled
      .filter((r): r is PromiseFulfilledResult<request.Response> => r.status === 'fulfilled')
      .map((r) => r.value);
    const transportFailures = settled.filter((r) => r.status === 'rejected');
    const successes = results.filter((r) => r.status >= 200 && r.status < 300);
    const rejections = results.filter((r) => r.status >= 400);
    expect(rejections.length + transportFailures.length).toBeGreaterThan(0);

    const balance = await request(app.getHttpServer())
      .get('/api/v1/balances/emp-conc/loc-1/ANNUAL')
      .expect(200);
    const total = Number(balance.body.totalBalance);
    const reserved = Number(balance.body.reservedBalance);
    const used = Number(balance.body.usedBalance);
    const available = Number(balance.body.availableBalance);

    // Core BR-004 invariant: we never go negative on availability.
    expect(reserved + used).toBeLessThanOrEqual(total);
    expect(available).toBeGreaterThanOrEqual(0);
    // Reserved capacity matches the count of successful submissions.
    expect(reserved).toBe(successes.length * 2);
  });
});
