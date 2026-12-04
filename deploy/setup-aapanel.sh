#!/usr/bin/env bash
# One-time clone + env prep for Contabo with aaPanel.
# aaPanel already provides Nginx, MySQL, firewall — do NOT install those here.
#
# Prerequisites (do in aaPanel UI first):
#   1. App Store → install: Nginx, MySQL, Node.js Version Manager (Node 20+), PM2 Manager
#   2. Databases → Add database: name meme_maker (note user + password)
#   3. Website → Add site (your domain or Contabo IP). Note the site path.
#
# Usage on the VPS (SSH as root):
#   export REPO_URL="git@github.com:YOUR_USER/YOUR_REPO.git"
#   export APP_DIR="/www/wwwroot/meme-maker"   # or /www/wwwroot/your-domain.com
#   bash deploy/setup-aapanel.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/www/wwwroot/meme-maker}"
REPO_URL="${REPO_URL:-}"

if [[ -z "$REPO_URL" ]]; then
  echo "Set REPO_URL, e.g.:"
  echo "  export REPO_URL='git@github.com:USER/REPO.git'"
  exit 1
fi

if [[ ! -d /www/server/panel ]]; then
  echo "WARNING: /www/server/panel not found — is aaPanel installed?"
fi

echo "==> Cloning / updating app at $APP_DIR"
mkdir -p "$(dirname "$APP_DIR")"
if [[ -d "$APP_DIR/.git" ]]; then
  git -C "$APP_DIR" fetch --all
  git -C "$APP_DIR" pull --ff-only || true
else
  # If aaPanel already created an empty site folder, clone into it
  if [[ -d "$APP_DIR" ]] && [[ -z "$(ls -A "$APP_DIR" 2>/dev/null || true)" ]]; then
    git clone "$REPO_URL" "$APP_DIR"
  elif [[ -d "$APP_DIR" ]]; then
    echo "ERROR: $APP_DIR exists and is not empty / not a git repo."
    echo "Use a subfolder or empty the site directory first (keep aaPanel .user.ini if needed)."
    exit 1
  else
    git clone "$REPO_URL" "$APP_DIR"
  fi
fi

mkdir -p "$APP_DIR/logs" "$APP_DIR/backend/uploads"

if [[ ! -f "$APP_DIR/backend/.env" ]]; then
  cp "$APP_DIR/backend/.env.example" "$APP_DIR/backend/.env"
  echo "Created $APP_DIR/backend/.env — set DB_USER / DB_PASSWORD from aaPanel → Databases."
fi

if [[ ! -f "$APP_DIR/.env.production" ]]; then
  cp "$APP_DIR/.env.production.example" "$APP_DIR/.env.production" 2>/dev/null || \
    echo "VITE_API_URL=/api" > "$APP_DIR/.env.production"
fi

chmod +x "$APP_DIR/deploy/deploy.sh" "$APP_DIR/deploy/setup-aapanel.sh"

echo "==> First build + PM2 start"
bash "$APP_DIR/deploy/deploy.sh"

echo ""
echo "============================================"
echo " Finish in aaPanel (required)"
echo "============================================"
echo "1) Website → your site → Settings → Website directory"
echo "   Set running directory / root to:"
echo "     $APP_DIR/dist"
echo ""
echo "2) Website → Settings → Reverse proxy → Add (twice):"
echo "   Name: api     Path: /api      Target: http://127.0.0.1:3001"
echo "   Name: uploads Path: /uploads  Target: http://127.0.0.1:3001"
echo "   OR paste snippet from: $APP_DIR/deploy/aapanel-nginx-snippet.conf"
echo "   into Website → Config file (before the final closing brace)."
echo ""
echo "3) Website → Settings → Config file → set:"
echo "   client_max_body_size 12M;"
echo "   And for SPA routing, ensure try_files includes /index.html"
echo "   (see deploy/aapanel-nginx-snippet.conf)."
echo ""
echo "4) Databases: create meme_maker if missing; match backend/.env"
echo ""
echo "5) SSL: Website → SSL → Let's Encrypt (optional)"
echo ""
echo "6) GitHub Actions secrets:"
echo "   CONTABO_HOST, CONTABO_USER, CONTABO_SSH_KEY"
echo "   CONTABO_APP_PATH=$APP_DIR"
echo "============================================"
