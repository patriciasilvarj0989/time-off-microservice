import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { ReliabilityModule } from './reliability/reliability.module';
import { TimeOffModule } from './modules/time-off/time-off.module';
import { BalanceModule } from './modules/balance/balance.module';
import { HcmSyncModule } from './modules/hcm-sync/hcm-sync.module';
import { ReconciliationModule } from './modules/reconciliation/reconciliation.module';
import { AuditModule } from './modules/audit/audit.module';
import { AdminModule } from './modules/admin/admin.module';
import { ObservabilityModule } from './modules/observability/observability.module';
import { MockHcmModule } from './modules/mock-hcm/mock-hcm.module';
import { AdaptersModule } from './adapters/adapters.module';
import { envValidationSchema } from './env.validation';
import { CorrelationIdInterceptor } from './common/interceptors/correlation-id.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { MetricsInterceptor } from './modules/observability/metrics.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    AdaptersModule,
    ReliabilityModule,
    ObservabilityModule,
    TimeOffModule,
    BalanceModule,
    HcmSyncModule,
    ReconciliationModule,
    AuditModule,
    AdminModule,
    MockHcmModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_INTERCEPTOR, useClass: CorrelationIdInterceptor },
    { provide: APP_INTERCEPTOR, useClass: MetricsInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
