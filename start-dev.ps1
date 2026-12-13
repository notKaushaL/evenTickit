$ErrorActionPreference = "Stop"

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $rootDir "backend"
$frontendDir = Join-Path $rootDir "frontend"

if (-not (Test-Path (Join-Path $backendDir "package.json"))) {
  throw "Backend directory not found at $backendDir"
}
if (-not (Test-Path (Join-Path $frontendDir "package.json"))) {
  throw "Frontend directory not found at $frontendDir"
}

$shellExe = if (Get-Command pwsh -ErrorAction SilentlyContinue) { "pwsh" } else { "powershell.exe" }

Write-Host "Starting Seatgrid backend and frontend..." -ForegroundColor Cyan

Start-Process -FilePath $shellExe -WorkingDirectory $backendDir -ArgumentList @(
  "-NoExit",
  "-Command",
  "npm run dev"
) | Out-Null

Start-Process -FilePath $shellExe -WorkingDirectory $frontendDir -ArgumentList @(
  "-NoExit",
  "-Command",
  "npm run dev"
) | Out-Null

$healthUrl = "http://localhost:4000/api/health"
$frontendUrl = "http://localhost:5173"
$deadline = (Get-Date).AddSeconds(20)
$healthy = $false

while ((Get-Date) -lt $deadline) {
  try {
    $resp = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 2
    if ($resp.status -eq "ok") {
      $healthy = $true
      break
    }
  } catch {
    Start-Sleep -Milliseconds 500
  }
}

if ($healthy) {
  Write-Host "Seatgrid is ready:" -ForegroundColor Green
  Write-Host "  Frontend: $frontendUrl"
  Write-Host "  Backend:  $healthUrl"
} else {
  Write-Warning "Port 4000 did not respond within 20s. Check the backend PowerShell window for errors."
  Write-Host "  Frontend: $frontendUrl"
  Write-Host "  Backend:  $healthUrl"
}
