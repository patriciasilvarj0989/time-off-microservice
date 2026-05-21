import { Injectable } from '@nestjs/common';
import {
  collectDefaultMetrics,
  Counter,
  Histogram,
  Registry,
} from 'prom-client';

@Injectable()
export class MetricsService {
  readonly registry: Registry;
  readonly httpRequests: Counter<string>;
  readonly httpDuration: Histogram<string>;
  readonly timeOffStateTransitions: Counter<string>;
  readonly outboxPublished: Counter<string>;
  readonly hcmSyncErrors: Counter<string>;
  readonly reconciliationDrift: Histogram<string>;

  constructor() {
    this.registry = new Registry();
    this.registry.setDefaultLabels({ app: 'time-off-microservice' });
    collectDefaultMetrics({ register: this.registry });

    this.httpRequests = new Counter({
      name: 'http_requests_total',
      help: 'Total HTTP requests',
      labelNames: ['method', 'route', 'status'],
      registers: [this.registry],
    });
    this.httpDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'HTTP request duration in seconds',
      labelNames: ['method', 'route', 'status'],
      buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
      registers: [this.registry],
    });
    this.timeOffStateTransitions = new Counter({
      name: 'time_off_state_transitions_total',
      help: 'Total time-off state transitions',
      labelNames: ['from', 'to'],
      registers: [this.registry],
    });
    this.outboxPublished = new Counter({
      name: 'outbox_events_published_total',
      help: 'Total outbox events published',
      labelNames: ['event_type'],
      registers: [this.registry],
    });
    this.hcmSyncErrors = new Counter({
      name: 'hcm_sync_errors_total',
      help: 'Total HCM sync errors',
      labelNames: ['sync_type'],
      registers: [this.registry],
    });
    this.reconciliationDrift = new Histogram({
      name: 'reconciliation_drift_amount',
      help: 'Drift between local and HCM balances',
      labelNames: ['severity'],
      buckets: [0, 0.5, 1, 2, 5, 10, 25, 100],
      registers: [this.registry],
    });
  }

  async render(): Promise<string> {
    return this.registry.metrics();
  }
}
