# Stream: monsters (a second monster, senses, roar, the monster's map, the end-of-night map)

Owner message 88 (verbatim in docs/OWNER_REQUESTS.md).

## What is built (owner messages 88, 113, 114, 168, 177, 178, 337, 345)
The Skinwalker has its own notes: skinwalker.md. The flying one (four-monsters.md) is not built and nowhere shown. This page is about the first two.

| | The Beast | The Pale One |
|---|---|---|
| Body | heavy, black hair, four gorilla limbs | white, starved, upright and stooped, arms to its shins, bare claws, ears that turn |
| Moves | gallops | stalks upright, runs and creeps low on all fours with the elbows out, twitches its head to a sound |
| Speed, leap, climbing | 1 | run 1.1, walk 1.2, leap 1.15, climb 1.3 |
| Life, blows, stagger | 1 | life .8, blows .85, staggers 1.35 times as far |
| Special sight | heat; red eyes | sound; white eyes; it clicks every 3 to 6 s and people hear that |
| Hearing | noiseOf | 1.5 times as far, places it over 3 times as well |
| Heat decoy | fooled with its sight on | never fooled |
All numbers: `MTYPES` in 39b-monsters.js. Everything else (blows, grabs, kills, doors, fire, sleep, no dodging of bullets, no word that
somebody died) is shared code, so a rule changed for one is changed for both.

**The kind** is `m.mtype` (1 = the Pale One; missing = the Beast, so older pages and saved nights still work). `m.kind` is the ground
under a body, never this. `rigFor(e)` makes the right bones. It travels in the setup's `ents`, the full state, the kept night and the results.

**Its sight** (87c-echo.js, drawn in the composite pass): noise makes waves that light what they wash over; hearts within 26 m glow; a
noise off the screen glows at that edge; light counts for next to nothing. With it off it has the same night sight as the Beast. Its
own noise costs it nothing (message 168: no more tearing of the picture). `ECHO_SND` says how far each sound's wave runs: a new
sound people make needs one line there and, if an AI Pale One should hear it, one in `PALE_LOUD` (53b-pale-sense.js).
A heart that stops slows and fades over 35 s (`lifeFade`): it never goes out at once, that would say that somebody died (message 303).
Its shader is a composite of its own (`echoProg`, the define ECHO): people who are not the Pale One do not pay for it.
**Its body** is made in the page (19s) in slices of about 12 ms, first coarse, then fine (`MS.pale` 1, 2), from the lobby on if it may
come, else at the sunset. `paleTurn` (11e) turns its head and ears to what it hears. A monster's creeping travels as `c`.
**Its AI** (53b, 50-ai) lives by the same: with its sight on it knows movement within 22 m and hearts within 15 m, never through a
house wall, and nothing else by eye. Still and quiet people are safe from it a few metres off.
**Its voice** (69p-pale-voice.js): the game asks for the usual names; `paleSnd` turns them into its own when the monster is a Pale One.

**Choosing it**: Setup, Monsters, "Which monster": The Beast, The Pale One, The Skinwalker, Random, One of each (two monsters or more). `SET.mk` b, p, s, r, o;
default b. Drawn when the night starts (`castKinds`). A page from before this sends no `mk: 1` when it joins: whoever plays on one is
always cast as the Beast, and sees a Pale One of somebody else as a Beast. The public game: `PUB_MK` in 94b-modes-ui.js, one word
('r': any of them, drawn for each game).
**Where it is said**: the sunset, pause and results name the kinds only when another than the Beast is about; a Beast alone stays "the monster".

Tests: `node scripts/test-pale.mjs` (Node), `node scripts/test-pale-net.mjs` (Node: four pages, late join, host change, an older page), `node scripts/test-pale-setup.mjs` (browser). Every monster test runs with it too: `MK=p node scripts/test-monster-....mjs`.
Pictures: `node scripts/shots-pale.mjs only=own|out`. Its blows: `MK=p node scripts/shots-monster-combat.mjs gl=1 pow=0`. Frame time of both kinds: `node scripts/qa-pale-frames.mjs`.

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
