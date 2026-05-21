export const LOGGER_PORT = Symbol('LoggerPort');
export const METRICS_PORT = Symbol('MetricsPort');
export const TRACING_PORT = Symbol('TracingPort');
export const HEALTH_PORT = Symbol('HealthCheckPort');

export interface LogFields {
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  correlationId?: string;
  causationId?: string;
  [extra: string]: unknown;
}

export interface LoggerPort {
  log(fields: LogFields): void;
}

export interface MetricsPort {
  incrementCounter(name: string, labels?: Record<string, string>): void;
  observeHistogram(
    name: string,
    value: number,
    labels?: Record<string, string>,
  ): void;
  setGauge(name: string, value: number, labels?: Record<string, string>): void;
  snapshot(): Record<string, unknown>;
}

export interface Span {
  end(attributes?: Record<string, unknown>): void;
}

export interface TracingPort {
  startSpan(name: string, attributes?: Record<string, unknown>): Span;
}

export type HealthStatus = 'OK' | 'DEGRADED' | 'DOWN';

export interface HealthCheckPort {
  name: string;
  check(): Promise<{ status: HealthStatus; detail?: Record<string, unknown> }>;
}
