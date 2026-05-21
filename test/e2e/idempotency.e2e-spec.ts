import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('idempotency + replay protection (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
    await request(app.getHttpServer())
      .post('/api/v1/balances/load')
      .send({
        employeeId: 'emp-idem',
        locationId: 'loc-1',
        balanceType: 'ANNUAL',
        totalBalance: 10,
      })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('BR-005: same key + same payload returns the cached response (x-idempotent-replay header)', async () => {
    const payload = {
      employeeId: 'emp-idem',
      locationId: 'loc-1',
      timeOffType: 'ANNUAL',
      startDate: '2026-07-10',
      endDate: '2026-07-11',
      requestedBy: 'user-X',
    };
    const first = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .set('idempotency-key', 'idem-e2e-1')
      .send(payload)
      .expect(201);
    const second = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .set('idempotency-key', 'idem-e2e-1')
      .send(payload)
      .expect(201);
    expect(second.body.id).toBe(first.body.id);
    expect(second.headers['x-idempotent-replay']).toBe('true');
  });

  it('BR-005 replay protection: same key + different payload → 409 ConflictException', async () => {
    const base = {
      employeeId: 'emp-idem',
      locationId: 'loc-1',
      timeOffType: 'ANNUAL',
      startDate: '2026-08-01',
      endDate: '2026-08-02',
      requestedBy: 'user-X',
    };
    await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .set('idempotency-key', 'idem-e2e-2')
      .send(base)
      .expect(201);
    const conflict = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .set('idempotency-key', 'idem-e2e-2')
      .send({ ...base, endDate: '2026-08-05' });
    expect(conflict.status).toBe(409);
    expect(conflict.body.detail).toMatch(/different payload|replay/i);
    expect(conflict.body.correlationId).toBeDefined();
  });
});
