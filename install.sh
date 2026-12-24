#!/usr/bin/env bash
set -Eeuo pipefail

# ==============================================================================
# OA PANEL — Clean, Simple & Reliable VPS Installer (Ubuntu / Debian)
# ==============================================================================

REPO="https://github.com/avinashboy746/Host-arixa.git"
DIR="/opt/oa-panel"
PORT="6767"
SUDO=""
[[ "${EUID}" -ne 0 ]] && SUDO="sudo"

G='\033[1;32m'
C='\033[1;36m'
Y='\033[1;33m'
R='\033[1;31m'
N='\033[0m'

say()  { echo -e "\n${C}==> $1${N}"; }
ok()   { echo -e "${G}[OK]${N} $1"; }
warn() { echo -e "${Y}[NOTE]${N} $1"; }
fail() { echo -e "\n${R}[ERROR]${N} $1\n"; exit 1; }

trap 'fail "Command failed on line $LINENO. Send this error message to fix it."' ERR

ask() {
  local prompt="$1" default="$2" ans=""
  if [[ -r /dev/tty ]]; then
    read -rp "$prompt" ans </dev/tty || true
  else
    read -rp "$prompt" ans || true
  fi
  echo "${ans:-$default}"
}

need_node22() {
  if ! command -v node >/dev/null 2>&1; then
    return 0
  fi
  local maj min
  maj="$(node -v | sed -E 's/^v([0-9]+)\.([0-9]+).*/\1/')"
  min="$(node -v | sed -E 's/^v([0-9]+)\.([0-9]+).*/\2/')"
  if [[ "$maj" -ge 22 ]]; then
    return 1
  fi
  if [[ "$maj" -eq 20 && "$min" -ge 19 ]]; then
    return 1
  fi
  return 0
}

echo -e "${C}"
echo "============================================"
echo "              OA PANEL INSTALLER            "
echo "============================================"
echo -e "${N}"
echo "  1) Install OA PANEL"
echo "  2) Update OA PANEL"
echo "  3) Create / Reset Admin User"
echo "  4) Restart & Check Status"
echo "  5) View Panel Logs"
echo "  6) Connect Domain + Free SSL (Nginx)"
echo "  7) Exit"
echo ""
CHOICE="$(ask "Enter number [1-7] (default 1): " "1")"

case "$CHOICE" in
  2)
    [[ -f "$DIR/package.json" ]] || fail "OA PANEL not found in $DIR. Run option 1 first."
    cd "$DIR"
    say "Updating code from GitHub..."
    git stash >/dev/null 2>&1 || true
    git pull
    say "Installing packages..."
    npm install --include=dev --no-audit --no-fund || npm install --include=dev --legacy-peer-deps --no-audit --no-fund
    say "Building OA PANEL..."
    NODE_OPTIONS="--max-old-space-size=1536" npm run build
    say "Restarting panel..."
    pm2 restart oa-panel || pm2 start ecosystem.config.cjs
    pm2 save
    ok "OA PANEL updated!"
    exit 0
    ;;
  3)
    [[ -f "$DIR/package.json" ]] || fail "OA PANEL not found in $DIR. Run option 1 first."
    cd "$DIR"
    npm run createuser </dev/tty
    exit 0
    ;;
  4)
    pm2 restart oa-panel || true
    pm2 status
    exit 0
    ;;
  5)
    pm2 logs oa-panel --lines 50
    exit 0
    ;;
  6)
    DOMAIN="$(ask "Enter your domain (e.g. panel.example.com): " "")"
    [[ -n "$DOMAIN" ]] || fail "Domain is required."
    PPORT="$(ask "Panel port running on VPS [Enter for 6767]: " "6767")"
    EMAIL="$(ask "Email for free SSL certificate: " "")"
    say "Installing Nginx & Certbot..."
    export DEBIAN_FRONTEND=noninteractive
    $SUDO apt-get update -y
    $SUDO apt-get install -y nginx certbot python3-certbot-nginx
    $SUDO tee "/etc/nginx/sites-available/oa-panel" >/dev/null <<NGX
server {
    listen 80;
    server_name ${DOMAIN};
    client_max_body_size 1024M;

    location / {
        proxy_pass http://127.0.0.1:${PPORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGX
    $SUDO ln -sf /etc/nginx/sites-available/oa-panel /etc/nginx/sites-enabled/oa-panel
    $SUDO rm -f /etc/nginx/sites-enabled/default
    $SUDO nginx -t
    $SUDO systemctl reload nginx
    if [[ -n "$EMAIL" ]]; then
      say "Requesting free SSL certificate for ${DOMAIN}..."
      $SUDO certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos -m "${EMAIL}" --redirect || warn "SSL failed — make sure your domain DNS A-record points to this VPS IP, then re-run option 6."
    fi
    ok "Domain connected: https://${DOMAIN}"
    exit 0
    ;;
  7)
    exit 0
    ;;
  1)
    ;;
  *)
    fail "Please enter a valid number between 1 and 7."
    ;;
