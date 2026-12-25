#!/usr/bin/env bash
set -Eeuo pipefail

# ==============================================================================
# OA PANEL — Animated VPS + CodeSandbox + Cloudflare Tunnel Installer
# ==============================================================================

REPO="https://github.com/avinashboy746/Host-arixa.git"
DEFAULT_VPS_DIR="/opt/oa-panel"
DEFAULT_CSB_DIR="$(pwd)/oa-panel"
SUDO=""
[[ "${EUID}" -ne 0 ]] && command -v sudo >/dev/null 2>&1 && SUDO="sudo"

C='\033[1;36m'; B='\033[1;34m'; G='\033[1;32m'; Y='\033[1;33m'; R='\033[1;31m'; D='\033[2m'; N='\033[0m'

cleanup() { tput cnorm 2>/dev/null || true; }
trap cleanup EXIT
trap 'echo -e "\n${R}[ERROR]${N} Failed on line $LINENO.\n"; exit 1' ERR

spin() {
  local label="$1"; shift
  local logf; logf="$(mktemp)"
  local frames=('⠋' '⠙' '⠹' '⠸' '⠼' '⠴' '⠦' '⠧' '⠇' '⠏')
  local i=0
  tput civis 2>/dev/null || true
  "$@" >"$logf" 2>&1 &
  local pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    printf "\r  ${C}%s${N} %s" "${frames[i % 10]}" "$label"
    i=$((i + 1))
    sleep 0.08
  done
  if wait "$pid"; then
    printf "\r  ${G}✔${N} %-54s\n" "$label"
    rm -f "$logf"
    tput cnorm 2>/dev/null || true
    return 0
  else
    printf "\r  ${R}✖${N} %-54s\n" "$label"
    echo -e "${D}  ── Error log ──${N}"
    tail -n 20 "$logf" | sed 's/^/  /'
    rm -f "$logf"
    tput cnorm 2>/dev/null || true
    return 1
  fi
}

progress_bar() {
  local pct=$1 fill=$(( $1 * 30 / 100 )) empty=$(( 30 - $1 * 30 / 100 ))
  printf "  ${B}["
  [[ $fill -gt 0 ]] && printf "%0.s█" $(seq 1 "$fill")
  [[ $empty -gt 0 ]] && printf "%0.s░" $(seq 1 "$empty")
  printf "]${N} ${C}%3d%%${N}\r" "$pct"
}

ask() {
  local prompt="$1" default="$2" ans=""
  if [[ -r /dev/tty ]]; then
    read -rp "$prompt" ans </dev/tty || true
  else
    read -rp "$prompt" ans || true
  fi
  echo "${ans:-$default}"
}

ask_secret() {
  local prompt="$1" ans=""
  if [[ -r /dev/tty ]]; then
    read -rsp "$prompt" ans </dev/tty || true
  else
    read -rsp "$prompt" ans || true
  fi
  echo "" >/dev/tty 2>/dev/null || true
  echo "$ans"
}

banner() {
  clear 2>/dev/null || true
  echo -e "${B}"
  echo "   ██████╗  █████╗     ██████╗  █████╗ ███╗   ██╗███████╗██╗"
  echo "  ██╔═══██╗██╔══██╗    ██╔══██╗██╔══██╗████╗  ██║██╔════╝██║"
  echo "  ██║   ██║███████║    ██████╔╝███████║██╔██╗ ██║█████╗  ██║"
  echo "  ██║   ██║██╔══██║    ██╔═══╝ ██╔══██║██║╚██╗██║██╔══╝  ██║"
  echo "  ╚██████╔╝██║  ██║    ██║     ██║  ██║██║ ╚████║███████╗███████╗"
  echo "   ╚═════╝ ╚═╝  ╚═╝    ╚═╝     ╚═╝  ╚═╝╚═╝  ╚═══╝╚══════╝╚══════╝"
  echo -e "${N}${D}         VPS • CodeSandbox • Cloudflare Tunnel Manager${N}\n"
}

find_panel_dir() {
  if [[ -f "./package.json" && -f "./server.ts" ]]; then pwd
  elif [[ -f "$DEFAULT_VPS_DIR/package.json" ]]; then echo "$DEFAULT_VPS_DIR"
  elif [[ -f "$DEFAULT_CSB_DIR/package.json" ]]; then echo "$DEFAULT_CSB_DIR"
  else echo ""; fi
}

