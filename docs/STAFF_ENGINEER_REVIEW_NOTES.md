# Staff Engineer Review Notes

## What this solution demonstrates

This project is designed to show architectural judgment under realistic constraints:

- local reviewer setup must be deterministic;
- HCM remains source of truth;
- local ExampleHR state must be fast enough for UX;
- drift is expected, not exceptional;
- retries and duplicate events are normal distributed-system behavior;
- auditability and troubleshooting are first-class requirements.

## Most important design choice

The system does not pretend that local balances are globally authoritative. It uses local balance snapshots as an operational projection, backed by:

- sync jobs;
- ledger entries;
- reconciliation jobs;
- confidence scoring;
- audit events;
- idempotency records;
- outbox events.

That framing is more important than any specific framework or pattern label.

## What would change at scale

| Current take-home implementation | Production evolution |
|---|---|
| SQL.js local DB | PostgreSQL/Aurora/Cloud SQL with row-level locks |
| In-process critical-section queue | Per-aggregate command queue/distributed lock |
| In-process mock HCM | Real HTTP HCM adapter + contract tests |
| In-memory metrics adapters | OpenTelemetry collector + Prometheus/Grafana/Tempo |
| Lightweight admin HTML | Internal ops UI with authentication and RBAC |
| Modular monolith | Extract HCM sync/reconciliation as workers/services |

## Key discussion points for interview

1. Why eventual consistency is acceptable here.
2. Why HCM must remain source of truth.
3. Why a ledger is safer than only mutable balances.
4. Why idempotency is mandatory for POST requests in distributed systems.
5. Why reconciliation should be observable and auditable.
6. Why SQL.js was selected for deterministic review instead of native sqlite3.
7. What would be required to make concurrency guarantees distributed.
