# Stream: end of the night (no line-up: the map, and everyone where they really fell)

## Owner's words (message 125, verbatim; message 70 asked for it first; both in docs/OWNER_REQUESTS.md)
"you still have the update to where at the end of the game it doesn't like line up all the bodies. It lets you like see where they are on the map, and when you click it like zooms into that map and shows you their corpse and lets you zoom around and move around them, or not move around them, but like pan around and look at them like you do when you're spectating a player."
Message 70: "make sure at the end of the game where all the bodies are everywhere, you can scroll through the list and you see players where they actually were, and
you can kind of hover around them and view them and stuff like that, and it's realistically like where they were placed, like in the game."

## What exists
- 92-cutscenes.js: resScene throws the night away and poses everyone again in a row in a field; resCam looks at the row or at one of them. **This goes.**
- 92b-night-map.js (stream/monsters, being merged by stream/three-monsters): a map of the night from above, with paths, starts and an X for each death, behind a small
  button. It becomes the first thing you see. Start this stream from the branch that has it.
- Spectating (85-fx-camera-input spec*, docs/work/spectate.md): the orbit camera. One orbit camera for both; build it here if spectate has not.

## 1. The night is kept as it ended
- At the end the world stays loaded with everything in it: bodies in the exact pose and place they came to rest, blood, torn-off parts, dropped things, broken doors, the
  fires still burning, the monster where it fell or stood, the living where they were. Nothing is posed, moved or cleaned up. A body in water is where the
  current left it; one inside a building is inside.
- The same for everyone online: the host's final state is sent once, small (rest poses rounded, about 1-2 KB a body), so a late joiner and the history show the
  same. Past nights in the history: world from the seed, bodies, blood and parts from the record; a night saved before this has only the map.
- Morning light on it all, still, mist, birds; a survivor breathes and looks round.

## 2. The map first
- After the sunrise: the heading (who won, one line), and the map of the night, big, with a mark for each person (their colour, an X where they died, a figure where
  they lived) and for each monster. The list of people beside it (below it upright). The two are one: pick a mark or a row and both light up.
- Marks close together fan out, so every one can be hit with a thumb. Everything works by touch, mouse, keys and controller.

## 3. Pick someone: fly down to them
- The camera leaves the map and dives, in one unbroken move of about 1.5 s, down through the trees to that body: the drawn map becomes the real woods from above,
  then you are there. Picking the next one lifts over the trees and comes down again. Back lifts to the map. Calm motion setting: a short fade instead.
- There: look round them as when watching a player: drag, mouse or right stick turns round them, wheel, pinch or triggers go nearer and further, a little up and down,
  always aimed at them, smooth, with weight. The camera never enters ground, trunks, walls or the body; indoors it stays in the room; things in the way fade.
- Name, how they died and their few numbers in one quiet line; left and right (screen edges, arrows, bumpers) go to the next person. Tap the name for their profile,
  Add friend, report, as today. Their name tag and necklace can be read (names.md).
- The blood and gore settings hold here too. No nudity, whatever has been torn.

## 4. Speed and safety
- Not one frame over 50 ms on a phone when the results open or the camera lands: what is near a body is made ready while the map shows. Memory no higher than in play.
- Play again, the lobby and Leave are always there; the lobby can start the next night meanwhile, and that ends this cleanly.

## Proof
- Node: rest poses at the end of a night equal those shown, on the host, a client and from the history, for 20 nights (with rivers, buildings, torn bodies, two monsters).
- LOOK: frame sequences of the dive, three bodies each from eight sides (woods, building, river), 16 people, everyone alive, everyone dead, at 844x390, 390x844, 1280x720.

## Built (how it works)
- `src/js/92c-night-kept.js`: the night kept. The host writes down how everything lies once it has stopped moving (`keptPack`) and sends it once (`rest`, docs/PROTOCOL.md);
  every page lays its bodies by that record (`keptApply`, a few a frame while the map covers them). About 0.7 KB a body. The latest 14 nights keep their record and paths on
  the device (`kn_<when>`); older ones, and nights saved before this, open as the map only.
- `src/js/92b-night-map.js`: the map (ways and places). `src/js/92d-orbit.js`: the one orbit camera (`OC`), also for watching the others after you die.
- `src/js/92e-end-screen.js`: the screen (`EN.mode`: map, fly, look), the flight between map and woods, what is made ready behind the map, the morning light, mist and birds.
- It is the same sheet that people carry (owner message 223, docs/work/map-item.md): `inkSheetGen(c, V, u)` in 36c draws land, border, north, scale, folds and wear at their
  place on the sheet, and both the end (92b `nmLand`) and the carried map (36d `mapDraw`) go through it and nothing else. The end shows the part where the night was; zoomed
  out it is the whole sheet. What is jotted on it only at the end: every person's way, and an X in a dried blood stain (`inkStain`: from the person's number and the night, so no two alike;
  smaller and paler with Less blood and gore on, 80b `goreK`) where they died. The places of the night that the carried map shows (36e) are not on it.
