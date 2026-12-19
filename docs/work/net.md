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
   is the same player: if they were dead they come back dead (spectating), if alive they take their character back from the AI
   that held it. Identity by account (per-device account, main) plus the game's player id, robust to reconnects; nobody can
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
