# Multiplayer protocol

Every message is a JSON object `{t, from, code, to?, ...}` sent over `wss://<host>/ws`.
`from` is the sender's random id (the first one a socket uses is locked to it). `code` names the room: the game's
4-character code. `to` sends to one member only.

## One code per game, for its whole life
The server hands out the code when a game is created (`host`), and the game keeps it through the lobby, every night,
the results and the next night, for as long as any real player is in it. Every message of the game, in the lobby and
during a night, goes to that one code, so the same code always reaches the same game. Each night also has a match id
(`setup.mid`), but it is only used inside the page; nothing is routed by it.

The host proves it is the host with a secret `key` it made itself (the server keeps only its hash, and strips it
before passing `lob` on). A host that reloads the page or loses its connection for a moment sends `lob` with the same
key and the same code and gets its game back.

## Games live while anyone is in them; the host can change
- The host leaving (`bye`) while others are still in the game hands it on at once: the server picks the first player
  the host listed in its last `lob` (else the longest-connected socket) and sends everyone `{t:'mig', code, host, old}`,
  then the old host's `bye` (as an ordinary leave). Bots never count: they live in the host's page.
- A host whose socket closes without `bye` gets 6 s to come back (same key); then the same hand-over happens, and the
  others hear `{t:'bye', from: <old host>, drop:1}`.
- The new host runs the game from its own copy (every person from the snapshots, items moved (`D`), rocks taken, blood,
  the time), gives an AI to bots and to anyone who is gone, makes a new key and sends `lob` with it (`pids` from the
  last `lob` let it hand people their person back after a reload). The code stays the same; everyone sees
  "<name> is now hosting".
- The old host coming back with its old key is answered `{t:'no', why:'nothost'}` and comes back in as a player.
- The game closes when nobody is left: at once after the last `bye`, or 2 minutes after the last socket vanished
  (so a lone host can reload). The open-games list drops it as soon as it has no live host.

## The site-wide cap and the line
At most `GW_MAX_PLAYERS` real players (default 120, measured: see docs/SERVER_SETUP.md) are in games at once: sockets
that are in at least one game, lobbies and nights alike. Playing alone with AI never uses the server and is not counted.
- `host` or `join` from someone not yet in a game while the site is full (or while others are already waiting) is not
  carried out: the server answers `{t:'line', pos, n, est, rough, want}` (place in line, people waiting, estimated
  seconds, `rough` when that is only a guess, and what they asked for: `{t:'host'}` or `{t:'join', code}`), and
  repeats it every 4 s and whenever the line moves.
