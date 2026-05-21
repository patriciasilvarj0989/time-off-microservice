import { Injectable } from '@nestjs/common';
import { LineageEdge, LineagePort } from '../../ports/data-quality.ports';

@Injectable()
export class InMemoryLineageTracker implements LineagePort {
  private readonly edges: LineageEdge[] = [];

  constructor() {
    this.seed();
  }

  record(edge: Omit<LineageEdge, 'recordedAt'>): void {
    this.edges.push({ ...edge, recordedAt: new Date().toISOString() });
    if (this.edges.length > 1000) this.edges.shift();
  }

  edgesFor(node: string): LineageEdge[] {
    return this.edges.filter((e) => e.from === node || e.to === node);
  }

  all(): LineageEdge[] {
    return this.edges.slice();
  }

  private seed(): void {
    this.record({
      from: 'HCM (Workday/SAP)',
      to: 'balance_snapshots',
      via: 'hcm-sync.batch',
    });
    this.record({
      from: 'HCM (Workday/SAP)',
      to: 'balance_snapshots',
      via: 'hcm-sync.realtime',
    });
    this.record({
      from: 'balance_snapshots',
      to: 'time_off_requests',
      via: 'balance.reserve',
    });
    this.record({
      from: 'time_off_requests',
      to: 'audit_events',
      via: 'lifecycle.transition',
    });
    this.record({
      from: 'time_off_requests',
      to: 'outbox_events',
      via: 'outbox.append',
    });
    this.record({
      from: 'balance_snapshots',
      to: 'reconciliation_jobs',
      via: 'reconciliation.run',
    });
  }
}
