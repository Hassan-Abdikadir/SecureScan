@echo off
title SecureScan PRO Launcher - Hassan Abdikadir
echo ====================================================
echo   Starting SecureScan PRO (Backend + Frontend)...
echo   Engineered by Hassan Abdikadir
echo ====================================================
echo.

start "SecureScan Backend (Port 8000)" cmd /k "cd /d "%~dp0backend" && .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000"
start "SecureScan Frontend (Port 5173)" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo Waiting for servers to start...
timeout /t 4 /nobreak >nul

start http://localhost:5173/
echo.
echo SecureScan PRO Website is now open in your browser!
echo   Public Website : http://localhost:5173/
echo   Command Center : http://localhost:5173/dashboard
echo   API Docs       : http://localhost:8000/docs
echo   Login          : admin@securescan.local / SecureScan@2026
echo.
pause
