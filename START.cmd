@echo off
setlocal
cd /d "%~dp0"
node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major>22||major===22&&minor>=11?0:1)"
if errorlevel 1 (
  echo Install Node.js 22.11 or newer and reopen START.cmd.
  pause
  exit /b 1
)
if not exist "node_modules\jsqr\dist\jsQR.js" goto install
if exist "node_modules\qrcode-generator\qrcode.js" goto launch
:install
call npm.cmd ci --omit=dev --no-fund --no-audit
if errorlevel 1 (
  pause
  exit /b 1
)
:launch
echo Press Ctrl+C to stop the server.
if /i "%~1"=="demo" (
  node --experimental-sqlite scripts\rehearsal.mjs
) else (
  node --experimental-sqlite scripts\local.mjs
)
if errorlevel 1 pause
