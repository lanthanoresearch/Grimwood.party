# Stream: weather (rain, clouds, wind, fog, and nights that fall calm and eerie)

## Owner's words (message 116, verbatim; also in docs/OWNER_REQUESTS.md)
"And the forest should still sometimes go calm and erie. And also, add weather, rain, clouds, wind, etc."

## What exists: build on it, never beside it
- stream/monsters (from stream/darkness): 31-weather.js, clouds over the moon from the night's seed and G.t, so everyone sees the same sky with no
  network traffic; uWx in LIT, the sky and the composite. Extend this one file's schedule: one weather, one clock.
- WIND in 30-render.js (gust(), wind()): trees and grass sway by a fixed strength; no setting for a still or a stormy night yet.
- 60-audio.js audioTick: L_wind, L_leaves loops. stream/audio (unmerged) has a far richer ambience: take its nature sounds if they fit.
- 37-water-sim, 49-water: rings on water. mistC(), env fog in 30-render. 53-sense.js: what the AI sees and hears.

## 1. The night has weather that changes
- Kinds: still and clear, broken cloud, overcast, windy, drizzle, rain, storm, ground fog. A night moves between two or three of them, over
  minutes, never with a jump: the wind picks up, clouds thicken, first drops, rain, it eases, things drip. All from seed and G.t: the same for all
  players, late joiners and after a host change. Heavy weather is a treat, not every night: about half have none.
- **Rain**: streaks with depth lit by torches, lightning and the moon, splashes on the ground, rings on water, drips from branches after, wet dark
  shiny ground, trunks, clothes and skin that dry again. **Never under a roof**: dry inside, loud on the roof, seen through windows.
- **Wind**: one strength and direction for trees, grass, clouds, rain slant, smoke, fire, cloth, leaves in the air, and the sound. Gusts cross the forest.
- **Clouds**: layered, moonlit edges, moving with the same wind. **Fog**: in hollows and over water. **Storm**: far lightning that lights the woods for a blink
  (soft with the calm setting), thunder later by distance.

## 2. Calm, eerie spells
- Sometimes everything stops: the wind dies, leaves hang still, crickets and frogs cut out one by one, mist lies low, and all you hear is your own steps and
  breath, a drip, one far crack. 40 to 120 seconds, once or twice in most nights, never at a fixed time. Then the woods breathe again.
- It means something: sound carries further in it, for hunters and monsters. Now and then the forest goes quiet because the monster is near
  (animals and insects stop round it), and sometimes for no reason at all, so nobody can be sure.

## 3. It changes the game, fairly
- Rain and wind cover sound for ears, AI and the Pale One alike (its sound sight is full of rain noise; it is at its best in a calm). Rain dims heat a little and
  hides tracks and blood smell; it can put a carried torch out slowly in heavy rain, never a flashlight or lantern. Fog shortens sight for all.
- AI uses the same numbers as players get. No weather makes a night unplayable, too dark to walk in, or unfair to one side.

## 4. The choice (simple-ui.md)
- Under Advanced: Weather, with symbols: Changing (default), Clear, Rain, Storm, Fog, and one line under them that says what the chosen one is like (`WX_SAY`). Rain has its own row in graphics settings only if a
  slow phone needs it off; the drops themselves scale with quality on their own.

## Bar
- Looks like a top game in frame sequences and stills: desktop, a phone at low quality, first person under a tree, on a roof edge, in a cabin, by torch, at a
  lake, in heat sight and in the monster's sight. No streaks through roofs or the camera, no popping, no seams.
- Phones: rain costs under 1 ms of GPU at low and allocates nothing per frame. Node test: the same seed gives the same weather, sound and sight follow it, calm
  spells come in most nights, nothing is wet under a roof.

## How it is built (stream/sky)
- `31b-weather-night.js`: the plan of a night (segments and calm spells) baked from the seed into one small table; `wxAt(t)` reads wind, rain, fog, storm, calm,
  wetness, hush and lightning. `wxGust` (the same wave the trees use), `wxUnder` (roofs), and what the weather does: `wxEar`, `wxSee`, `wxHeat`, `wxHush`, `wxTorch`.
  Everything else asks these. A new kind of weather is a new row in `WX_KINDS`.
