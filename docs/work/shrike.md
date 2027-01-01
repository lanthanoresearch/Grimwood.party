# The Shrike

The fourth monster (39b-monsters.js, kind 3, key `f`, `isShrike(m)`). four-monsters.md decides (and owner messages 345, 365, 366); three-monsters.md part 3 has the feel of its flight and
its body, without its outline sight, tiring wings and heartbeats: those are dropped. Its body has its own paper, shrike-body.md.

**Now**: both halves are joined and it is a monster like the others: in the cards, in Random (a quarter each) and in the public game. Its body, movements and voice: shrike-body.md. By name in a test: `SET.mk='f'`.

## How it plays
- **Flight** (53g): its button takes off (a hop up, wings open) and lands. Move goes where you look, always level; Jump up, Crouch down (down onto the ground is landing too). It hovers, stops within half a
  metre, turns on the spot. No tiring, no wait. One function moves it on the host's page and its own (`flyMove`).
- **What stops it**: ground, walls, roofs, silos, wires; under a roof it cannot go or take off (`flyRoofed`, `coverOver`); living crowns are solid (`crownPush`), also big enough to sit on. The world's edge as for
  everybody. Not from water, not with its hands full of something big. Roofs and silos bear it: it sits there, nothing caves in.
- **The fall** (46f): Attack in the air when nobody is within reach of its claws: it falls on who is nearest to the middle of the view and has nothing over them, else to where it looks. 3 m hurts (34), 20 m
  and more is death. The last .6 s it can no longer turn: who runs flat out then gets away, and it lies helpless 1.6 s. Jumping down from a tree or a leap counts the same way: that is all it has without its power.
- **Snatch**: Grab in the air swoops up to 7.5 m and takes somebody off the ground: at most 8 m up, 7 s, slow. Attack, Grab, Drop or Throw lets go; the fall does the rest (`dropped`). They fight free as from any grab.
- **Struck down**: one blow of 50, or enough pain in a short time, and it drops like a stone and lies 1.7 s.
- **Its mind** (53h): circles, sits on tree tops and listens, goes for who stands in the open and alone, from as high as `SKA.high`; waits outside a roof or trees (the harder, the shorter: `SKA.wait`), then somebody else, or on foot; goes off when hurt.
  It looks ahead a second and a bit (`skyWay`) and goes round, over or slower, so it does not lose its wings on a tree (message 400); it falls on nobody through a crown (`skyFall`) and picks the side from which the
  sky over them is open (`skySide`). Nobody seen for `SKA.blind` seconds: it comes down and looks on foot, in the nearest house first. Whole nights: mon-ai.md.
- **People** (53h): hear its wings (22 m gliding, 52 m climbing; 12 m in the fall; nothing when it sits), get under a tree or a roof and wait there, shoot at it, jump aside.
  Up on a tower, a stand or a silo when it comes: down again by the way they came (under a roof up there they stay), no jumping aside and no running for a tree over the edge, and nobody goes up a ladder to get
  away from it. It falls on them and snatches them up there and off the ladder too. In the Hunt nobody with empty guns stands under the tree it sits on; it does not sit there for ever either.
