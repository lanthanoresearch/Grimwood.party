# Stream: monsters (a second monster, senses, roar, the monster's map, the end-of-night map)

Owner message 88 (verbatim in docs/OWNER_REQUESTS.md).

## What is built (owner messages 88, 113, 114, 168, 177, 178, 337, 342, 345)
The Skinwalker has its own notes: skinwalker.md. The flying one (four-monsters.md) is not built and nowhere shown. This page is about the first two.

| | The Beast | The Pale One |
|---|---|---|
| Body | heavy, black hair, four gorilla limbs | white, starved, upright and stooped, arms to its shins, bare claws, ears that turn |
| Moves | gallops | stalks upright, runs and creeps low on all fours with the elbows out, twitches its head to a sound |
| Speed, leap, climbing | 1 | sight off: run and walk 1.035, leap and climb 1; sight on: run and walk 1.14, leap and climb 1.15 |
| Locks on to somebody from | 5.2 m | the same; sight on 6.8 m (1.3), and only to somebody who stirs |
| Plain sight (`see`, people 1) | 1.25 | .625: half as far, dimmer and blurred (message 363) |
| Life, blows, stagger | 1 | life .8, blows .85, staggers 1.35 times as far |
| Special sight | heat; red eyes | sound; white eyes; its player clicks to see (an AI one every 3 to 6 s) and people hear that |
| R, touch button, right stick press | roars | clicks at will (a night without special sight: shrieks) |
| Hearing | noiseOf | 1.5 times as far, places it over 3 times as well |
| Heat decoy | fooled with its sight on | never fooled |
All numbers: `MTYPES` in 39b-monsters.js. Everything else (blows, grabs, kills, doors, fire, sleep, no dodging of bullets, no word that
somebody died) is shared code, so a rule changed for one is changed for both.

**Asleep** (owner message 433; 42e-mon-sleep.js, 88v-sleep-view.js). While a night keeps a monster asleep (`sleepsNow`) it lies curled up on
its side, each kind in its own way (`MSLEEP`), breathes, and does not turn with its player's view. From behind, the view goes round it; in
first person it looks out from where the head lies, a little way to each side, under heavy lids (`#lids`). It gets up in about 1.7 s
(`sleepUp`), and being struck wakes it. Test: scripts/test-monster-sleep.mjs.

**The kind** is `m.mtype` (1 = the Pale One; missing = the Beast, so older pages and saved nights still work). `m.kind` is the ground
under a body, never this. `rigFor(e)` makes the right bones. It travels in the setup's `ents`, the full state, the kept night and the results.

**On and off.** `MTYPES.on` holds what is different while its sight is on; `monMul(m, 'run')` mixes the two by `m.eye`, so nothing
jumps. Everybody asks there: the host's step, the player's own page (72-netsync), the AI, the climb. `snapMul(m, h)` is how much further it
locks on (strike, grab, leaping grab, homing). How far its claws reach is the same for both kinds.

**Its sight** (87c-echo.js, drawn in the composite pass). The whole view is white, like fog or blank paper. Noise makes waves that draw
what they wash over in dark ink, near things darker than far, and it sinks slowly back into the white (87b-echo-ink.js, below). Nothing is inked before the view is all white (`ECHO.i`), so switching it on
never shows who stands still; walls close by stay pale, so a small room is white too. Whoever makes a noise, or was just met by a click,
is drawn in the same pencil as the wood round them, as light or dark as anything else at that distance (440, 442: no red, nothing darker; the sound shows them, it does not mark them). A noise off the screen darkens that edge. Light counts for nothing: it looks the same on every
night and at every Brightness. The white comes up over .8 s and goes in .5 s, is never the screen's own white (`ECHO_W` .87, with Less
motion .70), and what is drawn dries slowly: nothing flashes.
**Who keeps still is not there** (message 342). `stirOf(e)` (53e-stir.js) says how loud a body is, 0 to 1:
walking, climbing, reloading, using something (a person who only turns round or aims is quiet, 440), a cough or a cry, hard breathing after a run. The picture, its AI, the lock-on and
the aiming dot all ask there. It goes up at once and down in about 1.5 s. At 0 there is nothing at all: with the white up, no body, held
thing, loose thing, shadow or blood is drawn with the world (`echoHides`), and whoever stirs is drawn apart and laid on top
(`echoBodies`). So there is never a gap where somebody stands. The dead who lie still are not there either, until a click meets them: so a shape on the ground says nothing about who is alive. Nobody sees hearts any more.
Whoever stands still when it comes close, even turning to look, does not scream with fright (46d-screams), as they do before the Beast; its roar can still get a
scream out of them. The aiming dot goes through them as if they were not there. Its own noise costs it nothing (message 168). `ECHO_SND` says how far each sound's wave runs; a sound nobody put there goes by its loudness in `SND`, so none is missing. Add a line to say it better
and, if an AI Pale One should hear it, one in `PALE_LOUD` (53b-pale-sense.js).
Bodies are drawn through whatever is nearer the camera than its own back (`uThru`): leaves it cannot see hide nobody.
Its shader is a composite of its own (`echoProg`, the define ECHO): people who are not the Pale One do not pay for it.
What lies over the picture turns dark by `html.white` (main.css); what has a plate of its own gets a darker plate.

