# Voice chat relay (TURN)

Voice chat goes straight between players' browsers (WebRTC, encrypted). The game server only passes the
connection offers between adults in the same game (`rtc` messages, see docs/PROTOCOL.md) and hands out the
addresses to try (`ice`). Most connections work with STUN alone. When a player is behind a strict NAT (phones on
mobile data behind carrier NAT, offices, schools) the audio needs a relay: a TURN server. Without one, or while it does
not answer, the game server itself passes their voices on over the websocket (`vr` messages), so they still hear each
other; TURN is quicker (UDP: a lost packet does not hold up the ones after it) and keeps that work off the game server.

## On our own server (installed by install.sh)

`deploy/install.sh` runs `deploy/install-turn.sh` every time it runs (a fresh install, and every update that
changes the installer), so the live server sets up its relay by itself. `TURN=0 bash install.sh` skips it. If it
fails, the install goes on and voice uses direct links only. By hand:

    bash /opt/grimwood/deploy/install-turn.sh

This installs coturn with `deploy/turnserver.conf`, makes a random shared secret (kept in
`/etc/turnserver/secret`), uses Caddy's certificate for the game's domain for TLS on 5349, opens the firewall
ports (3478 UDP/TCP, 5349 TCP, 49160-49400 UDP), and writes the systemd drop-in
`/etc/systemd/system/grimwood.service.d/turn.conf`:

    [Service]
    Environment=GW_TURN_SECRET=<the shared secret>
    Environment=GW_TURN_URLS=turn:<domain>:3478?transport=udp,turn:<domain>:3478?transport=tcp,turns:<domain>:5349?transport=tcp

Without `GW_TURN_SECRET` the server hands out STUN only. Running it again keeps the secret, and restarts the game
server only when the relay settings changed. The game server says at start which it is: `voice relay (TURN): ...`
in `journalctl -u grimwood`.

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

- `systemctl status coturn`, `journalctl -u coturn` (coturn logs to the journal)
- `journalctl -u grimwood | grep 'voice relay'` shows the relay addresses the game hands out, and whether the relay
  on this machine answered when the game server started ("answers" / "does not answer on 3478/udp")
- In a browser: https://webrtc.github.io/samples/src/content/peerconnection/trickle-ice/ with a username and
  password made as above; a `relay` candidate means it works.
- Bandwidth: about 40-60 kbit/s each way per relayed pair. The config caps one user at 12 allocations and
  256 kbit/s.
