@echo off
cd /d "%~dp0"
node --experimental-sqlite scripts/local.mjs
if errorlevel 1 pause