- There is no other way in: any other message to a game the sender is not in (`back` after a reload, a reconnecting
  host's `lob`) goes through the same cap and line, and only a host's `lob` can bring a game back under a code nobody
  holds (after a server restart). Messages to a code with no game are dropped.
- When a place comes free, the first in line gets `{t:'turn', want}` and the place is kept for them for 20 s; the page
  then sends its `host` or `join` again and is let in. Nobody behind them can take it.
- `{t:'unline'}` leaves the line (Leave the line, Play alone instead, closing the page).
- The estimate comes from how often places came free in the last 30 minutes (at first, from a 20-minute game length).

## Messages the server answers itself (`from: "server"`)
| Client sends | Server replies |
|---|---|
| `{t:'host', key}` | `{t:'code', code}`: a new game, with a code no other game has. The sender is its host. (Or `line` when the site is full.) |
| `{t:'list'}` | `{t:'list', rooms:[{code, name, host, n, max, cap, mon, len, map, ph, at}]}`: every game whose host set `cfg.open`, for its whole life, nights in progress included (`ph`: `lobby`, `night` or `res`; `n` people in it; `map` 0-4; `name` is `cfg.name`, may be empty) |
| `{t:'join', code}` to a game with no live host | `{t:'no', code, why:'none'}` immediately |
| `{t:'join', code}` to a game with 16 sockets, or as many people as its host allows (`cfg.cap`, at most 12) | `{t:'no', code, why:'full'}` immediately |
| `{t:'join', code}` while the site is full | `{t:'line', ...}` (see above) |
| `{t:'peek', code}` | `{t:'peek', code, ok:1, meta:{open, name, host, n, max, cap, mon, len, map, ph}}` or a `no` as above (check a code without joining; `meta` is null until the host has sent `lob`) |
| `{t:'unline'}` | (leaves the line) |
| `{t:'ping', c}` | `{t:'pong', c}` (measure round-trip time) |
| `{t:'acct', op, tok?, ...}` | `{t:'acct', op, ok|err|out, tok?, code?, me?}`. Ops: new, login, me, save, newcode, others, logout |
| (every 4 s) | `{t:'who', n: people online, g: nights in progress, open: open games, act: players in games, cap: the site-wide cap, line: people waiting}` |
| (a member's socket closes without `bye`) | `{t:'bye', from: <their id>, drop:1}` passed to the rest of the game, so the host can let an AI take over until they are back |
| (the host left) | `{t:'mig', code, host, old}` to everyone in the game |

A game can be joined at any time: there is no `why:'started'`.

## Relayed between players (the server only routes them)
| Message | From | What |
|---|---|---|
| `lob {key, ph, P, cfg, pids?}` | host | Who is in the game and its settings. Sent on every change in the lobby and every 3 s whatever the game is doing. `ph` is `lobby`, `night` or `res`; `cfg`: `max` (Players, 2-12: everyone in the night, AI monsters included), `ppl` and `cap` (how many real players it lets in: `max`, less the AI monsters when `who` is `ai`), `mon` (1-2), `who` (`rand`, `me`, `pick`, `ai`), `pickIds`, `fill`, `len`, `open`, `name`, `map`, `opt` (`map` 0-4: Deep Forest, Woodland, Meadows, Mixed, Farmland; `obj` 0-3 places density; `amt` 0-3 things to find; `items` {kind: false} for things left out; `hard`, `comp`, `ff`, `specM`). During a night `pids` maps each player's lasting id to their person. |
| `join {name, pid, ap, role}` | joiner | Let me in. Sent again every 2.5 s while held. |
| `ok {late?}` | host | You are in the lobby; with `late:1`, you are in the night that is on, and `resume` follows (the page shows "Going into the woods" while it builds the night). |
| `hold {why}` | host | Wait: `cut` (the sunset is on) or `res` (they are on the results). The joiner keeps asking and is let in at the next step. |
| `no {why}` | host | `full`. |
| `go {setup}` | host | A night starts (Start, or Play again from the results: everyone still in the game goes straight in). `setup` holds `code`, `mid`, `seed`, `ents`, `opt`, `open`, ... |
| `resume {setup, full, eid, late?}` | host | In a night: everything a newcomer needs and which person is theirs. `late:1` for someone joining mid-night (their screen fades in). Also the answer to `back`. A host that was asked twice sends it twice (late or not): the joiner builds only the newest copy, once, and ignores a copy of the night it is already in. |
| `add {d, o, rm, ml}` | host | Someone joined mid-night: `d` is `{id, own, name, ap}`, `o` their packed state. Everyone else makes their person and shows "<name> joined". `rm`: the id of the bot that made way for them (gone from every page); `ml`: with no bot to replace, how much the monsters' life grew. |
| `s` | host | State snapshot, ~20/s (about 5 KB for 12 people). |
| `in {eid, I}` | player | Input, ~33/s, sent `to` the host only (about 290 bytes). |
| `back {pid}` | player | I was in this night (after a reload or a lost connection); give me my person back. |
| `role`, `hello`, `bye {host?}` | | Lobby role choice; host is back; leaving. |

The server drops `s`, `go`, `ok`, `resume`, `add`, `hold` and `hello` from anyone but the game's live host.

### After a night
Everyone stays in the game. The host's results screen has **Play again** (the next night at once, same settings, same
people: `go` reaches everyone, on the results or in the lobby) and **Change settings** (back to the lobby; everyone on
the results follows when the host's `lob` says `ph:'lobby'`). Everyone else has **Back to the lobby**.

### Joining in the middle of a night
The game keeps its size: a newcomer takes the place of a bot (the living bot furthest from any real player; what it
carried drops where it stood). With no bot to replace (Fill with bots off), they take an empty place and each monster
gets the life an extra hunter would have given it at the start (230). The host puts the newcomer in as a hunter next to living people (the group furthest from the monster), or on a trail near
the start if nobody is standing: never within 45 m of a monster, never in or by water, never near the rim, not inside a tree,
on a rock or in a building, and not on a steep slope. With a torch, it is already lit. Solo games are never joinable.

## Links
`https://grimwood.party/?join=CODE` opens the game and, once it has loaded, joins that code straight away (the
server's instant answer says if there is no such game or it is full). The pause screen's Share button shares this link
with the text "Join my Grimwood.Party game: CODE".

## Text limits
Names are at most 14 characters, game names (`cfg.name`) at most 24: one line, no control or invisible characters,
whitespace collapsed. The page enforces this when typing and again on receipt (`limitText` in `src/js/71-filter.js`);
the server cuts `name` in `join`, `P[].name` and `cfg.name` in `lob`, and account names, before passing them on.
Display filtering of rude words (`cleanText`) happens only in the page that shows the text, so each player's own
setting decides. No socket may call itself `server`.
