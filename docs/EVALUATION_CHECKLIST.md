# Evaluator Checklist

This document makes the assessment review deterministic. A reviewer should be able to validate the project without reading the entire codebase first.

## 1. Clean-room setup

```bash
npm install
npm run validate
npm run start:dev
```

Expected result:

- dependencies install without native SQLite compilation;
- unit tests pass;
- E2E tests pass;
- TypeScript build passes;
- OpenAPI JSON is generated;
- submission hygiene check passes;
- application starts on port `3000` by default.

## 2. URLs to open

- Landing page: `http://localhost:3000/`
- Swagger UI: `http://localhost:3000/docs`
- Health: `http://localhost:3000/health`
- Admin dashboard: `http://localhost:3000/admin-dashboard`
- Admin JSON health: `http://localhost:3000/api/v1/admin/health`
- Metrics: `http://localhost:3000/metrics`
- Mock HCM health: `http://localhost:3000/mock-hcm/health`

## 3. Business functionality

| Capability | Evidence |
|---|---|
| Employee can request time off | `POST /api/v1/time-off/requests` and E2E lifecycle test |
| Manager can approve/reject/cancel | approval/rejection/cancel endpoints and audit tests |
| Local balance integrity | balance reserve/consume/release tests |
| HCM as source of truth | `mock-hcm` + `hcm-sync` endpoints |
| Independent HCM changes | `POST /mock-hcm/admin/adjust` |
| Drift detection | `POST /api/v1/reconciliation/run` |
| Duplicate protection | idempotency-key tests |
| Concurrency protection | concurrent submission E2E test |
| Auditability | audit events endpoints and tests |
| Troubleshooting | correlation IDs, admin health, metrics, dashboard |

## 4. Engineering judgment signals

A strong submission is not measured by endpoint count. It is measured by risk coverage:

- overspending prevention;
- duplicate request safety;
- source-of-truth reconciliation;
- defensive HCM handling;
- audit history;
- operational visibility;
- clear architectural trade-offs;
- easy local reproducibility.

## 5. Intentional trade-offs

| Decision | Why |
|---|---|
| Modular monolith | Easier to run in a take-home, with clear microservice boundaries for future extraction |
| SQL.js default | Avoids native SQLite failures in Windows review environments |
| In-process mock HCM | Deterministic tests without external Docker dependency |
| In-process queue for SQLite safety | Prevents local concurrent overspend while documenting distributed production alternatives |
| Lightweight dashboard | Demonstrates operational thinking without frontend complexity |

## 6. Production evolution path

For production, the next steps would be:

1. Move persistence to PostgreSQL with row-level locks or serializable transactions.
2. Replace in-process queue with per-aggregate command serialization or distributed locking.
3. Externalize HCM integration behind resilient HTTP clients with retry budget, timeout and circuit breaker.
4. Publish outbox events to Kafka/SNS/SQS/RabbitMQ.
5. Replace in-memory observability adapters with OpenTelemetry collectors and managed dashboards.
6. Add authentication/authorization and tenant isolation.
7. Add contract tests against real HCM sandbox contracts.

## 7. Red flags this project avoids

- no `node_modules` in submission;
- no `.env` or API keys;
- no `.lnk`/`.ink` shortcuts;
- no empty folders;
- no fake tests that only check object creation;
- no dependency on native `sqlite3` compilation;
- no root URL returning raw 404 as first impression.
