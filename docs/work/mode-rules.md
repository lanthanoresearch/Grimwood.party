# Stream: mode-rules (every mode asks only what it needs; the open woods move on; joining without a code)

Owner message 133 (verbatim in docs/OWNER_REQUESTS.md; read it whole). This spec has its modes, setup, open woods and joining
parts. gear-rules.md has the gear, clear-screen.md the HUD, chat when dead, brightness and pitch black.

## Modes: each has its own choices, and never one that makes no sense
- "Classic" is called Last man standing. No length: it goes on until it is over. You choose how many still standing end it:
  1 (normal), 2 or 3. When no more than that many hunters are left, they have won. Killing the monster still wins for
  everyone alive. Fewer starting hunters than the number chosen: use a number that works. One hunter alone: works sensibly.
- Survive the night: you choose how long the night is. It always has a length.
- Objectives: no length. You choose how many objectives, 2 to 10 (and see how many pieces you have out of how many: modes.md).
- Hunt the monster: a length. When the night is up the hunt has failed; kill it before then to win. Say so in the results.
- Escape: no length. How far away the flares are (`setup.flares`, `FLARES` in 55b-mode-rules): Near 200-270 m from the middle, where people
  start, Normal 400-560 m (as it always was; also when it is missing, and in public games), Far 680-800 m, Very far 920-1040 m. The spot is
  dry open ground with a straight dry line to it, so the walk is about as long as the number (scripts/test-flares.mjs walks there on a grid).
- The setup screen shows the choice that belongs to the mode in one place, and only that one. The task line, clock, lobby
  card, open games list, saved setups, rematch, results, statistics and achievements all follow (names too: grep 'Classic').
  Old saved setups and presets load as the nearest sensible thing. Someone on the old page during the update is not broken.
- Late join rules follow the new rules (no joining with a minute left and "winning").

## The monster's own section
- In the setup screen the monster has its own section: who it is, how many, its strength and life, when it wakes, and
  "Its power: heat vision" on or off (now a loose switch, tMnv in src/html/body.html). It must be ready for other
  monsters with other powers (three-monsters.md). AI monster and the monster player's button and help follow it.

## How much of everything
- Precise control over what is in the woods: buildings, weapons, ammunition, medical, gear and lights, each with its own amount
  (none, few, normal, many, a lot, or finer), next to the choice of the land. Turning one kind of item off stays possible.
  It must really happen: write a test that counts for each land and each amount, over several seeds.
- The land choices (Deep Forest, Woodland, Meadows, Mixed, Farmland) must be what they say: farmland mostly fields and barns,
  meadows mostly open, and so on. Measure cover and buildings for each over several seeds and fix what is off. Look at each.
- Since owner message 225 (src/js/39c-loot.js, scripts/test-loot.mjs, measure-loot.mjs, shots-loot.mjs) an amount is how much each PLACE holds,
  not a number for the whole woods. A farmhouse has none, 0 or 1, 2 to 3, about 5 or about 12 things from None to A lot; out in
  the forest there are 0, 1, 7, 48 or 340 in all. Each group brings its own share, so the groups stay independent. The tables:
  LOOT_N (how many), LOOT_G (of which group), LOOT_K (of which kind), LSC (the spots, by hand, on the furniture). A new piece of
  furniture or a new kind of building needs its spots there. The host marks the setup (opt.loot); without the mark
  the woods are filled as before, and a guest on an older page is told the things once (lootTell).
- Most weapons and supplies are at buildings, camps, wrecks and fires; now and then something lies out in the forest.
- Simple first: a new player sees few choices; the fine ones are under Advanced (message 110-112: the UI must not be
  complicated). Everyone in the game sees the same setup before it starts.

## The open woods: a real public game that moves on
- It is always a certain game: a mode, a land, weather, monster, with an end. When it is over the next one begins (a rotation
  with variety). It must cost the server nothing while nobody is there: work out what is on from the clock (the same
  sum everywhere), nothing runs. With people in it, the game is really played, ends when it ends (or at its time), shows
  the results, and takes them on into the next one.
- It says what is on: name of the mode, land, how long is left, how many real people, and what comes next. In Play, and
  in the list of open games in its own special place at the top, plainly different from people's own games: "The public game".
- Joining near the end: do not throw someone into the last moments; say when the next begins and take them in then.
- Not on the main menu: no button or line there that jumps into the public game. You press Play first.
- Tapping it asks one thing: person, monster, or either (owner message 295; `src/js/94f-pub-role.js`). The wish is kept from
  game to game. The first in may be the monster; later a monster an AI plays is taken over as it is, as soon as nobody is in
  its reach. If more want it than there are monsters, it goes round (whoever was it longest ago comes first), and nobody is made
  the monster who did not ask. Its player gone (left, dropped out, out of sight, paused for long): an AI goes on with it.

## Joining
- An open game or the public game: tapping it goes straight in with a plain loading screen. The code screen is never seen,
  not even for a moment (now playView('join') is used to show "Finding the open woods...").
- A game that needs a code: tapping it (a friend's, a link without the code, the list) brings up the code screen, and from
  there you join. Every way in, tested with real browsers against the server: list, public, friend, invite, link, code.

## Rules
- Power items allowed or not (message 134; today's sKit row) belongs to stream/gear-rules: leave that row alone.
- lobby-host (branch stream/lobby-host, nearly done) changes who hosts each game and the "do you want to join" lines: read its
  diff in src/js/94-play-flow.js and server/ first and keep out of its way; do not undo it.
- Update docs/PROTOCOL.md, docs/work/modes.md and the tests of modes; keep an old server and a new page (and the other way
  round) from breaking: both are released together but pages stay open.


## Owner messages 142 and 143
- Each mode asks for its own choice, never just a time limit (142): this stream has it; it is released right after the sideways fix.
- Next step after that release: more to choose when setting up a game, behind Advanced options, simple first (143). Ideas to weigh:
  what the hunted start with, how soon wounds bleed, stamina, how loud noise carries, whether friends can hurt each other, how fast
  the night gets dark, how many come back as somebody new, animals, how often the monster rests. Every one must really work.
