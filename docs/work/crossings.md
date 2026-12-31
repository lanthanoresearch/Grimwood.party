# Stream: crossings (bridges that work, broken ones, fallen logs, stones and other natural ways over)

## Owner's words (message 120, verbatim; also in docs/OWNER_REQUESTS.md)
"Make sure that bridges and stuff actually work the way they should work. Make sure some bridges are broken. Make sure different things, like maybe a log fell across, and that's one way you can cross, but there's a higher chance you'll trip and fall. Just different natural elements."

## What exists
- 22-props.js: one bridge model (bridgeMesh, 8.6 m, 1.8 m wide), put where a trail meets a creek or a river's narrows (35-rivers RCROSS: ford, bridge,
  stones). None is broken; the length never fits the gap.
- 35-rivers.js RLOGS: fallen logs over narrow fast water; stepping stones; fords. Walking a log is as safe as a road.
- 40-sim: footingOf, trips only at a run, fall(); 42-body, 46-water-body: balance, current, swimming. 49-water-ai.js: how AI picks a crossing
  (fix/ai-logs has newer code for stepping onto logs and bridges at their ends: build on it, it must be merged first).

## 1. Bridges do what bridges do
- Each fits its own gap: both ends rest on the banks with a real footing, no floating, no gap or step to trip on, never sunk in the ground or in the water,
  the deck higher than high water. Several kinds: plank footbridge with rails, rope bridge that sways and dips under weight, log bridge, stone
  arch by villages, a road bridge that carries the road.
- Solid from every side: you walk on it, under it where there is room, jump off it, hide below; rails stop you at a walk and give way to a body thrown
  into them. The monster is heavy: small bridges groan and bounce under it. Things dropped on one stay on it.
- Right sound for each: hollow planks, creaks, rope, stone. Heard by monsters and hunters: a creak tells where someone is.

## 2. Some are broken
- About a third, never the only way over: planks missing (step or jump the gap; at a run you may put a leg through and be stuck a moment), one side
  collapsed into a slope, rails gone, the middle washed out (a real jump with a run-up), only the posts left. Seen in time by torchlight, never an
  unfair trap; old rotten boards look rotten and crack first.
- Some give way during the night: a rotten one under the monster, or after enough hits. It breaks into real pieces that fall and float away, the same for
  everyone, late joiners included, and people on it fall in.

## 3. Natural ways over
- **A fallen log**: with roots, stubs and moss, some thin, some thick, some wet. Quick, but a balance: walking slowly and straight nearly always works,
  walking normally sometimes makes you wobble with arms out, running or turning often throws you off; wet, wounded, tired, carrying long things or being
  hit makes it worse. You see and feel the wobble first and can save it by slowing or crouching; you can sit and shuffle across safely. Falling is a real
  tumble into what is below.
- Stepping stones (jump or stride, slippery when wet), a beaver dam (slow, uneven), a gravel ford, ice-cold shallows, a leaning tree that makes a ramp, a rope or
  vine to hold in fast water, a log jam that shifts. Sometimes you make one: cut a leaning dead tree (or the monster beats it down; pushing is gone since message 301), and it falls
  across and stays.
- Ravines and ditches get them too, not only water.

## 4. AI
- Weighs speed against risk by the same numbers: calm people take the bridge, chased ones the log; they slow down on a log, wait their turn, never queue in circles,
  never walk off an edge or into a gap; they know a bridge has gone and find another way. The monster knows what holds it.

## Bar
- LOOK at every kind from the side, from on it, in third and first person, by torch and by moon, with someone on it, in frame sequences for the wobble, the fall, the
  leg through the boards and the collapse.
- Node: 40 seeds: every bridge rests on both banks (gap under 5 cm), every river and creek has at least one safe way over per 250 m, walking speed on a log
  falls under 5%, a run over 35%, crouched under 1%; AI crosses every kind; test-ai-logs and test-ai-rivers stay green.

## Merging stream/crossings (36692d3) onto the release line
- Goes onto next7 (weather) as next7b, together with fix/old-tests; next8 (end of the night, looks) takes next7b in after
  that (41-ragdoll conflicts there). Conflicts against next7: 20-world, 30-render, 60-audio, 85-fx-camera-input.
- 49-water-ai / 50-ai: the live game has aiWay (a way round for someone stuck). Keep both; test-ai-rivers 3 and 4, test-ai-logs and
  test-crossings must pass.
- Falling off a log or bridge against test-eyes, test-edge-cam and your own hands in first person (hand on the rope, hand grabbing
  the log), at every body height.
- One wetness: weather's e.wet with wet logs and the ice-cold shallows.
- The end-of-night map shows bridges and fallen logs.
- scripts/audio-rt.mjs, scripts/test-voice-*.mjs and favicon.ico survive.
- Open: test-water 'face under: drowning' (fixed on fix/old-tests), a 20 s standstill in one AI scenario (seed 9).
