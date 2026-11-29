@echo off
title SyncSentry Launcher
echo ===================================================
echo           Starting SyncSentry Platform
echo ===================================================
echo.

cd /d "%~dp0"

echo [1/2] Launching Backend API server on port 8000...
start "SyncSentry Backend" cmd /k "cd backend && .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

echo [2/2] Launching Frontend UI on port 3000...
start "SyncSentry Frontend" cmd /k "cd frontend && npm.cmd run dev"

echo.
echo ===================================================
echo SyncSentry is starting!
echo - Web Dashboard:  http://localhost:3000
echo - Backend API:    http://localhost:8000
echo - Swagger Docs:   http://localhost:8000/docs
echo ===================================================
echo.
pause
