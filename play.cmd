@echo off
setlocal
cd /d "%~dp0"
title Jianmu Lu M0+
set "GAME_URL=http://127.0.0.1:5173/"

rem --- Find this PC's LAN address so a phone on the same Wi-Fi can open the game ---
set "LAN_IP="
for /f "usebackq delims=" %%I in (`%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown' } | Sort-Object InterfaceIndex | Select-Object -First 1 -ExpandProperty IPAddress"`) do set "LAN_IP=%%I"
if defined LAN_IP (
  set "LAN_URL=http://%LAN_IP%:5173/"
) else (
  set "LAN_URL="
)

rem --- Find a usable Node.js ---
set "NODE_EXE="
where node >nul 2>nul
if not errorlevel 1 set "NODE_EXE=node"
if not defined NODE_EXE if exist "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" set "NODE_EXE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"

if not defined NODE_EXE (
  echo Node.js 22+ was not found. Please install Node.js 22+ and try again.
  pause
  exit /b 1
)

rem --- If the local game server is already running, just open the browser ---
"%NODE_EXE%" -e "fetch('%GAME_URL%').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" >nul 2>nul
if not errorlevel 1 (
  echo Jianmu Lu is already running at %GAME_URL%
  if defined LAN_URL echo On the same Wi-Fi, open this on your phone: %LAN_URL%
  if not defined LAN_URL echo Could not detect a LAN IPv4 address. Connect this PC to Wi-Fi or Ethernet and run play.cmd again.
  echo If the phone still cannot open the LAN URL, double-click allow-phone.cmd once to add a firewall rule for TCP 5173.
  if not defined GAME_NO_OPEN start "" "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "scripts\open-game.ps1"
  exit /b 0
)

if not exist "node_modules\vite\bin\vite.js" (
  where pnpm >nul 2>nul
  if not errorlevel 1 (
    call pnpm install
  ) else (
    call :install_with_dsh_pnpm
  )
  if not exist "node_modules\vite\bin\vite.js" (
    echo Dependencies are missing and could not be installed.
    echo Run "pnpm install" in this folder first.
    pause
    exit /b 1
  )
)

echo Starting Jianmu Lu M0+ at %GAME_URL%
if defined LAN_URL echo On the same Wi-Fi, open this on your phone: %LAN_URL%
if not defined LAN_URL echo Could not detect a LAN IPv4 address. Connect this PC to Wi-Fi or Ethernet and run play.cmd again.
echo If the phone still cannot open the LAN URL, double-click allow-phone.cmd once to add a firewall rule for TCP 5173.
echo Press Ctrl+C in this window to stop.
if not defined GAME_NO_OPEN (
  start "" "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "scripts\open-game.ps1"
)
"%NODE_EXE%" "node_modules\vite\bin\vite.js" --host 0.0.0.0 --port 5173 --strictPort
if errorlevel 1 (
  echo.
  echo The dev server stopped with an error. If port 5173 is in use by another program, close it and try again.
)
pause
exit /b 0

:install_with_dsh_pnpm
set "PNPM_MJS=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs"
if not exist "%PNPM_MJS%" exit /b 1
for %%I in ("%NODE_EXE%") do set "PATH=%%~dpI;%PATH%"
"%NODE_EXE%" "%PNPM_MJS%" install
exit /b %errorlevel%