need_node20_plus() {
  command -v node >/dev/null 2>&1 || return 0
  local maj min
  maj="$(node -v | sed -E 's/^v([0-9]+)\.([0-9]+).*/\1/')"
  min="$(node -v | sed -E 's/^v([0-9]+)\.([0-9]+).*/\2/')"
  if [[ "$maj" -ge 22 ]]; then return 1; fi
  if [[ "$maj" -eq 20 && "$min" -ge 19 ]]; then return 1; fi
  return 0
}

valid_port() { [[ "$1" =~ ^[0-9]+$ ]] && [[ "$1" -ge 1 && "$1" -le 65535 ]]; }

get_public_ip() {
  curl -s4 --max-time 5 https://api.ipify.org 2>/dev/null \
    || curl -s4 --max-time 5 https://ifconfig.me 2>/dev/null \
    || hostname -I 2>/dev/null | awk '{print $1}' \
    || echo "YOUR_VPS_IP"
}

gen_secret() {
  if command -v openssl >/dev/null 2>&1; then openssl rand -hex 32
  else node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"; fi
}

write_env_and_pm2() {
  local dir="$1" port="$2"
  if [[ ! -f ".env" ]]; then
    printf "PORT=%s\nJWT_SECRET=%s\n" "$port" "$(gen_secret)" > .env
  elif grep -q '^PORT=' .env; then
    sed -i "s/^PORT=.*/PORT=${port}/" .env
  else
    echo "PORT=${port}" >> .env
  fi

  cat > ecosystem.config.cjs <<EOF
module.exports = {
  apps: [
    {
      name: "oa-panel",
      script: "./dist/server.cjs",
      cwd: "${dir}",
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: "production",
        PORT: ${port},
      },
    },
  ],
};
EOF
}

open_firewall() {
  local port="$1"
  if command -v ufw >/dev/null 2>&1 && $SUDO ufw status 2>/dev/null | grep -q "Status: active"; then
    $SUDO ufw allow "${port}/tcp" >/dev/null 2>&1 || true
  fi
  if command -v iptables >/dev/null 2>&1; then
    $SUDO iptables -C INPUT -p tcp --dport "${port}" -j ACCEPT >/dev/null 2>&1 \
      || $SUDO iptables -I INPUT -p tcp --dport "${port}" -j ACCEPT >/dev/null 2>&1 \
      || true
  fi
}

health_check() {
  local port="$1"
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
    if curl -fsS "http://127.0.0.1:${port}/api/settings" >/dev/null 2>&1; then
      printf "  ${G}✔${N} Health check passed (http://0.0.0.0:%s)\n" "$port"
      return 0
    fi
    sleep 1
  done
  return 1
}

install_cloudflared() {
  command -v cloudflared >/dev/null 2>&1 && { printf "  ${G}✔${N} cloudflared ready\n"; return 0; }
  local arch cf_arch
  arch="$(uname -m)"
  case "$arch" in
    x86_64|amd64) cf_arch="amd64" ;;
    aarch64|arm64) cf_arch="arm64" ;;
    *) echo -e "  ${R}✖ Unsupported architecture: $arch${N}"; exit 1 ;;
  esac
  spin "Downloading cloudflared (${cf_arch})" bash -c "
    curl -fsSL 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${cf_arch}' -o /tmp/cloudflared &&
    chmod +x /tmp/cloudflared &&
    if [[ -n '${SUDO}' || '${EUID}' -eq 0 ]]; then ${SUDO} mv /tmp/cloudflared /usr/local/bin/cloudflared;
    else mkdir -p \"\$HOME/.local/bin\" && mv /tmp/cloudflared \"\$HOME/.local/bin/cloudflared\"; fi
  " || exit 1
  export PATH="$HOME/.local/bin:/usr/local/bin:$PATH"
}

