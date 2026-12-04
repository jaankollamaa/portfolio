#!/usr/bin/env bash
# Installs the portfolio and its four SQL games on an Ubuntu web server.
#
#   /                          the portfolio (with the new Games button)
#   /games/                    games hub page
#   /games/sql-murder-mystery/ NUKnightLab/sql-mysteries   (static files)
#   /games/sqlab-island/       laowantong/sqlab_island     (static files + PGlite)
#   /games/aurora-files/       The Aurora Files            (made for this site, static files + sql.js)
#   /games/sqlnoir             hristo2612/SQLNoir          (Next.js app on localhost:$SQLNOIR_PORT,
#                                                           reverse-proxied by nginx/Apache)
#
# Run it from a clone of the portfolio repository on the server:
#   sudo bash deploy/deploy-games.sh
# Settings can be overridden like this:
#   sudo SITE_ROOT=/var/www/rhaelyxs.dev SQLNOIR_PORT=3005 bash deploy/deploy-games.sh
# It is safe to run again: it updates the games to their latest versions.
set -euo pipefail

DOMAIN="${DOMAIN:-rhaelyxs.dev}"
SQLNOIR_PORT="${SQLNOIR_PORT:-3005}"
SQLNOIR_BASE="/games/sqlnoir"
SRC_DIR="${SRC_DIR:-/opt/rhaelyxs-games}"   # where the game repositories are cloned
PGLITE_VERSION="0.6.1"
SQLJS_VERSION="1.12.0"
DOMAIN_RE="$(printf '%s' "$DOMAIN" | sed 's/[.]/[.]/g')"   # domain as a regex (dots matched literally)
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

say()  { printf '\n\033[1;35m==> %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33mWarning:\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31mError:\033[0m %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "Run this with sudo: sudo bash deploy/deploy-games.sh"
[ -f "$REPO_DIR/index.html" ] && [ -d "$REPO_DIR/games" ] || die "Run this from the portfolio repository (games/ folder not found in $REPO_DIR)."

# ---------------------------------------------------------------- web server
if systemctl is-active --quiet nginx 2>/dev/null; then
  WEBSERVER=nginx
elif systemctl is-active --quiet apache2 2>/dev/null; then
  WEBSERVER=apache
else
  die "Neither nginx nor apache2 is running. Start the web server that serves $DOMAIN first."
fi
say "Web server: $WEBSERVER"

# Find the config file and document root that serve $DOMAIN.
if [ "$WEBSERVER" = nginx ]; then
  SITE_CONF="$(grep -RlE "^\s*server_name\s[^;]*\b${DOMAIN_RE}\b" /etc/nginx/sites-enabled /etc/nginx/conf.d 2>/dev/null | head -n1 || true)"
  [ -n "$SITE_CONF" ] && SITE_CONF="$(readlink -f "$SITE_CONF")"
  DETECTED_ROOT="$( [ -n "$SITE_CONF" ] && grep -E "^\s*root\s" "$SITE_CONF" | head -n1 | sed -E 's/^\s*root\s+([^;]+);.*/\1/' || true)"
else
  SITE_CONF="$(grep -RliE "^\s*Server(Name|Alias)\s.*\b${DOMAIN_RE}\b" /etc/apache2/sites-enabled 2>/dev/null | head -n1 || true)"
  [ -n "$SITE_CONF" ] && SITE_CONF="$(readlink -f "$SITE_CONF")"
  DETECTED_ROOT="$( [ -n "$SITE_CONF" ] && grep -iE "^\s*DocumentRoot\s" "$SITE_CONF" | head -n1 | awk '{print $2}' | tr -d '"' || true)"
fi
SITE_ROOT="${SITE_ROOT:-$DETECTED_ROOT}"
[ -n "$SITE_ROOT" ] || die "Could not find the web root for $DOMAIN. Re-run with: sudo SITE_ROOT=/path/to/site bash deploy/deploy-games.sh"
[ -d "$SITE_ROOT" ] || die "Web root $SITE_ROOT does not exist."
SITE_ROOT="$(readlink -f "$SITE_ROOT")"
echo "Site config: ${SITE_CONF:-not found}"
echo "Web root:    $SITE_ROOT"
echo "Repository:  $REPO_DIR"

# ---------------------------------------------------------------- packages
say "Installing packages (git, curl, rsync, Node.js)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq git curl rsync ca-certificates >/dev/null

node_ok() {
  command -v node >/dev/null 2>&1 || return 1
  node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 22 ? 0 : 1)'
}
if ! node_ok; then
  echo "SQLNoir needs Node.js 22 or newer; installing Node.js 22 LTS from NodeSource."
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
node_ok || die "Node.js installation failed."
echo "Node.js $(node -v), npm $(npm -v)"
NODE_BIN="$(command -v node)"

