# Stream: net (lag, rejoining, who can join)

Builds on main's join-anytime and friends work (docs/work/join-anytime.md, friends.md, docs/PROTOCOL.md, docs/SERVER_SETUP.md,
server/server.js, 70-net.js, 94-play-flow.js). Takes over the "leave and rejoin" item of profiles.md (message 70).

## Owner's words (verbatim)
Message 75: "And then there's a pretty big issue with lag and rejoining a game and stuff. Make sure that if you died in a game and you try to rejoin, you're not rejoining as a new player, like you're still dead. Make sure that when you join, you're just placed down at the start if the game isn't full. If it's full of AIs, then you can't join. The only way to have it where you can join the game is to not fill up the game with AIs and leave empty slots so it can fill up to the max. And the max is whatever you set it to, just you don't fill it with AIs, because otherwise it counts as full."
Message 70: "Make sure that the server keeps your game running. If you leave it, you can rejoin it. Just like make sure everything's
robust."

## Work
1. Lag ("a pretty big issue"): measure first, on a real network profile (Playwright network throttling: 4G phone, 50-150 ms RTT,
   jitter, 1% loss) with a host and several clients. Find what hurts: snapshot size (about 5 KB at 20/s per client today, see
   SERVER_SETUP.md), the host's frame time, JSON encoding, missing interpolation/extrapolation, no client-side prediction for
   your own movement, input delay, burst after hitches, the relay. Fix at the root: delta-compressed / quantized snapshots
   (only what changed, binary or compact arrays), interest management (far entities less often), a jitter buffer with smooth
   interpolation of others, client-side prediction with reconciliation for your own person, lag compensation for hits
   (host rewinds to what the shooter saw), and graceful handling of hitches (no rubber-banding, no warping). Record before/
   after numbers (bandwidth per player, input-to-screen latency, correction sizes) in this file.
2. Rejoining (message 75): a player who leaves (on purpose, by reload, by crash or network drop) and comes back to the same game
   is the same player: if they were dead they come back dead (spectating), if alive they take their character back,
   which stood frozen meanwhile (message 101; someone who leaves on purpose dies on the spot and joins again as anyone new). Identity by account (per-device account, main) plus the game's player id, robust to reconnects; nobody can
   rejoin as a second, new person to dodge death.
