# Stream: world-edge (a cliff all the way round, and the sky below it)

## Owner's words (message 129, verbatim; also in docs/OWNER_REQUESTS.md)
"And make sure that the edge of the world is a cliff all the way around, and that if anybody makes it to the end of the world, they get a nice reward. They get to see a beautiful, colorful sky and stars and stuff below the horizon. Make sure you can't ever really see it unless you're at the actual edge. But just something fun."

## What exists
- 20-world WORLD_R 1150, 21-layout rimR / rimDist / rimShape: a ragged cliff rim; falling off kills (worldEdgeKill); rivers pour over it (35-rivers).
- 30-render CMF: two mist banks far below the rim. 31-sky SKF2: the night sky, only above the horizon; below it is dark.
- Achievements e_rim (reach the rim, rimDist > -12) and e_rim4 (north, east, south, west).

## 1. A cliff, everywhere
- On every map type and seed, in every direction: a sheer drop you cannot walk or slide down, no ramp, no gap, no invisible wall, nothing that shows the
  ground just stopping. Ragged rock lip, broken ledges, roots, a few leaning trees; the face goes down and is lost, no visible bottom or bottom edge.
- You sense it before you get there: wind from below, trees thinning, the ground turning to stone. AI people and the creature never walk off it by themselves.

## 2. The reward
- Standing at the very edge you look down and out into an endless sky BELOW the horizon: great slow curtains and clouds of colour (teal, violet, rose, gold,
  deep blue), a galaxy, bright and faint stars at many depths, now and then a shooting star falling away below you. The mist parts for it. It has depth: it moves
  against the rock when you walk or look round. It is the most beautiful thing in the game, not a neon poster: soft, rich, dark enough to stay part of this night.
- Its light touches you: a faint coloured glow on people and on the lip of the rock at the edge.
- A quiet sound with it: the forest falls away, soft wind and a low, warm, airy chord that swells once. Never loud.
- It fades in over two or three seconds as your eyes take it in. The achievement comes after the sky, not on top of it. No text telling you what it is.
- Every night's sky below is a little different (from the seed), the same for everyone in that game.

## 3. Hidden until then
- It shows only when YOUR view is at the edge (about the last 8 metres, eased; also when you spectate someone who is there). From anywhere further in, from hills, trees
  and the map, there is only darkness and mist past the rim: no glow, no colour. It is not in What's new, not in the menus, not hinted at; the achievement stays as it is.
- It costs nothing when it is not showing: its pass is skipped. When it shows it must hold 60 frames on a middling laptop and the usual rate on phones
  (a lighter version on low).
- It helps nobody hunt: heat, life and echo views are unchanged, and it lights no one up from afar.

## Bar
- LOOK: standing, crouching, first and third person, upright phone, sideways phone, desktop; looking straight out, down along the cliff, sideways along the rim;
  8, 15, 30 and 100 m from the edge (must show nothing from 15 m on); beside a waterfall going over; the creature there too; low and high quality.
- Node: 20 seeds, every map type, 360 directions: a drop of at least 30 m within a few metres past the rim, no way to walk down it, no tree or prop hanging in the air.

## Checks
- `scripts/test-edge.mjs` (a cliff everywhere, nothing hangs in the air), `test-edge-fall.mjs` (the body only ever goes down), `test-edge-ai.mjs`
  (nobody walks off by themselves), `test-edge-cam.mjs` (the falling view: no leap, never up again, never in the rock). Pictures: `scripts/shots-edge.mjs`.
- The view of someone falling is `rimChase` / `rimEye` while they live and `rimFallCam` after (21c), from the same place on: whoever changes one runs `test-edge-cam`.
