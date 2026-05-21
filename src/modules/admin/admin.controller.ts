import { Controller, Get, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OutboxService } from '../../reliability/outbox.service';
import { OutboxDispatcher } from '../../reliability/outbox.dispatcher';
import { ReconciliationService } from '../reconciliation/reconciliation.service';
import { AuditService } from '../audit/audit.service';
import { BalanceEntity } from '../../entities/balance-snapshot.entity';
import { AuditEventEntity } from '../../entities/audit-event.entity';
import { ReconciliationJobEntity } from '../../entities/reconciliation-job.entity';
import { OutboxEventEntity } from '../../entities/outbox-event.entity';
import {
  DATA_CATALOG_PORT,
  DATA_QUALITY_PORT,
  LINEAGE_PORT,
  DataCatalogPort,
  DataQualityPort,
  LineagePort,
} from '../../ports/data-quality.ports';
import {
  METRICS_PORT,
  MetricsPort,
} from '../../ports/observability.ports';
import { BUSINESS_RULES } from '../../domain/business-rules.registry';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly outbox: OutboxService,
    private readonly dispatcher: OutboxDispatcher,
    private readonly reconciliation: ReconciliationService,
    private readonly audit: AuditService,
    @InjectRepository(BalanceEntity)
    private readonly balances: Repository<BalanceEntity>,
    @InjectRepository(AuditEventEntity)
    private readonly auditRepo: Repository<AuditEventEntity>,
    @InjectRepository(ReconciliationJobEntity)
    private readonly reconRepo: Repository<ReconciliationJobEntity>,
    @InjectRepository(OutboxEventEntity)
    private readonly outboxRepo: Repository<OutboxEventEntity>,
    @Inject(DATA_QUALITY_PORT)
    private readonly quality: DataQualityPort,
    @Inject(DATA_CATALOG_PORT)
    private readonly catalog: DataCatalogPort,
    @Inject(LINEAGE_PORT)
    private readonly lineage: LineagePort,
    @Inject(METRICS_PORT)
    private readonly metrics: MetricsPort,
  ) {}

  @Get('health')
  @ApiOperation({ summary: 'Detailed health/readiness summary' })
  async health() {
    const [balances, outbox, drift] = await Promise.all([
      this.balances.count(),
      this.outboxRepo.count({ where: { published: false } }),
      this.reconRepo.count({
        where: [{ status: 'CONFLICT' }, { status: 'MANUAL_REVIEW' }],
      }),
    ]);
    const status =
      drift > 5 || outbox > 100 ? 'DEGRADED' : 'OK';
    return {
      status,
      checks: {
        database: 'OK',
        balanceCount: balances,
        outboxBacklog: outbox,
        unresolvedDrift: drift,
      },
      businessRules: BUSINESS_RULES.length,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('data-quality')
  @ApiOperation({
    summary:
      'Data quality scores per dataset (BR-008/BR-010) + catalog + lineage',
  })
  async dataQuality() {
    const datasets = this.catalog.list();
    const scores = await Promise.all(
      datasets.map(async (ds) => {
        let lastUpdatedAt: string | undefined;
        let drift = 0;
        if (ds.name === 'balance_snapshots') {
          const latest = await this.balances.find({
            order: { updatedAt: 'DESC' },
            take: 1,
          });
          lastUpdatedAt = latest[0]?.updatedAt?.toISOString();
          const drifted = await this.balances.count({
            where: { syncStatus: 'DRIFTED' },
          });
          drift = drifted;
        }
        const score = this.quality.score({
          dataset: ds.name,
          lastUpdatedAt,
          completenessRatio: 1,
          driftMagnitude: drift,
        });
        this.quality.record(score);
        return { ...ds, score };
      }),
    );
    return {
      datasets: scores,
      lineage: this.lineage.all(),
      businessRules: BUSINESS_RULES,
    };
  }

  @Get('reconciliation')
  @ApiOperation({ summary: 'List recent reconciliation jobs' })
  reconciliationJobs(@Query('limit') limit?: string) {
    return this.reconciliation.listJobs(
      limit ? parseInt(limit, 10) || 50 : 50,
    );
  }

  @Get('audit-events')
  @ApiOperation({ summary: 'List recent audit events (BR-006)' })
  async auditEvents(@Query('limit') limit?: string) {
    const take = limit ? Math.min(parseInt(limit, 10) || 50, 500) : 50;
    return this.auditRepo.find({
      order: { createdAt: 'DESC' },
      take,
    });
  }

  @Get('audit-events/aggregate/:aggregateId')
  @ApiOperation({ summary: 'List audit events for a specific aggregate' })
  auditForAggregate(@Param('aggregateId') aggregateId: string) {
    return this.audit.listForAggregate(aggregateId);
  }

  @Get('outbox/pending')
  @ApiOperation({ summary: 'List unpublished outbox events' })
  pending(@Query('limit') limit?: string) {
    return this.outbox.pending(limit ? parseInt(limit, 10) || 20 : 20);
  }

  @Post('outbox/dispatch')
  @ApiOperation({ summary: 'Manually trigger outbox dispatch' })
  async dispatch() {
    await this.dispatcher.dispatch();
    return { ok: true };
  }

  @Get('metrics-snapshot')
  @ApiOperation({ summary: 'In-memory metrics snapshot (vendor-agnostic)' })
  metricsSnapshot() {
    return this.metrics.snapshot();
  }

  @Get('business-rules')
  @ApiOperation({ summary: 'List business rules registry' })
  rules() {
    return BUSINESS_RULES;
  }
}