- The map is black ink on old paper (owner messages 214, 216: "more like jet black ink", "hand-drawn, accurate", no colours, no names). `src/js/36c-ink-map.js` draws it:
  `inkMap(V, w, h, u)` gives a canvas of any stretch of woods (`V`: x0, z0, w, h in metres) at any size (`u`: how thick a line is), knowing nothing of the results; `inkGen` is the
  same in slices, `inkPaper` the paper. Contours and hatching from the real ground, groups of small trees where the forest is thick and nothing where it is open, water, roads,
  trails, bridges, cliffs, fields and every building as a small plan where it stands.
- 92b `nmLand` lets it grow in slices (92e `endTurn`), `nmWays` draws the ways on a sheet of its own (`#enY`), so lighting one up never draws the land again. The marks are drawn with
  the same pen (92e `enGlyph`): an X on the map; in the list also a ring, an arrow, claws. The panel is the sheet's margin, on the same paper (social6-end.css); there with somebody it is light on dark as before.
- The map moves (92e `endMove`, `endZoom`): drag, pinch, wheel, + and -, right stick and triggers; double tap or "Back to the night" brings the night back; at rest it is drawn anew for that
  view. A row goes to its person with the first tap; the pointer and the keys light it first. In the air real trees stand at least 60 m out on every
  quality (`enTrees`), and the ink gives way to them on the way down.
- Seeing them: `src/js/92f-end-light.js` measures how light it is round whoever is looked at and sets the exposure from it, with a soft light over them; 92d `orbSee` says what
  fades (30-render `uSee`, `seePlant`): plants between the lens and them, a post, and in flight the roof and walls of their house. Morning water is clear (33-water `uClr`).
- The heading's height is measured (`endHead`), also unseen during the sunrise, and the map keeps out of it; the date takes the longest form that fits its line.
- Torn in half: 41-ragdoll `ragPart` slides the lower half out from under the chest; the two halves are drawn apart (13-charshader `uTorn`).
- It never goes dead (owner messages 214, 216): whatever comes into the map is checked first (92b `nmClean`: places that are not numbers or far outside the world once made the
  land kilometres wide and the page hang); everything made behind the map is made in turns, never while a finger is on the page (92e `ENHAND`, `endTurn`, `endSpent`); nothing under
  the map is worked out or drawn (`endHidden`, `endStill`, `endQuiet`); an exception gives up the view, not the screen (`endStage`, `endHome`); Play again and Leave work whatever fails
  (94 `wayOn`); a flight goes by the clock, not by the frame. `scripts/test-end-freeze.mjs` proves it, `scripts/probe-end-freeze.mjs` measures it on a slowed page.
- Tests: `scripts/test-end-night.mjs` (Node, 20 nights), `scripts/test-end-ui.mjs` (mouse, keys, touch, controller, calm), pictures: `scripts/shots-end-night.mjs`.

- Zooming out never waits (owner message 503): as soon as the map of the night is drawn, the whole sheet is drawn once out of sight (92b `nmSheet`, 92e `endSheet`, `EN.all`). Moved past
  what is drawn for it, the map takes the nearest drawing that fills the frame (`endBest`) until the one for just this view is done. The drawing takes up most of the page's time while
  nobody touches it (12 ms of work, 8 ms of rest); a touch still stops it at once.
- On a touch screen every person's row has a button for their path (`endLives`, `.rwlv.one`): a tap on the row goes to the person, so without it nobody's path could be lit there. If the path
  lies outside what the map shows, the whole night comes back (`endSee`).

## With the edge of the world and the weather
- Over the edge there is no body to look at. The list says "Fell off the world"; the mark lies on the map where they went over, and the flight comes down on the land there,
  behind the lip, looking out where they fell (92d `orbLip`, `orbSubject.lip`). Nobody's body is drawn or recorded below `KEPT_DEEP` (92c `keptGone`). What lies under the edge
  (the sky below, its sound) is for those who stand there while a night runs: the morning shows mist, never that.
- The morning follows from the weather the night ended in (31b `wxMorning`, `wxMorn`), the same for everyone and in the history: rain dies away within the sunrise and leaves the
  ground, clothes and leaves wet with drips and puddles, fog and rain leave mist, a closed sky a softer sun. Rain has washed blood that lay in it thinner (`keptPack`).

## The map since owner message 250
Only the ways of the people and an X for everyone who died, exactly where it was; no monster, nobody who lived, no leader lines, nothing on the map answers a
click. Choosing somebody in the list lights up their way. The marks are pictures (`<i class="enm">`, no pointer events): a drag, a pinch or a double tap that begins on one moves the map.
