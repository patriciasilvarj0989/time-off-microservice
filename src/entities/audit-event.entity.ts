import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('audit_events')
@Index(['aggregateId', 'createdAt'])
export class AuditEventEntity {
  @PrimaryColumn('varchar')
  id: string;

  @Column('varchar')
  eventType: string;

  @Column('varchar')
  aggregateId: string;

  @Column('varchar')
  aggregateType: string;

  @Column('varchar')
  actorId: string;

  @Column('varchar')
  action: string;

  @Column('simple-json')
  changes: any;

  @Column('varchar')
  correlationId: string;

  @Column('varchar', { nullable: true })
  causationId: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
