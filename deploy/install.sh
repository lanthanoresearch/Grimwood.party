#!/usr/bin/env bash
# One-shot installer for a fresh Ubuntu 24.04 server (Vultr or anything else). Run as root.
# Installs Node.js, Caddy (HTTPS), the game and its server, and starts everything.
#
#   curl -fsSL https://raw.githubusercontent.com/lanthanoresearch/Grimwood.party/main/deploy/install.sh | bash
#
# Without a domain the game is served at https://grimwood.<ip-with-dashes>.sslip.io, and visiting
# http://<server ip> redirects there. With a domain whose DNS already points here:  DOMAIN=grimwood.party bash install.sh
# Safe to run again (it updates). Log: /var/log/grimwood-install.log
set -euo pipefail
exec > >(tee -a /var/log/grimwood-install.log) 2>&1
echo "=== Grimwood install $(date) ==="
export DEBIAN_FRONTEND=noninteractive HOME=${HOME:-/root}
BRANCH=${BRANCH:-claude/peaceful-pasteur-k1ygtj}
REPO=${REPO:-https://github.com/lanthanoresearch/Grimwood.party.git}
APT="apt-get -y -o DPkg::Lock::Timeout=600"

$APT update
$APT install git curl ufw ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  $APT install nodejs
fi
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --batch --yes --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  $APT update
  $APT install caddy
fi

ufw allow OpenSSH >/dev/null; ufw allow 80 >/dev/null; ufw allow 443 >/dev/null; ufw --force enable >/dev/null

id grimwood >/dev/null 2>&1 || useradd --system --no-create-home --home-dir /opt/grimwood --shell /usr/sbin/nologin grimwood
mkdir -p /opt/grimwood && chown grimwood:grimwood /opt/grimwood
if [ -d /opt/grimwood/.git ]; then
  sudo -u grimwood git -C /opt/grimwood fetch --depth 1 origin "$BRANCH"
  sudo -u grimwood git -C /opt/grimwood checkout -B "$BRANCH" FETCH_HEAD
else
  sudo -u grimwood git clone --depth 1 --branch "$BRANCH" "$REPO" /opt/grimwood
fi
(cd /opt/grimwood/server && sudo -u grimwood npm ci --omit=dev --no-audit --no-fund --cache /tmp/grimwood-npm)
sudo -u grimwood mkdir -p /opt/grimwood/server/data

cp /opt/grimwood/deploy/grimwood.service /etc/systemd/system/grimwood.service
cp /opt/grimwood/deploy/99-grimwood-net.conf /etc/sysctl.d/ && sysctl --system >/dev/null || true
systemctl daemon-reload
systemctl enable grimwood >/dev/null
systemctl restart grimwood
# check GitHub for new game code every 5 minutes and update by itself
cp /opt/grimwood/deploy/grimwood-update.service /opt/grimwood/deploy/grimwood-update.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now grimwood-update.timer >/dev/null

IP=$(curl -4 -fsS --max-time 5 https://api.ipify.org || hostname -I | awk '{print $1}')
SITE=${DOMAIN:-grimwood.$(echo "$IP" | tr . -).sslip.io}
# remember the domain so later updates keep it
mkdir -p /opt/grimwood/server/data && chown grimwood:grimwood /opt/grimwood/server/data
if [ -n "${DOMAIN:-}" ]; then echo "$DOMAIN" > /opt/grimwood/server/data/domain.txt
elif [ -s /opt/grimwood/server/data/domain.txt ]; then SITE=$(cat /opt/grimwood/server/data/domain.txt); DOMAIN=$SITE; fi
EXTRA=""
if [ -n "${DOMAIN:-}" ]; then
  # www.<domain> redirects to <domain>; the old sslip.io address keeps working and redirects too
  EXTRA="www.$SITE, grimwood.$(echo "$IP" | tr . -).sslip.io {
	redir https://$SITE{uri} permanent
}"
fi
cat > /etc/caddy/Caddyfile <<EOF
# written by deploy/install.sh
$EXTRA
$SITE {
	encode zstd gzip
	reverse_proxy 127.0.0.1:8080 {
		flush_interval -1
	}
}
# typing the bare IP in a browser takes you to the game
http://$IP {
	redir https://$SITE{uri}
}
EOF
systemctl enable caddy >/dev/null
systemctl restart caddy

sleep 2
curl -fsS http://127.0.0.1:8080/healthz >/dev/null && echo "Game server is running."
echo "$SITE" > /opt/grimwood/server/data/site.txt
echo
echo "=============================================="
echo " Grimwood Party is at:  https://$SITE"
echo " (or type http://$IP into a browser)"
echo "=============================================="
