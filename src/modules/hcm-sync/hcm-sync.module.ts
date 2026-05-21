import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HcmSyncJobEntity } from '../../entities/hcm-sync-job.entity';
import { BalanceModule } from '../balance/balance.module';
import { HcmClient } from './hcm.client';
import { HcmSyncController } from './hcm-sync.controller';
import { HcmSyncService } from './hcm-sync.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([HcmSyncJobEntity]),
    BalanceModule,
  ],
  controllers: [HcmSyncController],
  providers: [HcmClient, HcmSyncService],
  exports: [HcmSyncService, HcmClient],
})
export class HcmSyncModule {}
