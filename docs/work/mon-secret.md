# The monsters stay secret (owner message 379)

"on by default there's a toggle so that players joining your game or whatever can't necessarily tell which kind of monsters are playing. You can turn
it off so everybody can see ... it should be hidden by default."

- **The switch** "Keep the monsters secret" (`SET.sec`) stands with the monsters in the setup and in the open lobby's Monsters pop-up. Off by default since
  owner message 396 ("the hidden monster toggle should be off by default"), kept for the next night and in saved setups; an older save or page without it counts
  as off. Alone there is none. In the public game everybody sees the monsters.
- **On**: the others see how many monsters there are, and "Secret" with a question mark for who, which and how strong. The host sees and sets everything.
  Somebody the host names is told which one they are, by a message of their own; nobody else notices.
- **Nothing of it is sent** (`94n-mon-secret.js`): `secOut` takes cast, bar, pickIds, mk, who and the strength (tough, hard, mnv) out of the host's `lob`,
  `secRow` what each would like to be (whoever wants to be the monster is drawn first). `ppl` and `cap` are the Players number, since with the AI's places taken
  off they would say how many of them the AI plays; a game that is full says so by `full`. A page from before reads it as anybody, any kind.
- **The server** passes `role`, and the wish in `join` and `back`, to the host alone, and drops `mons` from what it passes on. What a next host needs comes in
  `sec` (never passed on) and goes out in the `mig` of whoever hosts next. Lost: the monsters are drawn by chance and the new host alone reads so; the
  others tell the new host again what they would like to be.
  Who a message is from the server writes itself (`from`): a changed page that left it out was once told of the AI's monster, and everybody with it.
- **In the night** (`setup.sec`, `monVeil()`): to somebody hunted and still in it, the opening card, the pause screen, How to play and the list of who is here
  say only that there is a monster. A kind is named once they have met it (seen in plain sight within 20 m, not as the person it can look like, or hurt by it),
  who plays it never. Monsters, whoever watches, and the results have everything as before.
  What each page has to draw (the `go` with every monster's kind and player) is still sent: only the words are held back there.

A new kind, or a new place that names a monster: ask `monVeil()` in the night, `monHid()` in the lobby. Something new in the plan that gives it away: take it
out in `secOut` and put it into `secKeep` and `secTake`.

Test: `test-mon-secret` (screens and every message each page was sent). `test-mon-pick` runs with the switch off.
