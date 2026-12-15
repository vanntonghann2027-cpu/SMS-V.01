@echo off
setlocal EnableExtensions
cd /d "%~dp0"

if /I "%~1"=="silent" goto :do_silent_start
if /I "%~1"=="start" goto :cli_start
if /I "%~1"=="stop" goto :cli_stop
if /I "%~1"=="install" goto :cli_install
if /I "%~1"=="uninstall" goto :cli_uninstall

:menu
cls
echo ============================================================
echo   SMS Local Server - Auto-Start Manager (Port 8080)
echo ============================================================
echo.
call :show_status
echo.
echo   [1] Enable Auto-Start on Windows Startup ^& Start Now
echo   [2] Start Server Now (Background)
echo   [3] Stop Server
echo   [4] Disable Auto-Start on Windows Startup
echo   [5] Open http://localhost:8080 in Browser
echo   [0] Exit
echo.
set "choice="
set /p "choice=Select an option [0-5]: "

if "%choice%"=="1" (
    call :install_autostart
    call :start_server
    pause
    goto :menu
)
if "%choice%"=="2" (
    call :start_server
    pause
    goto :menu
)
if "%choice%"=="3" (
    call :stop_server
    pause
    goto :menu
)
if "%choice%"=="4" (
    call :uninstall_autostart
    pause
    goto :menu
)
if "%choice%"=="5" (
    start "" "http://localhost:8080"
    goto :menu
)
if "%choice%"=="0" exit /b 0
goto :menu

:cli_start
call :start_server
exit /b %ERRORLEVEL%

:cli_stop
call :stop_server
exit /b %ERRORLEVEL%

:cli_install
call :install_autostart
call :start_server
exit /b %ERRORLEVEL%

:cli_uninstall
call :uninstall_autostart
exit /b %ERRORLEVEL%

:do_silent_start
call :ensure_python >nul 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
  "$ErrorActionPreference = 'SilentlyContinue';" ^
  "function Test-Port8080 { try { $c = New-Object System.Net.Sockets.TcpClient; $ar = $c.BeginConnect('127.0.0.1', 8080, $null, $null); $ok = $ar.AsyncWaitHandle.WaitOne(250, $false) -and $c.Connected; $c.Close(); return $ok } catch { return $false } };" ^
  "if (Test-Port8080) { exit 0 };" ^
  "for ($i = 0; $i -lt 10; $i++) { if (Test-Path 'server.py') { break }; Start-Sleep -Seconds 2 };" ^
  "if (-not (Test-Path 'server.py')) { exit 1 };" ^
  "if (-not (Test-Path 'data')) { New-Item -ItemType Directory -Path 'data' | Out-Null };" ^
  "$py = 'python.exe'; if (Test-Path '.\.venv\Scripts\python.exe') { & '.\.venv\Scripts\python.exe' -c 'import numpy' 2>$null; if ($LASTEXITCODE -eq 0) { $py = (Resolve-Path '.\.venv\Scripts\python.exe').Path } };" ^
  "Start-Process -FilePath $py -ArgumentList '-u','server.py' -WorkingDirectory (Get-Location).Path -WindowStyle Hidden -RedirectStandardOutput 'data\server.log' -RedirectStandardError 'data\server_err.log';"
exit /b 0

:show_status
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "function Test-Port8080 { try { $c = New-Object System.Net.Sockets.TcpClient; $ar = $c.BeginConnect('127.0.0.1', 8080, $null, $null); $ok = $ar.AsyncWaitHandle.WaitOne(250, $false) -and $c.Connected; $c.Close(); return $ok } catch { return $false } };" ^
  "if (Test-Port8080) { Write-Host '  Server Status      : RUNNING (http://localhost:8080)' -ForegroundColor Green } else { Write-Host '  Server Status      : STOPPED' -ForegroundColor Yellow };" ^
  "$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'SMS_Local_Server.lnk';" ^
  "if (Test-Path $lnk) { Write-Host '  Windows Auto-Start : ENABLED' -ForegroundColor Green } else { Write-Host '  Windows Auto-Start : DISABLED' -ForegroundColor Yellow };"
exit /b 0

:ensure_python
set "PYEXE=python"
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -c "import numpy" >nul 2>&1 && set "PYEXE=.venv\Scripts\python.exe"
)
"%PYEXE%" --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install Python from https://www.python.org/downloads/ and tick "Add to PATH".
    exit /b 1
)
"%PYEXE%" -c "import numpy" >nul 2>&1 && exit /b 0
echo [SETUP] Installing missing Python packages from requirements.txt ...
"%PYEXE%" -m pip install -r requirements.txt
exit /b %ERRORLEVEL%

