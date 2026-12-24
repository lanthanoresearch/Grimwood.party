# The map of the area (owner messages 214, 216, 223)

One sheet, drawn by one function (`src/js/36c-ink-map.js` `inkSheetGen`). In play it is clean; at the end of the night the same sheet has everything jotted on it (docs/work/end-of-night.md).

- `src/js/36d-map-item.js`: a tool of kind `map`. The Use button (attack) opens and folds it: `open` on the item is the whole state, so it travels to everybody with the item (70-net `itWire`).
- Open: your own view goes to first person (`fpNow`, `mapEase`), both hands hold the sheet by its edges, it fills most of the view and is lit by the light that is there. You walk at
  `MAP_WALK`; run, jump, a blow, lying down, water or any action folds it. The others see the sheet before your chest.
- It never shows you, the others, the creature or the dead. North and a scale are on it; the rest is for the player to find out.
- In its free corner a few handwritten words say what the night is about (`MAP_NOTE`, by mode): people have no mission display while they play (owner message 238). It does not follow
  single objectives.
- Speed 1.12 against 1.14 for empty hands (39-stats `CARRY.map`).
- Where from: a choice of start kit (`START_KIT`, allowed under "Basics only"), and now and then in cabins, wrecks, camps (`mapLoot`) and farmhouses (22f). The host can leave it out (Advanced options, Things to find).
  With Gear on None there are none, on Few about half (39c).
- AI people carry it like anything else, never open it, and let go of it to fight.
- The drawing is a texture (`MAPT`), made a couple of milliseconds a frame from the moment you have a map or somebody close holds one open; until then the sheet is bare paper.
- Tests: `scripts/test-map-item.mjs` (Node), `scripts/shots-map-item.mjs` (browser: mouse, touch, controller, pictures).
