# Humans, monsters, players (owner messages 498, 499)

- **Humans** (0-12, `SET.hn`) and **monsters** (0-3, `SET.mon`) are the two sides, each its own number. Monsters come on top.
- **Players** are the real people who can be in it: every human, and every monster the AI does not play (`ROOM()`, in a night `roomNow()`).
  Everywhere it is `playTxt`: "1 of 13 players" (lobby, open games, friends, invites). Nothing counts "places" any more.
- A setup from before has only `max` (everybody): `setHn` takes the monsters off it. The public game still works that way (8 in all).
- At least one of the two (`nobodySet`), or the game cannot be created or started; and not while more are here than fit (`tooMany`).
- No humans: whoever hosts is a monster (`mcPlan`), nobody can come in later, and the night ends as nobody's win (`noHum`, 'quiet').
- More people than humans: they are made monsters whatever they asked for (`mcDraw`, `o.hn`).
- Secret monsters: the others see the full sum, also when the AI plays one (else it would give that away).
- Rows with many numbers are sliders (94q-setup-slider). Checks: test-seats.
