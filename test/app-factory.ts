import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';

export async function createTestApp(): Promise<INestApplication> {
  process.env.DATABASE_PATH = ':memory:';
  process.env.HCM_BASE_URL = 'http://localhost:0/mock-hcm';
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.setGlobalPrefix('api/v1', {
    exclude: ['', 'health', 'health/ready', 'metrics', 'mock-hcm', 'mock-hcm/(.*)', 'admin-dashboard'],
  });
  await app.init();
  return app;
}