**Plain sight** (message 345: "about what the humans see, but a bit better"). `see` in `MTYPES` is one number for both: the AI's
`senseSee` multiplies by it, and `WX.eyes` (31-weather wxApply) opens the picture by it: the dark closes in further off, haze is thinner, dim things near
it come up; most on the blackest nights and in rain, because it has no light to carry; lit things and the haze itself do not get brighter. It has nothing to do with the Brightness setting. As a special
sight comes on, `WX.eyes` goes back to 1, so heat looks as it did.

**Poor eyes** (message 363: "about half the good eyesight it has now, so that you're actually incentivized to use its ability"). `see` below
the Beast's opens the picture as for the Beast and then takes away that share again (`WX.poor`, .5): the dark, the haze, the ground fog and
lit things all close in at half the way, the picture is about a quarter darker, and what is past a few metres is blurred (95-dof `dofPass`; never its own body
or what is in front). All of it is distance, not brightness, so the Brightness setting does not undo it. The ground and trunks within a few steps
stay: it finds its way. `senseSee` halves the AI's reach by the same number.
Measured (`shots-see.mjs all=1`: how far off somebody standing in the open is told apart; before, it was the Beast's): a usual night 17 m to 8, full moon
60 to about 28, fog 22 to about 10, storm 36 and more to 8, with Brightness at 1.8 36 to 17. The AI: clear 45 m to 24, a usual night 11 to 5.5, fog and
storm 9 to 4.5. On a bare slope, where nobody stands out against anything: fog 8 to 4, storm 8 to 6, a usual night 8 to 8 but fainter.

**All noise shows its place** (message 378). The ink lies in a map of the ground, 160 by 160 cells of 1.25 m round it (`EINK`, 87b), which the shader reads
once a dot; so any number of noises costs the same, and nothing goes out when a wave ends or is dropped. `inkLay`: what a wave's front passes. `inkHold`: the ground round
whoever moves (`echoAuras`: itself 6 m creeping to 14 m running, people and animals 3 to 11 m, by `stirOf`; no pulse foot by foot). `inkBase`: what stands
still and goes on sounding (`echoStill`: fires, water, lit flares, rain). It adds up and dries evenly in seconds, the louder the later. Each cell also knows how high its ink reaches and where the ground lies: a noise at the foot of a cliff inks nothing on top of it. Sounds come in by the fx hook (`echoEv`)
and, for what each page plays by itself (animals, branches, thunder, gusts, belt gun), by a hook on `sfx` (`echoEar`). Voices of people talking: `rig.vo`.
A figure fades over two or three seconds once it rests (`echoFig`); the lock-on and the AI go by `stirOf` as before. A held torch is too quiet to count.
Pictures over time: `node scripts/shots-echoes.mjs`. Its cost with a crowd: `node scripts/qa-echo-frames.mjs`.

**Clicks at will** (messages 363, 378; 53b `CLICK`, `paleClicks`). The button the Beast roars with, as fast as it is pressed: one every .27 s at most, and the host says when.
Each quick one after another reaches further (38 m to 68 m), inks darker and stays longer. How many came before it is in its loudness (2, less .12 each), so it
needs nothing new on the network; `clickHard(e)` (over 1.2) knows one. The first sounds as `pclack` with echoes off the rocks, the next as `pclacks`: softer, higher or lower.
The button never dims. With the sight off the white comes up for the clicks (`ECHO.pk`), the ink sinks first, then the white goes. No speed and no longer
reach meanwhile: switching it on pays. It costs: people hear every one far off, and AI people within 44 m know roughly where it is
(`m.clkT`, 50-ai). Since message 440 each one shows whoever its wave meets in plain
view, still, quiet or dead, for about a second (`pinged`, 53e), so people hide behind something. It frightens no scream out of anybody. The touch button is there for the
Pale One without turning it on in Settings. Its AI (`paleCalls`) clicks two or three times when it has just lost somebody and now and then on a search; with its sight off a click shows
it for two seconds what its sight would. Its shriek stays: after a kill, as it wakes, as it gets up after being knocked down, and in its AI's feints.
`callOf(m)`, `callWord()` (55c) are the name, picture and words of the button everywhere.

**Its body** is made in the page (19s) in slices of about 12 ms, first coarse, then fine (`MS.pale` 1, 2), from the lobby on if it may
come, else at the sunset. `paleTurn` (11e) turns its head and ears to what it hears. A monster's creeping travels as `c`.
**Its AI** (53b, 50-ai) lives by the same: with its sight on it knows only who stirs, a runner within
24 m, a creeper within a few, never through a house wall. Whoever goes still and quiet is lost to it: it goes to where it last had them and
finds them there only by touch or by opening its plain eyes.
**Its voice** (69p-pale-voice.js; recordings since message 378: audio.md): the game asks for the usual names; `paleSnd` turns them into its own when the monster is a Pale One.

**Choosing it**: Setup, Monsters: a card for each monster, who plays it and which kind (monster-picker.md). The older setting `SET.mk` (b, p, s, r any,
o all different) is still written and read. A page from before this sends no `mk` when it joins: whoever plays on one is always cast as the
Beast, and sees another kind of somebody else as a Beast; Random keeps to the kinds that everybody's page knows. The public game: `PUB_MK` in 94b-modes-ui.js, one word
('r': any of them, drawn for each game).
**Where it is said**: the sunset, pause and results name the kinds only when another than the Beast is about; a Beast alone stays "the monster".

Tests: `node scripts/test-pale.mjs` (Node), `node scripts/test-pale-net.mjs` (Node: four pages, late join, host change, an older page), `node scripts/test-pale-setup.mjs` (browser). Every monster test runs with it too: `MK=p node scripts/test-monster-....mjs`.
Pictures: `node scripts/shots-white.mjs` (its sight, every situation), `node scripts/shots-see.mjs` (plain eyes of a person, the Beast and the
Pale One side by side, and how far each makes somebody out), `node scripts/shots-pale.mjs only=own|out`. Its blows: `MK=p node scripts/shots-monster-combat.mjs gl=1 pow=0`. Frame time of both kinds: `node scripts/qa-pale-frames.mjs`.

## The owner's words it came from
### Monster choice
- The current monster (heavy, strong) with the option of heat vision (game setup toggle; on by default, gear.md).
- A second monster: white, skinny, way faster, sees very poorly; it mostly "sees" with noise: far better directional
  hearing, and its sight shows vibrations and sound (footsteps, gunshots, voices, things dropped, doors, water
  splashes ripple out as visible sound waves in its view). Quiet, slow, still hunters are nearly invisible to it.
  Its own look, animation set, sounds and AI built to the same top-tier bar as the first.
- Two monsters in a night can be any mix.

## Roar
- For both monsters, a roar slightly shrinks the circles around everybody on the monster's map for a while.

## The monster's map
- Smaller map view. People far off the map show as an arrow at the edge pointing to their general location, with a
  bigger circle for the general area, so the monster is not hunting the whole map but gets a fair hint.

## End of the night
- The results show the whole map that was played, with terrain and details, X marks where people died, where everyone
  started, where the monster started, and where key things were (and paths if useful).
