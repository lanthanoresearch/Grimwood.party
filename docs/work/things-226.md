# Message 226: things to throw, beds and chairs, animals that die

**Where it stands (paused): only the reading is done. No code is written, nothing is measured, there are no pictures.**
Below is the plan, from what the code does today. Nothing in it is tested yet.

## Open
- [ ] 1. Pots, kettles, vases, pans, bottles, jars
- [ ] 2. Lying on beds; sitting on everything that is a seat
- [ ] 3. Animals that can be killed
- [ ] One Node test for all of it (scripts/lib-node-game.mjs bootNode), the tests that must stay green, 3 or 4 pictures in docs/work/pics-226/

## 1. Pots and the like (a new file after 39m, before 40)
- Ordinary things in G.items. Every new kind needs a line in: CARRY (39-stats), WPN NAMES THROWD MON_MELEE MON_THROW ROD (40-sim), JUNKT FIGHT (39m: then
  it is taken and put away as a rock is), GRIPS (15g), BASHD (46), WFX_M (48), W_HEAVY (46-water-body), LOOT_UP (39c), SKW_HOLD (53e), DIE (90), and the
  hand position in 11c carryRest (only 'rock' has its own). `launch` spins everything but a rock at 11: too fast for a pot.
- Where: after all else in lootItems, as mapLoot does, so that nothing else moves. LOOT_V goes to 3 (opt.loot >= 3); lootTell tells older pages, and
  they do not know the kinds: decide what they get. test-loot counts things in buildings, so the limits there have to be looked at.
  Spots: LSC (39c), FARMH_IN (22f). The stove has no spot of its own yet.
- Breaking: wrap bodyStep as 88k-hurl does, on the host only (guests run bodyStep too). The item goes (G.dirty null), an event brings the pieces; each
  page keeps a short list of them for a while.
- Heard far off: noiseMade (53d) is what sends the computer's creature to look at a place. 'clang' alone only reaches PALE_EAR and wilHear.

## 2. Lying and sitting
- Already there: seats on bench, picnic, chair, rocker, daybed, bed edge, fires, tractor (PT.seats); `interact` offers taking before sitting; AI people
  sit when their group holds a place (51-team dwell). Missing: lying, and the stool and the bed of the cabin (they are BOXES in 20-world, not props).
- While seated Use only gets up, whatever lies within reach: taking should come first there too.
- Lying: a sixth number in e.seat (it is sent whole, 'se' in 70-net, so guests and late joiners have it). Each page works out the movement itself.
- Pose: pose the body upright (sitting, then legs straight), then turn all bones and joints about the hips onto the back, as Rig.turned does.
- A long thing on the back must be drawn beside them meanwhile (39n carriedProps). Own eyes: camFor (85).
- lowBody (46c) has to count who lies there, so that the creature strikes and takes them; seatDown (22e) is a way to get up fast, half a second.

## 3. Animals
- An animal with x null in its group's record (WIL.g[i].x) is already 'gone' on every page: the dead can use that. Then g.x[0] may be null, and wilStop,
  wilTick and wilRigs read it: they need the first one that is not. wilArrive must not bring the dead back at once.
- A carcass: a record {kind, sex, size, tone, place, turn, speed, blow}. Every page runs the same small body of points and rods from it in fixed steps and
  blends into it from the pose it shows; who joins late runs it at once. Keep it in wilState / wilApply, so a new host goes on with it.
- Drawing: wilDraw only needs {c, o, ok, rig: {B, feet}}: carcasses can go through it as one more group.
- Hits, host only: bullets from the 'shot' event (fxHook), blows round `melee`, things thrown round `bodyStep`, the creature by its blows and its run.
- Wounded: how badly goes into the group's record, so that every page works out the same slower run; drops with pool() (85).
- The creature gets no life back from the dead today: so none from animals either. It can drag a carcass.
- No reward, nothing in the levels or achievements.