setup_cloudflare_tunnel() {
  local default_port="$1"
  echo -e "\n  ${C}╭── Cloudflare Tunnel Setup ─────────────────────────────╮${N}"
  echo -e "  ${D}Zero Trust → Networks → Tunnels → Your Tunnel → Token${N}\n"
  local cf_token cf_port
  cf_token="$(ask_secret "  Paste Cloudflare Tunnel Token: ")"
  cf_token="$(echo "$cf_token" | tr -d '[:space:]')"
  [[ -n "$cf_token" ]] || { echo -e "  ${R}✖ Token cannot be empty.${N}"; exit 1; }
  cf_port="$(ask "  Local OA PANEL port [Enter = ${default_port}]: " "$default_port")"
  valid_port "$cf_port" || { echo -e "  ${R}✖ Invalid port: $cf_port${N}"; exit 1; }

  install_cloudflared

  if command -v systemctl >/dev/null 2>&1 && [[ -d /run/systemd/system ]] && [[ -n "$SUDO" || "${EUID}" -eq 0 ]]; then
    $SUDO cloudflared service uninstall >/dev/null 2>&1 || true
    if spin "Installing Cloudflare Tunnel service" $SUDO cloudflared service install "$cf_token"; then
      $SUDO systemctl enable --now cloudflared >/dev/null 2>&1 || true
    else
      echo -e "  ${Y}!${N} Retrying tunnel in background (HTTP/2 mode)..."
      pkill -f "cloudflared tunnel" >/dev/null 2>&1 || true
      nohup cloudflared tunnel --no-autoupdate --protocol http2 run --token "$cf_token" >/tmp/oa-cloudflared.log 2>&1 &
    fi
  else
    pkill -f "cloudflared tunnel" >/dev/null 2>&1 || true
    nohup cloudflared tunnel --no-autoupdate --protocol http2 run --token "$cf_token" >/tmp/oa-cloudflared.log 2>&1 &
    sleep 2
    if pgrep -f "cloudflared tunnel" >/dev/null 2>&1; then
      printf "  ${G}✔${N} Cloudflare Tunnel running in background\n"
    else
      echo -e "  ${R}✖ Tunnel failed. Log:${N}"
      tail -n 20 /tmp/oa-cloudflared.log || true
      exit 1
    fi
  fi

  echo -e "\n  ${G}╭────────────────────────────────────────────────────────╮${N}"
  echo -e "  ${G}│        CLOUDFLARE DASHBOARD — DO THESE 2 STEPS         │${N}"
  echo -e "  ${G}╰────────────────────────────────────────────────────────╯${N}"
  echo -e "  ${Y}1.${N} Open Cloudflare Zero Trust → Tunnels → Public Hostname"
  echo -e "  ${Y}2.${N} Set Service Type = ${C}HTTP${N}  |  URL = ${C}127.0.0.1:${cf_port}${N}"
  echo -e "  ${D}   (Your domain will load instantly on HTTPS with no open ports!)${N}\n"
}

banner
echo -e "  ${C}1${N}) Install on VPS (IP:Port)     ${C}6${N}) Live Logs"
echo -e "  ${C}2${N}) CodeSandbox / No-Root Mode   ${C}7${N}) Cloudflare Tunnel (Token)"
echo -e "  ${C}3${N}) Update OA PANEL              ${C}8${N}) Nginx + Free SSL"
echo -e "  ${C}4${N}) Create / Reset Admin         ${C}9${N}) VPS Node Setup (Docker)"
echo -e "  ${C}5${N}) Restart & Status             ${C}10${N}) Exit\n"

CHOICE="$(ask "  Select [1-10] (Enter = 1): " "1")"

