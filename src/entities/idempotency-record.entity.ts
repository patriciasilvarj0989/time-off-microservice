import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('idempotency_records')
export class IdempotencyRecordEntity {
  @PrimaryColumn('varchar')
  id: string;

  @Column('varchar', { unique: true })
  idempotencyKey: string;

  @Column('varchar')
  operation: string;

  @Column('varchar')
  userId: string;

  @Column('simple-json')
  requestPayload: any;

  @Column('simple-json')
  responsePayload: any;

  @Column('varchar')
  status: string; // SUCCESS, FAILURE

  @Column('datetime')
  expiresAt: string;

  @CreateDateColumn()
  createdAt: Date;
}
