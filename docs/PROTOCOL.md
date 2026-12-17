# Multiplayer protocol

Every message is a JSON object `{t, from, code, to?, ...}` sent over `wss://<host>/ws`.
`from` is the sender's random id (the first one a socket uses is locked to it). `code` names the room:
a lobby code, or a match id once the night has started. `to` sends to one member only.

## Messages the server answers itself (`from: "server"`)
| Client sends | Server replies |
|---|---|
| `{t:'list'}` | `{t:'list', rooms:[{code, name, host, n, max, mon, len, at}]}`: lobbies whose host set `cfg.open` (`name` is `cfg.name`, may be empty) |
| `{t:'join', code}` to a room with no live host | `{t:'no', code, why:'none'}` immediately |
| `{t:'join', code}` to a room that is playing | `{t:'no', code, why:'started'}` |
| any message to a room with 16 sockets | `{t:'no', code, why:'full'}` |
| `{t:'peek', code}` | `{t:'peek', code, ok:1, meta:{open, name, host, n, max, mon, len}}` or a `no` as above (check a code without joining; `meta` is null until the host has sent `lob`) |
| `{t:'ping', c}` | `{t:'pong', c}` (measure round-trip time) |
| `{t:'acct', op, tok?, ...}` | `{t:'acct', op, ok|err|out, tok?, code?, me?}`. Ops: new, login, me, save, newcode, others, logout |
| (every 4 s) | `{t:'who', n: people online, g: nights in progress, open: open lobbies}` |

## Relayed between players (the server only routes them)
`lob` (host → lobby: players and `cfg`; `cfg.open` lists the lobby publicly), `join`, `ok`, `no`, `role`, `go` (host starts;
the room then stops being listed), `s` (host state snapshot, ~20/s), `in` (player input), `back`, `resume`, `hello`, `bye`.

The server tracks the lobby host as the last socket that sent `lob` to the room.

## Text limits
Names are at most 14 characters, game names (`cfg.name`) at most 24: one line, no control or invisible characters,
whitespace collapsed. The page enforces this when typing and again on receipt (`limitText` in `src/js/71-filter.js`);
the server cuts `name` in `join`, `P[].name` and `cfg.name` in `lob`, and account names, before passing them on.
Display filtering of rude words (`cleanText`) happens only in the page that shows the text, so each player's own
setting decides. No socket may call itself `server`.
