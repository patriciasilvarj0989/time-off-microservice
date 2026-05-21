# Architecture Decision Records

## ADR-001 — Modular monolith with microservice boundaries

**Status:** Accepted

The service is packaged as one NestJS application but organized around bounded contexts. This keeps the take-home simple to run while demonstrating realistic microservice extraction seams.

## ADR-002 — SQL.js default instead of native sqlite3

**Status:** Accepted

Native `sqlite3` often fails on Windows/Node combinations without build tools. `sql.js` provides SQLite semantics without native compilation. For production, a managed relational database would replace this adapter.

## ADR-003 — Eventual consistency over distributed transaction

**Status:** Accepted

HCM is external and cannot be assumed to participate in distributed transactions. The system therefore uses defensive validation, audit events, drift detection and reconciliation.

## ADR-004 — Reserve on submit, consume on approve

**Status:** Accepted

Reservation gives employees immediate feedback and prevents managers from approving requests that already exceeded local availability. Approval consumes reserved balance; rejection/cancellation releases it.

## ADR-005 — Idempotency key for request submission

**Status:** Accepted

Duplicate submissions are common in web/mobile UX and retries. The service stores idempotency records and returns cached responses for repeated keys.

## ADR-006 — Outbox table for domain events

**Status:** Accepted

Outbox enables replay-safe processing and prevents domain state from being updated without an accompanying event record.

## ADR-007 — Lightweight admin dashboard

**Status:** Accepted

The assessment does not require a frontend application, but an HTML operational dashboard makes health, quality, audit and drift endpoints easier to inspect.
