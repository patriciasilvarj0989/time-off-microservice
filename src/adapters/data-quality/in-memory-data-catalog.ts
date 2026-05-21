import { Injectable } from '@nestjs/common';
import {
  DataCatalogPort,
  DatasetMetadata,
} from '../../ports/data-quality.ports';

@Injectable()
export class InMemoryDataCatalog implements DataCatalogPort {
  private readonly datasets = new Map<string, DatasetMetadata>();

  constructor() {
    this.seed();
  }

  register(meta: DatasetMetadata): void {
    this.datasets.set(meta.name, meta);
  }

  list(): DatasetMetadata[] {
    return Array.from(this.datasets.values());
  }

  get(name: string): DatasetMetadata | undefined {
    return this.datasets.get(name);
  }

  private seed(): void {
    this.register({
      name: 'balance_snapshots',
      owner: 'exampleHR.time-off',
      sourceSystem: 'HCM (Workday/SAP) → ExampleHR',
      description:
        'Per-employee per-location balance state; refreshed by HCM sync',
      tags: ['core', 'hcm-sourced'],
    });
    this.register({
      name: 'balance_ledger',
      owner: 'exampleHR.time-off',
      sourceSystem: 'ExampleHR internal',
      description:
        'Append-only ledger of balance deltas (LOAD/RESERVE/CONSUME/RELEASE/SYNC)',
      tags: ['append-only', 'audit'],
    });
    this.register({
      name: 'time_off_requests',
      owner: 'exampleHR.time-off',
      sourceSystem: 'ExampleHR internal',
      description: 'Time-off request aggregate',
      tags: ['core'],
    });
    this.register({
      name: 'audit_events',
      owner: 'exampleHR.time-off',
      sourceSystem: 'ExampleHR internal',
      description: 'Lifecycle audit trail',
      tags: ['append-only', 'compliance'],
    });
    this.register({
      name: 'outbox_events',
      owner: 'exampleHR.time-off',
      sourceSystem: 'ExampleHR internal',
      description: 'Transactional outbox for domain events',
      tags: ['reliability'],
    });
  }
}
