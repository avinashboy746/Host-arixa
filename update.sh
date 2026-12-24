#!/bin/bash

echo "====================================="
echo "        OA PANEL Auto-Updater        "
echo "====================================="

echo "[1/4] Pulling latest changes from GitHub..."
git stash
git pull

echo ""
echo "[2/4] Installing dependencies..."
npm install --include=dev --no-audit --no-fund || npm install --include=dev --legacy-peer-deps --no-audit --no-fund

echo ""
echo "[3/4] Building the panel..."
NODE_OPTIONS="--max-old-space-size=1536" npm run build

echo ""
echo "[4/4] Restarting the panel process..."
pm2 restart oa-panel || pm2 restart ecosystem.config.cjs || pm2 start ecosystem.config.cjs
pm2 save

echo ""
echo "====================================="
echo "           Update Complete!          "
echo "====================================="
