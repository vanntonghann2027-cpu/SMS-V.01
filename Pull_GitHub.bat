@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

echo ============================================================
echo   SMS-V.01 - Pull from GitHub (Windows)
echo ============================================================
echo.

git status --porcelain | findstr /V /C:"?? Pull_GitHub.bat" >nul
if not errorlevel 1 (
    echo [WARNING] You have uncommitted local changes!
    echo Please run Push_GitHub.bat first ^(or commit/stash your changes^) before pulling.
    echo.
    git status --short
    echo.
    pause
    exit /b 1
)

echo [1/1] Pulling latest changes from GitHub ^(origin/main^)...
echo.
git pull --ff-only origin main

echo.
if errorlevel 1 (
    echo [ERROR] Pull failed. Check your internet, GitHub sign-in, or branch divergence.
) else (
    echo [OK] Pulled latest code and data from GitHub successfully!
)
echo.
pause
