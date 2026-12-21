@echo off
setlocal
cd /d "%~dp0"
title Jianmu Lu - allow phone on local Wi-Fi

net session >nul 2>&1
if not errorlevel 1 goto :apply

echo Administrator permission is needed once to let a phone on the same Wi-Fi connect.
echo Windows will ask for permission now...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
exit /b 0

:apply
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\allow-phone.ps1"
echo.
pause
exit /b %errorlevel%
