import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('Mock HCM source-of-truth simulator (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('exposes health and deterministic seed balances', async () => {
    await request(app.getHttpServer())
      .get('/mock-hcm/health')
      .expect(200)
      .expect(({ body }: { body: any }) => {
        expect(body.status).toBe('ok');
        expect(body.system).toBe('mock-hcm');
      });

    await request(app.getHttpServer())
      .get('/mock-hcm/balances?employeeId=emp-001')
      .expect(200)
      .expect(({ body }: { body: any }) => {
        expect(Array.isArray(body)).toBe(true);
        expect(body.some((b: any) => b.employeeId === 'emp-001' && b.balanceType === 'ANNUAL')).toBe(true);
      });
  });

  it('simulates independent HCM updates for reconciliation demos', async () => {
    await request(app.getHttpServer())
      .post('/mock-hcm/admin/adjust')
      .send({
        employeeId: 'emp-001',
        locationId: 'loc-001',
        balanceType: 'ANNUAL',
        newTotalBalance: 30,
        reason: 'ANNIVERSARY_BONUS',
      })
      .expect(200)
      .expect(({ body }: { body: any }) => {
        expect(body.updated).toBe(true);
        expect(body.balance.totalBalance).toBe(30);
        expect(body.reason).toBe('ANNIVERSARY_BONUS');
      });

    await request(app.getHttpServer())
      .get('/mock-hcm/balances?employeeId=emp-001')
      .expect(200)
      .expect(({ body }: { body: any }) => {
        const annual = body.find((b: any) => b.balanceType === 'ANNUAL');
        expect(annual.totalBalance).toBe(30);
      });
  });

  it('exposes unreliable and partial HCM modes for defensive integration tests', async () => {
    await request(app.getHttpServer())
      .get('/mock-hcm/balances?mode=unreliable')
      .expect(200)
      .expect(({ body }: { body: any }) => {
        expect(body).toEqual([]);
      });

    await request(app.getHttpServer())
      .get('/mock-hcm/balances?mode=partial')
      .expect(200)
      .expect(({ body }: { body: any }) => {
        expect(body.some((b: any) => b.employeeId === 'broken')).toBe(true);
      });

    await request(app.getHttpServer())
      .get('/mock-hcm/balances?mode=invalid-dim')
      .expect(400);
  });
});