3. Who can join (message 75): the host's Players number is the max. "Fill with bots" fills empty places with AI, and AI places
   COUNT AS FULL: a game full of AI accepts no new joiners (the open list shows it as full). To let people join, the host leaves
   places empty (Fill with bots off, or fewer bots). Change main's behaviour where late joiners take a bot's place (they no
   longer do; a returning player still takes back their own character). A new joiner (not a returning one) is placed at the
   start area (the night's start, safe from the monster, not in water/rocks/trees), as a hunter, if there is room. Explain it
   in game setup ("AI fill the empty places; games full of AI cannot be joined") and in the join error ("That game is full").
4. Robust: the server keeps a game while any real player is in it (main has host hand-over); joining, leaving and rejoining under
   lag and loss never duplicates people, never loses the night, never leaves someone stuck on a loading cover.
5. Tests: multi-browser runs with throttled networks (lag numbers), die-leave-rejoin stays dead, alive-leave-rejoin takes back
   their character, full-of-AI refuses joins, empty places accept joins at the start. One browser at a time where possible; the
   machine is memory-limited.

## Results (stream/net)

### Lag: what was wrong
Measured with `node scripts/net-lag.mjs <player> <host> 24`: one host page and one player page in a real online night through
server/server.js, each behind a shaped link (scripts/lib-netem.mjs; phone4g = 45 ms each way + up to 35 ms jitter, 1% loss as a
retransmission stall, 4 Mbit down / 1 up; phone3g = 110 + 70 ms, 2% loss, 1.6 / 0.75 Mbit). Before the work:
- Every snapshot was the whole world (about 5 KB at 20 a second): 26-44 KB/s down per player with 5 people, about 100 KB/s at 12.
  On a phone's upload the host's link queued, so snapshots arrived in bursts after every stall.
- Your own person only moved when the host's answer came back: pressing forward took a full round trip plus the queue
  (p50 125-515 ms, p95 300-720 ms, single cases over 3 s after a loss).
- Others were moved by a fixed fraction toward the newest snapshot, so every late or bunched packet showed as a speed-up,
  a stop or a step back (speed noise p95 1.2 m/s, 12-14 direction reversals in 24 s; the monster 2.3 m/s).

### What changed (src/js/72-netsync.js, docs/PROTOCOL.md "Snapshots")
- Delta snapshots: only fields that changed since the last one, a keyframe every 2 s or when a client asks after a gap.
- A jitter buffer: others are drawn a little in the past (D = typical gap + 2x jitter, 60-300 ms, measured live) and
  interpolated between real host states by host time; the playout clock follows the host's clock rate, so a slow host never
  starves it and a stall never makes anyone teleport (short extrapolation, then a smooth glide back onto the path).
- Your own person is predicted: the same movement code runs on your page at once, the host's answer carries the last input it
  used, and the difference is blended out (snap only if more than 3 m off, e.g. a grab or a teleport).
- Lag compensation: shots, swings, strikes and bashes from a remote player are checked against where everyone was at the
  moment that player saw them (rewound up to 350 ms on the host).

### Before and after (24 s, 5 people: host, player, 2 bots, monster running and leaping)
| player / host link | down KB/s | press to move p50 / p95 | others: speed noise p95, reversals | own corrections p50 / p95 |
|---|---|---|---|---|
| phone4g / wifi, before | 39.9-41.5 | 125-167 / 302-461 ms | 1.21 m/s, 14 (monster 2.32, 11) | - (no prediction) |
| phone4g / wifi, after | 12.5 | 47 / 73 ms (host floor 62) | 0.19 m/s, 0 (monster 0.22, 0) | 2.5 / 6.4 cm, 0 snaps |
| phone3g / wifi, before | 44.2 | 40 / 471 ms | 1.25 m/s, 12 (monster 2.54, 9) | - |
| phone3g / wifi, after | 14.7 | 44 / 74 ms (floor 58) | 0.39 m/s, 0 (monster 0.66, 0) | 3.1 / 11.8 cm, 0 snaps |
| phone4g / phone4g host, before | 33.9 | 515 / 720 ms | (not measured then) | - |
| phone4g / phone4g host, after | 11.6 | 51 / 76 ms (floor 43) | 0.19 m/s, 1 (monster 0.26, 1) | 2.6 / 7.1 cm, 0 snaps |

"Press to move" counts from the key press to your person moving 1 cm on your screen; the host floor is the same on the host's own
page (legs need a moment to get going anywhere), so after the change your own movement feels like playing alone.
Others are drawn about 20-100 ms further in the past than before (phone4g: 170 ms against 150 ms) in exchange for a steady path;
their path error against the host's truth at that delay is 0.4-0.7 cm (monster p95 1.4 cm) on the host's own clock.
Snapshot size with 12 people (`node scripts/net-size.mjs`): average 843 B, keyframe 5.7 KB, 16.4 KB/s per player (was about
5.1 KB a snapshot and 100 KB/s). docs/SERVER_SETUP.md and scripts/load-test.mjs use the new size.
A second "before" run of phone4g/phone4g stalled its host page (91 host frames in 24 s on the loaded test machine) and is not used.

### Rejoining and who can join (src/js/94-play-flow.js, 90-menu-ui.js, 40-sim.js, server/server.js)
- The server stamps each 'join' and 'back' with the sender's account; the host knows a player by account first (then the
  page's player id), so a reload, a crash, a new tab or a dropped link comes back as the same person: dead stays dead
  (spectating), alive takes their character back from the bot that held it. A second join from someone already in is ignored.
- The Players number is the max. Bots count as places: a game whose places are all taken (people or bots) refuses joins with
  "That game is full. Every place is taken, by people or bots." and shows "Full" in the open list ("X of Y places taken").
  Late joiners no longer replace a bot. Setup says it under "Fill empty places with bots": "Bots take places: a game full of
  bots cannot be joined".
- A new joiner is placed in the start area (rings around the night's start, clear ground, not on top of anyone), as a hunter.

### Tests
- `node scripts/test-net-server.mjs`: server places, full refusal, account stamps.
- `node scripts/test-lagcomp.mjs`: a rewound remote shot hits, the same shot without rewind misses, host shots are not rewound,
  delta sizes.
- `[NET=phone4g] node scripts/test-rejoin.mjs`: full of bots refuses (list and join), an empty place accepts at the start, alive
  leave and reload takes the character back, dead leave and reload stays dead.
- `node scripts/test-join.mjs` (updated for the new rule), `node scripts/net-lag.mjs`, `node scripts/net-size.mjs`.
