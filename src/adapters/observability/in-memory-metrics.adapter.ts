import { Injectable } from '@nestjs/common';
import { MetricsPort } from '../../ports/observability.ports';

interface Series {
  counters: Map<string, number>;
  histograms: Map<string, number[]>;
  gauges: Map<string, number>;
}

@Injectable()
export class InMemoryMetricsAdapter implements MetricsPort {
  private readonly state: Series = {
    counters: new Map(),
    histograms: new Map(),
    gauges: new Map(),
  };

  private key(name: string, labels?: Record<string, string>): string {
    if (!labels) return name;
    return (
      name +
      '|' +
      Object.entries(labels)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}=${v}`)
        .join(',')
    );
  }

  incrementCounter(name: string, labels?: Record<string, string>): void {
    const k = this.key(name, labels);
    this.state.counters.set(k, (this.state.counters.get(k) ?? 0) + 1);
  }

  observeHistogram(
    name: string,
    value: number,
    labels?: Record<string, string>,
  ): void {
    const k = this.key(name, labels);
    const arr = this.state.histograms.get(k) ?? [];
    arr.push(value);
    this.state.histograms.set(k, arr);
  }

  setGauge(name: string, value: number, labels?: Record<string, string>): void {
    this.state.gauges.set(this.key(name, labels), value);
  }

  snapshot(): Record<string, unknown> {
    return {
      counters: Object.fromEntries(this.state.counters),
      histograms: Object.fromEntries(
        Array.from(this.state.histograms.entries()).map(([k, v]) => [
          k,
          {
            count: v.length,
            sum: v.reduce((a, b) => a + b, 0),
            avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0,
          },
        ]),
      ),
      gauges: Object.fromEntries(this.state.gauges),
    };
  }
}
