import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { AdminDashboardController } from './admin-dashboard.controller';
import { BalanceEntity } from '../../entities/balance-snapshot.entity';
import { AuditEventEntity } from '../../entities/audit-event.entity';
import { ReconciliationJobEntity } from '../../entities/reconciliation-job.entity';
import { OutboxEventEntity } from '../../entities/outbox-event.entity';
import { ReconciliationModule } from '../reconciliation/reconciliation.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BalanceEntity,
      AuditEventEntity,
      ReconciliationJobEntity,
      OutboxEventEntity,
    ]),
    ReconciliationModule,
    AuditModule,
  ],
  controllers: [AdminController, AdminDashboardController],
})
export class AdminModule {}
