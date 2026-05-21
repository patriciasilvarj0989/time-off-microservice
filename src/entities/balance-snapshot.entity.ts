import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('balance_snapshots')
@Index(['employeeId', 'locationId', 'balanceType'], { unique: true })
export class BalanceEntity {
  @PrimaryColumn('varchar')
  id: string;

  @Column('varchar')
  employeeId: string;

  @Column('varchar')
  locationId: string;

  @Column('varchar')
  balanceType: string; // ANNUAL, SICK, UNPAID

  @Column('decimal', { precision: 10, scale: 2 })
  totalBalance: number;

  @Column('decimal', { precision: 10, scale: 2 })
  usedBalance: number;

  @Column('decimal', { precision: 10, scale: 2 })
  reservedBalance: number;

  @Column('decimal', { precision: 10, scale: 2 })
  availableBalance: number;

  @Column('datetime')
  lastSyncTimestamp: string;

  @Column('varchar')
  syncStatus: string; // IN_SYNC, STALE, DRIFTED

  @Column('decimal', { precision: 3, scale: 2, default: 1.0 })
  consistencyConfidence: number;

  @Column('varchar')
  sourceSystem: string; // LOCAL, WORKDAY, SAP

  @Column('integer', { default: 1 })
  version: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
