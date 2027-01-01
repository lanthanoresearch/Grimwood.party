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
- A host whose socket closes without `bye` gets 6 s to come back (same key; 60 s while the game is in the lobby, so a
  phone reloading the page takes its game back); then the same hand-over happens, and the
  others hear `{t:'bye', from: <old host>, drop:1}`.
- The new host runs the game from its own copy (every person from the snapshots, items moved (`D`), rocks taken, blood,
  the time), gives the bots their AI again (never a person: someone who is gone stands frozen, or lies where they
  left), makes a new key and sends `lob` with it (`pids` from the
  last `lob` let it hand people their person back after a reload). The code stays the same; everyone sees
  "<name> is hosting now".
- The old host coming back with its old key is answered `{t:'no', why:'nothost'}` and comes back in as a player.
- The game closes when nobody is left: at once after the last `bye`, or 2 minutes after the last socket vanished
  (so a lone host can reload). The open-games list drops it as soon as it has no live host.

## Who can join (`server/doors.js`)

A game is public (`lv:'pub'`, listed) or private (`lv:'code'`: only with its code or an invite), for good. The page says so
with `{t:'host', key, pid, lv}`; a page from before says nothing, and the first `lob` decides (`cfg.open`). There was a third
kind for a short while (`lv:'semi'`, `cfg.vis:'semi'`, `{t:'semi'}`): from a page that still makes one it is a private game,
and nothing of it is passed on.

- Whoever the game's host has blocked is answered `{t:'no', why:'full'}` to `join`, `peek`, `back` and everything else, and does
  not have the game in their `list`. A block is never told. Somebody with a person in this night comes back to it all the
  same when that host only took the game over.
- The public game that is always on has no owner, so nobody is kept out of it. `pub` leads somebody to one without people
  who blocked them, or whom they blocked, when there is such a one, else to the one there is.
- Who made the game (`mk`) is told to the next host's page in its `mig`, which says it back in its `lob`, for a server that
  has just started again.

## Boot or forgive (`server/doors.js`)

Only the host's page knows who killed whom, so it reports each kill of a real player by another on the same side, once:
`{t:'slew', code, v:{i,p}, k:{i,p}, vn, kn}` (who died, who did it: connection id and lasting id, and their names). From
anybody but the host, or outside a night, it is nothing.

| Message | Meaning |
|---|---|
| `boot {op:'ask', n, name}` to whoever died | Boot or forgive `name`? Sent again when their page comes back. |
| `boot {n, yes}` from whoever died | 1: boot, 0: forgive. Only they can answer, and only once. |
| `boot {op:'drop', n}` / `{op:'done', n, name}` | The question is over (answered on another page, or they are out already) / they are out. |
| `kicked {why:'boot', n, b?, till?}` to the booted | They killed `n`. `b`, `till`: see Three boots. The others get a plain `bye`; a host who is booted hands over as when it leaves. |
| `no {why:'booted'}` | The answer to everything they try from then on, until the game closes. No invite lifts it. |

- `cfg.boot` (on unless false) and `cfg.autob` (off unless true: out at once, nobody is asked) are the host's two switches in a
  private game. In every public one the first is always on and the second always off, whatever its host's page says. In the
  public game that is always on `kick` does nothing either.
- Forgiven: this pair is never asked about again in this game. Whoever made a private game is never asked about; in a
  public one everybody is. A new `go` lets open questions go. Killed by the same person again before the answer: still the one
  question (the same `n`).
- Which device a page is on (`dv` in its `acct hello`, never passed on) is part of a boot, and of who made a game: signing
  in to another account changes neither.
- Whether it is the public game is what its first `lob` said; a later host's page cannot change it.

### Three boots (`server/boots.js`)
Booted by three different people within 24 hours in public games: out of public games for 7 days. Then they start again
from nothing.
- It counts for the account, or for the device id of somebody without one. The device is kept with it: a new account made
  there after the week began is out too, somebody else's own account there is not.
- A boot counts only when the game was public, the one who died chose it, and the booted one's own page had sent an attack
  (`in` with `atk`, `thr`, `ah` or `hf`) within the 3 minutes before the kill. The host's page alone cannot make one up. Two
  boots by the same account, device or address are one; one from the booted one's own address is none.
- `kicked` carries `b` (how many now) and, with the third, `till` (ms). From then on `join`, `peek`, `back` and `pub`, and `host` with
  `lv:'pub'`, are answered `{t:'no', why:'week', till}`, and so is a first `lob` that makes a game public. Private games, friends and everything else are as always.
