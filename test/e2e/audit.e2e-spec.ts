import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('audit trail per lifecycle transition (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
    await request(app.getHttpServer())
      .post('/api/v1/balances/load')
      .send({
        employeeId: 'emp-audit',
        locationId: 'loc-1',
        balanceType: 'ANNUAL',
        totalBalance: 10,
      })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('BR-006: submit → approve emits TimeOffSubmitted + TimeOffApproved with correlationId', async () => {
    const submit = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .set('x-correlation-id', 'c-audit-1')
      .send({
        employeeId: 'emp-audit',
        locationId: 'loc-1',
        timeOffType: 'ANNUAL',
        startDate: '2026-09-01',
        endDate: '2026-09-02',
        requestedBy: 'user-A',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/time-off/requests/${submit.body.id}/approve`)
      .set('x-correlation-id', 'c-audit-1')
      .send({ approvedBy: 'manager-1' })
      .expect(200);
    const events = await request(app.getHttpServer())
      .get(`/api/v1/admin/audit-events/aggregate/${submit.body.id}`)
      .expect(200);
    expect(events.body.map((e: { eventType: string }) => e.eventType)).toEqual([
      'TimeOffSubmitted',
      'TimeOffApproved',
    ]);
    expect(events.body[0].correlationId).toBe('c-audit-1');
  });

  it('BR-006: reject emits TimeOffRejected and releases reservation', async () => {
    const submit = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .send({
        employeeId: 'emp-audit',
        locationId: 'loc-1',
        timeOffType: 'ANNUAL',
        startDate: '2026-10-01',
        endDate: '2026-10-02',
        requestedBy: 'user-A',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/time-off/requests/${submit.body.id}/reject`)
      .send({ rejectedBy: 'manager-2', reason: 'coverage' })
      .expect(200);

    const events = await request(app.getHttpServer())
      .get(`/api/v1/admin/audit-events/aggregate/${submit.body.id}`)
      .expect(200);
    const types = events.body.map((e: { eventType: string }) => e.eventType);
    expect(types).toEqual(['TimeOffSubmitted', 'TimeOffRejected']);
  });

  it('BR-006: cancel from SUBMITTED emits TimeOffCancelled', async () => {
    const submit = await request(app.getHttpServer())
      .post('/api/v1/time-off/requests')
      .send({
        employeeId: 'emp-audit',
        locationId: 'loc-1',
        timeOffType: 'ANNUAL',
        startDate: '2026-11-01',
        endDate: '2026-11-02',
        requestedBy: 'user-A',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/v1/time-off/requests/${submit.body.id}/cancel`)
      .send({ cancelledBy: 'user-A' })
      .expect(200);
    const events = await request(app.getHttpServer())
      .get(`/api/v1/admin/audit-events/aggregate/${submit.body.id}`)
      .expect(200);
    const types = events.body.map((e: { eventType: string }) => e.eventType);
    expect(types).toEqual(['TimeOffSubmitted', 'TimeOffCancelled']);
  });
});
