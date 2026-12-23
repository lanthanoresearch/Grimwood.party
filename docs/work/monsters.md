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
- Choice: Advanced options, Monsters: how many, what each one is and who plays it (94d-monsters-setup, see three-monsters.md);
  "The monster can see heat" (opt.mnv, on by default). 39b-monsters (MTYPES, mtypeOf, isPale, monTitle).
- The Pale One: its own body and head (10b-pale: starved, ribbed, rope-thin limbs, long claws, eyeless skull with dark
  pits, bat-like ear membranes, lipless needle grin), hide shader (13-charshader, pale flag), 82% of the Beast's life (about 580 at Normal toughness),
  about 1.2x its speed, its own voice (60-audio: shriek, chitter, wheeze, hurt, tongue clicks),
  a listening head that never rests and snaps toward sounds (paleTwitch in 11-rig pose2, steadied in first person).
- Its senses: AI (53b-pale-sense, 50-ai) nearly blind (a runner is felt to ~15 m, a still person by their heart, only close by and only while it is still and quiet itself: 53c-life),
  hears 2.6x further and loud sounds from far (a shot 220 m); it clicks while it searches. As a player: sound sight
  (87c-echo, composite pass): every step, shot, voice, fall, drop, splash sends a wave that lights what it passes,
  its click shows the woods round it for a moment, sounds out of view glow at the screen edge; sounds carry further for
  it; its map shows rings where sounds came from.
- Roar (both): the map's circles shrink to 62% for 7 s, easing back over 4 s; the map's rim pulses red meanwhile.
- The monster's map (86c-monster-map): 150 m radius, people as areas (bigger when far), arrows at the edge with a wide
  arc for anyone off the map.
- End of the night (92b-night-map): the results show a small map of the night beside the heading (tap it for the big
  one): land in relief with every tree (the world's own treeAt), trails and the road, clearings, water, the cliff rim,
  places, every kind of key thing (guns, blades and bars, lights, medical kits, goggles, helmets; with a key), everyone's
  start, the monsters' starts, paths (people's drawn over the monsters'; the Beast red, the Pale One violet), X where
  people died, where the living ended up; tap a name to follow one. Paths are recorded by the host and sent in the
  result (about 1-3 KB).
- Monster toughness (owner message 93, Advanced options): Weak 400, Normal 700, Tough 1100, Ridiculous 2500 life for
  the Beast (plus up to 15% with many hunters; the Pale One 82% of it). Damage is spread wide: hands ~1.5, a stick ~5,
  a bar 18, a fork 30, an axe 45, a revolver 140, a shotgun up to 260. Reset to defaults puts toughness back too.
- With the Beast's heat sight switched off there is no sight button, How to play line or first-night tip for it.
- A hit on a monster reddens its screen edge by the size of the blow (never a full blackout of its view).
- Tests: scripts/test-monsters.mjs (Node: setup, speed, senses, roar, result), scripts/shots-monsters.mjs (map, roar,
  arrows, the Pale One listening, results and the map of the night), scripts/shots-pale.mjs, scripts/shots-echo.mjs.
