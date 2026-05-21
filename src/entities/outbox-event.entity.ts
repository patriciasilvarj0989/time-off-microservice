import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('outbox_events')
@Index(['published', 'createdAt'])
export class OutboxEventEntity {
  @PrimaryColumn('varchar')
  id: string;

  @Column('varchar')
  aggregateId: string;

  @Column('varchar')
  aggregateType: string;

  @Column('varchar')
  eventType: string;

  @Column('simple-json')
  eventPayload: any;

  @Column('varchar')
  checksum: string;

  @Column('varchar')
  correlationId: string;

  @Column('varchar', { nullable: true })
  causationId: string | null;

  @Column('varchar')
  schemaVersion: string;

  @Column('varchar')
  sourceSystem: string;

  @Column('boolean', { default: false })
  published: boolean;

  @Column('datetime', { nullable: true })
  publishedAt: string | null;

  @Column('integer', { default: 0 })
  retryCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
