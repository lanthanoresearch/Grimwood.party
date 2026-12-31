# Setting up the Grimwood.Party server (Vultr)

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

Push notifications ("a friend invited you", "wants to be friends", "is playing") need nothing set up: the first time
the server starts it makes its VAPID keys and keeps them in `/opt/grimwood/server/data/vapid.json`. Keep that file
with the accounts: new keys mean every device has to turn notifications on again. `GW_PUSH_SUBJECT` (default
`https://grimwood.party`) is the contact the push services see. Browsers only allow push on HTTPS (or localhost);
on an iPhone it works once the game is added to the Home Screen.

Voice chat needs nothing set up. It goes straight between players' browsers where their networks let it. Where they do not
(some phone networks, schools, offices), and for the second or two until a connection is up, the game server passes the
voice on over the connection the game already has: never stored, never logged, and left out first when a player's line is
full. One person talking costs about 8 kB a second out for each listener who needs it this way (up to 15 with a browser that has
no Opus encoder); `GW_VOICE_KBPS` (default 30000, in kbit/s; 0 switches it off) is the most the whole server spends on it.
A relay of its own is better still (less delay, nothing for the game server to do): `bash
/opt/grimwood/deploy/install-turn.sh` installs coturn on this server for that (optional; see `deploy/TURN.md`). Reports from players are appended to
`/opt/grimwood/server/data/reports.jsonl`; game chat is never written anywhere.
Who is out of public games for a week (booted by three people within a day) is in `data/public-boots.json`: `node server/reports.mjs
boots` lists them, `letin <account>` lets one in again.

## How many players it can take

The server only passes messages on: the host's browser runs the night, sends a state snapshot 20 times a
second (only what changed: about 850 bytes on average for a 12-person night, a whole 5.7 KB keyframe every 2 s;
`scripts/net-size.mjs`) and the server copies it to everyone else in the game; each player sends
its input (about 290 bytes) about 33 times a second, to the host only. So the work grows with the number of
players, and a full 12-person game costs the same wherever it is.

`scripts/load-test.mjs` measures it. It starts the server pinned to one CPU core (like the 1 vCPU box), optionally
with Caddy in front on the same core (`CADDY=/path/to/caddy`), and adds full 12-player games, each made of plain
WebSocket clients that send exactly what the game sends. At each step it reads the server's CPU time and memory from
`/proc`, the round trip of a ping the server answers itself (event-loop delay), how late snapshots arrive, and the
bytes in and out.

Measured on one core of a 2.3 GHz Xeon (a shared machine, so the delays have some noise in them), 12 seconds a step:

| Games | Players | CPU, node only | CPU, node + Caddy (HTTPS) | Memory, node + Caddy | Ping p50/p99 | Snapshot late p50/p99 | Out |
|---|---|---|---|---|---|---|---|
| 1 | 12 | 2% | 6% | 106 MB | 0/2 ms | 1/6 ms | 1.1 MB/s |
| 4 | 48 | 3% | 16% | 111 MB | 0/5 ms | 1/6 ms | 4.4 MB/s |
| 8 | 96 | 9% | 28% | 115 MB | 1/6 ms | 1/7 ms | 9.2 MB/s |
| 16 | 192 | 15% | 31% | 95 MB | 5/21 ms | 2/13 ms | 18.3 MB/s |
| 24 | 288 | 21% | 41% | 117 MB | 21/131 ms | 12/191 ms | 26.9 MB/s |
| 32 | 384 | 31% | 49% | 119 MB | 4/40 ms | 4/50 ms | 34.8 MB/s |

- **CPU:** one core passes on about 780 players at 100% with Caddy in front (1240 without). The numbers are on
  loopback, so the network card's own work (a third more, roughly) is not in them.
- **Memory** is no limit: about 50 MB for the server and 60 MB for Caddy, whatever the load. 1 GB is plenty.
- **Event loop:** delays stay in the low milliseconds; the odd p99 spike above is the shared test machine.
- **Bandwidth** was what to watch with whole snapshots: about 95 KB/s out per player in a full game. Since snapshots
  carry only what changed (docs/work/net.md) it is about **17 KB/s out per player** (0.14 Mbit/s), and the table's
  Out column is about a sixth of what it says.

**The cap.** `GW_MAX_PLAYERS` (default **120**) is how many real players can be in games at once, lobbies included.
It is the smallest of four limits, each kept 40% under where it starts to hurt:

| Limit | Where it starts to hurt | Cap with 40% headroom |
|---|---|---|
| CPU | about 780 players at 100% (with Caddy), about 590 once the network card's work is added | about 350 |
| Event loop | ping and snapshot lateness under 50 ms at p99 up to the 384 players measured (the 288 row is machine noise; 192 and 384 are calm) | about 230 |
| Memory | about 120 MB in all, whatever the load; 1 GB less the system leaves 700 MB | far more than the others |
| Bandwidth | 0.14 Mbit/s out per player (0.75 with the old whole snapshots); a small shared box sends about 150 Mbit/s steadily | about 640 (120 before) |

The default of 120 was set by bandwidth with whole snapshots. With delta snapshots the event loop decides (about 230),
so 200 is safe once `node scripts/load-test.mjs` has been run on the real box (see below). At 120 players the server
now sends about 17 Mbit/s, about **7.5 GB an hour**: a 2 TB monthly allowance lasts about 270 hours at the cap. On a box with a bigger allowance or a
faster port, raise the cap; `node scripts/load-test.mjs` prints all four limits for the box it runs on
(`GW_BW_MBIT` and `GW_RAM_MB` set the bandwidth and memory it plans for). Playing alone with AI never touches the
server and does not count.
Past the cap, new players wait in a fair first-come line ("The woods are full") that shows their place and an
estimate, and lets them in by themselves when a place frees up.

To change it (for a bigger box, or after measuring the real one):

```bash
mkdir -p /etc/systemd/system/grimwood.service.d
printf '[Service]\nEnvironment=GW_MAX_PLAYERS=200\n' > /etc/systemd/system/grimwood.service.d/cap.conf
systemctl daemon-reload && systemctl restart grimwood
```

To measure the real box: copy Caddy's path into `CADDY` and run `node scripts/load-test.mjs 32 12 0` there (the last
number is the CPU core). It ends with the cap for each limit and the smallest of them.

**Monthly transfer.** At about 17 KB/s per player, one player for an hour is about 60 MB out. Check the plan's monthly
allowance: 2 TB is roughly 33,000 player-hours a month; past it, Vultr charges per GB. The snapshot size is the lever
if this gets expensive.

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
