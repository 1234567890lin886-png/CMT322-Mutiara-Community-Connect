#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null || ! node -e 'const [major,minor]=process.versions.node.split(".").map(Number);process.exit(major>22||major===22&&minor>=11?0:1)'; then
  echo 'Install Node.js 22.11 or newer and reopen START.command.'
  exit 1
fi
if [[ ! -f node_modules/jsqr/dist/jsQR.js || ! -f node_modules/qrcode-generator/qrcode.js ]]; then
  npm ci --omit=dev --no-fund --no-audit
fi
if [[ "${1:-}" == "demo" ]]; then
  exec node --experimental-sqlite scripts/rehearsal.mjs
fi
exec node --experimental-sqlite scripts/local.mjs
