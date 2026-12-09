@echo off
setlocal enabledelayedexpansion
title Cruise Web - Playwright E2E Runner
cd /d "%~dp0"

echo ==========================================================
echo  CRUISE WEB - PLAYWRIGHT E2E TEST RUNNER
echo ==========================================================
echo  Target URL: http://localhost:3000 (Docker Proxy or Vite)
echo  Note: crew-flow.spec.ts uses admin / admin123
echo ==========================================================
echo.
echo  [1] Run ALL tests (Headed - open Chrome window)
echo  [2] Open Playwright UI Mode (interactive)
echo  [3] Run ALL tests (Headless - fast + HTML report)
echo  [4] Run Passenger Flow only (Headed)
echo  [5] Run Crew Flow only (Headed)
echo  [6] Open last HTML Report (pw:report)
echo  [0] Exit
echo.
set /p CHOICE="Select option [1-6, default=1]: "
if "%CHOICE%"=="" set "CHOICE=1"

if "%CHOICE%"=="0" exit /b 0
if "%CHOICE%"=="6" (
    call npm run pw:report
    pause
    exit /b %ERRORLEVEL%
)

if not exist "node_modules\@playwright\test" (
    echo [INFO] Installing npm dependencies first...
    call npm ci
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

echo [INFO] Checking http://localhost:3000 ...
powershell -NoProfile -Command "try { $null = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2; exit 0 } catch { exit 1 }"
if errorlevel 1 (
    echo [WARN] http://localhost:3000 is not responding.
    echo        Start Docker via Cruise_Infra\start-all.bat OR start Vite dev server.
    set /p START_VITE="Start temporary Vite dev server (npm run dev) now? [Y/N]: "
    if /i "!START_VITE!"=="Y" (
        start "Cruise-Web Dev [3000]" cmd /c "npm run dev"
        echo [INFO] Waiting for Vite dev server on port 3000...
        powershell -NoProfile -Command "for ($i=0; $i -lt 20; $i++) { try { $null = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 1; exit 0 } catch { Start-Sleep -Seconds 1 } }; exit 1"
        if errorlevel 1 (
            echo [ERROR] Vite dev server did not respond in time.
            pause
            exit /b 1
        )
    ) else (
        echo [INFO] Aborted. Please start the web server first.
        pause
        exit /b 1
    )
)

set "E2E_BASE_URL=http://localhost:3000"

if "%CHOICE%"=="1" (
    call npm run pw:headed
) else if "%CHOICE%"=="2" (
    call npm run pw:ui
) else if "%CHOICE%"=="3" (
    call npm run pw:test
) else if "%CHOICE%"=="4" (
    call npx playwright test playwright/passenger-flow.spec.ts --headed
) else if "%CHOICE%"=="5" (
    call npx playwright test playwright/crew-flow.spec.ts --headed
) else (
    echo [ERROR] Invalid choice: %CHOICE%
    pause
    exit /b 1
)

set "TEST_EXIT=%ERRORLEVEL%"
echo.
if "%TEST_EXIT%"=="0" (
    echo [OK] Playwright tests PASSED!
) else (
    echo [WARN] Playwright finished with exit code %TEST_EXIT%.
    echo        Run option [6] or "npm run pw:report" to inspect trace/screenshots.
)
pause
exit /b %TEST_EXIT%