# ---------------------------------------------------------------- backup
BACKUP="/var/backups/${DOMAIN}-site-$(date +%Y%m%d-%H%M%S).tar.gz"
say "Backing up the current site to $BACKUP"
tar -czf "$BACKUP" -C "$(dirname "$SITE_ROOT")" "$(basename "$SITE_ROOT")"

# ---------------------------------------------------------------- portfolio
if [ "$SITE_ROOT" != "$REPO_DIR" ]; then
  say "Copying the portfolio into $SITE_ROOT"
  rsync -a --exclude '.git' --exclude 'deploy' --exclude 'README.md' --exclude '.gitignore' \
    "$REPO_DIR"/ "$SITE_ROOT"/
else
  say "The web root is the repository itself, portfolio files are already in place"
fi

# ---------------------------------------------------------------- game sources
mkdir -p "$SRC_DIR"
clone_or_update() { # <github owner/repo> <directory>
  if [ -d "$2/.git" ]; then
    git -c safe.directory="$2" -C "$2" fetch -q --depth 1 origin && git -c safe.directory="$2" -C "$2" reset -q --hard FETCH_HEAD
  else
    git clone -q --depth 1 "https://github.com/$1.git" "$2"
  fi
}
say "Downloading the games"
clone_or_update NUKnightLab/sql-mysteries "$SRC_DIR/sql-mysteries"
clone_or_update laowantong/sqlab_island  "$SRC_DIR/sqlab_island"
clone_or_update hristo2612/SQLNoir        "$SRC_DIR/sqlnoir"

# ---------------------------------------------------------------- SQL Murder Mystery
say "Installing SQL Murder Mystery"
MM="$SITE_ROOT/games/sql-murder-mystery"
mkdir -p "$MM"
rsync -a --delete --exclude '.git' --exclude 'CNAME' --exclude '*.pdf' --exclude 'requirements.txt' \
  "$SRC_DIR/sql-mysteries"/ "$MM"/

