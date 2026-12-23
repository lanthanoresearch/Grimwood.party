# Stream: maps (map types, tall grass, places everywhere, heat occlusion)

## Owner's words (verbatim)
"There's paths and rivers and trees and maybe some areas where there's pretty much some houses or a clearing and stuff. And you
should pretty much have 5 game map options. 1 is just forest, complete forest. That's all there is. 2 is there's forest with some
openings, some clearings and some houses and stuff. ... 3, mostly clearings with some trees, and the clearings are going to be like
taller grass and stuff. Make sure that if you have a taller character, you can see higher and you can see over the grass. But if you
have a smaller character, you're inside the grass and you can't look over. Make sure physical objects obscure your heat that you
give off, so the monster's vision can't necessarily see you as easy. And make sure that in those 3 modes, the all trees, mostly
trees, mostly grass, and the mix of them, make sure that in all those, there's still like houses and broken down cars and lamp posts
and buildings and barns and all kinds of stuff kind of everywhere. And then you can have a toggle for that, like how much of that do
you want? How much of that density do you need?"

## Work
1. Five map types, each generated per match from the seed (world generation in 20-world / 21-layout / 22-props; keep the cliff
   rim, rivers, paths, sky):
   - Deep Forest: forest everywhere, only paths and rivers break it.
   - Woodland: forest with clearings, small meadows, a few homesteads.
   - Meadows: mostly open tall-grass clearings with scattered trees, copses and hedgerows.
   - Mixed: an even mix of the three.
   - Farmland: old fields, fences, orchards and tree lines, with woods between farms.
     (real fields since stream/mode-rules: `src/js/20b-fields.js`, described in modes.md)
   In every type there are still houses, barns, sheds, broken-down cars, lamp posts, benches, campfires, wells and other places
   scattered everywhere, at a density set by an "Objects" option (Few / Normal / Many / Lots) in the game's advanced options.
   Every map must look great at night and keep the world's current quality; performance must hold on phones (see perf.md).
2. Tall grass that matters: dense, real tall grass (instanced blades/cards with wind and trampling, readable at night, LODs) in
   clearings and meadows, about chest height on an average adult. Eye height follows the character's actual height (the
   appearance height field): a tall character standing sees over it; a short one, or anyone crouching, is inside it and the
   view is filled by blades; crouched/prone people are hidden from others in the grass (AI senses and the monster's sight use
   the same rule); moving through it rustles and sways the grass (and makes noise for AI).
3. Heat is blocked by physical things: in the monster's heat vision, people behind trees, walls, buildings, cars, rocks and
   terrain are hidden (proper depth-tested rendering of heat, not drawn on top); thick grass and foliage partly obscure heat;
   glass/thin cloth barely. Combine with heatOf(e) from outfits (typeof guard). Coordinate with the heat vision built in
   stream monster-play (merged before you start; read it).
4. The map type and object density are options in game setup (map is a main option; density lives in Advanced options; see
   join-anytime.md for the setup screen). Expose genWorld options cleanly: {map, objects, items...} in G.setup.opt, synced to
   all players.
5. Verify: overhead and ground-level screenshots of every map type on several seeds (day-lit debug view and the real night
   look), tall-grass views at three character heights and crouched, heat vision behind cover, frame-time measurements per map
   type on desktop and the low-quality phone path.

## Added by the requirements audit
- The new Map choice replaces the 3-level "Places in the woods" option (#sLand) on main, and the Objects density option replaces
  "Things to find" (#sAmt) where they overlap. Remove the old options instead of showing both.
- Any size or distance shown in setup descriptions or previews goes through fmtLen/fmtDist (feet and miles by default, metric by
  setting; owner, msg 63).
- Owner (msg 23): "just make sure there's a good variety in the map". Within one map type, regions must still differ (dense dead
  stands, meadows, ridges, river valleys, marshy pond edges, cliffs). Check this with the overhead shots.

## Added later by the owner: varied starting places
"the monster should start in different locations. The people should start in different locations."
- Each match picks new start locations from the seed: hunters start together or in small groups at a random safe spot (a
  campsite, a house, a clearing, a trailhead, a farm) somewhere on the map; the monster starts somewhere else at a fair distance
  (not visible, not too close, not stuck), varying per match and map type; never the same pair of spots twice in a row.
  Late joiners spawn near teammates (join-anytime). The sunset intro cutscene frames the actual start location.

## Added later by the owner (message 65): a paper map you carry
"make it where there's also a map, like another item, and it's a map, and it shows the complete map of the area, but it's like on paper, and it doesn't show where you are at, but it shows landmarks and rivers and stuff like that. And it's something you carry, and its action is to look at it."
- A new carried item, the paper map: it spawns like other items (and can be a starting kit choice), takes the hand like a
  small item, and its action (use/attack button, all inputs) is "Look at the map": the person raises it in both hands
  (first and third person, animated) and the screen shows the whole area drawn as an old paper map: hand-inked rivers,
  ponds, the rim/cliffs, roads and trails, clearings and fields, buildings, barns, cabins, camps, lamps, wrecks and other
  landmarks, contour hints, a compass rose and the map's name. It never shows where you are (no dot, no arrow); you find
  yourself from landmarks. Drawn from the real world layout of this night's map (every map type), crisp on every screen
  size, readable at night (lit by your torch or dim without light). Moving with the map raised is slow; you can drop or
  stow it. Works for hunters; the monster can only throw or bash with it like any item (monster-play rules). Bots may carry
  one. Its stat effect is none (weightless). Tests: the map matches the layout on several seeds; screenshots looked at.

## Added later by the owner (message 73): cliffs you can fall off
Real cliffs and drops on every map type (ravines, rock outcrops, quarry edges, riverbanks, the world's rim), readable in the
dark only up close (a rim of rock, a change in sound/wind), with fall damage from motion.md; paths and safe ways around them.
