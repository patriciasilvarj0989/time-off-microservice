import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('time_off_requests')
@Index(['employeeId', 'startDate', 'endDate'], { unique: true })
@Index(['employeeId', 'status'])
export class TimeOffEntity {
  @PrimaryColumn('varchar')
  id: string;

  @Column('varchar')
  employeeId: string;

  @Column('varchar')
  locationId: string;

  @Column('varchar')
  timeOffType: string; // ANNUAL, SICK, UNPAID

  @Column('date')
  startDate: string;

  @Column('date')
  endDate: string;

  @Column('integer')
  durationDays: number;

  @Column('varchar')
  status: string; // DRAFT, SUBMITTED, APPROVED, REJECTED, CANCELLED, COMPLETED

  @Column('datetime')
  requestedAt: string;

  @Column('varchar')
  requestedBy: string;

  @Column('datetime', { nullable: true })
  approvedAt: string | null;

  @Column('varchar', { nullable: true })
  approvedBy: string | null;

  @Column('text', { nullable: true })
  rejectionReason: string | null;

  @Column('datetime', { nullable: true })
  cancelledAt: string | null;

  @Column('varchar', { nullable: true })
  cancelledBy: string | null;

  @Column('integer', { default: 1 })
  version: number;

  @Column('varchar', { nullable: true })
  reservedBalanceId: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
