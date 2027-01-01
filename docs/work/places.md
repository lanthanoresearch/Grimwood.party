# Places (owner message 197), right after the car and the tent
- Tall grain silos with stairs or a ladder to climb; a small farmhouse with things in it; a broken-down tractor and more vehicles;
  other kinds of buildings; a cave now and then; creative surprises.
- Lands that are what they say: deep forest is absolute woods, meadows are really meadows, farmland is really farmland.
- Wherever a person can go the monster can get to them: it climbs, reaches in, or breaks its way in. It can break nearly everything
  (doors, walls, stairs, fences, furniture, the tent, car doors and roof).
- Everything solid where it looks solid (message 194), right from outside and from your own eyes (193), AI people and the AI monster
  find their way in, up and out. Nothing walk-through, nobody stuck.
- Models: made here, or CC0 from polyhaven.com (allowed). Other sites: ask the owner first; they said they will allow it.

## Built so far
- Silos, tractor, pickup, wagon, farmhouse (live). Things break (88g-smash) and walls break (88h-walls): every furniture kind, fences,
  outhouses, stands, lampposts; barn and farmhouse walls at a run, cabin logs after a beating; windows and a cabin's door frame too.
- Cars (88i-cars, 02c carMeshOf): both doors come off, the roof caves in; one number per car, sent and kept for who joins late.
- Pickup and tractor (88i VEH): tailgate, bumper, wings and cab; exhaust and mudguards.
- Silo stairs (22e, 88i): the creature knocks the lower stretches down and leaps for what is left. scripts/test-silo-stairs.mjs.
- Furniture in its hands (88k-hurl): picked up whole, a club or a missile, comes apart where it hits; the computer's creature uses it. scripts/test-hurl.mjs.
- Next: caves, truer lands, more buildings.
- Found on the way: the creature could not get through a cabin's or a barn's door at all (its head met the lintel, a cabin's door is
  narrower than it is), and pushed at the barn's middle post for ever. Fixed with the walls.

## Many more places (owner message 263, 2026-12-24): src/js/20c-dense.js
"Make sure the density of objects scales way higher ... it's like I'm barely finding anything in the game. And I have everything maxed out."
- Before: the woods are 150 m regions with one place in some of them. Even at A lot 16 to 26 buildings stood in four square kilometres.
- Now, once land, water, road and trails are there, places are added until the way to the nearest is as short as the amount says (DENS):
  buildings where the way is longest, more round some of them (farmyards, hamlets round a green), camps, old cars and lamps in the gaps,
  a trail from every door to the nearest path, things that stand about alone. The one nearest the start is close on purpose (first).
- Metres to the nearest building / to the nearest place of any kind, on average from anywhere, and how many buildings (silos counted):

| | Few | Normal | Many | A lot |
|---|---|---|---|---|
| Deep Forest before | 348 / 215, 7 | 381 / 161, 10 | 216 / 147, 21 | 179 / 117, 25 |
| Deep Forest now | 216 / 148, 18 | 147 / 103, 42 | 99 / 72, 91 | 64 / 48, 249 |
| Woodland before | 374 / 236, 6 | 261 / 162, 20 | 210 / 146, 23 | 230 / 117, 24 |
| Woodland now | 221 / 149, 15 | 148 / 103, 40 | 99 / 71, 103 | 63 / 48, 273 |
| Meadows before | 594 / 281, 2 | 277 / 161, 19 | 231 / 144, 23 | 200 / 117, 28 |
| Meadows now | 218 / 147, 16 | 148 / 104, 42 | 98 / 71, 100 | 63 / 47, 283 |
| Mixed before | 326 / 282, 13 | 314 / 161, 10 | 237 / 146, 23 | 249 / 116, 20 |
| Mixed now | 223 / 148, 18 | 147 / 103, 43 | 99 / 72, 96 | 63 / 47, 265 |
| Farmland before | 238 / 235, 23 | 185 / 161, 35 | 244 / 143, 30 | 174 / 116, 45 |
| Farmland now | 218 / 146, 25 | 145 / 102, 51 | 98 / 71, 105 | 62 / 47, 289 |

  (before: one wood each; now: two each, and every wood measured lies within a few metres of these)
- From the start to the nearest building: under 190 / 135 / 105 / 82 m, never under 60: the first steps are woods.
- Things (39c-loot LOOT_N2): within 8 m of a building 1.5 / 3.7 / 6.3 / 9.6 on average; in all about 70 / 340 / 1100 / 4300 and the sticks.
- Easy to find: a lantern at the door of about half the buildings (at least one in every hamlet), chimney smoke at about a third of the
  huts and houses, seen from 200 m. No markers on the screen.
