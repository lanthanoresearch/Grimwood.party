# The Shrike

The fourth monster (39b-monsters.js, kind 3, key `f`, `isShrike(m)`). four-monsters.md decides (and owner messages 345, 365, 366); three-monsters.md part 3 has the feel of its flight and
its body, without its outline sight, tiring wings and heartbeats: those are dropped. Its body will have its own paper, shrike-body.md.

**Now**: the bare kind. It walks, fights and sounds like the others in the Pale One's body; its button does nothing. `soon: 1` in its row of MTYPES keeps it out of the cards, Random and
the public game. A setup that says its letter has it: `SET.mk='f'` (tests: `pre: "SET.mk='f'"`, the other monster tests: `MK=f`).

## What it is doing: `wingOf(m)` (53g-shrike-fly.js)
The rules write it with `shrikeSet(m, {...})`; the body, the voice and the view only read it. It is there on every page, for every Shrike, also in portraits (all 0).

| name | what | over the network |
|---|---|---|
| `air` | 1 while its wings carry it: taking off, hovering, going anywhere, falling on somebody. 0 on foot and in a plain leap | bit 1 |
| `k` | the take-off and landing clock: 0 folded, 1 wide open. Goes to `air` in `fly.off` / `fly.land` seconds, turns round at any moment | no: every page runs it; who comes in late gets `air` |
| `dive` | 1 while it falls on somebody (`air` is 1 too) | bit 2 |
| `from`, `at` | how high over the ground the fall began (m); whom it is meant for (id or null) | with bit 2 only |
| `stun` | 1 while it lies helpless after a miss. `left`: how much longer, only the host's | bit 4 |
| `hit` | 1 from being struck out of the air until it is on the ground (then `state` 'down' as for every kind) | bit 8 |
| `perch` | 0, or what it sits on: 1 a tree top, 2 a roof, 3 a post. It sits where `m.pos` is; `air` is 0 | bits 16, 32 |
| `t` | seconds since any of these changed: the clock for the fall, the stun, being struck, perching, the landing | no, runs by itself |
| `b`, `n`, `hard` | the wing beat: `b` 0..1 through one beat (down from 0, lowest at .5), `n` how many so far (a sound, a push on the body each time it goes up), `hard` 0..1 (0 glides or is folded) | no, every page makes it from the speed |

What every kind has already is used as it is: speed and climb `m.vel` (climb is `vel[1]`), look `m.look` and `m.pitch`, turned `m.yaw`, on the ground `m.ground` (0 in the air), whom it carries `m.vic` while
`m.state` is 'hold' (in the air when `air` is 1 as well), blows `m.anim`, knocked down 'down'. **Snatching somebody up** is therefore 'hold' with `air`; no field of its own.
On the wire: `wg` in its snapshot (packEnt), nothing on foot, one number in the air, `[number, from, at]` in a fall: 2 to 12 characters, only when it changes. A new field goes into this table first.
Only one of `dive`, `stun`, `hit`, `perch` at a time. Everything is 0 when it dies, swims or climbs.

Its numbers: `MTYPES[3]`, and `fly` in it (metres, seconds): run 10.7, walk 5.5, up 5.5, down 7, drift .5, off .7, land .5, high 45, dive 30, crush [3, 14], miss 1.6. Only run is the owner's; the rest is a start.

**Blows**: `MFIGHT` (46e) has a column for it in 46f. Times and numbers there are the rules' (start: `claw` from .24, len .7, chain .42; the third in a row is the peck). The body says which movement shows
a blow: it adds its movements to `FMOV` in its own file and then sets `MFIGHT.claw[3].mv` and so on, so nobody asks for a movement that is not there. `m.anim.n` keeps the names there are (claw, grab, lift, slam, stomp, ...):
the hand (or beak) must be there at `from`. The fall is no blow with an `anim`: it is `dive`.

## Which half owns which file
Nobody opens the other's files. Something needed there: say it in the report.

| the rules (flight, blows, AI, controls, setup) | the body (look, movement, sound, pictures) |
|---|---|
| 39b-monsters (its row), 39ba | 11-rig, 11h-shrike-move (`ShrikeRig`; joints, poses) |
| 40-sim, 46-monster-play, 46c, 46e | 12-human, 19t-shrike-sculpt and 19u-shrike-shader (new), 19v-shrike-draw (`shrikeBuild`, `shrikeReady`, `drawShrike`) |
| 46f-shrike-blows (times, numbers) | 46g-shrike-moves (new: FMOV and `mv`) |
| 53g-shrike-fly (state, step, net, prediction), 53h-shrike-ai (new) | 41-ragdoll, 42-body (how it lies, falls, dies) |
| 50-ai, 50b to 50d, 53-sense, 53d-noise, 88-crossings, 88f to 88p | 69r-shrike-voice (new), 60 to 69, 88-hear-cue |
| 70-net, 72-netsync, 92b, 92c, 94*, 96* | 20f-tracks, 31c (breath), 35-heat (as it is drawn) |
| 88t-shrike-view (camera, words, `IC.wings`), 47*, 81-binds, 86*, 90b-how | 85 (only the glow of its eyes), 94g (`artShrike`), 95a-portrait |
| scripts/test-shrike, qa-shrike-ai, shots-shrike-play | scripts/test-shrike-body, shots-shrike |
| docs/work/shrike.md | docs/work/shrike-body.md |