- **A body in its claws**: carried through the air like anybody (`airHold`), let go by any blow. An AI lets go at once.
- **Controls** (88t): on touch Jump turns into an arrow up while it flies and an arrow down stands beside it; on a controller Crouch is down while held. The camera hangs a little farther off and higher. What it
  could do to somebody under it is said at the bottom.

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
| `ld` | 1 while its button is bringing it down (the rules' own; the body can bend its legs for it) | bit 64 |
| `t` | seconds since any of these changed: the clock for the fall, the stun, being struck, perching, the landing | no, runs by itself |
| `b`, `n`, `hard` | the wing beat: `b` 0..1 through one beat (down from 0, lowest at .5), `n` how many so far (a sound, a push on the body each time it goes up), `hard` 0..1 (0 glides or is folded) | no, every page makes it from the speed |

What every kind has already is used as it is: speed and climb `m.vel` (climb is `vel[1]`), look `m.look` and `m.pitch`, turned `m.yaw`, on the ground `m.ground` (0 in the air), whom it carries `m.vic` while
`m.state` is 'hold' (in the air when `air` is 1 as well), blows `m.anim`, knocked down 'down'. **Snatching somebody up** is therefore 'hold' with `air`; no field of its own.
On the wire: `wg` in its snapshot (packEnt), nothing on foot, one number in the air, `[number, from, at]` in a fall: 2 to 12 characters, only when it changes. A new field goes into this table first.
Only one of `dive`, `stun`, `hit`, `perch` at a time. Everything is 0 when it dies, swims or climbs.

Its numbers: `MTYPES[3]`, and `fly` in it (metres, seconds): run 22 (an AI one between the trees: low 10.7), walk 5.5, up 5.5, down 7, drift .5, off .7, land .5, high 45, dive 30, crush [3, 20], miss 1.6, hurt [34, 88], hit 1.1, struck 50, carry (run 5.2, up 3, high 8, t 7).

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

Camera, input and touch are changed by wrapping them in 88t, not in 85. `release-gate.sh` runs test-shrike, test-shrike-net and test-shrike-body.

## Every place that knows the kinds
**Done with the bare kind** (look there first when something of it seems missing)
- 39b `MTYPES`, `mtPool` (who may be drawn), `rigFor`, `isShrike`; the net's `mk` (`MKN`, how many kinds a page knows) follows from the table. 39ba `mcDraw`. 94l `mcAskKind` (the cards).
- 55c `POWERS.fly`, `MON_PWR`, `powersIn`, `powerEyes` (a power that is a sight and starts on: not this one; asked by 90-menu-ui startMatch and 94f roleGive).
- 90b `KIND_SAY` (how to play, first lesson), `howGoal` (what the hunted are told). 94g `MON_ART`. 88t `IC.wings`. 50d `MULL_KIND`.
- 12-human drawChars, 85 (eyes glow white), 90-menu-ui startMatch and 94-play-flow lobbyUI (make its body in time), 94-play-flow advSum (shots to kill), 95a `portKey`. 46f.
- By number alone, nothing to do: 40-sim mkMonster, 55-modes (`mresp`), 86-hud `TLAY.kd`, 92c (`mt`), 94-play-flow castNight, 94f `roleKnows`, 95c, 96g. The server knows no kinds. 96a/b, 79: none by kind.

**Done by the rules**: 53g, 46f, 53h, 88t; 39b numbers; 40e `monTall` (what a shot can hit in the air), 40b-belt-gun, 54c; 53b `monSees` (leaves and roofs hide from above); 88g; 72 and 53g for the net and
prediction; 81, 80b, 86, 86c, 90, 90b for controls and words; 92c kept nights; 96b which deaths and kills count as what.

**Still to do** (small)
- 92b night map: its way through the air is drawn as a walk. Achievements of its own. Birds going up from under it, a hush (31b already goes by distance).
- Pads of light under it, a shadow on the ground: the body's, if wanted.

**Seen in play and mended when the halves were joined**
- A fall that a fence, a rock or a car stops right beside its victim still lands on them; stopped low over the ground it is a miss, and it never hangs there (`flyDive`).
- Through its own eyes in the air: the eyes go to the front of the head when it looks down or falls (88t), and the trunk is not drawn (`drawShrike`, `fly`), or its back hides what it hunts.
- On a phone the words over the screen are plain (a `#` line is not shown there) and the button that does it lights up.

**Broken on purpose by a second pair of eyes, and mended** (test-shrike parts `edge` and `taken`)
- The host left in the middle of a fall: the new one knew nothing of how it began, and it hung there for the rest of the night. What only the host knows is now made again from `wingOf` (`flyDive`; `left` too).
- Past the lip of the world "the ground" is hundreds of metres down, so it was drawn down over the edge. It is held over the land now (`rimJ`), in a fall too; who walked off can open its wings and comes back up.
- `tmp` on somebody (whom it is just coming down on) was set and never read: its feet trampled them on top of the fall. Now read in 46c `trample`, for the Shrike alone. Whoever is right under it takes the whole fall, others pressed close half.
- Its button pressed in the middle of a blow on foot, or just as it sat down, was lost without a word: kept .9 s now (`qFly`).
- The bones of the wings were rows of bright specks from afar; the skin between its legs let too much light through. Far off its wing skin is made anew every second picture.

A page with the bare kind already says that it knows it (`mk` 3): the bare kind must not go out in a release without the rest, or an open page would play the stand-in.

## Balance (nights of AIs, 6 people, 240 s, `qa-shrike-ai.mjs`)
| night | dead on average | |
|---|---|---|
| Normal, seeds 1 to 3 | Shrike 1.7, Beast 1.3, Skinwalker 3.3 | about 6 falls, most of them hit, 2 snatches |
| Hard, seeds 4 to 6 | Shrike 2.0 (before it kept off guns 3.7), Beast 2.3 | about 4 falls, a third of them hit, 2 or 3 snatches |
| Normal, seeds 11, 12, 13, 16, 300 s, after the second look | Shrike 2.8 (seeds 11 to 13: 3.3), Beast on seeds 11 to 13: 2.3 | about 6 falls, three quarters of them hit, 3 snatches; never 12 s in one place in the air |
| Normal, everybody with a revolver from the start (`guns=1`) | Shrike 0.7, shot down once a night; the Beast was killed after 163 s in the one night measured | |

Three nights each: a direction, no more. The first tries killed twice as many as the Beast: what brought it down was that it falls from `SKA.high` and not from wherever it is, that who runs gets away, and longer rests.

## Finishing people, and bodies
Its own column in `END_BY` (46f; the ends, their words and movements in 46g-shrike-moves.js): front `spear` / held `shroud`, behind `hack` / `pluck`, off the ground `pin` / `rip`. `bk`, `bp`, `bl` in a movement bring the point of the beak to a part of whoever it holds (11h `own`, `P.tip`).
Into a trunk or a wall: `wdrive`. A club it picked up is swung as any of them swings one; its mind fetches none. In the air none of this starts: the same button lets go. An older page plays the old end with the same `kv`.
A body goes up in its feet (46f-shrike-blows airHold), and let go it falls the way it was going and knocks over who stands there (46g bodyFly). Its mind handles bodies on the ground as the others do.
The ground its wings keep out of (`rig.wg`) is the one it stands on: no deck or rock beside it, no plane through a bank.

## Tests
`node scripts/test-shrike.mjs [part=cast,state,fly,cover,edge,fall,taken,carry,shot,off,each,made,secret]` (Node), `node scripts/test-shrike-net.mjs` (between pages), `node scripts/test-seekers.mjs parts=sky` (people up high), `node scripts/qa-mixed-nights.mjs kinds=fb mode=hunt close=1` (any monsters together, every mode), `node scripts/qa-mixed-page.mjs` (each kind in the real page), `node scripts/qa-shrike-ai.mjs` (nights of AIs, `mk=` for another kind on the same
nights), `node scripts/shots-shrike-play.mjs` (pictures, `touch=1` a phone), `node scripts/shots-shrike-strip.mjs` (strips: `only=off,fly,fall,miss,snatch,land,perch,own,hit,die,foot`), `node
scripts/shots-shrike-three.mjs` (three real pages: who flies, who is hunted, who looks on), `node scripts/test-shrike-body.mjs`, `node scripts/test-mon-cast.mjs` (the draw, also with nothing held back). Every monster test: `MK=f node scripts/test-monster-....mjs`.

## Flying, as its player does it (owner messages 399 and 400)
- No up or down to press. Forwards is where the camera looks (`I.fd`, 88t readInput), level within about six degrees; back and the sides too. Nothing pressed: it hovers. Slow until they run.
- The ability (and Jump) beats its wings (`I.q`, `I.fl`): faster, climbs, also out of a dive while there is room. On the ground it takes off.
- Attack dives at the very dot, onto its feet: no harm to it. Only a dive at somebody that misses leaves it lying there.
- Into a trunk, a wall or a crown at speed (`fly.crash`): `flyCrash`, it tumbles down and both the blow and the fall hurt it, never to death.
- Looking well down and going there close over the ground (or a tree top) is landing. An AI still says mx, mz, jumpHeld and crouch.
- Running (full speed) into the ground is a crash too (402): nothing brakes for them. Slowly it comes down softly.
- About one beat a second. The camera hangs as far off as from any monster; Settings has the distance.
