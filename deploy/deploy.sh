#!/usr/bin/env bash
# Deploy on Contabo + aaPanel.
# Builds frontend/backend and reloads the API with PM2.
# Run from repo root: bash deploy/deploy.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> Deploying meme-maker (aaPanel) from $ROOT_DIR"

if [[ ! -f backend/.env ]]; then
  echo "ERROR: backend/.env is missing."
  echo "Copy backend/.env.example → backend/.env and set MySQL user/password from aaPanel → Databases."
  exit 1
fi

if [[ ! -f .env.production ]] && [[ -f .env.production.example ]]; then
  echo "==> Creating .env.production from example"
  cp .env.production.example .env.production
fi

# Prefer aaPanel Node/PM2 binaries when present
export PATH="/www/server/nodejs/vhost/node_bin:/usr/bin:$PATH"
if [[ -d /www/server/nodejs ]]; then
  # Newest node version folder under aaPanel Node manager
  LATEST_NODE="$(find /www/server/nodejs -maxdepth 1 -type d -name 'v*' 2>/dev/null | sort -V | tail -n1 || true)"
  if [[ -n "${LATEST_NODE:-}" && -x "$LATEST_NODE/bin/node" ]]; then
    export PATH="$LATEST_NODE/bin:$PATH"
  fi
fi

echo "==> Node: $(command -v node || true) $(node -v 2>/dev/null || echo 'NOT FOUND')"
if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js not found. In aaPanel → App Store install Node.js Version Manager, then install Node 20+."
  exit 1
fi

echo "==> Installing frontend dependencies"
if [[ -f package-lock.json ]]; then
  npm ci
else
  npm install
fi

echo "==> Building frontend → dist/"
npm run build

echo "==> Installing backend dependencies"
cd backend
if [[ -f package-lock.json ]]; then
  npm ci
else
  npm install
fi

echo "==> Building backend → backend/dist/"
npm run build
mkdir -p uploads
cd "$ROOT_DIR"

mkdir -p logs

# Resolve pm2 (system, aaPanel PM2 Manager, or npx)
PM2_BIN=""
if command -v pm2 >/dev/null 2>&1; then
  PM2_BIN="$(command -v pm2)"
elif [[ -x /www/server/nodejs/vhost/pm2/bin/pm2 ]]; then
  PM2_BIN="/www/server/nodejs/vhost/pm2/bin/pm2"
elif command -v npx >/dev/null 2>&1; then
  PM2_BIN="npx pm2"
else
  echo "ERROR: pm2 not found. In aaPanel → App Store install PM2 Manager (or: npm i -g pm2)."
  exit 1
fi

echo "==> Reloading PM2 with $PM2_BIN"
$PM2_BIN startOrReload deploy/ecosystem.config.cjs --update-env
$PM2_BIN save

echo "==> Deploy complete"
$PM2_BIN status meme-maker-api || true
echo ""
echo "aaPanel checklist:"
echo "  • Website root should point to: $ROOT_DIR/dist"
echo "  • Reverse proxy /api and /uploads → http://127.0.0.1:3001 (see deploy/aapanel-nginx-snippet.conf)"
echo "  • SSL: aaPanel → Website → SSL → Let's Encrypt"
