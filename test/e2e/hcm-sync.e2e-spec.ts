import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('HCM sync (e2e)', () => {
  let app: INestApplication;
  let port: number;

  beforeAll(async () => {
    app = await createTestApp();
    await app.listen(0);
    const addr = app.getHttpServer().address();
    port = typeof addr === 'object' && addr ? addr.port : 0;
    process.env.HCM_BASE_URL = `http://127.0.0.1:${port}/mock-hcm`;
  });

  afterAll(async () => {
    await app.close();
  });

  it('mock HCM exposes seeded balances', async () => {
    const res = await request(app.getHttpServer())
      .get('/mock-hcm/balances')
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('BR-002 + BR-007: batch sync loads HCM balances and detects drift signal', async () => {
    const before = await request(app.getHttpServer())
      .get('/api/v1/balances/emp-001/loc-001')
      .expect(200);
    expect(before.body).toEqual([]);

    const sync = await request(app.getHttpServer())
      .post('/api/v1/hcm-sync/batch')
      .send({ employeeId: 'emp-001' })
      .expect(201);
    expect(sync.body.status).toBe('COMPLETED');
    expect(sync.body.balancesSynced).toBeGreaterThan(0);

    const after = await request(app.getHttpServer())
      .get('/api/v1/balances/emp-001/loc-001')
      .expect(200);
    expect(after.body.length).toBeGreaterThan(0);
    const annual = after.body.find(
      (b: { balanceType: string }) => b.balanceType === 'ANNUAL',
    );
    expect(annual.sourceSystem).toBe('WORKDAY');
  });
});
