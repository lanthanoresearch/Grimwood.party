# Seasons (owner message 138, verbatim in docs/OWNER_REQUESTS.md)

A switch for the season when a game is set up, and a world that is consistent with it in every detail. "You can't have, like,
snow in a great green forest and ice and stuff."

## The switch
- **Season** in the game's setup, in the Map part: Summer or Winter, nothing else (owner message 313: "a simple summer or winter setting").
  `setup.opt.sea`: 0 or 1, default summer. For a while there were months (messages 255 to 259); a setup or a night saved then still
  opens: `opt.mo` 12, 1 or 2 (or 0 with one of these in `opt.md`) is winter, everything else summer (`seaOf()`). Nothing asks the date.
- The public game, the menu's picture and a player who never touches it always have summer.
- The weather choices belong to the season. Summer: what there is today (clear, rain, storm, fog, changing). Winter: clear and
  cold, snow, blizzard, sleet or cold rain, freezing fog, changing. Switching the season swaps the list; a choice the other
  season lacks falls back to Changing. Shown to everyone in the lobby and in the open games list, saved with the game's setup.
- One place in the code says what season it is (a `season()` everything asks), set from the setup before the world is made. The
  same for every player and for whoever joins late; nothing random per page.

## Winter, everything together (one wrong green thing spoils it)
- **Trees**: leafy trees, birches and thickets stand bare, dead-looking, twigs against the sky, snow along the branches. Pines and
  firs: the owner says "all the trees have to look dead": most of them bare or brown and thinned out, dead lower
  branches, snow on what is left; no fresh green anywhere. Far trees, the horizon, billboards and shadows match the near ones.
- **Ground**: snow lies by place: deep in the open, thin under thick trees, none under roofs, along walls and inside; drifts
  against walls, logs, rocks, fences and the lee of trees by the wind; trails trodden and dirty; bare rock on steep faces; frozen mud
  and brown dead grass sticking through, ferns, flowers and moss gone or brown under it. Snow on roofs, rails, bridges, wrecks,
  signs, fire rings, stumps. Icicles on eaves. Real colour: blue in moonlight, warm by fire, never flat white, never
  glowing; snow light makes a winter night a little brighter, and it still follows darkness.md.
- **Water**: ice on still water and along the banks (the thin ice in 88d, switched on with ICE.on), rapids open and dark, thick
  ice on ponds that bears a person and not the creature, waterfalls with ice at the sides. Cold water is dangerous (e.cold).
- **Snow in the air**: flakes with the wind and depth, thick in a blizzard, seen in the light of torch and moon; settles on
  shoulders and hats and melts by a fire; none under a roof. Cheap (vertex ids, as the rain).
- **Life**: breath in the cold air for people and animals, colder skin tones, no crickets, frogs or fireflies; winter animals only
  (owls, foxes, deer, wolves far off); a muffled quiet, snow crunching under feet, wind, ice cracking. Clothes: warm ones matter.
- No leaves blow in winter; the menu, the lobby, the opening, the morning at the end, the maps and the end-of-night map show
  the season that is played.

## Footprints
- Everyone and everything leaves tracks in snow: people (boots, shoes, barefoot by what they wear), the creature (its own big feet,
  handprints when on all fours), animals; dragged bodies, falls, crawling, blood on snow, dropped things. Deeper in deep
  snow, filled in slowly by falling snow. Seen by hunters and creature alike: following tracks is part of the game, and so is
  walking on the trail, on rocks or in the stream to leave none.
- The same tracks for all players (made from the movement everyone already gets), a fixed budget (oldest far ones go first), a
  dent with light and shade in the ground shader or decals, never a floating dark patch. Mud after rain in summer may use the same.

