#!/usr/bin/env bash
set -euo pipefail

# OA PANEL — Simple Bulletproof Animated VPS Installer
REPO="${OA_REPO_URL:-https://github.com/avinashboy746/Host-arixa.git}"
DIR="${OA_INSTALL_DIR:-/opt/oa-panel}"
PORT="${OA_PORT:-6767}"
SUDO=""; [[ "${EUID}" -ne 0 ]] && SUDO="sudo"

C='\033[1;36m'; B='\033[1;34m'; G='\033[1;32m'; Y='\033[1;33m'; R='\033[1;31m'; D='\033[2m'; N='\033[0m'

cleanup() { tput cnorm 2>/dev/null || true; }
trap cleanup EXIT

run_step() {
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
    printf "\r  ${G}✔${N} %-52s\n" "$label"
    rm -f "$logf"
    tput cnorm 2>/dev/null || true
    return 0
  else
    printf "\r  ${R}✖${N} %-52s\n" "$label"
    echo -e "${D}--- Error details ---${N}"
    tail -n 20 "$logf"
    rm -f "$logf"
    tput cnorm 2>/dev/null || true
    return 1
  fi
}

bar() {
  local pct=$1 fill=$(( $1 * 28 / 100 )) empty=$(( 28 - $1 * 28 / 100 ))
  printf "  ${B}["
  [[ $fill -gt 0 ]] && printf "%0.s█" $(seq 1 "$fill")
  [[ $empty -gt 0 ]] && printf "%0.s░" $(seq 1 "$empty")
  printf "]${N} ${C}%3d%%${N}\r" "$pct"
}

ask() {
  local prompt="$1" default="$2" var=""
  if [[ -r /dev/tty ]]; then
    read -rp "$prompt" var </dev/tty || true
  else
    read -rp "$prompt" var || true
  fi
  echo "${var:-$default}"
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
  echo -e "${N}${D}              Hosting Panel • Fast VPS Installer${N}\n"
}

ensure_dir() {
  [[ -f "$DIR/package.json" ]] || DIR="$(ask "  Panel folder path [/opt/oa-panel]: " "/opt/oa-panel")"
  [[ -f "$DIR/package.json" ]] || { echo -e "  ${R}✖ package.json not found in $DIR${N}"; exit 1; }
  cd "$DIR"
}

banner
echo -e "  ${C}1${N}) Install OA PANEL       ${C}4${N}) Restart & Status"
echo -e "  ${C}2${N}) Update OA PANEL        ${C}5${N}) Live Logs"
echo -e "  ${C}3${N}) Create / Reset Admin   ${C}6${N}) Exit\n"
ACT="$(ask "  Select [1-6] (Enter = 1): " "1")"

case "$ACT" in
  2) ensure_dir
     [[ -d .git ]] && run_step "Pulling latest updates" bash -c "git stash >/dev/null 2>&1 || true; git pull"
     run_step "Installing packages" bash -c "npm install --no-audit --no-fund || npm install --legacy-peer-deps --no-audit --no-fund"
     run_step "Building OA PANEL" npm run build
     run_step "Restarting PM2 service" bash -c "pm2 restart oa-panel || pm2 start ecosystem.config.cjs; pm2 save"
     echo -e "\n  ${G}✔ OA PANEL updated!${N}\n"; exit 0 ;;
  3) ensure_dir; npm run createuser </dev/tty; exit 0 ;;
  4) pm2 restart oa-panel || true; pm2 status; exit 0 ;;
  5) pm2 logs oa-panel; exit 0 ;;
  6) exit 0 ;;
  1) ;;
  *) echo -e "  ${R}✖ Please enter a number from 1 to 6.${N}"; exit 1 ;;
esac

echo ""
PORT="$(ask "  Panel Port [Enter = $PORT]: " "$PORT")"
echo ""