:start_server
call :ensure_python
echo.
echo Starting SMS Local Server on http://localhost:8080 ...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "function Test-Port8080 { try { $c = New-Object System.Net.Sockets.TcpClient; $ar = $c.BeginConnect('127.0.0.1', 8080, $null, $null); $ok = $ar.AsyncWaitHandle.WaitOne(250, $false) -and $c.Connected; $c.Close(); return $ok } catch { return $false } };" ^
  "if (Test-Port8080) { Write-Host '[OK] Server is already running on http://localhost:8080' -ForegroundColor Green; exit 0 };" ^
  "if (-not (Test-Path 'server.py')) { Write-Host '[ERROR] server.py not found in current folder.' -ForegroundColor Red; exit 1 };" ^
  "if (-not (Test-Path 'data')) { New-Item -ItemType Directory -Path 'data' | Out-Null };" ^
  "$py = 'python.exe'; if (Test-Path '.\.venv\Scripts\python.exe') { & '.\.venv\Scripts\python.exe' -c 'import numpy' 2>$null; if ($LASTEXITCODE -eq 0) { $py = (Resolve-Path '.\.venv\Scripts\python.exe').Path } };" ^
  "Start-Process -FilePath $py -ArgumentList '-u','server.py' -WorkingDirectory (Get-Location).Path -WindowStyle Hidden -RedirectStandardOutput 'data\server.log' -RedirectStandardError 'data\server_err.log';" ^
  "$ok = $false;" ^
  "for ($i = 0; $i -lt 20; $i++) { Start-Sleep -Milliseconds 250; if (Test-Port8080) { $ok = $true; break } };" ^
  "if ($ok) { Write-Host '[OK] Server started in background: http://localhost:8080' -ForegroundColor Green; exit 0 } else { Write-Host '[ERROR] Server did not start on port 8080. Check data\server_err.log' -ForegroundColor Red; if (Test-Path 'data\server_err.log') { Get-Content 'data\server_err.log' -Tail 10 }; exit 1 };"
exit /b %ERRORLEVEL%

:stop_server
echo.
echo Stopping SMS Local Server on port 8080 ...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$pids = @();" ^
  "$conns = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue;" ^
  "if ($conns) { $pids += ($conns | Select-Object -ExpandProperty OwningProcess -Unique) };" ^
  "if ($pids.Count -eq 0) { $procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.Name -match 'python' -and $_.CommandLine -like '*server.py*' }; if ($procs) { $pids += ($procs | Select-Object -ExpandProperty ProcessId) } };" ^
  "$pids = $pids | Select-Object -Unique;" ^
  "if ($pids.Count -eq 0) { Write-Host '[INFO] Server is not running.' -ForegroundColor Yellow; exit 0 };" ^
  "foreach ($id in $pids) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue; Write-Host ('[OK] Stopped process PID ' + $id) -ForegroundColor Green };"
exit /b %ERRORLEVEL%

:install_autostart
echo.
echo Enabling automatic startup when Windows starts ...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$startup = [Environment]::GetFolderPath('Startup');" ^
  "$lnk = Join-Path $startup 'SMS_Local_Server.lnk';" ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$sc = $ws.CreateShortcut($lnk);" ^
  "$q = [char]34;" ^
  "$sc.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe';" ^
  "$sc.Arguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ' + $q + '& ''.\AutoStart_SMS_Server.bat'' silent' + $q;" ^
  "$sc.WorkingDirectory = (Get-Location).Path;" ^
  "$sc.WindowStyle = 7;" ^
  "$sc.Description = 'Auto-start SMS Local Server on http://localhost:8080';" ^
  "$sc.Save();" ^
  "if (Test-Path $lnk) { Write-Host ('[OK] Auto-start enabled: ' + $lnk) -ForegroundColor Green; exit 0 } else { Write-Host '[ERROR] Failed to create startup shortcut.' -ForegroundColor Red; exit 1 };"
exit /b %ERRORLEVEL%

:uninstall_autostart
echo.
echo Disabling automatic startup ...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$lnk = Join-Path ([Environment]::GetFolderPath('Startup')) 'SMS_Local_Server.lnk';" ^
  "if (Test-Path $lnk) { Remove-Item -Path $lnk -Force; Write-Host '[OK] Auto-start disabled.' -ForegroundColor Green } else { Write-Host '[INFO] Auto-start was not enabled.' -ForegroundColor Yellow };"
exit /b %ERRORLEVEL%
