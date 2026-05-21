import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('balance_ledger')
@Index(['employeeId', 'createdAt'])
export class BalanceLedgerEntity {
  @PrimaryColumn('varchar')
  id: string;

  @Column('varchar')
  employeeId: string;

  @Column('varchar')
  locationId: string;

  @Column('varchar')
  balanceType: string;

  @Column('varchar')
  operation: string; // LOAD, RESERVE, CONSUME, RELEASE, SYNC

  @Column('decimal', { precision: 10, scale: 2 })
  delta: number;

  @Column('text', { nullable: true })
  reason: string | null;

  @Column('varchar')
  correlationId: string;

  @Column('varchar', { nullable: true })
  causationId: string | null;

  @Column('varchar', { nullable: true })
  requestId: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