esac

echo ""
PORT="$(ask "Panel Port [Enter for 6767]: " "$PORT")"
if ! [[ "$PORT" =~ ^[0-9]+$ ]] || [[ "$PORT" -lt 1 || "$PORT" -gt 65535 ]]; then
  fail "Invalid port number: $PORT"
fi

# Step 1: System packages
say "[1/6] Installing required system tools..."
export DEBIAN_FRONTEND=noninteractive
$SUDO apt-get update -y
$SUDO apt-get install -y curl git openssl ca-certificates build-essential
ok "System tools ready."

# Step 2: Node.js 22
say "[2/6] Checking Node.js..."
if need_node22; then
  if [[ "${EUID}" -eq 0 ]]; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  else
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  fi
  $SUDO apt-get install -y nodejs
fi
ok "Using Node.js $(node -v) and npm $(npm -v)."

# Step 3: Docker (optional — skips cleanly if VPS blocks Docker) & PM2
say "[3/6] Checking Docker & PM2..."
if command -v docker >/dev/null 2>&1; then
  $SUDO systemctl enable --now docker >/dev/null 2>&1 || true
  ok "Docker ready."
else
  if curl -fsSL https://get.docker.com | $SUDO sh; then
    $SUDO systemctl enable --now docker >/dev/null 2>&1 || true
    ok "Docker installed."
  else
    warn "Docker could not be installed on this VPS. Panel will run in Sandbox Mode."
  fi
fi

if ! command -v pm2 >/dev/null 2>&1; then
  $SUDO npm install -g pm2
fi
ok "PM2 ready."

# Step 4: Clone / update repository
say "[4/6] Downloading OA PANEL from GitHub..."
if [[ -d "$DIR/.git" ]]; then
  cd "$DIR"
  git stash >/dev/null 2>&1 || true
  git pull
else
  $SUDO mkdir -p "$(dirname "$DIR")"
  $SUDO rm -rf "$DIR"
  $SUDO git clone "$REPO" "$DIR"
  $SUDO chown -R "$(id -u):$(id -g)" "$DIR"
  cd "$DIR"
fi
ok "Project files ready in $DIR."

# Step 5: Environment, npm install & build
say "[5/6] Installing packages and building panel..."
if [[ ! -f ".env" ]]; then
  printf "PORT=%s\nJWT_SECRET=%s\n" "$PORT" "$(openssl rand -hex 32)" > .env
  ok ".env created."
else
  ok "Keeping existing .env file."
fi

cat > ecosystem.config.cjs <<EOF
module.exports = {
  apps: [
    {
      name: "oa-panel",
      script: "./dist/server.cjs",
      cwd: "${DIR}",
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: "production",
        PORT: ${PORT},
      },
    },
  ],
};
EOF

npm install --include=dev --no-audit --no-fund || npm install --include=dev --legacy-peer-deps --no-audit --no-fund
NODE_OPTIONS="--max-old-space-size=1536" npm run build
ok "Build completed."

# Step 6: Firewall + PM2 start + Admin account
say "[6/6] Starting OA PANEL..."
if command -v ufw >/dev/null 2>&1 && $SUDO ufw status 2>/dev/null | grep -q "Status: active"; then
  $SUDO ufw allow "${PORT}/tcp" >/dev/null 2>&1 || true
  ok "Opened port ${PORT}/tcp in UFW."
fi

pm2 delete oa-panel >/dev/null 2>&1 || true
pm2 start ecosystem.config.cjs
pm2 save
pm2 status

echo ""
say "Create your Admin login account:"
npm run createuser </dev/tty || warn "Skipped. Run later: cd $DIR && npm run createuser"

IP="$(curl -s4 --max-time 5 ifconfig.me 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}' || echo 'YOUR_VPS_IP')"

echo ""
echo -e "${G}============================================${N}"
echo -e "${G}       OA PANEL INSTALLED SUCCESSFULLY!     ${N}"
echo -e "${G}============================================${N}"
echo -e "  Open URL : ${C}http://${IP}:${PORT}${N}"
echo -e "  Folder   : ${DIR}"
echo -e "  Discord  : Dashboard -> Settings -> Platform Preferences"
echo -e "  Menu     : bash ${DIR}/install.sh"
echo ""
