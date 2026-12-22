# Voice chat relay (TURN)

Voice chat goes straight between players' browsers (WebRTC, encrypted). The game server only passes the
connection offers between adults in the same game (`rtc` messages, see docs/PROTOCOL.md) and hands out the
addresses to try (`ice`). Most connections work with STUN alone. When both players are behind strict NATs
(some phone networks, offices, schools) the audio needs a relay: a TURN server. Without one those players simply
do not hear each other; nothing else breaks.

## On our own server (optional)

    bash /opt/grimwood/deploy/install-turn.sh

This installs coturn with `deploy/turnserver.conf`, makes a random shared secret (kept in
`/etc/turnserver/secret`), uses Caddy's certificate for the game's domain for TLS on 5349, opens the firewall
ports (3478 UDP/TCP, 5349 TCP, 49160-49400 UDP), and writes the systemd drop-in
`/etc/systemd/system/grimwood.service.d/turn.conf`:

    [Service]
    Environment=GW_TURN_SECRET=<the shared secret>
    Environment=GW_TURN_URLS=turn:<domain>:3478?transport=udp,turn:<domain>:3478?transport=tcp,turns:<domain>:5349?transport=tcp

`install.sh` does not run it and does not need it: without `GW_TURN_SECRET` the server hands out STUN only.
Running `install.sh` again (updates) leaves the drop-in and coturn alone.

## How the credentials work

The game server makes a fresh username and password for each player who asks (`{t:'ice'}`), using coturn's
"REST API" scheme: the username is `<expiry unix time>:<account id>`, the password is
`base64(HMAC-SHA1(secret, username))`, valid for 6 hours. Only signed-in adults get them (server/chat.js).
The secret never reaches a browser.

## Settings (environment of grimwood.service)

| Variable | Default | |
|---|---|---|
| `GW_STUN_URLS` | `stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302` | comma separated |
| `GW_TURN_URLS` | (none) | comma separated `turn:`/`turns:` URLs |
| `GW_TURN_SECRET` | (none) | the coturn `static-auth-secret` |

A hosted TURN service with the same REST scheme works too: set the two variables to its URLs and secret.

## Checking it

- `systemctl status coturn`, `tail /var/log/turnserver.log`
- In a browser: https://webrtc.github.io/samples/src/content/peerconnection/trickle-ice/ with a username and
  password made as above; a `relay` candidate means it works.
- Bandwidth: about 40-60 kbit/s each way per relayed pair. The config caps one user at 12 allocations and
  256 kbit/s.
