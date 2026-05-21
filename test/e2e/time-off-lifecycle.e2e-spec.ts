import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('time-off lifecycle (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
    await request(app.getHttpServer())
      .post('/api/v1/balances/load')
      .send({
        employeeId: 'emp-100',
        locationId: 'loc-1',
        balanceType: 'ANNUAL',
        totalBalance: 10,
      })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('BR-001 + BR-010: balance lookup is scoped by employee+location with freshness', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/balances/emp-100/loc-1')
      .expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      employeeId: 'emp-100',
      locationId: 'loc-1',
      balanceType: 'ANNUAL',
    });
    expect(res.body[0].freshness).toMatch(/FRESH|RECENT|STALE|EXPIRED/);
    expect(res.body[0].confidence).toBeGreaterThanOrEqual(0);
  });

  it('BR-003 + BR-009: rejects invalid dimension', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .send({
        employeeId: 'bad id!!',
        locationId: 'loc-1',
        timeOffType: 'ANNUAL',
        startDate: '2026-08-01',
        endDate: '2026-08-02',
        requestedBy: 'user-1',
      })
      .expect(400);
  });

  it('submits, approves, and audits a request', async () => {
    const submit = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .send({
        employeeId: 'emp-100',
        locationId: 'loc-1',
        timeOffType: 'ANNUAL',
        startDate: '2026-07-01',
        endDate: '2026-07-03',
        requestedBy: 'user-1',
      })
      .expect(201);
    expect(submit.body.status).toBe('SUBMITTED');
    expect(submit.body.durationDays).toBe(3);

    const approve = await request(app.getHttpServer())
      .post(`/api/v1/time-off/requests/${submit.body.id}/approve`)
      .send({ approvedBy: 'manager-1' })
      .expect(200);
    expect(approve.body.status).toBe('APPROVED');

    const audit = await request(app.getHttpServer())
      .get(`/api/v1/admin/audit-events/aggregate/${submit.body.id}`)
      .expect(200);
    const types = audit.body.map((a: { eventType: string }) => a.eventType);
    expect(types).toEqual(
      expect.arrayContaining(['TimeOffSubmitted', 'TimeOffApproved']),
    );
  });

  it('BR-004: prevents overspending balance', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .send({
        employeeId: 'emp-100',
        locationId: 'loc-1',
        timeOffType: 'ANNUAL',
        startDate: '2026-09-01',
        endDate: '2026-12-31',
        requestedBy: 'user-1',
      });
    expect(res.status).toBe(409);
    expect(res.body.detail).toMatch(/Insufficient/);
  });

  it('BR-005: duplicate idempotency-key returns cached response', async () => {
    const payload = {
      employeeId: 'emp-100',
      locationId: 'loc-1',
      timeOffType: 'SICK',
      startDate: '2026-06-01',
      endDate: '2026-06-02',
      requestedBy: 'user-1',
    };
    await request(app.getHttpServer())
      .post('/api/v1/balances/load')
      .send({
        employeeId: 'emp-100',
        locationId: 'loc-1',
        balanceType: 'SICK',
        totalBalance: 5,
      })
      .expect(201);
    const first = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .set('idempotency-key', 'dup-key-123')
      .send(payload)
      .expect(201);
    const second = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .set('idempotency-key', 'dup-key-123')
      .send(payload)
      .expect(201);
    expect(second.headers['x-idempotent-replay']).toBe('true');
    expect(second.body.id).toBe(first.body.id);
  });
});