- `31c-weather-draw.js`: rain, drips, splashes and leaves are drawn from vertex ids (no buffers, nothing allocated per frame), wet ground, rings.
- `31d-fog-mirror.js`: mist and what puddles mirror. `fogMap()` bakes, once a night, how high the ground or water stands and how much
  mist gathers there (hollows, creeks, ponds); the composite walks each line of sight through that layer in 5, 8 or 10 steps
  (low, medium, high), in drifting banks with clear lanes, so trunks go pale one behind the other. `mirror()` looks the mirrored ray
  up in the finished picture for every pixel the ground marks as standing water (scene alpha 1 + how much), else the sky.
- Roofs with holes: `CABIN_ROOF` (02-meshes) says which boards of a cabin's roof are missing; the mesh leaves out just those, and both
  `wxUnder` (sound, torches, how wet people get) and the shader's `wxRoof` let rain in there, slanted by the wind. A torch carried
  under the hole goes out like one in the open. Barns are whole.
- What wet things look like: ground and boards darken and shine in patches, water runs down roofs in threads; leaves only darken a
  little and carry drops (never a sheen over the whole card: that turned them into pale squares); people darken from the
  shoulders down, their clothes cling and shine, drops run down skin and cloth (13-charshader `uRw`).
- `31-weather.js` still owns clouds and moonlight; it takes how closed the sky is from the table.
- Merge note for stream/wildlife: animals go quiet with `wxHush(p)`; keep both that and `wilHush` in `60-audio.js` audioTick.
- Pictures under one kind of weather: set `WXN.force={r,w,f,wet,calm,fl}` (scripts/shots-weather.mjs).
- Rain in the picture: many thin, half-clear streaks (31c WXD_VS), fewer in the creature's red sight. Wet ground shines and is darker;
  puddles stand on flat, trodden ground with a dark muddy rim (30-render TFS `pd`) and mirror trunks, cabins, people, the sky and
  every lamp and torch near them; rings on
  puddles and lakes. Leaves torn loose in a strong wind; flames, smoke, cloth, waves and fog lean with the same gusts.
