@echo off
echo ============================================
echo    Loudfy - Windows Quick Start Script
echo ============================================
echo.

:: Check Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found! Install from https://nodejs.org
    pause
    exit /b 1
)
echo [OK] Node.js: found

:: Check Docker
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker not found! Install Docker Desktop first.
    pause
    exit /b 1
)
echo [OK] Docker: found

echo.
echo [1/4] Starting infrastructure (MySQL + Redis + MinIO)...
docker-compose up -d
timeout /t 15 /nobreak >nul
echo [OK] Infrastructure started

echo.
echo [2/4] Setting up Backend...
cd backend

if not exist .env (
    copy .env.example .env
    echo [OK] .env created from template
    echo [!!] IMPORTANT: Edit backend\.env with your actual values before running!
) else (
    echo [OK] .env already exists
)

if not exist logs mkdir logs
echo [OK] Logs directory ready

call npm install --silent
echo [OK] Backend dependencies installed

call npm run migrate
echo [OK] Database migrations run

echo.
echo [3/4] Setting up Mobile App...
cd ..\mobile
call npm install --legacy-peer-deps --silent
echo [OK] Mobile dependencies installed

echo.
echo [4/4] Creating android/local.properties...
if not exist android mkdir android
echo sdk.dir=%USERPROFILE%\AppData\Local\Android\Sdk > android\local.properties
echo [OK] local.properties created

echo.
echo ============================================
echo    Setup Complete!
echo ============================================
echo.
echo Next steps:
echo   1. Edit backend\.env with real API keys
echo   2. Edit mobile\src\api\client.js with your IP
echo   3. Start backend:  cd backend ^& npm run dev
echo   4. Start mobile:   cd mobile ^& npx expo run:android
echo.
echo MinIO Console: http://localhost:9001
echo Backend API:   http://localhost:5000/health
echo.
pause
