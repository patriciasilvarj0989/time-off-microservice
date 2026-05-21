# Operational Runbook

## Start service

```bash
npm run start:dev
```

## Validate service

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/v1/admin/health
curl http://localhost:3000/metrics
```

## Open operational tools

- Swagger: http://localhost:3000/docs
- Admin dashboard: http://localhost:3000/admin-dashboard
- Metrics: http://localhost:3000/metrics

## Common incidents

### Incident: HCM sync failing

1. Check `/api/v1/hcm-sync/jobs`.
2. Inspect failed job errors.
3. Check `/mock-hcm/health` locally or external HCM health in production.
4. Run batch sync again after HCM recovers.
5. Run reconciliation for impacted employees.

### Incident: Balance drift detected

1. Check `/api/v1/admin/reconciliation`.
2. Run `/api/v1/reconciliation/run` for impacted scope.
3. Compare `balance_snapshots` and ledger history.
4. If severity is `CRITICAL`, require manual review before further approvals.

### Incident: Duplicate submissions

1. Check `x-idempotent-replay` response header.
2. Inspect `idempotency_records`.
3. Confirm the original response matches the replayed response.

### Incident: Outbox backlog growing

1. Check `/api/v1/admin/outbox/pending`.
2. Trigger `/api/v1/admin/outbox/dispatch`.
3. In production, inspect message broker availability.

### Incident: Reviewer cannot run npm install

Use a clean folder and reinstall:

```powershell
Remove-Item -Recurse -Force .\node_modules -ErrorAction SilentlyContinue
Remove-Item -Force .\package-lock.json -ErrorAction SilentlyContinue
npm cache verify
npm install
```

This project avoids native `sqlite3` on purpose; it uses SQL.js to reduce Windows installation failure risk.
