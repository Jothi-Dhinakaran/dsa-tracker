@echo off
title DSA Tracker
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo DSA Tracker needs Node.js. Install it from https://nodejs.org and run this again.
  pause
  exit /b 1
)
rem "quiet" is used at sign-in: start without opening the browser.
if /i "%~1"=="quiet" (node server.js) else (node server.js --open)
if errorlevel 1 pause
