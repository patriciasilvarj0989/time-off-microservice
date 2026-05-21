import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { TimeOffEntity } from '../entities/time-off-request.entity';
import { BalanceEntity } from '../entities/balance-snapshot.entity';
import { BalanceLedgerEntity } from '../entities/balance-ledger.entity';
import { HcmSyncJobEntity } from '../entities/hcm-sync-job.entity';
import { ReconciliationJobEntity } from '../entities/reconciliation-job.entity';
import { AuditEventEntity } from '../entities/audit-event.entity';
import { IdempotencyRecordEntity } from '../entities/idempotency-record.entity';
import { OutboxEventEntity } from '../entities/outbox-event.entity';

export const ENTITIES = [
  TimeOffEntity,
  BalanceEntity,
  BalanceLedgerEntity,
  HcmSyncJobEntity,
  ReconciliationJobEntity,
  AuditEventEntity,
  IdempotencyRecordEntity,
  OutboxEventEntity,
];

const dbDriver = process.env.DATABASE_DRIVER || 'sqljs';
const dbPath = process.env.DATABASE_PATH || './data/timeoff.db';

const dataSourceOptions: DataSourceOptions =
  dbDriver === 'sqlite'
    ? {
        type: 'sqlite',
        database: dbPath,
        synchronize: false,
        logging: process.env.NODE_ENV === 'development',
        entities: ENTITIES,
        migrations: ['src/database/migrations/*.ts'],
        subscribers: [],
      }
    : {
        type: 'sqljs',
        autoSave: false,
        synchronize: true,
        logging: false,
        entities: ENTITIES,
        migrations: [],
        subscribers: [],
      };

export const AppDataSource = new DataSource(dataSourceOptions);
