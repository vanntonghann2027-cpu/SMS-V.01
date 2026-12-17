@echo off
chcp 65001 >nul
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

echo ============================================================
echo   SMS-V.01 - Push to GitHub (Windows)
echo ============================================================
echo.

git config user.name >nul 2>&1
if errorlevel 1 git config user.name "vanntonghann2027-cpu"
git config user.email >nul 2>&1
if errorlevel 1 git config user.email "vanntonghann2027-cpu@users.noreply.github.com"

git add -A
git diff --cached --quiet
if errorlevel 1 (
    for /f "delims=" %%i in ('powershell -NoProfile -Command "Get-Date -Format 'yyyy-MM-dd HH:mm:ss'"') do set "NOW=%%i"
    echo [1/2] Committing latest changes ^(!NOW!^)...
    git commit -m "Sync SMS code & latest data (!NOW!)"
    if errorlevel 1 (
        echo.
        echo [ERROR] Commit failed! Push aborted.
        pause
        exit /b 1
    )
) else (
    echo [1/2] No new uncommitted changes. Ready to push existing commits.
)

echo.
echo [2/2] Pushing to GitHub (origin/main)...
echo (If a GitHub Sign-In window pops up, click "Sign in with your browser" and Authorize.)
echo.
git push origin main

echo.
if errorlevel 1 (
    echo [ERROR] Push failed. Please check your internet or GitHub sign-in.
) else (
    echo [OK] Pushed to GitHub successfully!
)
echo.
pause
