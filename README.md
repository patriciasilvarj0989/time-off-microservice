# ExampleHR Time-Off Microservice

A production-minded NestJS take-home implementation for managing time-off requests while keeping local balances consistent with an external HCM system such as Workday, SAP or Oracle HCM.

This repository is intentionally built as a **modular monolith with microservice boundaries**. That keeps the assessment easy to run locally while demonstrating how the bounded contexts can later be split into deployable services.

## What is implemented

- Time-off request lifecycle: submit, approve, reject, cancel and query.
- Balance model scoped by `employeeId + locationId + balanceType`.
- Balance reservation, consumption, release and append-only ledger.
- HCM realtime sync and batch sync.
- Mock HCM endpoints that simulate source-of-truth behaviour.
- Drift detection and reconciliation jobs.
- Audit events for lifecycle transitions.
- Outbox event log for replay-safe processing.
- Idempotency records for duplicate request protection.
- Correlation IDs for troubleshooting.
- Data-quality scoring, lineage metadata and business-rules registry.
- Admin operational API and lightweight HTML dashboard.
- Swagger/OpenAPI at `/docs` and exportable `docs/openapi.json`.
- Unit and E2E tests focused on business risk, not fake coverage.

## Architecture snapshot

```text
src/
  adapters/          infrastructure adapters for observability/data-quality/event publishing
  common/            filters/interceptors shared by the API layer
  database/          TypeORM SQL.js configuration and entity registration
  domain/            business rule registry and dimension validation
  entities/          persistence models
  modules/           bounded contexts: time-off, balance, HCM sync, reconciliation, audit, admin
  ports/             hexagonal interfaces
  reliability/       framework-agnostic-ish primitives: fingerprint, event envelope, idempotency, outbox
  main.ts            bootstrap, validation, Swagger and routing
```

## Runtime design choice

The service uses TypeORM with the `sqljs` driver by default. `sql.js` is SQLite compiled to JavaScript/WASM, so reviewers do not need native build tools on Windows to run the project.

This avoids the classic `sqlite3` native compilation trap during a take-home review while preserving SQLite semantics for local persistence/testing.

## Prerequisites

- Node.js 18+ recommended. Node 20 LTS is ideal.
- npm 9+.

## Install

```bash
npm install
```

If Windows/npm cache is dirty, use:

```powershell
Remove-Item -Recurse -Force .\node_modules -ErrorAction SilentlyContinue
Remove-Item -Force .\package-lock.json -ErrorAction SilentlyContinue
npm cache verify
npm install
```

## Run all validation

```bash
npm run validate
```

This runs:

```text
unit tests + e2e tests + TypeScript build + OpenAPI JSON export
```

You can run each step separately:

```bash
npm run test
npm run test:e2e
npm run build
npm run swagger:json
```

## Start locally

```bash
npm run start:dev
```

Open:

- Health: http://localhost:3000/health
- Swagger UI: http://localhost:3000/docs
- Admin dashboard: http://localhost:3000/admin-dashboard
- Metrics: http://localhost:3000/metrics

## Quick functional flow

### 1. Load a balance

```bash
curl -X POST http://localhost:3000/api/v1/balances/load \
  -H "Content-Type: application/json" \
  -d '{"employeeId":"emp-001","locationId":"loc-001","balanceType":"ANNUAL","totalBalance":10,"sourceSystem":"WORKDAY"}'
```

### 2. Submit a request

```bash
curl -X POST http://localhost:3000/api/v1/time-off/requests \
  -H "Content-Type: application/json" \
  -H "idempotency-key: request-demo-001" \
  -d '{"employeeId":"emp-001","locationId":"loc-001","timeOffType":"ANNUAL","startDate":"2026-06-01","endDate":"2026-06-02","requestedBy":"emp-001"}'
```

### 3. Approve it

Use the returned request `id`:

```bash
curl -X POST http://localhost:3000/api/v1/time-off/requests/<id>/approve \
  -H "Content-Type: application/json" \
  -d '{"approvedBy":"manager-001"}'
```

### 4. Trigger HCM sync

```bash
curl -X POST http://localhost:3000/api/v1/hcm-sync/batch \
  -H "Content-Type: application/json" \
  -d '{}'
```

### 5. Run reconciliation

```bash
curl -X POST http://localhost:3000/api/v1/reconciliation/run \
  -H "Content-Type: application/json" \
  -d '{"employeeId":"emp-001","locationId":"loc-001","balanceType":"ANNUAL","trigger":"MANUAL"}'
```

## Test strategy

The test suite covers the risks that matter for this problem:

- duplicate submissions with the same idempotency key;
- concurrent submissions that must not overspend balances;
- balance reserve/consume/release invariants;
- HCM failure and drift scenarios;
- reconciliation severity decisions;
- audit events for lifecycle changes;
- operational/admin endpoints.

## Submission zip

Do not include generated or local-only files:

```powershell
Remove-Item -Recurse -Force .\node_modules -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force .\dist -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force .\coverage -ErrorAction SilentlyContinue
Remove-Item -Force .\.env -ErrorAction SilentlyContinue
Compress-Archive -Path .\* -DestinationPath ..\time-off-microservice-submission.zip -Force
```

`.lnk`, `.ink`, `node_modules`, `dist`, `coverage`, `.env`, `desktop.ini` and `Thumbs.db` are ignored.

## Documentation

- `docs/EXECUTIVE_SUMMARY.md`
- `docs/TRD.md`
- `docs/ADR.md`
- `docs/C4.md`
- `docs/API.md`
- `docs/TEST_STRATEGY.md`
- `docs/RUNBOOK.md`
- `docs/openapi.json` generated with `npm run swagger:json`

## Staff-level review path

If you have only a few minutes to evaluate the submission, use this order:

```bash
npm install
npm run validate
npm run start:dev
```

Then open:

- `http://localhost:3000/` — reviewer landing page
- `http://localhost:3000/docs` — Swagger UI
- `http://localhost:3000/admin-dashboard` — operational dashboard
- `http://localhost:3000/mock-hcm/health` — HCM simulator health

For a scripted review, use:

- `requests/demo.http` with the VS Code REST Client extension; or
- `scripts/smoke-test.ps1` after starting the app.

Additional reviewer documents:

- `docs/EVALUATION_CHECKLIST.md`
- `docs/DEMO_SCRIPT.md`
- `docs/SECURITY.md`
- `docs/STAFF_ENGINEER_REVIEW_NOTES.md`

## Honest production-readiness note

This is a production-minded assessment implementation, not a fully deployed production platform. The code intentionally prioritizes deterministic local execution and business-risk coverage. Production evolution would replace SQL.js with PostgreSQL, move critical concurrency control to database/distributed primitives, externalize HCM adapters, and add real authentication/authorization.
