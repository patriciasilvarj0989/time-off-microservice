import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReconciliationJobEntity } from '../../entities/reconciliation-job.entity';
import { BalanceModule } from '../balance/balance.module';
import { HcmSyncModule } from '../hcm-sync/hcm-sync.module';
import { ReconciliationController } from './reconciliation.controller';
import { ReconciliationService } from './reconciliation.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ReconciliationJobEntity]),
    BalanceModule,
    HcmSyncModule,
  ],
  controllers: [ReconciliationController],
  providers: [ReconciliationService],
  exports: [ReconciliationService],
})
export class ReconciliationModule {}
