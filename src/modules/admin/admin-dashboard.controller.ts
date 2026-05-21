import { Controller, Get, Header } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

@ApiExcludeController()
@Controller('admin-dashboard')
export class AdminDashboardController {
  @Get()
  @Header('content-type', 'text/html; charset=utf-8')
  render(): string {
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ExampleHR Time-Off Admin Dashboard</title>
  <style>
    :root { color-scheme: light dark; font-family: Inter, Segoe UI, Arial, sans-serif; }
    body { margin: 0; background: #0f172a; color: #e5e7eb; }
    header { padding: 24px 32px; background: linear-gradient(135deg, #111827, #1e293b); border-bottom: 1px solid #334155; }
    h1 { margin: 0; font-size: 24px; }
    p { color: #94a3b8; }
    main { padding: 24px 32px; display: grid; gap: 18px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
    .card { background: #111827; border: 1px solid #334155; border-radius: 16px; padding: 18px; box-shadow: 0 12px 24px rgba(0,0,0,.24); }
    .label { color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
    .value { font-size: 28px; font-weight: 750; margin-top: 8px; }
    .ok { color: #22c55e; } .warn { color: #f59e0b; } .bad { color: #ef4444; }
    pre { white-space: pre-wrap; word-break: break-word; background: #020617; color: #cbd5e1; border-radius: 12px; padding: 16px; overflow: auto; }
    a { color: #38bdf8; }
  </style>
</head>
<body>
  <header>
    <h1>ExampleHR Time-Off Admin Dashboard</h1>
    <p>Operational view for balance integrity, reconciliation drift, auditability and data quality.</p>
    <p><a href="/docs">Swagger</a> · <a href="/api/v1/admin/health">Health JSON</a> · <a href="/metrics">Prometheus metrics</a></p>
  </header>
  <main>
    <section class="grid">
      <div class="card"><div class="label">System status</div><div id="status" class="value">Loading...</div></div>
      <div class="card"><div class="label">Balance snapshots</div><div id="balances" class="value">-</div></div>
      <div class="card"><div class="label">Outbox backlog</div><div id="outbox" class="value">-</div></div>
      <div class="card"><div class="label">Unresolved drift</div><div id="drift" class="value">-</div></div>
    </section>
    <section class="card">
      <h2>Data quality & lineage</h2>
      <pre id="quality">Loading...</pre>
    </section>
    <section class="card">
      <h2>Recent audit events</h2>
      <pre id="audit">Loading...</pre>
    </section>
  </main>
  <script>
    async function get(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' -> ' + r.status); return r.json(); }
    async function load() {
      try {
        const health = await get('/api/v1/admin/health');
        const quality = await get('/api/v1/admin/data-quality');
        const audit = await get('/api/v1/admin/audit-events?limit=10');
        const status = document.getElementById('status');
        status.textContent = health.status;
        status.className = 'value ' + (health.status === 'OK' ? 'ok' : health.status === 'DEGRADED' ? 'warn' : 'bad');
        document.getElementById('balances').textContent = health.checks.balanceCount;
        document.getElementById('outbox').textContent = health.checks.outboxBacklog;
        document.getElementById('drift').textContent = health.checks.unresolvedDrift;
        document.getElementById('quality').textContent = JSON.stringify(quality, null, 2);
        document.getElementById('audit').textContent = JSON.stringify(audit, null, 2);
      } catch (err) {
        document.getElementById('status').textContent = 'ERROR';
        document.getElementById('status').className = 'value bad';
        document.getElementById('quality').textContent = String(err);
      }
    }
    load();
    setInterval(load, 15000);
  </script>
</body>
</html>`;
  }
}
