# Test Strategy

## Goal

The assessment explicitly values test rigor. The suite therefore focuses on business correctness and regression protection instead of superficial line coverage.

## Test layers

### Unit tests

- Balance invariants: load, reserve, consume, release.
- HCM sync behavior: failure, drift, partial errors.
- Reconciliation severity classification.
- Idempotency replay behavior.
- Fingerprint determinism.
- Data quality scoring.
- Business-rule registry and dimension validation.

### E2E tests

- Full time-off lifecycle.
- Idempotent duplicate submission.
- Concurrent submissions and overspend protection.
- HCM sync and reconciliation API behavior.
- Audit event generation.
- Admin health, business rules, data quality and dashboard.

## Commands

```bash
npm run test
npm run test:e2e
npm run test:all
npm run validate
```

## Risk coverage matrix

| Risk | Covered by |
| --- | --- |
| Duplicate request submission | `idempotency.service.spec.ts`, `idempotency.e2e-spec.ts` |
| Overspending balances | `balance.service.spec.ts`, `concurrency.e2e-spec.ts` |
| HCM drift | `hcm-sync.service.spec.ts`, `reconciliation.e2e-spec.ts` |
| Missing audit trail | `audit.e2e-spec.ts` |
| Invalid dimensions | `dimension.validator.spec.ts` |
| Regression in admin/ops endpoints | `admin.e2e-spec.ts` |

## What is intentionally not covered

- Vendor-specific HCM quirks.
- Authentication/RBAC.
- Production tracing backends.
- Real persistent database migrations.

Those belong to production hardening, not this 48-hour take-home scope.
