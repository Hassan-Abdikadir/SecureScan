# SecureScan — 1-Click Local Launcher (Backend + Frontend)
# Engineered by Hassan Abdikadir

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"

Write-Host "Starting SecureScan Backend (FastAPI on port 8000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$backendDir'; .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000"

Write-Host "Starting SecureScan Frontend (React + Vite on port 5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$frontendDir'; npm run dev"

Write-Host ""
Write-Host "SecureScan is launching!" -ForegroundColor Yellow
Write-Host "  Web App  : http://localhost:5173"
Write-Host "  API Docs : http://localhost:8000/docs"
