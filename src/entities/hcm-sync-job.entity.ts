import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('hcm_sync_jobs')
export class HcmSyncJobEntity {
  @PrimaryColumn('varchar')
  id: string;

  @Column('varchar')
  syncType: string; // REALTIME, BATCH, INCREMENTAL

  @Column('varchar')
  status: string; // INITIATED, IN_PROGRESS, COMPLETED, FAILED

  @Column('datetime')
  startedAt: string;

  @Column('datetime', { nullable: true })
  completedAt: string | null;

  @Column('integer', { default: 0 })
  balancesSynced: number;

  @Column('integer', { default: 0 })
  errorsCount: number;

  @Column('text', { nullable: true })
  errorDetails: string | null;

  @Column('varchar')
  correlationId: string;

  @CreateDateColumn()
  createdAt: Date;
}
