# Picking the monsters (owner message 341)

"assign who you want to be the monster and how ... pick who could be the monster ... choosing which monster's which"; and with one monster say
"the monster", with more "the first monster", "the second monster".

## What it is
- One card for each monster of the night: **who** plays it (a random person, AI, anybody here by face and name) and **which** kind it is (every
  kind in MTYPES, or Random). In the setup under Monsters; in the open lobby behind the button under the list of people (upright phone: in the
  line above the list), where everybody sees it live and only the host changes it. Random, Me and AI above the cards set all of them at once.
- **Who could be**: a switch by each person, shown while somebody is still to be drawn. Everybody may be. Whoever chose Hunted under "You want to be"
  would rather not and is not drawn; the host can still name them. Whoever chose Monster is drawn first.
- **Random can be** (owner message 399): shown while a kind is Random. A switch by each kind, one list for the night (`SET.no`, letters; `cfg.no` between
  pages; read with `mcNo`, which drops nonsense and never leaves none). One always stays on. A kind picked by name is not touched by it, nor is the public
  game. Kept in saved setups. Kept secret: it stays with the host and goes to the next one (94n). If an older page here knows none of what is left, the
  draw is from all that page knows.
- Picking somebody who already is another of the monsters makes the two change places.

## The rules (`39ba-mon-cast.js`, no page in it)
- `SET.who`, `SET.mk`, `SET.pick` go on working and are what old pages read. What they cannot say is in `SET.cast`; it counts only as long as the
  older ones still say what they said when it was written. Read a plan with `mcPlan`, never `SET.who` by itself. `SET.bar`: who the host took out.
- The draw is `mcDraw`: named people first, then by chance; the last person stays hunted unless they asked to be the monster; nobody left: AI; a full
  table has no place for the AI, so there are fewer monsters, never none.
- Who was named and left is replaced by chance or the AI, and the card and the host's line say so. If they come back, it is theirs again.
- The host leaves: kinds and people stay, the host's own monster is drawn. A new game and a saved setup keep kinds and ways, no names.
- Between pages people go by their connection (`cfg.cast`, `cfg.bar`), never by their account. `mk` in `join` (MKN, read with mkKnows, 39b): the
  number of the last kind a page knows. Somebody whose page does not know the kind is the Beast, and whoever only sees it sees the Beast. Random is
  one of the kinds that everybody's page knows (mcEvery). `rv` in `join`: this page's Hunted means "rather not". From older pages
  Hunted (what everybody started with there) counts only once they choose it in the lobby.

## A new kind of monster
Its row in MTYPES (39b), its power in MON_PWR (55c), its drawing in MON_ART (94g), what it is told of itself in KIND_SAY (90b). The cards, lists,
words and the draw come from the table, the public game's too (castKinds).

Its own difficulty and numbers (373): mon-each.md. Kept secret from the others unless the host shows it (379): mon-secret.md.

## Tests
`test-mon-cast` (the rules, no browser), `test-mon-pick` (a host and two guests on the real server).
