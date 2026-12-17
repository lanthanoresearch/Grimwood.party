# Setting up the Grimwood Party server (Vultr)

## Quick way (what we use): one startup script, no typing

1. Vultr → **Orchestration → Scripts → Add Startup Script**. Name `grimwood`, type **Boot**, content:
   ```
   #!/bin/bash
   curl -fsSL https://raw.githubusercontent.com/lanthanoresearch/Grimwood.party/claude/peaceful-pasteur-k1ygtj/deploy/install.sh | bash
   ```
2. **Deploy New Server**: Cloud Compute (Shared CPU), ~$6 1 vCPU / 1 GB, Ubuntu 24.04, the location nearest your players,
   and under Server Settings pick the `grimwood` startup script.
3. After ~5 minutes, open `http://<server IP>` in a browser. It redirects to `https://grimwood.<ip-with-dashes>.sslip.io`, the game's address
   until you have a domain.

**Update to the newest game:** in the server console (Vultr → View Console, log in as root) run `bash /opt/grimwood/deploy/update.sh`.

**Use a real domain later:** point its DNS `A` record at the server IP, then run
`DOMAIN=grimwood.party bash /opt/grimwood/deploy/install.sh`.

Install log: `/var/log/grimwood-install.log`.

---

## Manual way (what the script does, step by step)


The server does three things: it serves the game, it passes messages between players over a WebSocket (`/ws`), and it keeps the open-games list and accounts.
The host's browser runs the actual night, so the server only forwards small packets. A 1 vCPU / 1 GB machine handles many games at once.
Most of the lag comes from **distance**, not CPU. Pick the Vultr location closest to where your players are.

Total time: about 20 minutes.

---

## 1. Create the server on Vultr

1. Vultr dashboard → **Deploy +** → **Deploy New Server**.
2. **Type:** Cloud Compute → **Shared CPU** (Regular or High Performance; the ~$6–7/month 1 vCPU / 1 GB plan is fine).
3. **Location:** the city closest to most of your players (for example Chicago, Dallas, Atlanta or New Jersey for the US).
   This matters more than anything else for lag.
4. **Image:** Ubuntu **24.04 LTS x64**.
5. **SSH Keys:** add the same key you use for ballpit.party (or add a new one). Leave IPv6 on.
6. **Hostname:** `grimwood`. Click **Deploy**.
7. When it shows **Running**, copy its **IPv4 address**.

## 2. Point the domain at it

At whoever holds `grimwood.party` (or in Vultr DNS, if you manage DNS there for ballpit.party):

| Type | Name | Value |
|------|------|-------|
| A    | `@`   | your server's IPv4 |
| A    | `www` | your server's IPv4 |

(If you copied the IPv6 address too, add matching `AAAA` records. They're optional.)

DNS can take a few minutes. Check it with `ping grimwood.party` and wait until it shows the new IP.

## 3. Log in and install everything

```bash
ssh root@YOUR_SERVER_IP
```

Then paste this whole block:

```bash
set -e
apt-get update && apt-get -y upgrade
apt-get install -y git curl ufw debian-keyring debian-archive-keyring apt-transport-https

# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

# Caddy (HTTPS + reverse proxy, renews certificates by itself)
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt-get update && apt-get install -y caddy

# firewall: only SSH and web
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
```

## 4. Get the game onto the server

```bash
useradd --system --no-create-home --home-dir /opt/grimwood --shell /usr/sbin/nologin grimwood || true
mkdir -p /opt/grimwood && chown grimwood:grimwood /opt/grimwood
sudo -u grimwood git clone https://github.com/lanthanoresearch/Grimwood.party.git /opt/grimwood
cd /opt/grimwood
# Until the new work is merged into main, use the development branch:
sudo -u grimwood git checkout claude/peaceful-pasteur-k1ygtj
cd server && sudo -u grimwood npm ci --omit=dev
sudo -u grimwood mkdir -p /opt/grimwood/server/data
```

## 5. Run it as a service and turn on HTTPS

```bash
cp /opt/grimwood/deploy/grimwood.service /etc/systemd/system/grimwood.service
cp /opt/grimwood/deploy/Caddyfile /etc/caddy/Caddyfile
cp /opt/grimwood/deploy/99-grimwood-net.conf /etc/sysctl.d/ && sysctl --system >/dev/null
systemctl daemon-reload
systemctl enable --now grimwood
systemctl restart caddy
curl -fsS http://127.0.0.1:8080/healthz   # should print: ok 0
```

Open **https://grimwood.party**. The play screen should say **Online**.
The first HTTPS load can take ~30 seconds while Caddy gets the certificate.

## 6. Updating later

Whenever new game code is pushed:

```bash
ssh root@YOUR_SERVER_IP
/opt/grimwood/deploy/update.sh
```

Once the work is merged into `main`, switch the server back to it:
`cd /opt/grimwood && sudo -u grimwood git checkout main && /opt/grimwood/deploy/update.sh`

## Checking on it

| What | Command |
|---|---|
| Is it running? | `systemctl status grimwood` |
| Live log | `journalctl -u grimwood -f` |
| HTTPS / certificate log | `journalctl -u caddy -f` |
| How many people are connected | `curl -s 127.0.0.1:8080/healthz` |
| Restart | `systemctl restart grimwood` |

Accounts are stored in `/opt/grimwood/server/data/accounts.json`. Turn on Vultr's automatic backups if you want them kept safe.

## Why it's low-lag

- WebSocket compression is **off** and Nagle is **off** (`setNoDelay`), so every packet goes out immediately.
- Caddy is set to `flush_interval -1`, so nothing is buffered in the proxy.
- BBR congestion control and `tcp_notsent_lowat` (the sysctl file) keep queues short.
- The server only relays. It never simulates the game, so CPU is never the bottleneck.
- The rest is distance: the Vultr location. If your players are spread out, put it in the middle (in the US, Chicago or Dallas).

## Using a different domain or a separate game host

The page connects to `wss://<same host>/ws` automatically when it is served by this server (or from `grimwood.party`).
If you host `index.html` somewhere else, set `<meta name="grimwood-server" content="wss://your-server/ws">` in `src/html/head.html` and rebuild.
For a different domain, edit the first line of `/etc/caddy/Caddyfile` and run `systemctl reload caddy`.
