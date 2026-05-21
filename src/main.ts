import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import * as pkg from '../package.json';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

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

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Time-Off Microservice')
    .setDescription(
      'Production-grade Time-Off Management API with reliability, audit, and HCM sync',
    )
    .setVersion(pkg.version)
    .addBearerAuth()
    .addTag('time-off', 'Time-off request lifecycle')
    .addTag('balance', 'Employee balance tracking')
    .addTag('hcm-sync', 'HCM synchronization')
    .addTag('reconciliation', 'Balance reconciliation')
    .addTag('audit', 'Audit trail')
    .addTag('admin', 'Operational endpoints')
    .addTag('mock-hcm', 'Mock HCM for local sync')
    .addTag('health', 'Health checks')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  const logger = new Logger('Bootstrap');
  logger.log(`HTTP listening on http://localhost:${port}`);
  logger.log(`Swagger UI:    http://localhost:${port}/docs`);
  logger.log(`Prometheus:    http://localhost:${port}/metrics`);
}

bootstrap().catch((err) => {
  console.error('Failed to start application:', err);
  process.exit(1);
});
