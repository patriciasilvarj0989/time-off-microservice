import 'reflect-metadata';
import { writeFileSync, mkdirSync } from 'fs';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import * as pkg from '../package.json';

async function main() {
  process.env.DATABASE_DRIVER = process.env.DATABASE_DRIVER ?? 'sqljs';
  const app = await NestFactory.create(AppModule, { logger: false });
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
  const config = new DocumentBuilder()
    .setTitle('Time-Off Microservice')
    .setDescription('Time-off request lifecycle, HCM sync, balance integrity, audit and reconciliation API')
    .setVersion(pkg.version)
    .addTag('time-off')
    .addTag('balance')
    .addTag('hcm-sync')
    .addTag('reconciliation')
    .addTag('audit')
    .addTag('admin')
    .addTag('mock-hcm')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  mkdirSync('docs', { recursive: true });
  writeFileSync('docs/openapi.json', JSON.stringify(document, null, 2));
  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
