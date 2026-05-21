import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('reconciliation against HCM-independent change (e2e)', () => {
  let app: INestApplication;
  let port: number;

  beforeAll(async () => {
    app = await createTestApp();
    await app.listen(0);
    const addr = app.getHttpServer().address();
    port = typeof addr === 'object' && addr ? addr.port : 0;
    process.env.HCM_BASE_URL = `http://127.0.0.1:${port}/mock-hcm`;

    // Sync local balance from HCM
    await request(app.getHttpServer())
      .post('/api/v1/hcm-sync/batch')
      .send({ employeeId: 'emp-001' })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('BR-012: independent HCM change is detected by reconciliation and downgrades confidence', async () => {
    // HCM changes balance without ExampleHR knowing (anniversary bonus).
    await request(app.getHttpServer())
      .post('/mock-hcm/admin/adjust')
      .send({
        employeeId: 'emp-001',
        locationId: 'loc-001',
        balanceType: 'ANNUAL',
        newTotalBalance: 30,
        reason: 'ANNIVERSARY_BONUS',
      })
      .expect(200);

    const recon = await request(app.getHttpServer())
      .post('/api/v1/reconciliation/run')
      .send({
        employeeId: 'emp-001',
        locationId: 'loc-001',
        balanceType: 'ANNUAL',
      })
      .expect(201);

    expect(recon.body.drift).toBeGreaterThan(0);
    expect(recon.body.job.status).toMatch(/CONFLICT|MANUAL_REVIEW/);
    expect(recon.body.job.driftSeverity).toMatch(/MEDIUM|HIGH|CRITICAL/);
  });
});