Camera, input and touch are changed by wrapping them in 88t, not in 85. `release-gate.sh`: test-shrike is in; test-shrike-body is added by whoever joins the two halves.

## Every place that knows the kinds
**Done with the bare kind** (look there first when something of it seems missing)
- 39b `MTYPES`, `mtPool` (who may be drawn), `rigFor`, `isShrike`; the net's `mk` (`MKN`, how many kinds a page knows) follows from the table. 39ba `mcDraw`. 94l `mcAskKind` (the cards).
- 55c `POWERS.fly`, `MON_PWR`, `powersIn`, `powerEyes` (a power that is a sight and starts on: not this one; asked by 90-menu-ui startMatch and 94f roleGive).
- 90b `KIND_SAY` (how to play, first lesson), `howGoal` (what the hunted are told). 94g `MON_ART`. 88t `IC.wings`. 50d `MULL_KIND`.
- 12-human drawChars, 85 (eyes glow white), 90-menu-ui startMatch and 94-play-flow lobbyUI (make its body in time), 94-play-flow advSum (shots to kill), 95a `portKey`. 46f.
- By number alone, nothing to do: 40-sim mkMonster, 55-modes (`mresp`), 86-hud `TLAY.kd`, 92c (`mt`), 94-play-flow castNight, 94f `roleKnows`, 95c, 96g. The server knows no kinds. 96a/b, 79: none by kind.

**Still to do: the rules**
- 53g monsterStep: the button; flight in place of moveBody and the leap; landing on ground, roof, post; no flight under a roof (`roofOf` 88p, `lowRoof` 22f, `structAt`), crowns stop it (`treesNear`, `trunkOf` 45, `canopyAt` 31), the rim (88/31e), wires and silos (`surf`, `sweep`, `propHit`).
- 72 `nsMonMove`, `nsCanPredict`: its own page flies it by the same function as the host (as 53e does it); `nsHist` for blows from the air.
- 40-sim: a hard blow in the air (`hurtMon`) strikes it down; `landed` (no harm from its own landing); `monTreeCatch`, `monPounce`, `trample`, `monBumble`, `footsteps`, `waterStep`, `monWallBody`: not in the air.
- 46c: `monGrab` from the air, `monHoldStep` and `holdPoint` in the air (as slow as carrying is), dropping (how high: `landShock`, 42), `struggle` 40-sim frees them; `MON_DIE` words for the fall, the drop and the peck, and 96b counts them; without its power only the jump down on people.
- 50-ai monAI (leaps, ladders, `leapDo` 88p, `leapPlan`, `monMinds` 88 cross water and bridges: it flies over), 50b/50c/50d (over the dead: land first), 53-sense eye height, `noiseOf` 40-sim and 53d (wings: heard, also by the map's circles), AI people (hear it, trees or a roof, shoot), 46d-screams, 34-wildlife (birds go up), 31b hush.
- 88g/i/k/m/f, 48, 20f, 31c: what a monster breaks, splashes or treads on going past: only on the ground (`!wingOf(m).air`; tracks and breath are the body's). 88f-tent, 40b `meleePick`/aim and 54c, 40b-belt-gun, 87-aim-dot, 40e: hit where its body is, 3 m of standing column is wrong in the air.
- 55-modes: monster asleep (`monAsleep`), respawn; 94c leave and 94f taking over: comes down first; 92c kept nights and 70 applyFull: dead or alive in the air; 92b/92e night map: its way through the air; 52u/spectate 92d.
- 86c: on touch a down button while in the air (monsters have no Crouch button), Jump is up; 81-binds words of Ability ("The Shrike flies.") and `HOWM` (Jump, Crouch, Attack in the air); the button's name when it would land.
- Controller and first person (88t); no change of view: `m.pow` and `m.eye` stay 0.

**Still to do: the body**
- 11-rig: `SK` and `PO` mark what the Skinwalker and the Pale One do another way; `this.pale ? this.fight` must let it in. 46e `FEYE`. 45-climb `this.pale`. 39b `rigFor` needs no change.
- 12-human, after a change of quality: its meshes made again (beside `paleP` and `skinP`). 19s `sculptMs`. 41 how it comes to rest, wings folded or spread. 95a how it is framed. 87c echo and 35-heat draw it with the heat program: both must take its wings.
- 69r by `wingOf(m).n` on every page; `SND`, `AU_SX`, `AU_RANK`, a `SHRIKE_VOICE` as 69q; 67 its own breath; 88-hear-cue `EAR_OF` for who asked to see sounds; 55c `callOf` its call.

**When it is good**: take `soon: 1` out of 39b; words in 81-binds; NEWS; test-pale-setup (its lists of names and `EACH`), test-pub-role, test-skin and test-pale (random: a quarter each) then know four. Until
then nothing of it shows to players. A page with the bare kind already says that it knows it (`mk` 3), so do not put this in a release long before the rest: an open page would play the stand-in.

## Tests
`node scripts/test-shrike.mjs [part=cast,state]` (Node), `node scripts/test-mon-cast.mjs` (the draw, also with nothing held back). Every monster test: `MK=f node scripts/test-monster-....mjs`.
