# Stream: setup-tiles (setting up a game: buttons with pictures, never left and right arrows)

Owner messages 142, 143 and 144 (verbatim at the end of docs/OWNER_REQUESTS.md; read them whole). The short of it: he loves the look
and the mood of the game; it must get better, not different. Setup must fit a phone held sideways. He wants the layout with
buttons, pictures and switches that computers have, instead of "<  Classic  >" steppers. Simple at first sight, a lot to choose behind it.

## Build
1. **No steppers in setup**, on any screen: the lobby's options (#hostOnly) and Advanced options (#adv), alone and with friends,
   phone sideways, phone upright, tablet, desktop. Every choice is laid out as buttons and all its values are visible at once.
   - Mode, land, weather, how dark, season (it comes from another stream: leave the row easy to add), who is the monster, how strong
     and how hard it is, amounts: tiles with a drawn picture or symbol and one or two words. The land tiles deserve a small drawn
     scene each; the mode tiles a symbol that says what the mode is (last one standing, a dawn, a list, a hunted monster, a way out).
   - Minutes, how many people, how many objectives, how many left: a row of plain chips, big enough for a thumb; a long row scrolls
     sideways with the chosen one in view (a soft edge shows there is more), or wraps. Whatever reads best on each screen.
   - On/off: real switches with a small symbol. Things to find: tiles with the item's own symbol, on or off at a glance.
   - One line under the modes says in plain words what the chosen one is. The mode's own choice (its length, number of objectives,
     how many are left) stands right under the mode, as part of it, and the change is plain to see. No row that does not apply.
2. **Looks**: the game's own fonts, colours and drawn line style (see the land icons and .choice, .seg.maps on desktop). A clear chosen
   state (not colour alone), a small answer to a touch, hover and a visible focus for keys and pads. Rich, not busy. Not bland.
3. **Fits**: src/css/setup3-side.css (sideways: two columns, the left one always in view) is the frame; keep it. Sizes to hold:
   844x390, 844x340, 740x300, 667x331, 568x270, 932x430 sideways; 390x844, 360x640 upright; 820x1180; 1280x720; 1920x1080. Nothing covered,
   nothing cut, no word that runs out of its box. scripts/test-side-setup.mjs must pass and grow with what you build (upright too).
   Text sizes and touch targets: never under 12px and 40px. Someone who only looks (not the host) sees the same, plainly not theirs.
4. **Controls**: touch, mouse, keyboard (arrows move inside a row) and gamepad (padNav in 86-hud-touch.js) all work.
5. Quick: opening setup or tapping a tile must not make a frame wait. No picture files: draw with inline SVG, shared in one place.

## Leave alone
The rules behind the choices (stream/mode-rules), settings, the main menu and other screens (stream/simple-ui: the same pattern goes
there afterwards, so make the tiles a small set of classes others can use, and write in this file how), the character screen
(stream/char-simple), the power items row (stream/gear-rules).
Put styles in a new file src/css/setup4-tiles.css and drawings in a new file src/js/94g-setup-art.js where that makes sense.


Owner message 145: keep the theme, the fonts and the layout he likes; pictures you understand at a glance instead of repeated text.
Goggles are listed with the face things (glasses, masks), the helmet with the hats as the better one, marked as a power item.

## How to use the tiles on another screen
Classes: src/css/setup4-tiles.css (its first lines list them). Drawings: src/js/94g-setup-art.js.

1. Write the row as a plain one; nothing about pictures goes in the page:
   `<div class="f"><span>Season</span><div class="seg" id="sSea" role="group" aria-label="Season"><button data-v="0">Any</button>...</div></div>`
   and give the section round it the class `osec` (rows count the room of their section, not of the screen).
2. Give it drawings in `setupArtList()` under its id: `sSea: {0: artSvg(...), 1: ...}`, by the buttons' `data-v`.
   It becomes `.tl.sym` (a symbol over a word); the lands are `.tl.pic` (a scene). A row without an entry becomes plain chips, `.tl.num`.
   `setupArt()` turns every `.seg` in the setup and Advanced options into tiles; for another screen call `tileUp(row, {v: drawing})` once.
   Season's drawings (`sSea`) are there already: adding the row is all it takes.
3. Which one is chosen: `aria-pressed` as before (`pressed()` and `segV()` work on the ids). New words on a tile: `tileRename(b, words)`,
   never `textContent`, or the drawing goes; its name: `tileName(b)`.
4. How many beside each other: all in one row, or `style="--n:4"`; other numbers for more room with `@container osec (min-width:...)`.
5. A drawing: `artSvg(paths, w, h, cls)`, 24 by 24, lines of 1.6 in the text's colour; class `f` filled, `e` a line in ember, `ef` filled in
   ember, `gh` faint. One ember part in each says what it is about. Pieces to share: artFir, artMan, artMon, artHouse, artGrass, artPile.
6. Things that are on or off: `.tl.find` with `aria-pressed`; `itemArt(k)` is the symbol of a thing to find. A switch: `.tog` with
   `<svg class="tm">` in front of its words. What belongs to the choice above it: `.mown`.
7. On a phone a tile is never under 40px and its words never under 12px, nor closer than 5px to the edge of a tile with a symbol (the frame takes 2): `scripts/test-side-setup.mjs` measures that on every screen
   size for the setup; `scripts/shots-setup-tiles.mjs` makes the pictures.
8. A table of the same few values (How much of everything): the words once over the columns (`.amtw`), pictures alone in the rows;
   each button still holds its word (`.tn`) for a screen reader. Do the same wherever a word would stand in every row.
9. A land under a night's moon and weather, any size: an element with the class `sky`, `data-d` (how dark) and `data-w` (the weather),
   holding `skyArt(map)`. Tonight's picture and the saved setups (`presetCard`) use it.
10. People in a list: `lobMark(k, words, cls)` (a runner, dice, the monster) and `lobHost()` (a crown). Where a list has no room for the
   words, hide `.tx` (it stays for a screen reader), never the symbol.
11. What a drawing must not say by accident: a line struck across means "not allowed" (No guns, things that are off), rays round a disc
   mean day, green in a lens is night vision, ember in a lens is heat.
12. The window is balanced: the first card (`#mapsec`) grows with the screen and its rows share the height, weighted (setup3-side.css);
   the other cards keep their height, so both columns end together. A row that can be higher gives it to its tiles
   (`align-items:stretch`). In Advanced options cards stand beside each other in rows of one height. `scripts/test-side-setup.mjs`
   fails when one empty area is larger than a sixth of the window (`sizes=holes` runs only that).
13. The monsters: how many (none to three), who plays them and when they wake are in the setup (`#monsec`, `.monr`); how strong, how
   clever and its power are with them, as their level and its Details (mon-each.md). With none, everything about them is hidden.