- The mark: opt.dens, set by the host in castNight. Without it nothing of this runs: the wood is the old one to the last thing
  (test-density keeps the sums of seven old woods). A page tells its host with 'join' and 'back' which woods it can make (dn). If somebody
  waits there on an older page the night is made the old way; one who comes later into a new wood waits for the next night.
- An added place is a region like any other, with numbers of its own (i from 100), so walls, tents, cars, fires and tasks work by number.
  It is looked up in a grid of 64 m (sitesAt), as are the paths nothing may be put on (xsPath).
- Cost, picture quality Low, before and now (measure-places, one page, the same machine). Normal: loading the wood 0.73 and 0.71 s, memory
  105 and 106 MB, a picture 19.1 and 19.8 ms, a step 4.3 and 4.6 ms. A lot: loading 0.50 and 1.59 s, memory 110 and 112 MB, a picture 23.9
  and 23.5 ms, a step 6.7 and 6.5 ms, 232 and 253 draw calls. Not measured on a real phone.
- Tests: scripts/test-density.mjs. Pictures: scripts/shots-density.mjs. Cost: scripts/measure-places.mjs.
- On the maps (the paper one and the one at the end of a night, 36c): at Many and A lot the signs of all these places covered the whole
  sheet. They are now smaller the more there are (signSize; full size again when the map is looked at from close), and a sign that would lie
  on another is left out (signsShown). At Normal and below nothing changed.
- Every browser works out sin, cos and the like with its own last digit: with those digits shaken in a second copy of the game, three woods
  came out the same to the centimetre (checked in test-density), so players on different phones share one wood.

## Everything stands on its ground (owner, Dec 31: "a whole camp and stuff is into the ground because the ground is a hill"): 22g-stand.js
- Cause: the ground of every place is levelled (siteH), but for a camp, lamp or wreck of the 150 m regions on a hillside densePlaces chose
  no level ground at all when the slope round it could not have been walked up. It was drawn flat all the same: up to 3.9 m in the hill.
  Woodpiles had no lie of their own, silos stood on the lowest ground under them, crates hung over the edge of a slope.
- Now, with the mark 2 (opt.dens): siteSettle gives such a place level ground and a slope up to 33 m long, else the nearest spot that can have both
  (its trails bend with it); a silo has level ground of its own (PADS, part of terrainH); all else lies on the best plane under it, or is moved a few
  steps to where it can, or is left out (p.off). Mark 1 and none make the woods they always made (sums in test-places-ground).
- The host marks with the highest every page there can make (dn), so 1 when one of them is older; a page that comes later and cannot make it waits.
- Measured: scripts/qa-places-ground.mjs [seeds] [mark] (50 woods, half a minute). Pictures: scripts/shots-ground.mjs. Test: scripts/test-places-ground.mjs.

## The same land at every amount (message 383): src/js/20g-same-land.js
"The only difference when you turn up the density of objects would be like the man-made objects ... It doesn't really change the density of the
forest in general or of the landscape."
- Before: the amount of buildings also chose how many cliffs, ponds and rivers there were, and which kind of wood stood where. One seed at two
  amounts was two different woods. Trees that were not the same as at Normal: Woodland 154% (None), 130% (Few), 149% (Many), 160% (A lot) of the
  number there; Meadows 30, 28, 44 and 67%.
- Now (opt.dens 3): the land is always made as at Normal, with its bridges, fallen trunks and boulders (landFirst). Then None leaves out all
  places but the camps, Few about every second one, and Many and A lot add theirs (20c), off what was there first. What is not the same is where
  something stands or a way to its door runs: about 2% of the trees at None, 3% at Few, 5% at Many, 8 to 11% at A lot. Rocks draw their
  numbers one by one, so one that is left out moves no other.
- Trees on every 100 m square, over all amounts: Deep Forest 214 to 229, Woodland 147 to 157, Mixed 108 to 116, Farmland 52 to 57 (in rows, hedges
  and the woods between fields), Meadows 23 to 24 (open grass).
- Things grow with it: places about 4 / 31 / 72 / 155 / 397, buildings 0 / 15 / 37 / 90 / 245, things to find 0 / 61 / 358 / 1230 / 4470.
- Wrecks by the road grow with it too. A page from before cannot make these woods: with one in the lobby the host makes the older ones (dn).
- Tests: scripts/test-same-land.mjs, test-density. Pictures of the same spots at two amounts: scripts/shots-same-land.mjs.
