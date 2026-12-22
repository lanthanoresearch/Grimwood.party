# Stream: monsters (a second monster, senses, roar, the monster's map, the end-of-night map)

Owner message 88 (verbatim in docs/OWNER_REQUESTS.md).

## Monster choice
- The current monster (heavy, strong) with the option of heat vision (game setup toggle; on by default, gear.md).
- A second monster: white, skinny, way faster, sees very poorly; it mostly "sees" with noise: far better directional
  hearing, and its sight shows vibrations and sound (footsteps, gunshots, voices, things dropped, doors, water
  splashes ripple out as visible sound waves in its view). Quiet, slow, still hunters are nearly invisible to it.
  Its own look, animation set, sounds and AI built to the same top-tier bar as the first.
- Two monsters in a night can be any mix.

## Roar
- For both monsters, a roar slightly shrinks the circles around everybody on the monster's map for a while.

## The monster's map
- Smaller map view. People far off the map show as an arrow at the edge pointing to their general location, with a
  bigger circle for the general area, so the monster is not hunting the whole map but gets a fair hint.

## End of the night
- The results show the whole map that was played, with terrain and details, X marks where people died, where everyone
  started, where the monster started, and where key things were (and paths if useful).

## Status (stream/monsters)
- Choice: game setup "Which monster" (Beast, Pale One, Random) per monster (a second row with two monsters); Advanced
  options "The Beast can use heat sight" (on by default). 39b-monsters (MTYPES, mtypeOf, isPale, monTitle).
- The Pale One: its own body and head (10b-pale: starved, ribbed, rope-thin limbs, long claws, eyeless skull with dark
  pits, bat-like ear membranes, lipless needle grin), hide shader (13-charshader, pale flag), 82% of the Beast's life (about 580 at Normal toughness),
  about 1.3x its speed (test: 11.5 vs 8.6 m/s), its own voice (60-audio: shriek, chitter, wheeze, hurt, tongue clicks),
  a listening head that never rests and snaps toward sounds (paleTwitch in 11-rig pose2, steadied in first person).
- Its senses: AI (53b-pale-sense, 50-ai) nearly blind (a still person is noticed only within ~3 m, a runner to ~15 m),
  hears 2.6x further and loud sounds from far (a shot 220 m); it clicks while it searches. As a player: sound sight
  (87c-echo, composite pass): every step, shot, voice, fall, drop, splash sends a wave that lights what it passes,
  its click shows the woods round it for a moment, sounds out of view glow at the screen edge; sounds carry further for
  it; its map shows rings where sounds came from.
- Roar (both): the map's circles shrink to 62% for 7 s, easing back over 4 s; the map's rim pulses red meanwhile.
- The monster's map (86c-monster-map): 150 m radius, people as areas (bigger when far), arrows at the edge with a wide
  arc for anyone off the map.
- End of the night (92b-night-map): "Map of the night" on the results: land in relief, forest, clearings, water, the cliff
  rim, places, weapons, everyone's start, the monsters' starts, paths, X where people died, where the living ended up;
  tap a name to follow one. Paths are recorded by the host and sent in the result (about 1-3 KB).
- Tests: scripts/test-monsters.mjs (Node: setup, speed, senses, roar, result), scripts/shots-monsters.mjs (map, roar,
  arrows, the Pale One listening, results and the map of the night), scripts/shots-pale.mjs, scripts/shots-echo.mjs.
