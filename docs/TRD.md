# Technical Requirements Document — Time-Off Microservice

## 1. Problem statement

ExampleHR allows employees to request time off. HCM remains the source of truth for employee balances and dimensions. The system must keep local state useful for fast UX while staying defensively aligned with HCM.

## 2. Personas

- Employee: wants accurate balance and instant feedback.
- Manager: wants safe approvals based on valid data.
- Operations/Admin: wants drift visibility, auditability and troubleshooting tools.

## 3. Functional requirements

### FR-1 — Balance scope

Balances shall be scoped by `employeeId`, `locationId` and `balanceType`.

### FR-2 — Time-off lifecycle

The service shall support submit, approve, reject, cancel and query operations.

### FR-3 — Balance protection

Submitting a request shall reserve available balance. Approving shall consume reserved balance. Rejecting/cancelling shall release reserved balance where applicable.

### FR-4 — HCM integration

The service shall provide realtime and batch sync paths from HCM.

### FR-5 — Drift detection

The system shall mark balance snapshots as drifted when HCM state differs from local state.

### FR-6 — Reconciliation

The system shall create reconciliation jobs with severity based on drift magnitude.

### FR-7 — Auditability

Every lifecycle transition shall write an audit event.

### FR-8 — Idempotency

Duplicate submissions with the same idempotency key shall return the previously produced response.

### FR-9 — Observability

Responses shall include correlation IDs and admin endpoints shall expose health, metrics, audit, data quality and reconciliation state.

## 4. Non-functional requirements

- Local execution with `npm install`, `npm run validate`, `npm run start:dev`.
- Clear Swagger/OpenAPI documentation.
- Meaningful automated tests.
- Defensive input validation.
- Low coupling between modules.
- Infrastructure adapters hidden behind ports.

## 5. Architecture

The service is a modular NestJS application with bounded contexts:

- TimeOff: request lifecycle.
- Balance: balance snapshots and ledger.
- HcmSync: source-of-truth synchronization.
- Reconciliation: drift classification and jobs.
- Audit: lifecycle traceability.
- Reliability: event envelope, idempotency, fingerprinting and outbox.
- Admin: operational insight.
- MockHcm: realistic local external system simulator.

## 6. Data model

Main tables:

- `time_off_requests`
- `balance_snapshots`
- `balance_ledger`
- `hcm_sync_jobs`
- `reconciliation_jobs`
- `audit_events`
- `idempotency_records`
- `outbox_events`

## 7. Failure scenarios handled

- Duplicate request submission.
- Request overlap.
- Insufficient balance.
- HCM unavailable.
- HCM/local drift.
- Concurrent submissions.
- Invalid dimensions.
- Rejected approval from invalid lifecycle state.

## 8. Alternatives considered

### Direct distributed transaction with HCM

Rejected. HCM systems rarely support strong distributed transactions with external consumers, and the latency/availability trade-off would be poor.

### Blind batch overwrite

Rejected. It would hide conflicts and potentially erase newer local lifecycle actions.

### Modular monolith now, distributed services later

Accepted. It keeps the assessment runnable while preserving extraction boundaries.