run_step "[1/5] Preparing system packages" bash -c "export DEBIAN_FRONTEND=noninteractive; $SUDO apt-get update -y && $SUDO apt-get install -y curl git openssl ca-certificates" || exit 1

if ! command -v node >/dev/null 2>&1 || [[ "$(node -v | sed 's/v\([0-9]*\).*/\1/')" -lt 20 ]]; then
  run_step "[2/5] Installing Node.js 22" bash -c "export DEBIAN_FRONTEND=noninteractive; curl -fsSL https://deb.nodesource.com/setup_22.x | $SUDO -E bash - && $SUDO apt-get install -y nodejs" || exit 1
else
  printf "  ${G}✔${N} [2/5] Node.js %s ready\n" "$(node -v)"
fi

if ! command -v docker >/dev/null 2>&1; then
  if run_step "[2/5] Installing Docker engine" bash -c "curl -fsSL https://get.docker.com | $SUDO sh && $SUDO systemctl enable --now docker"; then
    :
  else
    echo -e "  ${Y}!${N} Docker install skipped (OA PANEL will run in Sandbox Mode)."
  fi
else
  printf "  ${G}✔${N} [2/5] Docker ready\n"
fi

if ! command -v pm2 >/dev/null 2>&1; then
  run_step "[2/5] Installing PM2 manager" $SUDO npm install -g pm2 || exit 1
fi

if [[ -d "$DIR/.git" ]]; then
  run_step "[3/5] Updating project files" bash -c "cd '$DIR' && (git stash >/dev/null 2>&1 || true) && git pull" || exit 1
else
  run_step "[3/5] Cloning OA PANEL repository" bash -c "$SUDO mkdir -p \"\$(dirname '$DIR')\" && $SUDO rm -rf '$DIR' && $SUDO git clone '$REPO' '$DIR' && $SUDO chown -R \$(id -u):\$(id -g) '$DIR'" || exit 1
fi
cd "$DIR"

[[ -f .env ]] || printf "PORT=%s\nJWT_SECRET=%s\n" "$PORT" "$(openssl rand -hex 32)" > .env
cat > ecosystem.config.cjs <<EC
module.exports = { apps: [{ name: "oa-panel", script: "npm", args: "run start", env: { NODE_ENV: "production", PORT: ${PORT} } }] };
EC

run_step "[4/5] Installing npm packages" bash -c "npm install --no-audit --no-fund || npm install --legacy-peer-deps --no-audit --no-fund" || exit 1
run_step "[4/5] Building production app" npm run build || exit 1

if command -v ufw >/dev/null 2>&1 && $SUDO ufw status 2>/dev/null | grep -q "Status: active"; then
  $SUDO ufw allow "${PORT}/tcp" >/dev/null 2>&1 || true
fi

run_step "[5/5] Starting OA PANEL service" bash -c "pm2 delete oa-panel >/dev/null 2>&1 || true; pm2 start ecosystem.config.cjs && pm2 save" || exit 1

for p in 20 45 70 90 100; do bar "$p"; sleep 0.1; done
echo ""

echo -e "\n  ${Y}Create your Admin account now:${N}"
npm run createuser </dev/tty || echo -e "  ${Y}!${N} Skipped — run later: cd $DIR && npm run createuser"

IP="$(curl -s4 --max-time 5 ifconfig.me 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}' || echo 'YOUR_VPS_IP')"
echo -e "\n  ${G}╭──────────────────────────────────────────────╮${N}"
echo -e "  ${G}│        OA PANEL IS LIVE & RUNNING!           │${N}"
echo -e "  ${G}╰──────────────────────────────────────────────╯${N}"
echo -e "  ${D}URL:${N}     ${C}http://${IP}:${PORT}${N}"
echo -e "  ${D}Path:${N}    $DIR"
echo -e "  ${D}Discord:${N} Set inside Dashboard → Settings"
echo -e "  ${D}Menu:${N}    bash $DIR/install.sh\n"
