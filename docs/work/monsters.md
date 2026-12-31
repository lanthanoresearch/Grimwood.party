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
| Plain sight (`see`, people 1) | 1.25 | 1.25 |
| Life, blows, stagger | 1 | life .8, blows .85, staggers 1.35 times as far |
| Special sight | heat; red eyes | sound; white eyes; it clicks every 3 to 6 s and people hear that |
| Hearing | noiseOf | 1.5 times as far, places it over 3 times as well |
| Heat decoy | fooled with its sight on | never fooled |
All numbers: `MTYPES` in 39b-monsters.js. Everything else (blows, grabs, kills, doors, fire, sleep, no dodging of bullets, no word that
somebody died) is shared code, so a rule changed for one is changed for both.

**The kind** is `m.mtype` (1 = the Pale One; missing = the Beast, so older pages and saved nights still work). `m.kind` is the ground
under a body, never this. `rigFor(e)` makes the right bones. It travels in the setup's `ents`, the full state, the kept night and the results.

**On and off.** `MTYPES.on` holds what is different while its sight is on; `monMul(m, 'run')` mixes the two by `m.eye`, so nothing
jumps. Everybody asks there: the host's step, the player's own page (72-netsync), the AI, the climb. `snapMul(m, h)` is how much further it
locks on (strike, grab, leaping grab, homing). How far its claws reach is the same for both kinds.

**Its sight** (87c-echo.js, drawn in the composite pass). The whole view is white, like fog or blank paper. Noise makes waves that draw
what they wash over in dark ink, near things darker than far, and it sinks back into the white. Nothing is inked before the view is all white (`ECHO.i`), so switching it on
never shows who stands still; walls close by stay pale, so a small room is white too. Whoever moves or makes a noise is a dark
ember-red figure, the only colour there is. A noise off the screen darkens that edge. Light counts for nothing: it looks the same on every
night and at every Brightness. The white comes up over .8 s and goes in .5 s, is never the screen's own white (`ECHO_W` .87, with Less
motion .70), and one body inks the ground at most every .7 s: nothing flashes.
**Who keeps still is not there** (message 342). `stirOf(e)` (53e-stir.js) says how much a body moves and makes itself heard, 0 to 1:
walking, turning, aiming, reloading, using something, a cough or a cry, hard breathing after a run. The picture, its AI, the lock-on and
the aiming dot all ask there. It goes up at once and down in about 1.5 s. At 0 there is nothing at all: with the white up, no body, held
thing, loose thing, shadow or blood is drawn with the world (`echoHides`), and whoever stirs is drawn apart and laid on top
(`echoBodies`). So there is never a gap where somebody stands. The dead who lie still are not there either. Nobody sees hearts any more.
Whoever stands still when it comes close, even turning to look, does not scream with fright (46d-screams), as they do before the Beast; its roar can still get a
scream out of them. The aiming dot goes through them as if they were not there. Its own noise costs it nothing (message 168). `ECHO_SND` says how far each sound's wave runs: a new sound people make needs one line there
and, if an AI Pale One should hear it, one in `PALE_LOUD` (53b-pale-sense.js).
Bodies are drawn through whatever is nearer the camera than its own back (`uThru`): leaves it cannot see hide nobody.
Its shader is a composite of its own (`echoProg`, the define ECHO): people who are not the Pale One do not pay for it.
What lies over the picture turns dark by `html.white` (main.css); what has a plate of its own gets a darker plate.

**Plain sight** (message 345: "about what the humans see, but a bit better"). `see` in `MTYPES` is one number for both: the AI's
`senseSee` multiplies by it, and `WX.eyes` (31-weather wxApply) opens the picture by it: the dark closes in further off, haze is thinner, dim things near
it come up; most on the blackest nights and in rain, because it has no light to carry; lit things and the haze itself do not get brighter. It has nothing to do with the Brightness setting. As a special
sight comes on, `WX.eyes` goes back to 1, so heat looks as it did.

**Its body** is made in the page (19s) in slices of about 12 ms, first coarse, then fine (`MS.pale` 1, 2), from the lobby on if it may
come, else at the sunset. `paleTurn` (11e) turns its head and ears to what it hears. A monster's creeping travels as `c`.
**Its AI** (53b, 50-ai) lives by the same: with its sight on it knows only who stirs, a runner within
24 m, a creeper within a few, never through a house wall. Whoever goes still and quiet is lost to it: it goes to where it last had them and
finds them there only by touch or by opening its plain eyes.
**Its voice** (69p-pale-voice.js): the game asks for the usual names; `paleSnd` turns them into its own when the monster is a Pale One.

**Choosing it**: Setup, Monsters, "Which monster": The Beast, The Pale One, The Skinwalker, Random, One of each (two monsters or more). `SET.mk` b, p, s, r, o;
default b. Drawn when the night starts (`castKinds`). A page from before this sends no `mk: 1` when it joins: whoever plays on one is
always cast as the Beast, and sees a Pale One of somebody else as a Beast. The public game: `PUB_MK` in 94b-modes-ui.js, one word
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