- Kept in `data/public-boots.json`, accounts, devices and addresses of those who booted only as salted hashes, for a day.
  `node server/reports.mjs boots` lists who is out, `letin <account>` lets somebody in again at once.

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
| `{t:'list'}` | `{t:'list', rooms:[{code, name, host, hfc, n, max, cap, mon, len, mode, map, ph, late, at, full, taken, places, out}]}`: every game whose host set `cfg.open`, for its whole life, nights in progress included (`ph`: `lobby`, `night` or `res`; `n` people in it; `map` 0-4; `name` is `cfg.name`: only a name somebody typed, empty otherwise, and then every page shows the game as its host's night ("Ada's night"), so the name follows a hand-over; `out` 1 when the host removed this player from it; `host` the name on the host's own row of `P` and `hfc` the host's friend code (from its account: a friend is marked as one), both updated at once by a hand-over; `mode` is `cfg.mode`; `late` 1 when the host lets people join mid-game, the default, 0 when joiners wait for the next night; `full` 1 when every place is taken, bots included (in modes where bots make way for people a bot's place is free); `taken` of `places` in a night) |
| `{t:'join', code}` to a game with no live host | `{t:'no', code, why:'none'}` immediately |
| `{t:'join', code}` to a game with 16 sockets, as many people as its host allows (`cfg.cap`, at most 12), or whose host says it is full (`cfg.full`: a night with every place taken, AI places included) | `{t:'no', code, why:'full'}` immediately |
| `{t:'join', code}` while the site is full | `{t:'line', ...}` (see above) |
| `{t:'peek', code}` | `{t:'peek', code, ok:1, meta:{open, name, host, hfc, mode, n, max, cap, mon, len, map, ph, late}}` or a `no` as above (check a code without joining; `meta` is null until the host has sent `lob`) |
| `{t:'unline'}` | (leaves the line) |
| `{t:'pub', pid}` | The public game (always on, one tap, no code): `{t:'pub', code}` go in (the one with the most people and room for one more; AI there make way), `{t:'pub', host:1}` nobody is in it: this page starts it (host a game with `cfg.pub:1` and start the night at once; nobody else is told to for 10 s), or `{t:'pub', wait:1}` someone is starting it right now: ask again in a moment. **Which** game it is needs no message: game number `n = floor(server seconds / 900)`, and mode, land, weather, amounts and monster follow from `n` on every page (`src/js/55d-public.js`). |
| `{t:'kick', code, to}` from the host | `to` leaves the game and is told `{t:'kicked', code}`; the others get `{t:'bye', from: to}`. From then on that game (only that one: a new game by the same host is a new room) answers their `join`, `peek` and `back` with `{t:'no', why:'kicked'}` (by socket id, account and device id), and their `list` marks it `out:1`. Its host inviting them (`fr inv`) lets them in again; nobody else can invite them. Anyone else sending `kick` is ignored. Someone disconnected has no connection to name: `pid` (their key in the host's `pids`) keeps that account or device out. |
| `{t:'ping', c}` | `{t:'pong', c}` (measure round-trip time) |
| `{t:'acct', op, tok?, ...}` | `{t:'acct', op, ok|err|out, tok?, code?, me?}`: accounts, see [Accounts and friends](#accounts-and-friends) |
| `{t:'fr', op, ...}` | `{t:'fr', op, ...}`: friends, presence, invites, notifications, see below |
| (every 4 s) | `{t:'who', n: people online, g: nights in progress, open: open games (the public game not counted), act: players in games, cap: the site-wide cap, line: people waiting, pub: people in the public game, at: the server's time in ms, pg: {n: the public game that people are in, left: seconds until the next one begins, shut: 1 when it is nearly over and takes nobody in, so the next begins sooner, mo: monsters an AI plays that somebody could take over, po: places left for people (both only while a game is on)} or left out when nobody is}` |
| (a member's socket closes without `bye`) | `{t:'bye', from: <their id>, drop:1}` passed to the rest of the game: a disconnected player. The host freezes their person where it is until they are back (no AI, no timer). A `bye` without `drop` is someone leaving on purpose (Leave, or removed by the host with `kick`): their person drops dead, with no blood and no killer |
| `{t:'gone', code, pid}` from a page that left on purpose (sent after every leave of a night, and again every 4 s until it is answered) | `{t:'gone', code, ok:1}`. If the server never got the `bye` (no signal as Leave was tapped, so it only saw a lost connection), it now counts as one. `wait:1`: ask again (the account is not signed in yet, or that player is still in the game on another connection). |
| (someone left or dropped during a night) | `{t:'gone', id, acc, pid, drop?}` to the host, right after its next snapshot: the `bye` once more, for a host that could not hear it (its page was reloading, or it had not taken the game over yet). A host that did hear it does nothing. Dropped if they come back in first. An old connection dying while the same page is already back on a new one is no `bye` at all. |
| (the host left) | `{t:'mig', code, host, old}` to everyone in the game, for the new host with `who`: `{socket id: 'a' + account, or the device id}` of everyone in it, so it knows them again after a lost connection or a reload; whoever left with `bye` gets `{t:'left', code, host, hfc}`: the name and friend code of whoever hosts now ("You left. Mara is hosting now.") |
| `{t:'cred', code, L:[{k, d}]}` from the host, as a night ends | (nothing back) The night's totals `d` (as in `acct` `stat`) count for each account `k` (`'a' + account id`) that had a person in this night (`lob` `pids`) and is not in the game now: someone who left part way or is still disconnected (`pids` keeps those who left for good under `'-' + id`). Ignored from anyone but the host. |

A game can be joined at any time: there is no `why:'started'`. With `cfg.late` false ("Let people join mid-game" off) a joiner during a night is held with `hold {why:'next'}` and let into the party on the results (`ok {res:1, nx:1}`), so the next night starts with them.

## Relayed between players (the server only routes them)
| Message | From | What |
|---|---|---|
| `lob {key, ph, P, cfg, pids?}` | host | Who is in the game and its settings. Sent on every change in the lobby and every 3 s whatever the game is doing. `ph` is `lobby`, `night` or `res`; `cfg`: `max` (Players, 2-12: everyone in the night, AI monsters included), `ppl` and `cap` (how many real players it lets in: `max`, less the AI monsters when `who` is `ai`), `taken` and `full` (places taken: in a night everyone in it, bots, AI monsters, the dead and those who are disconnected included, not those who left; in the lobby the people in it; `full` when none is left), `mon` (0-3: how many monsters; 0 is a night without one), `who` (`rand`, `me`, `pick`, `ai`), `pickIds`, `fill`, `len`, `open`, `late` (false: people join between nights only), `name`, `map`, `opt` (`map` 0-4: Deep Forest, Woodland, Meadows, Mixed, Farmland; `obj` 0-3 places density; `amt` 0-3 things to find; `items` {kind: false} for things left out; `hard`, `comp`, `ff`, `specM`). During a night `pids` maps each player's lasting id to their person (someone who left for good moves to `'-' + id`: nobody to come back to), and `dead` lists the sockets with no living person (dead or watching): the server keeps their game chat among the dead; `mons` lists the sockets that play a monster (every entity with `mon`): no game chat, voice signalling or voice state to or from them until the night is over (the night's `go` already sets them from `setup.ents`). `mode`, `last` (Last man standing: 1-3 left ends it), `goals` (Objectives: how many) and `len` are what is played; the public game adds `pn` (its number) and `left` (seconds until the next one begins) and `shut` (1: this one takes nobody in any more; the next begins as soon as it is over). A `hold` from its host carries them too, so whoever waits sees when they are in |
| `join {name, pid, ap, role, fc, acc, pw?, ask?}` | joiner | Let me in. Into the public game: `pw` what they want to be (`h` a person, `m` the monster, `e` either; left out by a friend's invite and by older pages: a person), `ask:1` when it was answered just now (it then counts for more than who they were in this night before). Sent again every 2.5 s while held. `fc` (the joiner's friend code) and `acc` (their account id) are set by the server, not the page; the host passes `fc` on in `lob` `P[].fc` so others can send a friend request, and knows a returning player by `acc` (else by the page's lasting `pid`). |
| `ok {late?, res?, nx?}` | host | You are in the lobby; with `late:1`, you are in the night that is on, and `resume` follows (the page shows "Going into the woods" while it builds the night); with `res:1`, you were in the night just played and are back in the party while the host is on the results (after a reload): the next `go` or the lobby's `lob` takes you along. `nx:1` with `res:1`: you are new, let in on the results of a game that does not take people mid-night. |
| `rest {K, to?, R?, setup?, me?}` | host | Sent once, when everything has come to rest after the night's end: how it all lies, so every page shows the same bodies (`src/js/92c-night-kept.js`). `K`: `v` 1, `at` (the result it belongs to), `t`, `E` one entry a person or monster (`i` id, `s` state, `p` place, `y` facing, `b` the 22 joints of a body in mm from `p`, wounds, limbs, what they hold and wear), `P` torn-off parts, `B` blood, `D` things moved, `R` stones and branches taken, `C` fires. About 0.7 KB a body. With `to`: for somebody let in while the host is on the results; `R` (the result), `setup` (the night's `go` setup) and `me` (their person, 0 if new) come with it so their page can show the night it was not in. |
| `hold {why}` | host | Wait: `cut` (the sunset is on), `res` (they are on the results) or `next` (a night is on and the game lets people in between nights only). The joiner keeps asking and is let in at the next step. |
| `no {why}` | host | `full`. |
| `go {setup}` | host | A night starts (Start, or Play again from the results: everyone still in the game goes straight in). `setup` holds `code`, `mid`, `seed`, `ents`, `opt`, `open`, ... |
| `resume {setup, full, eid, late?}` | host | In a night: everything a newcomer needs and which person is theirs. `late:1` for someone joining mid-night (their screen fades in). Also the answer to `back`. A host that was asked twice sends it twice (late or not): the joiner builds only the newest copy, once, and ignores a copy of the night it is already in. |
| `add {d, o, rm, ml}` | host | Someone new joined mid-night: `d` is `{id, own, name, ap}`, `o` their packed state. Everyone else makes their person and shows "<name> joined". `ml`: how much the monsters' life grew (as for an extra hunter at the start). `rm`: the bot that made way for them (0: none). |
| `s {gt, n, k?, E, D, V}` | host | State snapshot, 20/s (see [Snapshots](#snapshots)): `gt` the host's night clock, `n` a running number, `k:1` a keyframe; `E` per person only what changed; `D` items moved; `V` events (sounds, blood, ...). |
| `in {eid, I, q, vt, pz?}` | player | Input, ~33/s, sent `to` the host only. `q` numbers it (the host says in `s` which one it used), `vt` is the host time the player's screen shows (lag compensation). `pz:1`: the one "stand still" a page sends as it pauses. Any other input from a page whose person is frozen (disconnected) gives it back to them. |
| `aw {st}` | player | Where the page stands, `to` the host: `h` it is hidden (switched away, the phone locked, closing): their person freezes at once; `p` it is on its pause screen (every 1.5 s): it is there, standing still; `b` it plays again (every 0.5 s while the host still has its person frozen): back to them. A page the host hears nothing from (no `in`, no `aw`) for 5 s (30 s after it joined or came back) counts as disconnected too, and its person freezes. Snapshots say who is: `aw` 1 (connection gone), 2 (connected, but away from their page). Someone who left on purpose is a `left {id}` event in `s.V`, and dead with `how:'left'`. |
| `bk {id, own}` | host | Someone is back in their person `id`, played from the connection `own` now. |
| `mp {id, own, ai, name, fc, pap, on or off}` | host | The public game: the monster `id` is played by the connection `own` now (`on:1`), or by an AI again (`ai:1`, no `own`; `off`: the name of whoever left). The same monster, with its life and place. A page whose own monster is somebody else's by now joins the game again as somebody new. Pages from before this do not know it and go on. |
| `kf {to}` | player | The page missed something (a gap in `n`, someone it does not know): the host's next snapshot is a keyframe. |
| `back {pid, acc}` | player | I was in this night (after a reload or a lost connection); give me my person back (alive or dead: `resume`). `acc` is set by the server. |
| `role`, `hello`, `bye {host?, drop?}` | | Lobby role choice; host is back; leaving (`drop:1`: a page giving up on a night it was cut off from, which is not leaving it on purpose). |
| `mode` events in `s.V` | host | Game modes (`setup.mode`: classic (Last man standing), night, hunt, reach (Escape), obj, roam (the public game before it moved on by the clock; hosts with the older game only); `setup.wake` seconds the monsters sleep; `setup.len` seconds, 0 = no end by the clock: only `night` and `hunt` have a length; `setup.last` 1-3 and `setup.goals` 2-10 belong to classic and obj (`setup.pcs` 1: Objectives all at once, the pieces, 55f-pieces.js; without it the older chain, 1-8), and a setup without them plays by the older rules; `setup.pub` `{n, end}` in the public game: its number, and the second of the night it ends at whatever the mode). `{e, m}`: `e` what happened (`wake`, `found`, `empty`, `done`, `stage`, `esc`, `resp` (a hunter back somewhere else, with `d`, `o`), `mresp` (the monster back)), `m` the whole progress (`st` stage, `d` tasks done, `wt` timer end, `out` who got out, `dn` deaths (with `opt.lives`, 1, 2, 3, 5 or 0 for no end, how many lives are left; without it the hunt is endless as before), `kl` whom each monster got and when, `sc` tasks done in the open woods, `wk` awake, `hk` Hunt: where it last howled or was hit `{p, t, id}`). `hl` the rescue helicopter, only while there is a way out by air (54h: what it does `k` off/fly/look/hover, since `t`, the leg it flies, who hangs on the rope `up`, who is aboard `ab`, which places wait `q`; pages without it see nobody picked up, only `out`). More `e`: `heli` (the helicopter's record changed), `howl` (Hunt: it howled, everyone hears where), `mark` (Hunt: it was hit there), `stall` (Objectives: the vehicle's engine died with nobody at it; back to starting it). Objectives with `setup.pcs`: `e` is `pcg` (the work at `i` is done, `by` has its piece), `pct` (`by` picked one up), `pcd` (`by` dropped `L`), `smo` (the smoke at `i` is out); `m.pc` is `[who has each piece, where it lies or null, which smokes are out, who did the work]`, and `st` is 99 for pages that know only stages. The full state (`resume`, keyframes) carries the same as `M`. The plan itself (where every task is) is made from `setup.seed` on every page alike. |
| `setup.opt` amounts | host | `nb nw na nm ng nl` (buildings, weapons, ammunition, medical, gear, lights): 0 none to 4 a lot. The woods are made from the seed and these on every page (`src/js/39c-amounts.js`). A setup without `nb` (the older `amt`, `obj`, `ammo`) makes exactly the woods it always made |
| `tag`, `found` events in `s.V` | host | Who was it (`52t-tag-look`): `tag {a, b}` person `a` has read the tag of the dead `b` (their own page shows it held up), `found {a, b}` and tells the others: near `a` it is heard, further off it comes as a line on the phone. Until then no page says who died. A person's `use` in `E` carries `b`, the id of the body, for `k:'tag'` |
| `span` events in `s.V` | host | A bridge changes (`88-crossings`): `{i, k}`, `i` which one (the world is the same on every page). `k:'b'` board `n` is now `v` (0 whole, 1 gone, 2 rotten, 3 cracked); `'r'` rail section `j` on side `s` breaks (`v` how hard); `'g'` it is about to go; `'c'` the middle comes down at board `n`. |
| `snag` events in `s.V` | host | The dead trees and log jams: `{i}` this one falls across now; `{i, p, c}` it is being cut or beaten, `c` (0..1) of the way through; `{i, j, v}` trunk `j` of a jam gives under someone; `{i, j, k: 1}` plate `j` of thin ice breaks; `{h: 1, x, z, r}` a hole breaks in the ice of a pond (winter); `{l, b: 1, t}` log number `l` breaks at `t` (0..1) of its length. |
| `tree` events in `s.V` | host | Trees that fall (`src/js/88t-trees.js`); `i`, `j` name the tree by its place in the grid. `{k: 'c', i, j, a, d, x}` a blow: the notch faces `a`, the trunk is cut to `d` (0..1), `x` 1 by an axe. `{k: 'f', i, j, y, t, h, w, l}` it goes: toward `y`, from the night's hour `t`, until it leans by `h` (radians from upright), first turning at `w`, `l` 1 when it hangs in another; every page works out the same fall. `{k: 's', i, j, p}` a blow only shook it. `{k: 'x', i, j}` an old one is cleared away (at most 44 lie about). About 85 bytes each. In the full state: `X[5]`, `[i, j, a, d]` for one cut into and `[i, j, y, t, h, w, l, gone, a]` for one that is down; `X[6]` the cut ones over the water. |
| `wal` events in `s.V` | host | A hole in a wall or a roof, `{r: [i, j], n, t, d, v}`: building, which wall (100 and up what is built in, 200 and up the roof), from where to where along it, which way, how hard. `n: 300`: the whole of it comes down, from the night's hour `t[0]`, toward `d` (`src/js/88u-down.js`). The full state has them all as `WL`. |
| `X` in `resume.full` | host | What has become of the crossings so far: `[[id, collapsed, boards, [rails, rails], strength], ...]` for each bridge that is not as the night began, the ids of the trees that have fallen, `[[log, where], ...]` for the logs that broke, and `[[id, '0110..'], ...]` for the plates of ice that did. |
| `K` in `resume.full` | host | Winter only: the newest 2500 tracks in the snow, base64 of 10 bytes each (x and z in 1/32 m, direction, kind and side, size, depth, how much it has snowed since, blood; 20f-tracks trkPack). `X[4]` are the holes in pond ice. The season itself is `setup.opt.sea`: 0 summer, 1 winter; without it: summer. The open-games list has `sea: 1` for a winter game. |
| `xr` of a person in `s` | host | Only while on something narrow: `[wobble -1..1, its direction, seconds a leg is stuck, which leg, on a log, astride, falling free, the dead tree being pushed + 1, the rope held + 1, which side of the tree (±1), how cold 0..1]`; or while pushing, holding on, falling or cold. |

The server drops `s`, `go`, `ok`, `resume`, `add`, `hold`, `hello` and `rest` from anyone but the game's live host.

### After a night
Everyone stays in the game. The host's results screen has **Play again** (the next night at once, same settings, same
people: `go` reaches everyone, on the results or in the lobby) and **Change settings** (back to the lobby; everyone on
the results follows when the host's `lob` says `ph:'lobby'`). Everyone else has **Back to the lobby**.

### Joining in the middle of a night
The Players number (`setup.max`) is the most people a night holds, monsters and AI included. Every person in the
night takes a place whatever happens to them: bots (Fill with bots), AI monsters, the dead (they watch) and people
who are disconnected (frozen until they are back). Someone who left on purpose dropped dead: their place is free, and if they
join again they come in as anyone new would. So **a night filled with bots is full**: the host's `lob` says
`cfg.full`, the server answers `join` with `no {why:'full'}` at once, the open list shows the game as Full, friends
see it full and cannot invite into it. To let people join mid-night, the host leaves places empty (Fill with bots off,
or a bigger Players number than the people and bots in it). In the lobby, the people in it count (bots come at Start).

Someone **new** takes an empty place: they come in as a hunter at the start of the night (where everyone stood at
sunset), or, if a monster is within 45 m of it, next to living people (the group furthest from the monster), or on a
trail near the start if nobody is standing: never within 45 m of a monster, never in or by water, never near the rim,
not inside a tree, on a rock or in a building, and not on a steep slope. With a torch, it is already lit. Each monster
gets the life an extra hunter would have given it at the start (230). Solo games are never joinable.

Someone **coming back** (a reload, a dropped connection, joining again with the code or from the list after one) is
known by their account (`acc`, stamped by the server), else by the page's lasting `pid`, else by the connection, and
always gets their own person back, full or not: alive, they play on from where they stood frozen; dead, they stay
dead and watch. Nobody comes back as a second, new person, except someone who had left on purpose: they dropped dead as
they went, and join again as anyone new.

### Snapshots
The host's page runs the night (`src/js/72-netsync.js`). About 20 times a second it sends `s`:
- `E`: one entry per person who changed since the last snapshot, with only the fields that changed (`packEnt` in
  `70-net.js`; speeds to 0.1 m/s, stamina whole, life to 0.1). Someone standing still sends nothing. The time in a
  state (`st`) is sent only when the state changes and an animation (`a`) only when one starts or changes: pages run
  them on. A field that went away is sent as `null`. A player's own person also carries `iq` (the number of their
  newest input the host had) and `ia` (ms since it came).
- `k:1` marks a keyframe (everyone, every field): every 2 s, the first of a night or a new host, and after a `kf`.
- Pages keep the snapshots in a jitter buffer and play them out a little behind the host: the delay is a snapshot
  gap plus twice the measured jitter (about 80-140 ms on 4G), and the playout runs at the host's own clock rate (a busy
  phone hosting runs slow). Others are drawn exactly on the path between two snapshots; only a stall makes a short
  guess past the newest one, and the difference is eased away when real snapshots come.
- Your own person is predicted: the page moves your legs at once (walking, running, crawling, jumping, the monster's
  gallop and leaps) and, when a snapshot says which input the host had and how long ago, compares the host's position
  with where it had you at that moment; the difference moves you, hidden over about 0.1 s. Anything else that moves
  you (knocked down, held, swimming, climbing, a lunge) is the host's.
- The host judges a player's shots, blows and grabs against where the others were at that player's `vt` (up to
  350 ms back): what you hit on your screen is what you hit.
- Wild animals (`src/js/34-wildlife.js`) are not in the snapshots. Every page works out where they are from the seed and
  a short record per group; the host sends a `wl` event only when something changes: `{type:'wl', i, r}`. For `i` 0-5
  (deer, deer, fox, rabbit, raccoon, rabbit) `r` is the record: `n` serial, `t` when, `x` where each one stood
  (decimetres), `d` the way they went, `m` 0 roam / 1 run off / 2 walk in from there, and `dl`, `tf`, `D`, `w` for a
  stare (seconds already stood still, since when, for how long, at whom: an id, or `[x, z]` in decimetres where a noise was);
  `k:1` when somebody had a hand on it. A flight's `t` lies 0.2 s ahead, so every page can work out the way first. `i` 20 is the owl's flight to its next perch,
  `i` 21 birds bursting from a tree (the last number: the id of who set them off). About 100 bytes each, roughly 10 bytes a second. The full state carries the
  records as `W`, so a late join, a reload or a change of host sees the same animals in the same places.
Measured with `scripts/net-lag.mjs` (phone links through `scripts/lib-netem.mjs`); numbers in `docs/work/net.md`.

## Accounts and friends
Accounts are automatic (`server/social.js`): no sign-up, no email, no password. Every device gets one the first time it
connects, and keeps its token in local storage. (In a look, `h` height, `b` build, `wi` wits and the six feats decide what
a person can do: the server clamps them to their ranges, `apIn` in social.js, and the host of a night cuts the feats down to
the points that body gets, `cleanAp`. A look without `wi` means average wits.) The account holds the name, look (`ap`), settings, a few totals, the
friends and the push subscriptions; `at` (when they last changed) decides which side is newer after signing in.

| `acct` op | What |
|---|---|
| `hello {tok?, name?}` | Sent on every connection. A known token signs the socket in (`{ok, me}`); none, or an unknown one, makes a new account (`{ok, tok, code, me, fresh:1}`; 30 per hour per address). `me`: `{id, fc, name, ap, set, st:{n,s,k,m,t,w,x,mp,f}, ach, pv, at, made, devices, friends, np, push}` |
| `link {tok}` | "Use this account on another device": `{sc, ms}`, an 8-character sign-in code that works once, for ten minutes (also as the link `?signin=CODE` and a QR code). |
| `signin {sc}` / `login {rc}` | Sign this socket in with a sign-in code, or with the permanent 16-character recovery code: `{ok, tok, me}`. 12 tries per 10 minutes per address. |
| `newcode {tok}` | A new recovery code (the old one stops working): `{code}`. Shown once. |
| `save {tok, name?, ap?, set?, at, ach?}` | Store what changed. A new name is passed to friends at once. `ach`: achievements unlocked on this device (`{id: when}`, at most 400, ids of letters, digits and `_.-` up to 40 characters; only ever added to). |
| `stat {tok, d:{n,s,k,m,t,w,x,mp}, ach?}` | A night finished: totals that follow the account (`n` nights, `s` survived, `k` kills as the monster, `m` a night as the monster, `t` seconds played, `w` metres walked, `x` shots, `mp` the map 0-9; one per 50 s). The first one also sets `st.f`, when they started playing. Reply `{ok, took, me}`: `took` 0 when it came too soon and was not counted (the page keeps it and sends it again; nights played offline or before signing in wait on the device the same way). |
| `ach {tok, ach}` | Achievements (src/js/96b-ach.js): adds this device's (`{id: when}`, same rules as `save`) and answers `{ok, ach}` with every achievement the account has, so one unlocked on another device shows here too. 30 a minute. |
| `play {tok, on, again?}` | This page is in a night (`on:1`) or no longer (`on:0`). The account plays on one device at a time: the newest plays on and the other gets `{op:'play', other:1}` (src/js/98b-two-devices.js shows "You are playing on another device", with a button to take it back, which is `on:1` once more). `again:1`: the same page after a lost connection; if another device plays by then, it is this one that is told. |
| `look {fc}` | The name behind a friend code, before sending a request (a `?friend=` link asks first). |
| `me`, `others`, `logout` | Read; sign out every other device; sign this device out. |
| `forget {tok}` | Delete an account for good (a device's own fresh account after signing in with another). Never moves this socket to it. |

Friends (`fr` ops, all need a signed-in socket). Friend codes are 6 characters without look-alikes (no 0/O, 1/I/L).

| Client sends | What happens |
|---|---|
| `list` | `{op:'list', fr:[entry], rin:[request], rout:[request]}`, also sent by the server after every change. `entry`: `{id, fc, name, ap?, mute, st, seen?, code?, g?, since}`; `request`: `{id, fc, name, ap?, at}`; `st` is `off`, `on` (menus), `solo`, `res`, `lobby` or `night`; `code` and `g:{name, host, n, cap, open, full}` when they are in a game. |
| `here {st, vis}` | What the server cannot see: playing alone, and whether the page is showing. Presence changes reach friends as `{op:'up', f:entry}` (in a game: `st`, `code` and `g:{name, host, hfc, mode, pub, n, cap, open, full}`, `host` and `hfc` naming who hosts it). The page shows friends in one game as ONE card for that game ("Bram and 2 others are in Kestrel · Hosted by Dov"), never for the game it is in or just left. |
| `add {fc}` | A request: the other side gets `{op:'req', r:{id, fc, name, at}}` (and a push if they are not looking, once a day per pair). If they had asked first, it is a yes. 30 per hour. |
| `ok {id}` / `no {id}` / `cancel {id}` | Accept (both get the new list; the asker gets `{op:'yes', f}`), decline quietly (it leaves your list; the asker keeps seeing "Asked" until it runs out or they take it back; it can still become a yes), take back your own. |
| `blk {id, v}` | `v:1` blocks: no friendship and no requests either way (theirs wait unanswered and run out), and they stop finding you in the directory or opening your profile. `v:0` unblocks. At most 500. Reply `{op:'blk', ok, id, v}`; the `list` carries `blk:[{id, fc, name, ap}]`. |
| `dir {q, sort, off}` | Find players: `{op:'dir', ok, q, sort, off, n, code?, L:[card]}`, 24 at a time from `off`. With `q` (at most 40 characters): names containing it (any case and accents; the whole name first, then names that start with it), and the person whose friend code it is (dashes and case ignored) at the top (`code` is their id). Without: everyone with a name, `sort:'on'` online first then most recently seen, `sort:'new'` newest accounts first. `card`: `{id, fc, name, ap, rel, pr?, n, ach?}`; `rel` is `fr`, `out` (you asked), `in` (they asked), `blk` or `''`. 40 per minute. |
| `prof {id}` or `prof {fc}` | A profile: `{op:'prof', ok, p:{id, fc, name, ap, rel, pr?, st, ach, since?, mute?, made?, first?, nfr?, pv?}}`, or `{err, id?, fc?}` (no such player, or they blocked you). `made` (account made), `first` (first night) and `nfr` (friend count) only when the owner turned each on, and always on your own, which also carries `pv`. 90 per minute. |
| `pv {pv:{made?, first?, nfr?, on?}}` | Your profile's privacy: the three optional fields (0 or 1, all 0 at first) and who sees you online (`on`: `all`, the default, `fr` friends only, `no` nobody: you look offline). Reply `{op:'pv', ok, pv}`; friends get the change as `up`. |
| `rm {id}` / `mute {id, v}` | Remove a friend (both get `{op:'gone', id}`); mute one friend's notifications. |
| `inv {id, code}` | Invite a friend into the game you are in: friends only, the game must be running and not full (its cap, at most 12). They get `{op:'inv', inv:{id, fc, name, code, g:{name, n, cap, ph, host, hfc, mode, pub}, at}}`, or a push. Once per 20 s per friend, 30 per 10 minutes. |
| `invall {code}` / `uninvall {code, ids}` | Every friend at once, only by the host of a private game: whoever has no invite to it yet (15 minutes), is not in it and may come in gets a usual `inv`; the reply is one, `{op:'invall', code, ok, n, ids, no?}` (`n` sent now, `ids` everybody who has one, `no` who cannot come in: removed or booted people stay out). 5 per 10 minutes, whatever the number of friends; a phone rings once per game in 10 minutes. `uninvall` takes back every invite to that game from whoever is not in it. |
| `vapid` | `{key}`: the server's public VAPID key ('' when push is off). |
| `sub {sub}` / `unsub {sub}` / `test` | This device's push subscription (`PushManager.subscribe`); a test notification. |
| `np {np:{inv, req, play, on, ff}}` | Which pushes this account wants (each 0 or 1), and whether their text goes through the family-friendly filter. |

Push (Web Push, VAPID, `web-push` package; keys made on first run in `server/data/vapid.json`): `inv` (a friend invited
you), `req` (a request, or `yes` when yours was accepted), `play` (a friend went into a lobby or a night: ONE notification
per game, tagged with its code; the first friend in sends it, a later friend going into the same game replaces it
quietly with `more` and `quiet:1` (at most three times in half an hour); never about the game the account is in or
left in the last 15 minutes; at most once per friend per half hour), `on` (a friend came back after at least ten minutes away and is still in the
menus 15 s later; not after a reload, not when they went straight into a game; at most once per friend every three
hours), `test`. At most 12 per hour per account; subscriptions the push service calls gone
(404/410) are dropped. The payload is `{k, id, n, c?, g?, gn?, h?, o?, more?, quiet?, yes?}` (`gn` the
game's name, `h` who hosts it, `own` 1 when that is the friend it is about, `o` 1 when it is an open game, whose code is not shown); the service worker (`src/sw.js`) writes the words,
cleans the name with the same filter as the page, and on a tap opens or focuses the game with `?join=CODE`, `?fr=1`
(the Friends panel) or `?facc=ID` (accept). Pushes only go when no page of that account is showing.

### Parties
Everyone who joins a game stays with its host: after a night they are on the results with the host, Play again takes
everyone into the next night and Change settings takes everyone back to the lobby (see "After a night"). Anyone can
leave on their own. The party ends for the host when the host leaves to the main menu; the game itself goes on for the
others with a new host and the same code (games live while anyone is in them), and the host's next game starts empty.

A reload does not break a party. While a page is in a game with others it keeps `{code, host, at}` in local storage
(`party`, refreshed every 2 s, cleared when the player leaves on purpose). When the page loads again within ten minutes
(a reload, or Android throwing a background tab away) it goes straight back: during a night through `back` (the saved
night, as Back in the play screen); in the lobby or on the results a member sends `join` again (on the results the
host answers `ok {res:1}`); a host sends its `lob` with its key and has its game back. A host's socket that closes
in the lobby keeps the game for 60 s (6 s during a night) before someone else hosts, so a phone has time to reload;
if someone else hosts by then, the server answers `no {why:'nothost'}` and the page joins instead. A member that
finds itself missing from the host's `lob` (the host's page reloaded) sends `join` again.

## Chat, voice and safety (`server/chat.js`)
Everything here needs a signed-in socket, and game chat and voice need an account whose age answer says adult
(`acct` op `age`). Nothing is written to disk except reports.

| `acct` op | What |
|---|---|
| `age {tok, v:'a'}`, `age {tok, v:'m', ver?}` or `age {tok, v:'a', key}` | The answer to "are you 18 or older?" (the only question, `src/js/96a-age.js`; owner msgs 182-183). `a` 18 or older, `m` under 18. `m` stays: only a parent's code opens it. The code never leaves the page: it is stretched into a key (PBKDF2); `ver` (the key's SHA-256) is set only together with the first `m`, `key` opens. Five wrong tries in ten minutes, thirty in a day, counted in the account. Reply `{op:'age', ok, age, kept?}` (`kept`: nothing changed) or `{op:'age', err, wrong?, wait?}`; after a change the account's other sockets get the age too. `me.age` is `{v, at?, pin?, n?}` or null (`pin` a code is set, `n` how often it was opened: a page follows the higher `n`, `at` only in accounts from when a birthday was asked). Without a code, or with it forgotten: `forget`, a new account. |

| Message | What |
|---|---|
| `chat {x, k, n}` (in a game) | A line of game chat (`k` `all`; in a night the dead, whom the host's `lob` lists in `dead`, are refused: `err:'dead'`). Only from and to adults, never across a block; at most 160 characters; 6 per 8 s per socket, 40 a minute per account. Text with personal details (`piiFind` in `src/js/71-filter.js`: phone numbers, emails, addresses, links, handles on other apps) is refused. In a night the monsters (`lob` `mons`, or the night's `go`) neither send nor get it (`err:'mon'`). Others get `{t:'chat', from, code, x, k, n, at}`; the sender gets `{t:'chat', from:'server', ok, n, got}` (`got` how many received it) or `{err:'minor'/'age'/'banned'/'sign'/'fast'/'off'/'pii'/'mon'/'dead', k?, n}` (`banned`: kept out of chat and voice by the owner after reports, `server/reports.mjs`). Never stored: the server forgets each line once passed on, and the game's chat ends with the game. |
| `rtc {to, d}` (in a game) | WebRTC signalling for voice, passed to one other socket in the same game (`d` is `{sdp}` or `{c}` (an ICE candidate), at most 16000 bytes). Only between adults who have not blocked each other, and never to or from a monster in a night; otherwise the sender gets `{t:'rtc', from:'server', err:'peer'/'minor'/'banned'/'mon', peer}`. |
| `vs {on, k, r, d}` (in a game) | Voice state to everyone else in the game (adults; in a night not to or from a monster), every 2.5 s and at every change: voice on, `k` talking, `r` which voices through the server this page plays (0 none, also while nobody sees the page; 1 ADPCM; 2 Opus too), `d` the socket ids whose voice really reaches it straight. A page from before sends only `on`: it gets no `vr`. At most 400 bytes. |
| `vr {to, q, c, b?, d}` (in a game) | A piece of a voice (40 ms) for the people it cannot reach straight (`src/js/96d-voice-relay.js`): `to` their socket ids, `q` a running number, `c` 0 IMA ADPCM at 16 kHz or 1 Opus, `b:1` the first of a stretch of talk, `d` one to four base64 pieces of 20 ms. By the same rules as `rtc`, and never from the dead in a night (`lob` `dead`). Each of them gets `{t:'vr', from, code, q, c, b?, d}` without `to`. Never stored, never logged. Limits: 1700 characters a message, 40 messages and 24 kB a second for one player, 400 kB a second out for one game, `GW_VOICE_KBPS` (30000) for the whole server. 60 kB a second to one listener. A socket with more than 4 kB still waiting gets none until that is gone. While voices go to a socket it is pinged (a websocket ping, at most every 400 ms): an answer 250 ms later than its best, twice, means one voice fewer at a time for it, 600 ms none until it answers in time, so the game's own messages always come first. The sender hears of it at most every 5 s: `{t:'vr', from:'server', err:'minor'/'age'/'banned'/'mon'/'dead'/'busy'}`. A page sends it only to a server that says `vr:1` in `ice`, and nothing when its own socket is backed up. |
| `phl {e, on}` (in a game) | Relayed as it is: a hunter's phone is out and lit (`e` their entity) or put away. Pages show a faint glow at their hands, and the host's AI monster counts it as a very dim light (`src/js/96h-phone.js`). Sent on a change and every 3 s while lit; a lit phone not heard of for 5 s counts as put away. |
| `ice` | `{t:'ice', ice:[RTCIceServer], vr?}` (`vr:1`: this server passes voices on, see `vr`): STUN (`GW_STUN_URLS`), and TURN with a fresh 6-hour credential when `GW_TURN_URLS` and `GW_TURN_SECRET` are set (see deploy/TURN.md). Adults only. |
| `rep {sid? , fc?, why, note?, lines?, code?}` | A report about a player in the same game (`sid`, their socket) or by friend code: `why` one of `harass hate sexual personal minor cheat spam other`, a note (300), and up to 10 chat lines the reporter saw. Appended to `DATA_DIR/reports.jsonl` (read them with `node server/reports.mjs`; `ban <account>` keeps someone out of game chat and voice through `DATA_DIR/chat-bans.json`, picked up within 10 s). 12 per hour. Reply `{t:'rep', ok}` or `{err}`. |

Friend messages (`dm` ops), end-to-end encrypted (`src/js/96c-dm.js`): each device has an ECDH P-256 key pair (the
private key never leaves the browser); a message is sealed with a fresh AES-GCM key, and that key is sealed for each of
the friend's devices and the sender's other devices (ECDH + HKDF-SHA256 + AES-GCM). The server routes the box and
cannot open it. Messages are closed to an account under 18 and to an adult who switched them off (`set.vc.dm` in the
account's settings); the answer is the same for both, so it says nothing about age.

| `dm` op | What |
|---|---|
| `key {dev, pub}` | Publish this device's public key (`dev` 6-24 lowercase letters and digits; at most 8 devices per account, the oldest dropped). |
| `keys {id}` | A friend's device keys: `{op:'keys', ok, id, keys:[{d, k}], mine:[{d, k}]}`. Friends only. Closed: `shut:1`, and `keys` holds the asker's own (a page from before `shut` then seals to nobody else and hears `closed`). |
| `send {id, n, box}` | `box` `{v, s, k, iv, c, w:{dev:[iv, sealed key]}}`, at most 6000 bytes. Friends only, not blocked; 20 per 10 s, 400 an hour. `{op:'send', err:'closed', n}` when closed. The friend's sockets that sent their `key` and the sender's other sockets get `{op:'msg', f, id, mid, n, at, box}`; the sender `{op:'send', ok, n, mid, at, live}`. A friend with no such socket gets it with `pull`: the server keeps at most 100 sealed boxes per account for 3 days, in memory only. |
| `pull` | The waiting boxes, as `msg`. Sent after signing in, after `key`; a page that takes no messages (under 18, or switched off) sends neither. |
| `typing {id}` | The friend gets `{op:'typing', f}`. |

## Links
`https://grimwood.party/?join=CODE` opens the game and, once it has loaded, joins that code straight away (the
server's instant answer says if there is no such game or it is full). The pause screen's Share button shares this link
with the text "Join my Grimwood.Party game: CODE".
`?friend=CODE` asks "Send a friend request to <name>?"; `?signin=CODE` signs this device in with a sign-in code
(asking first); `?fr=1` opens the Friends panel; `?facc=ID` accepts that person's request. Each is removed from the
address bar once handled.

## Text limits
Names are at most 14 characters, game names (`cfg.name`) at most 24: one line, no control or invisible characters,
whitespace collapsed. The page enforces this when typing and again on receipt (`limitText` in `src/js/71-filter.js`);
the server cuts `name` in `join`, `P[].name` and `cfg.name` in `lob`, and account names, before passing them on.
Display filtering of rude words (`cleanText`) happens only in the page that shows the text, so each player's own
setting decides. No socket may call itself `server`.
