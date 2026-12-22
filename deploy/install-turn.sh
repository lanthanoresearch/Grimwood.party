#!/usr/bin/env bash
# A TURN relay for voice chat on this same server (coturn), for players behind strict NATs (phone networks).
# install.sh runs this every time (TURN=0 skips it); by hand, as root:   bash /opt/grimwood/deploy/install-turn.sh
# Uses the game's own domain (from the Caddy setup) for TLS, opens 3478 (UDP/TCP), 5349 (TCP) and the relay
# ports 49160-49400 (UDP), and gives the game server the shared secret. Safe to run again (keeps the secret, and
# restarts the game server only when its relay settings changed).
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
APT="apt-get -y -o DPkg::Lock::Timeout=600"
$APT install coturn openssl

IP=${PUBLIC_IP:-$(curl -fsS4 https://api.ipify.org || hostname -I | awk '{print $1}')}
DOM=${DOMAIN:-$(sed -n 's/^Environment=GW_DOMAINS=\([^ ,]*\).*/\1/p' /etc/systemd/system/grimwood.service.d/domains.conf 2>/dev/null)}
DOM=${DOM:-grimwood.${IP//./-}.sslip.io}

SECRET_FILE=/etc/turnserver/secret
mkdir -p /etc/turnserver
[ -s "$SECRET_FILE" ] || (umask 077; openssl rand -hex 32 > "$SECRET_FILE")
SECRET=$(cat "$SECRET_FILE")

sed -e "s/PUBLIC-IP/$IP/" -e "s/TURN-REALM/$DOM/g" -e "s/STATIC-AUTH-SECRET/$SECRET/" /opt/grimwood/deploy/turnserver.conf > /etc/turnserver.conf
chmod 640 /etc/turnserver.conf; chown root:turnserver /etc/turnserver.conf 2>/dev/null || true

# Caddy's certificate for the domain (renewed by Caddy; a daily copy keeps coturn current)
cat > /etc/cron.daily/grimwood-turn-cert <<CRON
#!/bin/sh
D=\$(ls -d /var/lib/caddy/.local/share/caddy/certificates/*/$DOM 2>/dev/null | head -1)
[ -n "\$D" ] || exit 0
install -m 640 -o root -g turnserver "\$D/$DOM.crt" /etc/turnserver/cert.pem
install -m 640 -o root -g turnserver "\$D/$DOM.key" /etc/turnserver/key.pem
systemctl reload coturn 2>/dev/null || systemctl restart coturn
CRON
chmod 755 /etc/cron.daily/grimwood-turn-cert
/etc/cron.daily/grimwood-turn-cert || true

sed -i 's/^#\?TURNSERVER_ENABLED=.*/TURNSERVER_ENABLED=1/' /etc/default/coturn 2>/dev/null || true
ufw allow 3478 >/dev/null; ufw allow 5349/tcp >/dev/null; ufw allow 49160:49400/udp >/dev/null

mkdir -p /etc/systemd/system/grimwood.service.d
CONF=/etc/systemd/system/grimwood.service.d/turn.conf
OLD=$(cat "$CONF" 2>/dev/null || true)
(umask 077; printf '[Service]\nEnvironment=GW_TURN_SECRET=%s\nEnvironment=GW_TURN_URLS=turn:%s:3478?transport=udp,turn:%s:3478?transport=tcp,turns:%s:5349?transport=tcp\n' "$SECRET" "$DOM" "$DOM" "$DOM" > "$CONF")
systemctl daemon-reload
systemctl enable coturn >/dev/null 2>&1 || true
systemctl restart coturn
# the game server reads the relay settings when it starts
[ "$OLD" = "$(cat "$CONF")" ] || systemctl restart grimwood
sleep 1
if systemctl is-active --quiet coturn; then echo "TURN relay on $DOM (3478, 5349). The game server hands out relay credentials."
else echo "coturn did not start: see journalctl -u coturn"; exit 1; fi