## How it plays
- Deep snow is slower and louder to run in, trails are quick; falling snow hides you and your sound; snow and cold hide some
  heat, a warm body stands out more against a cold wood. Being cold tires you slowly; fires and cabins warm. Fair for both
  sides: measured with AI nights in both seasons (win rates within the noise of today's). AI people and creatures
  understand it: they follow tracks, keep warm, and do not trust thin ice.

## Speed
- Summer costs nothing extra. Winter within 10 % of a summer night a frame on low quality; no work in one frame over 8 ms; the
  download grows by little (the same meshes, changed as they are built and in the shader; no second set of textures if it can be computed).

## Proof
- LOOK: the same twenty places in both seasons (forest, field, trail, camp, cabin in and out, barn, river, rapids, pond, bridge, log,
  cliff, rim, wreck, near and far, torch, moonlight, fog, blizzard) at 1280x720 and 844x390, low and high. A list of every
  mesh and texture with green in it, each checked in winter. A critic who hunts for one leftover green thing.
- Tests: seasons and weather lists; same world and tracks on two pages and for a late joiner; ice only in winter
  (test-crossings green and ice); budgets of tracks; shaders; all older tests in summer unchanged.

## How it is built
- `19-season` the switch: `season()`, `SEA.n`, `seaSet()` at the start of every world. Everything asks it; in summer every winter
  piece leaves at its first line, and the summer shaders do not contain winter's lines (`#ifdef WINTER`).
- `30b-winter` builds the winter meshes and shaders, a few milliseconds a frame once somebody picks Winter in the setup (at once if the
  night starts first), and swaps them in (`seaUse`). `20c-snow` how deep the snow lies (from the world and seed), `20d` its shader, `20e` ice.
- `34e-winter-life` breath, colder skin, snow on shoulders, the falling snow, hollows under who lies in it. `88e` pond ice and sounds.
- `20f-tracks` footprints: a ring of 12000 marks, drawn into a 3 cm picture round the camera and a coarse one for afar; the ground reads
  them as dents. Falling snow fills them, by the weather table. Late joiners get the newest 2500.
- `88f-winter-play` slower and louder in deep snow, AI that warms itself, follows tracks and stays off pond ice.
- `55e-cold` the cold, one system for every mode: `e.cold`, 0 to 1.25. Only in winter; harder in Survive the night and in Last man standing
  without a monster. Standing still in a shirt it takes about ten minutes to be chilled through, then four more to die of it; walking, a
  burning torch, warm clothes, a roof and above all a fire hold it off. Nothing says so in words: breath, shivering (others see it),
  a paler view, frost growing in from the edges (a shader, FROST_GLSL in 20d), dull sound, less breath, slower legs. Who dies of it sinks
  down: no blood, no wound, no cry; frost lies on the body.
  How warm a person stays is `39w-warmth` (owner message 270): clothes, body and points in Warmth make one number, `ins`, and `coldRate()` turns it
  into the speed of the cold in the woods and into the minutes on the character screen. An average person in a shirt has 10 minutes,
  thin and barefoot 5, in a warm coat, hat, scarf and gloves 34; heavy, warmly dressed and with five points it never gets to them. Warmth starts at 0 points and not
  at 2, so nobody has points to take out of it in summer, and characters from before it are unchanged. `scripts/test-warmth.mjs`.
  One rule for hosts, guests and AI people (owner message 286, `coldNext()`): inside (`shelterOf()` 2: a building, the silo, a tent, a car) the cold stops for everybody and stays
  where it is; half out of the wind (1: a house torn open, under a car, behind a wall) it goes at .3; by any fire you get better, whatever the weather, by its size and how near.
  Work warms (owner message 292, `workStep()`): real jumps are counted by take-off and landing, on the host and on a guest's own page; jumping on the spot brings the cold down to .5 and no
  further, slower than any fire, and in a blizzard, wet or badly dressed it about holds it.
  Wet clothes (icy water, sleet) cool faster, inside too until they are dry, but nobody dies inside. Only Last man standing without a monster still wins in the end.
  A burning torch is a small fire (owner message 280, `flameAt()`): 3.2 times what an average person loses, all of it for whoever holds it, .4 of it for
  somebody right beside them, .8 by one that lies or stands burning. Half cold to warm: 3 minutes, against 10 seconds at a camp fire. AI people light, take and keep one.
  What warms is known in one place, `warmAt()`, from the lists in `WARMS`: a new kind of fire is `WARMS.push(() => [[x, y, z], ...])`.
- **Making winter** (`WIN.jobs`, `winTick` in 30b): about a hundred jobs, the longer ones as generators that stop at every `yield`, so no
  step holds up a frame. `WIN.q` lets 22b and 22c hand over how a bridge or log is made instead of making it. The car is not carved again.
- **Frame time: not known yet.** Every older figure (5 to 12 %, 20 %) was wrong: `scripts/perf-seasons.mjs` had its camera inside a person's back,
  who filled the screen. It now stands the player four metres ahead, fails when a body is within 2.5 m of the camera, and keeps its pictures (PICS=folder).
- Ten AI nights in each season: 67 % of people lost in both, the first after 137 s in summer and 118 s in winter.

## Where the counting stands (25 December)

`scripts/count-seasons.mjs`, low quality, everything shaded counted (hidden pixels too), before the paper map was merged. Texture reads per pixel, summer / winter: forest 30.1 / 24.7, field 22.1 / 16.0, camp 21.6 / 16.5. Triangles in thousands: forest 281 / 295 (+5 %), field 132 / 125, camp 252 / 207. Shadow maps are not in these figures. High quality has not been counted.

Known: about every third frame gives GL error 1282 in `drawHair` (17-hair.js, the shadow pass), in both seasons and in the live game too. Cause not found.