- `wxKeep()` works the night's weather out from the setup's seed, length and Weather choice wherever the game runs (also in a
  host's hidden window), so late joiners and a new host have it from the first moment (test-weather.mjs checks this).
- Walking without a light, in every weather: see darkness.md, "Never too dark to walk".
- Node tests of other things (lib-node-sim) run in a plain dry night with some moon; pass `wx: 1` for the night's own weather.
- Reviewed in pictures: `node scripts/shots-weather.mjs out walk-,rain-,fog-,storm-,mon-` (Q=low W=844 H=390 for a phone;
  PERF=1 prints frame times dry and in each weather).
- **Rain and a storm are two things** (owner: "make sure theres a difference between storm and rain"). Before this they could not be told apart in
  pictures. Rain: little wind, thin short streaks that fall nearly straight (12 cm aside for each metre), drips under the trees, a soft even
  sound, no lightning. Storm: three times the wind, rain driven 70 cm aside for each metre, in curtains that cross the woods with the gusts (31c
  `front`, and one drop in nine is a far strip of rain), squalls that let up and hit again (about every 17 s, in the table), more leaves,
  flames that nearly go out in a gust, a howl over the wind, heavier rain sound. All of it hangs on the storm channel `wxAt().s`.
- **Lightning**: `WXN.bolts` from the seed, so everyone sees the same stroke at the same moment. A third strike 320 to 1300 m off: brighter, a jagged
  bolt in the sky (31c `wxBoltDraw`, only while lit) and a crack (`thundc`) before the boom; the rest light the clouds. Thunder comes
  distance / 340 seconds later. While it is lit the shadow light turns round to where it struck (`WXN.fD`, 30-render `sunDir`), and the
  air glows on that side (`boltAir`), so trunks stand black against it. One stroke, or two at least .38 s apart: never more than two flashes in
  a second (test-weather.mjs looks at every hundredth of a second). Settings, Soft lightning or Less motion: one slow, dim swell, no flash.
  The AI sees by `wxAt().fg`, which does not follow anybody's settings.
- Needles and leaves of anything with a trunk (`uStf`, 30-render) are held to it: in the hardest gusts the young spruces' needles used to slide right off
  their stems. Grass, ferns and bushes still go all the way over.
- A carried torch goes out in a storm in the open after two to four minutes (95 s if it never let up); in plain rain it nearly always lasts the night, in a drizzle or under a roof for ever (test-weather.mjs);
  it can be lit again at any fire.
- Does a storm tip the game? No clear sign of it. The same six seeds played by the AI for 8 minutes (seven hunters, one creature), all Clear and
  all Storm. Clear: 21 of 42 hunters left, one night won by the creature, one by the people, four to dawn. Storm: 19 of 42 left, one
  won by the creature, five to dawn. First death after 115 s on average in Clear, 158 s in Storm; a light in hand 71% and 60% of the time.
  Six nights each cannot show a small lean, so the storm's numbers were left alone. (An earlier look, 12 minutes, three seeds each: 4 and 7 of 18 left.)
- Cost on low quality (844x390, the page's own processor time a frame, software renderer) against next4, which has no weather, in a thick wood:
  dry about 5% more, fog 8%, rain 16%, storm 20%; in a meadow dry 5% less, fog 3% more, rain and storm 12% more (medians of 4 runs, each good to about 10%).
  After that rain was made cheaper: drops behind you or beside the picture are dropped before any light is worked out and are drawn from
  four corners, not six; one look at the noise in place of two or three; drops on leaves only within 12 m; thin mist walked in 3 steps, not 6.
  What that saved is NOT known: later runs, on a machine with 60 jobs waiting, still showed rain, fog and storm 14 to 28% over a dry night
  and were too noisy to compare. Measure again on a quiet machine, and on a real phone, before calling rain and storm within 10%.
- Soaked ground: the glint of a lamp on it is that of a film of water (`wxWetten` sp .04). It was three times that, and a torch turned the ground at
  your feet to pale sand. Puddles draw lamps once, as a mirror.
- The morning after (sunrise, results, history) follows from the weather at the end of the night: 31b `wxMorning`; see end-of-night.md.
- **Rain is water, not white lines** (owner, message 210: "like you can see water falling, but it's not like white lines taking up your screen"). What a drop
  looks like is worked out in 31c `WXD_VS`: it has no light of its own; a lamp, the moon or lightning shines through it (bright when you look towards
  the light, little with the light behind you), the sky adds a trace, and it dims what is behind it a touch. The streak is what an eye holds
  on to (about 15 ms: a hand's length), with soft ends. Its real half width is 0.5 to 1.4 mm; where that is less than a dot of the screen it is drawn wider and
  fainter by the same amount, and close to the eye it is out of focus: wide, soft, faint. (On low quality there are no far ones and the drops are larger.) Three depths: a tenth within 8.5 m, half within 14 m, the
  rest out to 28 m, where four drops share one piece (many fine ones for the price of a few). The boxes stand in front of the camera, not round it.
  One in eleven is a far, faint strip of rain. Through goggles drops are short grains.
- Without a light you know that it rains by the veil (31-weather `env.fd`, `env.fogC`), the wet ground, splashes, rings and drips.
- Where it falls: `wxCrowns` makes a small map of the tree tops near you (32 x 32 spots, 2 m each, the same as `canopyAt`). Rain falls
  where the sky is open; under a crown it drips from the leaves. It drips off the eaves of the two nearest roofs and off the three nearest people
  (`wxPeople`), and 24 splash spots sit on their heads and shoulders, so that the rain hits you.
- Run, and the rain leans towards you (`uCv`, how the camera moves).
- scripts/test-rain-look.mjs draws a frame with and without the drops and measures what they add. Pictures: `shots-weather.mjs out look-` (HTML=an older build).
