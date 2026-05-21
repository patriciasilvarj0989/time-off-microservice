import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('admin endpoints (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/admin/health returns status', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/admin/health')
      .expect(200);
    expect(res.body.status).toMatch(/OK|DEGRADED|DOWN/);
    expect(res.body.businessRules).toBeGreaterThanOrEqual(10);
  });

  it('GET /api/v1/admin/data-quality returns datasets + lineage', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/admin/data-quality')
      .expect(200);
    expect(Array.isArray(res.body.datasets)).toBe(true);
    expect(res.body.datasets.length).toBeGreaterThan(0);
    expect(res.body.datasets[0]).toHaveProperty('score');
    expect(Array.isArray(res.body.lineage)).toBe(true);
  });

  it('GET /api/v1/admin/business-rules lists the registry', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/admin/business-rules')
      .expect(200);
    expect(res.body.length).toBeGreaterThanOrEqual(10);
    expect(res.body[0].id).toMatch(/^BR-\d+/);
  });

  it('correlation id is echoed back on responses', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/admin/health')
      .set('x-correlation-id', 'c-test-123')
      .expect(200);
    expect(res.headers['x-correlation-id']).toBe('c-test-123');
  });

  it('GET /admin-dashboard returns the lightweight operational dashboard', async () => {
    const res = await request(app.getHttpServer())
      .get('/admin-dashboard')
      .expect(200);
    expect(res.text).toContain('ExampleHR Time-Off Admin Dashboard');
    expect(res.text).toContain('/api/v1/admin/health');
  });

});
