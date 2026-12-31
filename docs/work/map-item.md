# The map of the area (owner messages 214, 216, 223, 290, 352)

One sheet, drawn by one function (`src/js/36c-ink-map.js` `inkSheetGen`). In play it has on it what stays in its place tonight; at the end of the night the same land has everybody's way and an X for the dead (docs/work/end-of-night.md).

- `src/js/36d-map-item.js`: a tool of kind `map`. The Use button (attack) opens and folds it: `open` on the item is the whole state, so it travels to everybody with the item (70-net `itWire`).
- Open: your own view goes to first person (`fpNow`, `mapEase`), both hands hold the sheet by its edges, it fills most of the view and is lit by the light that is there. You walk at
  `MAP_WALK`; run, jump, a blow, lying down, water or any action folds it. The others see the sheet before your chest.
- It never shows you, the others, the creature or the dead. North and a scale are on it; the rest is for the player to find out.
- **What stands on it** (`src/js/36e-map-places.js`, owner message 290): every map, from the start kit, found, handed over or taken from the dead, shows the places of this night
  that do not move, in every mode: tasks, ways out, the vehicle, the drop zone and the beacon (stage kind `jobs`, fix/missions), where people set out, the fires that burn. A sign (ring: task, ring with an
  arrow: way out, crossed square: drop zone, flag: start, flame) and a word. In the public game the task there is now and the last three.
  - `nightPlaces(e)` lists them from the night's own plan (`G.mp`), so host, guests, late joiners and saved nights have the same without a byte sent.
  - `mapShows(e)` is that list if `e` has a map in a hand, else empty: what AI people may know from a map (owner message 289).
  - Done is struck through, sign and word. Found or finished is known to everybody; that a place was empty only to whoever searched it (`mapEmpty`, from the event). Such knowledge does not go along with a map
    handed over. Which place holds what is looked for is never on it.
  - Not on it: people, the creature, things lying about or carried, the old gun crates (what is in one is luck). There are no portals in the game.
  - `mapPlaces` draws them over a copy of the finished land; the texture is made again when something changes (`mapMarks`, looked at 2.5 times a second while a map is held or in sight).
- **The grid** (`src/js/36f-grid.js`, owner message 314): ten by ten squares over exactly what the sheet shows, 244 m (800 ft) each; letters west to east, numbers north to south (`gridOf(x, z)` -> 'H7',
  `gridBox` back). It hangs on the place alone, so it is the same for everybody and every saved night. `gridRule` rules it on the sheet (in `inkSheetGen`, so on the carried map and the end map); brought near, the end map has the
  letters along its frame too (92e `endGrid`). The phone (96h `phGps`) says the square of whoever holds it, looked up every 4 s, and keeps to it until they are 9 m past the line (`gridKeep`). Nowhere else on the screen.
  With nobody to write to (alone, chat off, under 18) the phone comes out all the same, with only the square on it. Taking it out folds an open map.
- In its free corner a few handwritten words say what the night is about (`MAP_NOTE`, by mode): people have no mission display while they play (owner message 238).
- The paper lets light through (30-render, material 51), so that it is not black with the moon behind it.
- Speed 1.12 against 1.14 for empty hands (39-stats `CARRY.map`), and only when it is all there is in the hands. Beside a light, on the belt or on the back it weighs a little and speeds nobody up (`mapb`): what is in the hands decides.
- **To be read** (owner message 352): water is thinned ink between firm banks, so that it is not taken for the road; one half of every roof is solid; hills and trees are in thinner ink than what is to be read, trees stand a
  little further apart; words, letters and numbers are larger and stand on clean paper. The texture is taken a little sharper than its distance asks for (29-map-page). In the dusk the page has a little more light than before.
- **A sheet, not a board** (`src/js/36d-map-sheet.js`): `mapSkin(x, y, K)` says where every point of it is: creases, a slight bow, the top leaning back, and what wind, water and folding do. The hands (`mapHand`)
  and the drawing (`mapSheet`, `mapBend`: 19 x 19 points bent anew each frame, a third of a millisecond) both ask it, so they stay together. `mapRise`, once a frame from the rig, moves it: up and out of its folds in .6 s, breath, steps, a moment behind your look, as fast as your body turns, so that the hands keep up with it.
  - Held (`mapHoldAt`) by both sides; on an upright screen by the lower edge; by one hand when the other has a light in it or that arm is broken (then the far side hangs). Thumb on the page, fingers flat behind it (15g `GRIPS.mapO`: its own bends).
    In your own view the sheet is drawn exactly where the hands have it (`mpS.f`), not worked out again from the camera, which is a frame further on: turning and walking pulled the fingers through the page. Your own sheet and
    body are drawn a little nearer than they are (`mapNearer`, depths only), so that a trunk or a twig before your face does not cut the map in two.
  - Wind: the night's own gusts (31b `wxGust`) where the person is, none under a roof, a third behind walls, less between trees (`mapAir`). What is held does not move, the corners the most (on an ordinary night some 4 cm to and fro, in a storm 8 to 11: they curl over and back, the middle stays to be read). A gust close by is heard (`papflap`, 63c).
- **Rain**: `wet` (0 to 1) and `stn` (the wettest it has been) on the item, in hundredths, so they go wherever the item goes. Only the host counts (`mapWet`, 40-sim): open, under open sky, about a fifth after half a minute of the hardest rain, two thirds after two minutes,
  all of it after four; next to nothing under thick crowns, nothing under a roof or folded; snow slower and to .4 at most; swimming soaks it, folded too. It dries in minutes, by a fire in under one; `stn` stays: faint brown rims and cockles.
  - Where the spots are: one picture made once (`mapSpots`), the same on every page, turned by the item's number: how wet the sheet has to be for each point to be wet. The page in the shader (`src/js/29-map-page.js`) darkens it there and lets the ink run.
    Nothing is drawn again as it gets wet. The two numbers go to the shader in the instance's own data (`mapTold`), so sheets of several people differ.
- Where from: a choice of start kit (`START_KIT`), and by chance on tables, beds and floors of farmhouses, cabins and barns, in wrecks and cars, and by camps (`mapLoot`, called last by 39c-loot, so nothing else
  lies elsewhere because of it; more with more Gear, none with Gear on None). Loot version 2: nights of older hosts have none. The host can leave them out (Things to find, Finding your way).
- AI people carry it like anything else and let go of it to fight. With nothing after them they stop, open it once, read it for about four seconds and fold it (`mapAI` in
  55h-know.js): from then on they know the marked places, and nobody else does until told.
- The drawing is a texture (`MAPT`), made a couple of milliseconds a frame from the moment you have a map or somebody close holds one open; until then the sheet is bare paper.
- Tests: `scripts/test-map-item.mjs`, `scripts/test-map-places.mjs`, `scripts/test-grid.mjs` (Node), `scripts/test-phone-gps.mjs` (browser), `scripts/shots-map-item.mjs` (browser: mouse, touch, controller, pictures).
