import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('/')
  @Header('content-type', 'text/html; charset=utf-8')
  @ApiOperation({ summary: 'Developer landing page with useful links' })
  @ApiResponse({ status: 200, description: 'Service landing page' })
  landing(): string {
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ExampleHR Time-Off Microservice</title>
  <style>
    body { margin: 0; font-family: Inter, Segoe UI, Arial, sans-serif; background: #0f172a; color: #e5e7eb; }
    main { max-width: 960px; margin: 0 auto; padding: 48px 24px; }
    h1 { font-size: 34px; margin-bottom: 8px; }
    p { color: #94a3b8; line-height: 1.6; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; margin-top: 24px; }
    a.card { display: block; padding: 18px; border: 1px solid #334155; border-radius: 16px; background: #111827; color: #e5e7eb; text-decoration: none; }
    a.card:hover { border-color: #38bdf8; }
    strong { color: #38bdf8; }
    code { background: #020617; padding: 2px 6px; border-radius: 6px; }
  </style>
</head>
<body>
  <main>
    <h1>ExampleHR Time-Off Microservice</h1>
    <p>Assessment-ready backend for time-off request lifecycle, HCM balance sync, reconciliation, auditability, idempotency and operational diagnostics.</p>
    <p><strong>Status:</strong> running · <strong>API prefix:</strong> <code>/api/v1</code></p>
    <section class="grid">
      <a class="card" href="/docs"><strong>Swagger UI</strong><br/>Interactive API documentation</a>
      <a class="card" href="/admin-dashboard"><strong>Admin Dashboard</strong><br/>Operational health, drift and data quality</a>
      <a class="card" href="/health"><strong>Health</strong><br/>Liveness probe</a>
      <a class="card" href="/api/v1/admin/health"><strong>Admin Health JSON</strong><br/>Detailed module status</a>
      <a class="card" href="/mock-hcm/health"><strong>Mock HCM</strong><br/>Source-of-truth simulator</a>
      <a class="card" href="/metrics"><strong>Metrics</strong><br/>Prometheus-compatible output</a>
    </section>
  </main>
</body>
</html>`;
  }

  @Get('/health')
  @ApiOperation({ summary: 'Health check (liveness probe)' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  getHealth() {
    return this.appService.getHealth();
  }

  @Get('/health/ready')
  @ApiOperation({ summary: 'Readiness check' })
  @ApiResponse({ status: 200, description: 'Service is ready' })
  getReadiness() {
    return this.appService.getReadiness();
  }
}