case "$CHOICE" in
  1)
    DIR="$DEFAULT_VPS_DIR"
    PORT="$(ask "  Panel Port [Enter = 6767]: " "6767")"
    valid_port "$PORT" || { echo -e "  ${R}✖ Invalid port: $PORT${N}"; exit 1; }
    echo ""

    spin "[1/6] Preparing system tools" bash -c "export DEBIAN_FRONTEND=noninteractive; $SUDO apt-get update -y && $SUDO apt-get install -y curl git openssl ca-certificates build-essential" || exit 1

    if need_node20_plus; then
      if [[ "${EUID}" -eq 0 ]]; then
        spin "[2/6] Installing Node.js 22" bash -c "export DEBIAN_FRONTEND=noninteractive; curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs" || exit 1
      else
        spin "[2/6] Installing Node.js 22" bash -c "export DEBIAN_FRONTEND=noninteractive; curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt-get install -y nodejs" || exit 1
      fi
    else
      printf "  ${G}✔${N} [2/6] Node.js %s ready\n" "$(node -v)"
    fi

    if command -v docker >/dev/null 2>&1; then
      $SUDO systemctl enable --now docker >/dev/null 2>&1 || true
      printf "  ${G}✔${N} [3/6] Docker ready\n"
    elif spin "[3/6] Installing Docker engine" bash -c "curl -fsSL https://get.docker.com | $SUDO sh && $SUDO systemctl enable --now docker"; then
      :
    else
      echo -e "  ${Y}!${N} Docker skipped — OA PANEL will run in Sandbox Mode."
    fi

    command -v pm2 >/dev/null 2>&1 || spin "[3/6] Installing PM2 manager" $SUDO npm install -g pm2 || exit 1

    if [[ -d "$DIR/.git" ]]; then
      spin "[4/6] Updating OA PANEL files" bash -c "cd '$DIR' && (git stash >/dev/null 2>&1 || true) && git pull" || exit 1
    else
      spin "[4/6] Cloning OA PANEL repo" bash -c "$SUDO mkdir -p \"\$(dirname '$DIR')\" && $SUDO rm -rf '$DIR' && $SUDO git clone '$REPO' '$DIR' && $SUDO chown -R \$(id -u):\$(id -g) '$DIR'" || exit 1
    fi
    cd "$DIR"

    write_env_and_pm2 "$DIR" "$PORT"
    spin "[5/6] Installing npm packages" bash -c "npm install --include=dev --no-audit --no-fund || npm install --include=dev --legacy-peer-deps --no-audit --no-fund" || exit 1
    spin "[5/6] Building OA PANEL" env NODE_OPTIONS="--max-old-space-size=1536" npm run build || exit 1

    open_firewall "$PORT"
    spin "[6/6] Starting OA PANEL (PM2)" bash -c "pm2 delete oa-panel >/dev/null 2>&1 || true; pm2 start ecosystem.config.cjs && pm2 save" || exit 1

    if ! health_check "$PORT"; then
      pm2 logs oa-panel --lines 25 --nostream || true
      echo -e "  ${R}✖ OA PANEL failed health check on port ${PORT}.${N}"; exit 1
    fi

    for p in 20 45 70 90 100; do progress_bar "$p"; sleep 0.08; done
    echo ""

    echo -e "\n  ${Y}Create your Admin account:${N}"
    npm run createuser </dev/tty || echo -e "  ${Y}!${N} Run later: cd $DIR && npm run createuser"

    CF_NOW="$(ask "\n  Connect Cloudflare Tunnel Token now? [y/N]: " "N")"
    [[ "${CF_NOW^^}" == "Y" ]] && setup_cloudflare_tunnel "$PORT"

    IP="$(get_public_ip)"
    echo -e "\n  ${G}╭────────────────────────────────────────────────────────╮${N}"
    echo -e "  ${G}│           OA PANEL IS LIVE & READY!                    │${N}"
    echo -e "  ${G}╰────────────────────────────────────────────────────────╯${N}"
    echo -e "  ${D}VPS IP URL:${N} ${C}http://${IP}:${PORT}${N}"
    echo -e "  ${D}Local URL:${N}  ${C}http://127.0.0.1:${PORT}${N}"
    echo -e "  ${D}Folder:${N}     $DIR"
    echo -e "  ${D}Discord:${N}    Dashboard → Settings → Platform Preferences"
    echo -e "  ${D}Menu:${N}       bash $DIR/install.sh\n"
    ;;

  2)
    PORT="$(ask "  Panel Port [Enter = 3000]: " "3000")"
    valid_port "$PORT" || { echo -e "  ${R}✖ Invalid port: $PORT${N}"; exit 1; }
    if [[ -f "./package.json" && -f "./server.ts" ]]; then
      DIR="$(pwd)"
    else
      DIR="$DEFAULT_CSB_DIR"
      if [[ -d "$DIR/.git" ]]; then
        spin "Updating workspace" bash -c "cd '$DIR' && (git stash >/dev/null 2>&1 || true) && git pull" || exit 1
      else
        spin "Cloning OA PANEL" git clone "$REPO" "$DIR" || exit 1
      fi
      cd "$DIR"
    fi

    write_env_and_pm2 "$DIR" "$PORT"
    spin "Installing npm packages" bash -c "npm install --include=dev --no-audit --no-fund || npm install --include=dev --legacy-peer-deps --no-audit --no-fund" || exit 1
    spin "Building OA PANEL" env NODE_OPTIONS="--max-old-space-size=1536" npm run build || exit 1

    echo -e "\n  ${Y}Create your Admin account:${N}"
    npm run createuser </dev/tty || true

    CF_NOW="$(ask "\n  Connect Cloudflare Tunnel Token now? [y/N]: " "N")"
    [[ "${CF_NOW^^}" == "Y" ]] && setup_cloudflare_tunnel "$PORT"

    pkill -f "dist/server.cjs" >/dev/null 2>&1 || true
    if command -v pm2 >/dev/null 2>&1; then
      pm2 delete oa-panel >/dev/null 2>&1 || true
      pm2 start ecosystem.config.cjs && pm2 save >/dev/null 2>&1 || true
    else
      nohup env NODE_ENV=production PORT="$PORT" node dist/server.cjs >/tmp/oa-panel.log 2>&1 &
    fi
    health_check "$PORT" || { cat /tmp/oa-panel.log 2>/dev/null || true; exit 1; }
    echo -e "\n  ${G}✔ OA PANEL live on http://127.0.0.1:${PORT} (open port ${PORT} preview)${N}\n"
    ;;

  3)
    DIR="$(find_panel_dir)"
    [[ -n "$DIR" ]] || { echo -e "  ${R}✖ OA PANEL not found.${N}"; exit 1; }
    cd "$DIR"
    [[ -d .git ]] && spin "Pulling latest OA PANEL" bash -c "(git stash >/dev/null 2>&1 || true) && git pull"
    spin "Installing npm packages" bash -c "npm install --include=dev --no-audit --no-fund || npm install --include=dev --legacy-peer-deps --no-audit --no-fund" || exit 1
    spin "Building OA PANEL" env NODE_OPTIONS="--max-old-space-size=1536" npm run build || exit 1
    if command -v pm2 >/dev/null 2>&1; then
      spin "Restarting OA PANEL" bash -c "pm2 restart oa-panel || pm2 start ecosystem.config.cjs; pm2 save"
    fi
    echo -e "\n  ${G}✔ OA PANEL updated!${N}\n"
    ;;

  4)
    DIR="$(find_panel_dir)"
    [[ -n "$DIR" ]] || { echo -e "  ${R}✖ OA PANEL not found.${N}"; exit 1; }
    cd "$DIR" && npm run createuser </dev/tty
    ;;

  5)
    if command -v pm2 >/dev/null 2>&1; then pm2 restart oa-panel || true; pm2 status
    else ps aux | grep "dist/server.cjs" | grep -v grep || echo "Not running."; fi
    ;;

  6)
    if command -v pm2 >/dev/null 2>&1; then pm2 logs oa-panel --lines 60
    else tail -n 60 /tmp/oa-panel.log || echo "No logs found."; fi
    ;;

  7)
    setup_cloudflare_tunnel "6767"
    ;;

  8)
    DOMAIN="$(ask "  Domain (e.g. panel.example.com): " "")"
    [[ -n "$DOMAIN" ]] || { echo -e "  ${R}✖ Domain required.${N}"; exit 1; }
    PPORT="$(ask "  Panel port [Enter = 6767]: " "6767")"
    EMAIL="$(ask "  SSL Email: " "")"
    spin "Installing Nginx & Certbot" bash -c "export DEBIAN_FRONTEND=noninteractive; $SUDO apt-get update -y && $SUDO apt-get install -y nginx certbot python3-certbot-nginx" || exit 1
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
    $SUDO nginx -t && $SUDO systemctl reload nginx
    if [[ -n "$EMAIL" ]]; then
      $SUDO certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos -m "${EMAIL}" --redirect || echo -e "  ${Y}!${N} Verify DNS A-record points to VPS IP."
    fi
    echo -e "\n  ${G}✔ Domain ready: https://${DOMAIN}${N}\n"
    ;;

  9)
    NODE_PORT="$(ask "  Node Daemon Port [Enter = 8080]: " "8080")"
    valid_port "$NODE_PORT" || { echo -e "  ${R}✖ Invalid port: $NODE_PORT${N}"; exit 1; }
    if command -v docker >/dev/null 2>&1; then
      $SUDO systemctl enable --now docker >/dev/null 2>&1 || true
      printf "  ${G}✔${N} Docker engine ready\n"
    else
      spin "Installing Docker engine" bash -c "curl -fsSL https://get.docker.com | $SUDO sh && $SUDO systemctl enable --now docker" || exit 1
    fi
    open_firewall "$NODE_PORT"
    open_firewall "25565"
    echo -e "\n  ${G}╭────────────────────────────────────────────────────────╮${N}"
    echo -e "  ${G}│            VPS NODE PREREQUISITES READY                │${N}"
    echo -e "  ${G}╰────────────────────────────────────────────────────────╯${N}"
    echo -e "  ${Y}1.${N} Open OA PANEL → ${C}Nodes${N} → Register this VPS IP ($(get_public_ip))"
    echo -e "  ${Y}2.${N} Copy the generated ${C}Node Token${N} and keep port ${C}${NODE_PORT}${N} open.\n"
    ;;

  10) exit 0 ;;
  *) echo -e "  ${R}✖ Enter 1 to 10.${N}"; exit 1 ;;
esac
