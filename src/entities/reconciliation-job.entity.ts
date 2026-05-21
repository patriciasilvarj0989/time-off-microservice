import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('reconciliation_jobs')
export class ReconciliationJobEntity {
  @PrimaryColumn('varchar')
  id: string;

  @Column('varchar')
  employeeId: string;

  @Column('varchar')
  locationId: string;

  @Column('varchar')
  trigger: string; // SCHEDULED, MANUAL, ALERT

  @Column('varchar')
  status: string; // INITIATED, IN_PROGRESS, RESOLVED, CONFLICT, MANUAL_REVIEW

  @Column('decimal', { precision: 10, scale: 2 })
  localBalance: number;

  @Column('decimal', { precision: 10, scale: 2 })
  hcmBalance: number;

  @Column('decimal', { precision: 10, scale: 2 })
  driftAmount: number;

  @Column('varchar')
  driftSeverity: string; // LOW, MEDIUM, HIGH, CRITICAL

  @Column('varchar', { nullable: true })
  resolutionStrategy: string; // CONSERVATIVE, INVESTIGATE, AUTO_RESOLVE

  @Column('datetime', { nullable: true })
  resolvedAt: string | null;

  @Column('varchar')
  correlationId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
