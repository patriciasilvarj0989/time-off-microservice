# API Reference

Swagger UI is available at:

```text
http://localhost:3000/docs
```

OpenAPI JSON can be generated with:

```bash
npm run swagger:json
```

## Time-off

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/v1/time-off/requests` | Submit request; supports `idempotency-key` header |
| GET | `/api/v1/time-off/requests/:id` | Get request |
| GET | `/api/v1/time-off/requests/employee/:employeeId` | List employee requests |
| POST | `/api/v1/time-off/requests/:id/approve` | Approve request |
| POST | `/api/v1/time-off/requests/:id/reject` | Reject request and release balance |
| POST | `/api/v1/time-off/requests/:id/cancel` | Cancel request and release/adjust balance |

## Balance

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/v1/balances/load` | Load/refresh a balance |
| GET | `/api/v1/balances/:employeeId/:locationId` | List balances for scope |
| GET | `/api/v1/balances/:employeeId/:locationId/:balanceType` | Get balance with freshness/confidence |
| GET | `/api/v1/balances/:employeeId/ledger/history` | Ledger history |

## HCM sync

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/v1/hcm-sync/realtime` | Sync one employee |
| POST | `/api/v1/hcm-sync/batch` | Sync batch corpus |
| GET | `/api/v1/hcm-sync/jobs` | List sync jobs |
| GET | `/api/v1/hcm-sync/jobs/:id` | Get sync job |

## Reconciliation

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/v1/reconciliation/run` | Run reconciliation |
| GET | `/api/v1/reconciliation/jobs` | List reconciliation jobs |
| GET | `/api/v1/reconciliation/jobs/:id` | Get reconciliation job |

## Admin / operations

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/v1/admin/health` | Detailed service health |
| GET | `/api/v1/admin/data-quality` | Data quality, catalog and lineage |
| GET | `/api/v1/admin/reconciliation` | Reconciliation view |
| GET | `/api/v1/admin/audit-events` | Recent audit events |
| GET | `/api/v1/admin/outbox/pending` | Pending outbox events |
| POST | `/api/v1/admin/outbox/dispatch` | Dispatch outbox manually |
| GET | `/admin-dashboard` | Lightweight HTML dashboard |

## Mock HCM

Mock HCM is available without the global API prefix:

| Method | Path | Description |
| --- | --- | --- |
| GET | `/mock-hcm/balances` | Full corpus |
| GET | `/mock-hcm/balances/:employeeId` | Employee balances |
| POST | `/mock-hcm/time-off/file` | Simulate filing time off |
| POST | `/mock-hcm/admin/adjust` | Simulate independent HCM adjustment |
