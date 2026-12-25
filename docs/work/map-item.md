# The map of the area (owner messages 214, 216, 223, 290)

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
- Speed 1.12 against 1.14 for empty hands (39-stats `CARRY.map`).
- Where from: a choice of start kit (`START_KIT`), and by chance on tables, beds and floors of farmhouses, cabins and barns, in wrecks and cars, and by camps (`mapLoot`, called last by 39c-loot, so nothing else
  lies elsewhere because of it; more with more Gear, none with Gear on None). Loot version 2: nights of older hosts have none. The host can leave them out (Things to find, Finding your way).
- AI people carry it like anything else, never open it, and let go of it to fight.
- The drawing is a texture (`MAPT`), made a couple of milliseconds a frame from the moment you have a map or somebody close holds one open; until then the sheet is bare paper.
- Tests: `scripts/test-map-item.mjs`, `scripts/test-map-places.mjs`, `scripts/test-grid.mjs` (Node), `scripts/test-phone-gps.mjs` (browser), `scripts/shots-map-item.mjs` (browser: mouse, touch, controller, pictures).
