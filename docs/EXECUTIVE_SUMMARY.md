# Executive Summary — ExampleHR Time-Off Microservice

## Context

ExampleHR is the employee-facing interface for requesting time off, while the external HCM remains the source of truth for employment dimensions and leave balances. The hard part is not CRUD; the hard part is balance integrity across systems that may update independently.

## Proposed solution

This implementation provides a production-minded Time-Off Microservice built with NestJS and SQLite-compatible SQL.js. It manages time-off lifecycle operations, maintains a local balance ledger, synchronizes with a mock HCM, detects drift, exposes reconciliation workflows, and records audit/outbox events for operational traceability.

The solution is implemented as a modular monolith with microservice boundaries. This is deliberate: it is easier to run in a take-home assessment, but the code is organized around bounded contexts that can later be extracted into services.

## Business value

| Objective | How the solution supports it |
| --- | --- |
| Accurate employee balance | Local balance snapshots are refreshed from HCM and protected with ledger invariants. |
| Manager approval confidence | Requests reserve balance before approval and consume balance only on approval. |
| Lower operational risk | Reconciliation detects drift between ExampleHR and HCM. |
| Faster troubleshooting | Correlation IDs, audit events, outbox events and admin endpoints expose transaction lineage. |
| Regression protection | Unit and E2E tests cover lifecycle, idempotency, concurrency, HCM sync, reconciliation and audit. |

## Key operating metrics

Recommended KPIs/SLIs for production:

- Balance inconsistency rate: number of drifted balances / total balances.
- Time-off approval failure rate.
- HCM sync success rate.
- Reconciliation backlog.
- Outbox backlog.
- Duplicate submission replay rate.
- Mean time to recovery (MTTR) for failed syncs.
- Audit completeness: lifecycle transitions with audit event / total lifecycle transitions.

## Expected operational impact

This design should materially reduce manual troubleshooting time because every request, balance update, reconciliation job and emitted event carries correlation metadata. In a production setting, that would support a meaningful MTTR reduction compared with ad hoc log inspection.

The reconciliation workflow also lowers the risk of silent balance corruption. Instead of blindly trusting either ExampleHR or HCM in all situations, the system classifies drift and exposes it for operational handling.

## Cost and complexity

This take-home version uses local SQL.js, so local runtime cost is effectively zero. In production, the main costs would be:

- relational database storage for request/balance/audit/outbox records;
- observability storage for logs, traces and metrics;
- HCM API usage/throughput;
- compute for reconciliation and batch sync jobs.

The architecture intentionally avoids distributed transactions and heavy infrastructure. That keeps cost and operational complexity lower while still giving a credible path to production hardening.

## Trade-offs

| Decision | Benefit | Cost |
| --- | --- | --- |
| Modular monolith | Easy local execution, clear boundaries | Not independently deployable yet |
| Eventual consistency | More resilient to HCM failures | Requires reconciliation and monitoring |
| SQL.js default | Avoids Windows native build issues | Not intended as production storage |
| Outbox event log | Replayability and audit support | Requires dispatch/backlog monitoring |
| Idempotency store | Duplicate protection | Requires retention policy in production |

## Production hardening path

1. Replace SQL.js with PostgreSQL or managed relational storage.
2. Move outbox publishing to Kafka/SQS/RabbitMQ.
3. Replace in-memory adapters with OpenTelemetry/Prometheus/Grafana/Loki deployment.
4. Add HCM-specific anti-corruption adapters per vendor.
5. Add authentication/authorization, RBAC and tenant isolation.
6. Add reconciliation SLAs and incident escalation rules.

## Conclusion

The implementation demonstrates staff-level engineering judgement by focusing on the real business risk: balance integrity under distributed updates, concurrency, partial failure and unreliable external validation.
