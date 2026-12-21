@echo off
setlocal
cd /d "%~dp0"
title Jianmu Lu - GitHub publish login
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\github-login.ps1"
echo.
pause
