#!/usr/bin/env bash
# Deploy on Contabo + aaPanel.
# Builds frontend/backend and reloads the API with PM2.
# Run from repo root: bash deploy/deploy.sh
#
# Optional override if Node is not auto-detected:
#   export NODE_BIN_DIR=/www/server/nodejs/v22.23.2/bin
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

# ---------------------------------------------------------------------------
# Prefer aaPanel Node (system /usr/bin/node is often ancient, e.g. v10)
# ---------------------------------------------------------------------------
pick_nodejs_bin_dir() {
  local dir=""
  local best=""
  local best_major=0
  local major=0
  local ver=""

  if [[ -n "${NODE_BIN_DIR:-}" && -x "${NODE_BIN_DIR}/node" ]]; then
    echo "$NODE_BIN_DIR"
    return 0
  fi

  # Globs used by aaPanel Node Version Manager
  for dir in /www/server/nodejs/v*/bin /www/server/nodejs/*/bin; do
    [[ -x "${dir}/node" ]] || continue
    ver="$("${dir}/node" -v 2>/dev/null || true)"
    major="${ver#v}"
    major="${major%%.*}"
    [[ "$major" =~ ^[0-9]+$ ]] || continue
    if (( major > best_major )); then
      best_major=$major
      best="$dir"
    fi
  done

  if [[ -n "$best" ]]; then
    echo "$best"
    return 0
  fi

  return 1
}

NODE_DIR=""
if NODE_DIR="$(pick_nodejs_bin_dir)"; then
  export PATH="${NODE_DIR}:$PATH"
  hash -r 2>/dev/null || true
  echo "==> Using aaPanel/override Node from: $NODE_DIR"
else
  echo "==> WARNING: aaPanel Node not found under /www/server/nodejs — using PATH default"
fi

NODE_PATH="$(command -v node || true)"
NODE_VER="$(node -v 2>/dev/null || echo 'NOT FOUND')"
echo "==> Node: ${NODE_PATH} ${NODE_VER}"
echo "==> npm:  $(command -v npm || true) $(npm -v 2>/dev/null || echo 'NOT FOUND')"

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js not found."
  echo "In aaPanel → App Store → Node.js Version Manager → install Node 20 or 22."
  echo "Or: export NODE_BIN_DIR=/www/server/nodejs/v22.23.2/bin"
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
if (( NODE_MAJOR < 18 )); then
  echo "ERROR: Node ${NODE_VER} is too old (need >= 18). Deploy picked: ${NODE_PATH}"
  echo "aaPanel usually installs Node under /www/server/nodejs/vXX.Y.Z/bin/"
  echo "Fix permanently (example for v22.23.2):"
  echo "  ln -sfn /www/server/nodejs/v22.23.2/bin/node /usr/local/bin/node"
  echo "  ln -sfn /www/server/nodejs/v22.23.2/bin/npm  /usr/local/bin/npm"
  echo "  ln -sfn /www/server/nodejs/v22.23.2/bin/npx  /usr/local/bin/npx"
  echo "Or set secret/env NODE_BIN_DIR and re-run."
  ls -la /www/server/nodejs 2>/dev/null || true
  ls -la /www/server/nodejs/*/bin/node 2>/dev/null || true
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
elif [[ -x /www/server/nodejs/pm2/bin/pm2 ]]; then
  PM2_BIN="/www/server/nodejs/pm2/bin/pm2"
elif command -v npx >/dev/null 2>&1; then
  PM2_BIN="npx pm2"
else
  echo "ERROR: pm2 not found. In aaPanel → App Store install PM2 Manager (or: npm i -g pm2)."
  exit 1
fi

echo "==> Reloading PM2 with $PM2_BIN"
# Delete + start avoids stale broken "online" processes after path/node changes
$PM2_BIN delete meme-maker-api >/dev/null 2>&1 || true
$PM2_BIN start deploy/ecosystem.config.cjs --update-env
$PM2_BIN save

API_PORT="${API_PORT:-3017}"
echo "==> Waiting for API health on :${API_PORT}"
HEALTH_OK=0
for i in 1 2 3 4 5 6 7 8 9 10; do
  CODE="$(curl -s -o /tmp/meme-health.json -w "%{http_code}" "http://127.0.0.1:${API_PORT}/api/health" || echo "000")"
  if [[ "$CODE" == "200" ]]; then
    HEALTH_OK=1
    echo "==> Health OK (HTTP $CODE): $(cat /tmp/meme-health.json)"
    break
  fi
  echo "    attempt $i: HTTP $CODE — retrying..."
  sleep 2
done

if [[ "$HEALTH_OK" -ne 1 ]]; then
  echo "ERROR: API health check failed after deploy."
  echo "--- pm2 status ---"
  $PM2_BIN status || true
  echo "--- pm2 logs (last 60) ---"
  $PM2_BIN logs meme-maker-api --lines 60 --nostream || true
  echo "--- listeners on ${API_PORT} ---"
  ss -tlnp 2>/dev/null | grep "${API_PORT}" || netstat -tlnp 2>/dev/null | grep "${API_PORT}" || true
  echo "--- curl verbose ---"
  curl -v "http://127.0.0.1:${API_PORT}/api/health" || true
  echo "--- /api/test ---"
  curl -sS "http://127.0.0.1:${API_PORT}/api/test" || true
  exit 1
fi

echo "==> Deploy complete"
$PM2_BIN status meme-maker-api || true
echo ""
echo "aaPanel checklist (same-folder frontend+backend):"
echo "  • Website root / running dir → $ROOT_DIR/dist  (NOT the repo root)"
echo "  • Nginx: /api and /uploads → http://127.0.0.1:${API_PORT}"
echo "  • Full example: deploy/nginx.conf  |  snippet: deploy/aapanel-nginx-snippet.conf"
echo "  • Frontend build uses VITE_API_URL=/api (.env.production)"
