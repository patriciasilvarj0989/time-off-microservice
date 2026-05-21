import { Global, Module } from '@nestjs/common';
import {
  DATA_CATALOG_PORT,
  DATA_QUALITY_PORT,
  LINEAGE_PORT,
} from '../ports/data-quality.ports';
import {
  HEALTH_PORT,
  LOGGER_PORT,
  METRICS_PORT,
  TRACING_PORT,
} from '../ports/observability.ports';
import { EVENT_PUBLISHER_PORT } from '../ports/reliability.ports';
import { ConsoleStructuredLogger } from './observability/console-structured-logger.adapter';
import { InMemoryMetricsAdapter } from './observability/in-memory-metrics.adapter';
import { NoopTracingAdapter } from './observability/noop-tracing.adapter';
import { SimpleDataQualityScorer } from './data-quality/simple-data-quality-scorer';
import { InMemoryDataCatalog } from './data-quality/in-memory-data-catalog';
import { InMemoryLineageTracker } from './data-quality/in-memory-lineage-tracker';
import { InMemoryEventPublisher } from './reliability/in-memory-event-publisher.adapter';

@Global()
@Module({
  providers: [
    ConsoleStructuredLogger,
    InMemoryMetricsAdapter,
    NoopTracingAdapter,
    SimpleDataQualityScorer,
    InMemoryDataCatalog,
    InMemoryLineageTracker,
    InMemoryEventPublisher,
    { provide: LOGGER_PORT, useExisting: ConsoleStructuredLogger },
    { provide: METRICS_PORT, useExisting: InMemoryMetricsAdapter },
    { provide: TRACING_PORT, useExisting: NoopTracingAdapter },
    {
      provide: HEALTH_PORT,
      useValue: [],
    },
    { provide: DATA_QUALITY_PORT, useExisting: SimpleDataQualityScorer },
    { provide: DATA_CATALOG_PORT, useExisting: InMemoryDataCatalog },
    { provide: LINEAGE_PORT, useExisting: InMemoryLineageTracker },
    { provide: EVENT_PUBLISHER_PORT, useExisting: InMemoryEventPublisher },
  ],
  exports: [
    LOGGER_PORT,
    METRICS_PORT,
    TRACING_PORT,
    HEALTH_PORT,
    DATA_QUALITY_PORT,
    DATA_CATALOG_PORT,
    LINEAGE_PORT,
    EVENT_PUBLISHER_PORT,
    InMemoryEventPublisher,
    InMemoryDataCatalog,
    InMemoryLineageTracker,
    SimpleDataQualityScorer,
    InMemoryMetricsAdapter,
  ],
})
export class AdaptersModule {}
