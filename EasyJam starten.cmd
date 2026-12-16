@echo off
setlocal
title EasyJam Stage 0.3.7
cd /d "%~dp0"
set "NODE=node.exe"
if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
echo Bitte dieses Fenster beim Testen offen lassen.
echo Zum Beenden das Fenster schliessen.
if /i "%~1"=="--test" (
  "%NODE%" start.cjs
) else (
  "%NODE%" start.cjs --open
)
if errorlevel 1 pause
