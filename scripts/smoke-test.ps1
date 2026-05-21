$ErrorActionPreference = "Stop"
$BaseUrl = $env:BASE_URL
if (-not $BaseUrl) { $BaseUrl = "http://localhost:3000" }

function Call-Json($Method, $Path, $Body = $null, $Headers = @{}) {
  $params = @{ Method = $Method; Uri = "$BaseUrl$Path"; Headers = $Headers }
  if ($Body) {
    $params.ContentType = "application/json"
    $params.Body = ($Body | ConvertTo-Json -Depth 10)
  }
  Invoke-RestMethod @params
}

Write-Host "1) Health"
Call-Json GET "/health" | ConvertTo-Json -Depth 10

Write-Host "2) Mock HCM balances"
Call-Json GET "/mock-hcm/balances?employeeId=emp-001" | ConvertTo-Json -Depth 10

Write-Host "3) Batch sync"
Call-Json POST "/api/v1/hcm-sync/batch" @{ employeeId = "emp-001" } | ConvertTo-Json -Depth 10

Write-Host "4) Local balance"
Call-Json GET "/api/v1/balances/emp-001/loc-001/ANNUAL" | ConvertTo-Json -Depth 10

Write-Host "5) Submit request"
$created = Call-Json POST "/api/v1/time-off/requests" @{ employeeId="emp-001"; locationId="loc-001"; timeOffType="ANNUAL"; startDate="2026-07-01"; endDate="2026-07-02"; requestedBy="emp-001" } @{ "idempotency-key" = "smoke-001" }
$created | ConvertTo-Json -Depth 10

Write-Host "6) Adjust HCM independently"
Call-Json POST "/mock-hcm/admin/adjust" @{ employeeId="emp-001"; locationId="loc-001"; balanceType="ANNUAL"; newTotalBalance=30; reason="ANNIVERSARY_BONUS" } | ConvertTo-Json -Depth 10

Write-Host "7) Reconcile drift"
Call-Json POST "/api/v1/reconciliation/run" @{ employeeId="emp-001"; locationId="loc-001"; balanceType="ANNUAL"; trigger="MANUAL" } | ConvertTo-Json -Depth 10

Write-Host "Smoke test completed successfully."
