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
