# Multiplayer protocol

Every message is a JSON object `{t, from, code, to?, ...}` sent over `wss://<host>/ws`.
`from` is the sender's random id (the first one a socket uses is locked to it). `code` names the room:
a lobby code, or a match id once the night has started. `to` sends to one member only.

## Messages the server answers itself (`from: "server"`)
| Client sends | Server replies |
|---|---|
| `{t:'list'}` | `{t:'list', rooms:[{code, host, n, max, mon, len, at}]}`: lobbies whose host set `cfg.open` |
| `{t:'join', code}` to a room with no live host | `{t:'no', code, why:'none'}` immediately |
| `{t:'join', code}` to a room that is playing | `{t:'no', code, why:'started'}` |
| any message to a room with 16 sockets | `{t:'no', code, why:'full'}` |
| `{t:'peek', code}` | `{t:'peek', code, ok:1, meta}` or a `no` as above (check a code without joining) |
| `{t:'ping', c}` | `{t:'pong', c}` (measure round-trip time) |
| `{t:'acct', op, tok?, ...}` | `{t:'acct', op, ok|err|out, tok?, code?, me?}`. Ops: new, login, me, save, newcode, others, logout |
| (every 4 s) | `{t:'who', n: people online, g: nights in progress, open: open lobbies}` |

## Relayed between players (the server only routes them)
`lob` (host → lobby: players and `cfg`; `cfg.open` lists the lobby publicly), `join`, `ok`, `no`, `role`, `go` (host starts;
the room then stops being listed), `s` (host state snapshot, ~20/s), `in` (player input), `back`, `resume`, `hello`, `bye`.

The server tracks the lobby host as the last socket that sent `lob` to the room.
