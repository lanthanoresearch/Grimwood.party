# Multiplayer protocol

Every message is a JSON object `{t, from, code, to?, ...}` sent over `wss://<host>/ws`.
`from` is the sender's random id (the first one a socket uses is locked to it). `code` names the room: the game's
4-character code. `to` sends to one member only.

## One code per game, for its whole life
The server hands out the code when a game is created (`host`), and the game keeps it through the lobby, every night,
the results and the next night, until the host closes it (`bye` with `host:1`, or Leave). Every message of the game,
in the lobby and during a night, goes to that one code, so the same code always reaches the same game.
Each night also has a match id (`setup.mid`), but it is only used inside the page (it names that night's world and
the full-screen prompt); nothing is routed by it.

The host proves it is the host with a secret `key` it made itself (the server keeps only its hash, and strips it
before passing `lob` on). A host that loses its connection or reloads the page sends `lob` with the same key and the
same code and gets its game back. A game whose sockets have all gone keeps its code for 10 minutes for the host to come
back; one the host closed is gone at once.

## Messages the server answers itself (`from: "server"`)
| Client sends | Server replies |
|---|---|
| `{t:'host', key}` | `{t:'code', code}`: a new game, with a code no other game has. The sender is its host. |
| `{t:'list'}` | `{t:'list', rooms:[{code, name, host, n, max, cap, mon, len, ph, at}]}`: every game whose host set `cfg.open`, for its whole life, nights in progress included (`ph`: `lobby`, `night` or `res`; `n` people in it; `name` is `cfg.name`, may be empty) |
| `{t:'join', code}` to a game with no live host | `{t:'no', code, why:'none'}` immediately |
| `{t:'join', code}` to a game with 16 sockets, or as many people as its host allows (`cfg.cap`) | `{t:'no', code, why:'full'}` immediately |
| `{t:'peek', code}` | `{t:'peek', code, ok:1, meta:{open, name, host, n, max, cap, mon, len, ph}}` or a `no` as above (check a code without joining; `meta` is null until the host has sent `lob`) |
| `{t:'ping', c}` | `{t:'pong', c}` (measure round-trip time) |
| `{t:'acct', op, tok?, ...}` | `{t:'acct', op, ok|err|out, tok?, code?, me?}`. Ops: new, login, me, save, newcode, others, logout |
| (every 4 s) | `{t:'who', n: people online, g: nights in progress, open: open games}` |
| (a member's socket closes without `bye`) | `{t:'bye', from: <their id>, drop:1}` passed to the rest of the game, so the host can let an AI take over until they are back |

There is no `why:'started'` any more: a game can be joined at any time.

## Relayed between players (the server only routes them)
| Message | From | What |
|---|---|---|
| `lob {key, ph, P, cfg}` | host | Who is in the game and its settings. Sent on every change in the lobby and every 3 s during a night and on the results. `ph` is `lobby`, `night` or `res`; `cfg.open` lists the game publicly; `cfg.cap` is how many people it takes. |
| `join {name, pid, ap, role}` | joiner | Let me in. Sent again every 2.5 s while held. |
| `ok` | host | You are in the lobby. |
| `hold {why}` | host | Wait: `cut` (the sunset is on) or `res` (they are on the results). The joiner keeps asking and is let in at the next step: into the night once it is under way, or into the lobby when the host goes back to it. |
| `no {why}` | host | `full`. |
| `go {setup}` | host | A night starts. `setup` holds `code`, `mid`, `seed`, `ents`, `opt`, `open`, ... |
| `resume {setup, full, eid, late?}` | host | In a night: everything a newcomer needs (the setup, then `full`: time of night, every person, items moved, rocks and branches taken, blood) and which person is theirs. `late:1` for someone joining mid-night (their screen fades in). Also the answer to `back`. |
| `add {d, o}` | host | Someone joined mid-night: `d` is `{id, own, name, ap}`, `o` their packed state. Everyone else makes their person and shows "<name> joined". |
| `s` | host | State snapshot, ~20/s. |
| `in` | player | Input. |
| `back {pid}` | player | I was in this night (after a reload or a lost connection); give me my person back. A `join` from someone this night already knows by `pid` does the same. |
| `role`, `hello`, `bye {host?}` | | Lobby role choice; host is back; leaving (`host:1` closes the game). |

The server drops `s`, `go`, `ok`, `resume`, `add`, `hold` and `hello` from anyone but the game's host.

### Joining in the middle of a night
The host puts the newcomer in as a hunter next to living people (the group furthest from the monster), or on a trail near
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