# ---------------------------------------------------------------- SQLab Island
say "Installing SQLab Island"
ISLAND="$SITE_ROOT/games/sqlab-island"
mkdir -p "$ISLAND/vendor"
cp "$SRC_DIR/sqlab_island/en/postgresql/output/dump.sql" "$ISLAND/dump.sql"
cp "$SRC_DIR/sqlab_island/en/assets/relational_schema_dark.svg"  "$ISLAND/"
cp "$SRC_DIR/sqlab_island/en/assets/relational_schema_light.svg" "$ISLAND/"
if [ ! -f "$ISLAND/vendor/pglite/.version" ] || [ "$(cat "$ISLAND/vendor/pglite/.version")" != "$PGLITE_VERSION" ]; then
  TMP="$(mktemp -d)"
  (cd "$TMP" && npm pack -q "@electric-sql/pglite@$PGLITE_VERSION" >/dev/null && tar -xzf ./*.tgz)
  rm -rf "$ISLAND/vendor/pglite"
  cp -r "$TMP/package/dist" "$ISLAND/vendor/pglite"
  echo "$PGLITE_VERSION" > "$ISLAND/vendor/pglite/.version"
  rm -rf "$TMP"
fi

# ---------------------------------------------------------------- The Aurora Files
say "Installing The Aurora Files"
AURORA="$SITE_ROOT/games/aurora-files"
mkdir -p "$AURORA/vendor"
if [ ! -f "$AURORA/vendor/.version" ] || [ "$(cat "$AURORA/vendor/.version")" != "$SQLJS_VERSION" ]; then
  TMP="$(mktemp -d)"
  (cd "$TMP" && npm pack -q "sql.js@$SQLJS_VERSION" >/dev/null && tar -xzf ./*.tgz)
  cp "$TMP/package/dist/sql-wasm.js" "$TMP/package/dist/sql-wasm.wasm" "$AURORA/vendor/"
  echo "$SQLJS_VERSION" > "$AURORA/vendor/.version"
  rm -rf "$TMP"
fi

# ---------------------------------------------------------------- SQLNoir
say "Building SQLNoir (this takes a few minutes)"
APP="$SRC_DIR/sqlnoir"
bash "$REPO_DIR/deploy/sqlnoir-patch.sh" "$APP" "$SQLNOIR_BASE"
cat > "$APP/.env.local" <<ENV
# Self-hosted on $DOMAIN without Supabase or payments: all cases are free,
# progress is stored in each player's browser.
NEXT_PUBLIC_SITE_URL=https://$DOMAIN$SQLNOIR_BASE
NEXT_PUBLIC_ENABLE_MONETIZATION=0
NEXT_TELEMETRY_DISABLED=1
ENV
id sqlnoir >/dev/null 2>&1 || useradd --system --home-dir "$APP" --shell /usr/sbin/nologin sqlnoir
chown -R sqlnoir:sqlnoir "$APP"
sudo -u sqlnoir -H bash -c "cd '$APP' && npm install --no-audit --no-fund --loglevel=error && NEXT_TELEMETRY_DISABLED=1 npm run build"

cat > /etc/systemd/system/sqlnoir.service <<UNIT
[Unit]
Description=SQLNoir game ($DOMAIN$SQLNOIR_BASE)
After=network.target

[Service]
Type=simple
User=sqlnoir
WorkingDirectory=$APP
Environment=NODE_ENV=production
Environment=NEXT_TELEMETRY_DISABLED=1
# No -H: Next.js proxies its own locale rewrites to "localhost", which may be
# ::1 or 127.0.0.1, so it must answer on both. IPAddressDeny/Allow below keeps
# the port unreachable from outside the server.
ExecStart=$NODE_BIN $APP/node_modules/next/dist/bin/next start -p $SQLNOIR_PORT
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
IPAddressDeny=any
IPAddressAllow=localhost
ProtectSystem=full
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable -q sqlnoir
systemctl restart sqlnoir

# ---------------------------------------------------------------- web server config
say "Configuring $WEBSERVER"
if [ "$WEBSERVER" = nginx ]; then
  SNIPPET=/etc/nginx/snippets/rhaelyxs-games.conf
  cat > "$SNIPPET" <<NGINX
# Added by deploy-games.sh for the portfolio games.
# SQLNoir runs as its own Node.js service (systemctl status sqlnoir).
location ^~ $SQLNOIR_BASE {
    proxy_pass http://127.0.0.1:$SQLNOIR_PORT;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_set_header Upgrade \$http_upgrade;
    proxy_set_header Connection "upgrade";
}

# PostgreSQL-in-the-browser files used by SQLab Island.
location ^~ /games/sqlab-island/vendor/ {
    types {
        text/javascript js mjs;
        application/wasm wasm;
        application/octet-stream data;
        application/gzip gz;
    }
    default_type application/octet-stream;
    gzip on;
    gzip_types application/wasm application/octet-stream text/javascript;
    expires 7d;
}
NGINX
  [ -n "$SITE_CONF" ] || die "No nginx config for $DOMAIN found; add 'include $SNIPPET;' to its server block yourself."
  if ! grep -q "include $SNIPPET;" "$SITE_CONF"; then
    cp "$SITE_CONF" "$SITE_CONF.bak-games"
    # Add the include right after every server_name line that names the domain.
    sed -i -E "/^\s*server_name\s[^;]*\b${DOMAIN_RE}\b/a\    include $SNIPPET;" "$SITE_CONF"
  fi
  if nginx -t 2>/dev/null; then
    systemctl reload nginx
  else
    nginx -t || true
    [ -f "$SITE_CONF.bak-games" ] && cp "$SITE_CONF.bak-games" "$SITE_CONF"
    die "nginx rejected the new config, so the old one was restored. Nothing else was changed in nginx."
  fi
else
  a2enmod -q proxy proxy_http headers >/dev/null
  cat > /etc/apache2/conf-available/rhaelyxs-games.conf <<APACHE
# Added by deploy-games.sh for the portfolio games.
ProxyPreserveHost On
ProxyPass        $SQLNOIR_BASE http://127.0.0.1:$SQLNOIR_PORT$SQLNOIR_BASE
ProxyPassReverse $SQLNOIR_BASE http://127.0.0.1:$SQLNOIR_PORT$SQLNOIR_BASE
RequestHeader set X-Forwarded-Proto "https" env=HTTPS
AddType application/wasm .wasm
AddType text/javascript .mjs
APACHE
  a2enconf -q rhaelyxs-games >/dev/null
  if apache2ctl configtest 2>/dev/null; then
    systemctl reload apache2
  else
    apache2ctl configtest || true
    a2disconf -q rhaelyxs-games >/dev/null
    die "Apache rejected the new config, so it was disabled again."
  fi
fi

# ---------------------------------------------------------------- check
say "Checking"
for i in $(seq 1 30); do
  curl -fsS -o /dev/null "http://127.0.0.1:$SQLNOIR_PORT$SQLNOIR_BASE" && break
  sleep 1
done
check() { # <url>
  code="$(curl -sk -o /dev/null -w '%{http_code}' -L --resolve "$DOMAIN:443:127.0.0.1" --resolve "$DOMAIN:80:127.0.0.1" "$1" || true)"
  printf '  %-55s %s\n' "$1" "$code"
}
for path in / /games/ /games/sql-murder-mystery/ /games/sqlab-island/ /games/sqlab-island/dump.sql /games/aurora-files/ /games/aurora-files/vendor/sql-wasm.wasm "$SQLNOIR_BASE" "$SQLNOIR_BASE/cases"; do
  check "http://$DOMAIN$path"
done
echo
echo "All lines above should say 200. If SQLNoir does not, see: journalctl -u sqlnoir -n 50"
echo "Backup of the previous site: $BACKUP"
