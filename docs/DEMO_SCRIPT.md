# Demo Script

Use this script to present the system in 5 to 7 minutes.

## 1. Start the project

```bash
npm install
npm run validate
npm run start:dev
```

Open:

- `http://localhost:3000/`
- `http://localhost:3000/docs`
- `http://localhost:3000/admin-dashboard`

## 2. Show mock HCM source of truth

```bash
curl http://localhost:3000/mock-hcm/balances?employeeId=emp-001
```

Explain:

> The mock HCM represents Workday/SAP/Oracle as source of truth. It can return normal balances, partial data, invalid dimensions and unreliable responses for resilience testing.

## 3. Import balances through batch sync

```bash
curl -X POST http://localhost:3000/api/v1/hcm-sync/batch \
  -H "Content-Type: application/json" \
  -d '{"employeeId":"emp-001"}'
```

Then query local state:

```bash
curl http://localhost:3000/api/v1/balances/emp-001/loc-001/ANNUAL
```

Explain:

> ExampleHR keeps a local operational projection for fast UX, but HCM remains authoritative. Sync jobs are auditable and correlated.

## 4. Submit a time-off request idempotently

```bash
curl -X POST http://localhost:3000/api/v1/time-off/requests \
  -H "Content-Type: application/json" \
  -H "idempotency-key: demo-request-001" \
  -d '{"employeeId":"emp-001","locationId":"loc-001","timeOffType":"ANNUAL","startDate":"2026-07-01","endDate":"2026-07-02","requestedBy":"emp-001"}'
```

Run the same request again and show `x-idempotent-replay` behavior.

Explain:

> This protects the platform from duplicate browser submissions, retries and network replays.

## 5. Simulate independent HCM change

```bash
curl -X POST http://localhost:3000/mock-hcm/admin/adjust \
  -H "Content-Type: application/json" \
  -d '{"employeeId":"emp-001","locationId":"loc-001","balanceType":"ANNUAL","newTotalBalance":30,"reason":"ANNIVERSARY_BONUS"}'
```

Explain:

> This models anniversary bonus, yearly refresh or manual correction happening outside ExampleHR.

## 6. Run reconciliation

```bash
curl -X POST http://localhost:3000/api/v1/reconciliation/run \
  -H "Content-Type: application/json" \
  -d '{"employeeId":"emp-001","locationId":"loc-001","balanceType":"ANNUAL","trigger":"MANUAL"}'
```

Explain:

> Reconciliation detects drift, assigns severity, records a job and lowers confidence when local and HCM state diverge.

## 7. Show audit and admin operations

```bash
curl http://localhost:3000/api/v1/admin/audit-events?limit=20
curl http://localhost:3000/api/v1/admin/data-quality
curl http://localhost:3000/api/v1/admin/health
```

Explain:

> The admin layer is intentionally designed for troubleshooting: correlation, audit, outbox, drift and quality indicators are visible without digging into logs.
