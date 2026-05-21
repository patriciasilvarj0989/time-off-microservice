import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from '../app-factory';

describe('Developer landing page (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('does not expose a raw 404 at root and links core reviewer tools', async () => {
    await request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Content-Type', /html/)
      .expect((res: any) => {
        expect(res.text).toContain('ExampleHR Time-Off Microservice');
        expect(res.text).toContain('/docs');
        expect(res.text).toContain('/admin-dashboard');
        expect(res.text).toContain('/mock-hcm/health');
      });
  });
});
