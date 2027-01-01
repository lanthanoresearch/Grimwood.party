# Stream: monster-combat (hit, bash, stomp first; grabs as a separate move)

Builds on stream monster-play (merged first: aim dot, aim assist, accuracy, heat vision, item rules). Read monster-play.md.

## Owner's words (verbatim)
"the monster should have the ability to mainly just hit people, but then if the monster wants, there's a separate action to, like,
pick them up or do some gnarly thing, but mostly it should just, like, hit people, bash people, stomp on people, stuff like that.
And that's really lacking."
Earlier: "The monster has a really hard time when it's a player on actually targeting somebody and actually doing any damage."

## Work
1. Primary attack (the default "attack" action, the one the monster uses most): a fast, weighty set of physical strikes chosen
   by context: claw swipes and backhands (combo of 2-3 with variations), a heavy overhead smash (hold to charge), a shoulder
   barge/tackle while running, a stomp on anyone who is down (or a kick sending them rolling), and bashing with a held item
   (club). Each strike has anticipation, impact and recovery frames; hits connect through aim assist (monster-play) with clear
   feedback: hit-stop of a few frames, camera shake, a heavy thud/crack sound, the victim's active-ragdoll reaction
   proportional to the hit (stagger, knockdown, sent flying a little), daze, wounds and blood where struck (typeof guards for
   the wound system). Damage tuned so a few good hits down a hunter and a stomp or two finishes a downed one; the hunters still
   have counterplay (dodge, block with an item, stun with light/fire, teammates).
2. Secondary action (a separate button): grab — pick someone up, then choose (hold/press) to throw them, slam them, carry them
   off into the dark, or finish them with a gnarly but not gory move (in keeping with "creepy, not bloody or broken"). Grabbed
   hunters can struggle free (existing fight-back), teammates can save them.
3. Same verbs for the AI monster (it should mostly hit, sometimes grab), for the monster played by a person on keyboard/mouse,
   controller and touch (touch: a big attack button, a smaller grab button), in first and third person, host-authoritative with
   lag compensation for client monsters.
4. Tests: scripted player-input tests for each strike and the grab follow-ups (hit rates, damage, reactions), frame sequences
   you look at (strikes, stomp, barge, smash, grab-throw), and a balance run with the strategies/ai streams' harness if present.

## Added later by the owner: the monster's map
"The monster's map should be smaller, and the circles around people should be bigger."
- The monster player's HUD map: make it smaller on screen (compact corner map, scaled for phones and desktop, not covering
  play) and make the guess circles around hunters bigger (more uncertainty; tune radius by how long since the monster last
  sensed them), so the map hints rather than reveals. Check it on every screen size.

## Added later by the owner (message 64): the map shows how people move; a view button on touch; a monster people can kill
"make sure that for the monster, if you're moving or if you're walking, there's a circle around you. If you're running, he has a
really pinpoint dot on where each person is, if that person's running. And if you're sitting, then it becomes the big circle and
becomes very hard for him to find."
- Monster map signal by each hunter's movement: still, crouched, lying or sitting = a big, faint, slowly drifting circle (very hard
  to find); walking = a medium circle; running = a pinpoint dot at their real position. Blend between them smoothly; noise
  (gunshots, shouting, splashing) can sharpen it briefly. Same data drives the AI monster's senses so it plays fair.
"when you turn a button on touchscreen for like first and third person view for the monster, it gets taken over for the red
site. So the only way to change back and forth is in settings. Fix that to where the monster has another button, and if you have
third person button turned on, you get that."
- On touch the monster has its own heat-sight button AND its own first/third person button (when the "view button" setting is
  on), side by side, neither replacing the other. Check every touch layout (sideways, upright, phones and tablets).
"Make sure the monster is significantly easier to kill so that it's possible that people can kill it, but that the life will
fill all the way back up." See balance.md (this stream builds it).

## Added later by the owner (message 66): interactions that look and work right
Owner (verbatim parts): "when the monster does things, like picks up a player, like it doesn't even look like it, and sometimes he
picks them up and they'd start hurting him, and it's just really, really random things that just need fixed" ... "when he jumps
from like the ground and onto a tree, he has an option, like he can grab onto the tree unless it's the wrong angle, and then he'll
just kind of flop, and then he'll be ragdolling a little bit" ... "whenever he's ripping people in half, it actually looks like
he's ripping people in half, and they're not like way off in the distance somewhere else" ... "Make sure the dot for where you're
attacking and stuff isn't like glitching and fuzzing around all over the place."
- Grab/pick-up: the victim is really in the monster's hands (hands on the body, the body follows the hands, no gap, no offset,
  no sliding). Find and fix why a held person sometimes damages the monster (random damage while held is a bug unless it is the
  designed struggle, which must read clearly as a struggle with its own animation and sound).
- Leaping from the ground onto a tree: the monster catches the trunk when the angle allows; at a bad angle it misses, flops
  against it and briefly ragdolls before recovering. Never snaps onto the trunk from far away.
- Kills (ripping apart and every other finisher): the halves/parts stay in the monster's hands and at the body's real place;
  nothing appears far away, teleports or warps.
- The aim dot is steady: no jitter or flicker frame to frame (smooth its target, hysteresis on lock-on).
- Every interaction is checked frame by frame in sequences you look at, plus numeric checks (hand-to-body distance while held,
  no single-frame jumps of any body part beyond a threshold).

## Added later by the owner (message 69): stomps, sweeping blows, natural blood
"the stepping on people needs to be more realistic, and whenever you swing to hit people, it's not like the one person you hit. If you end up hitting everybody, everyone gets hit. You're a giant beast when you're the monster. And the blood needs to be more natural. Night vision can just, it's to help you see in the dark, and heat becomes even obvious, but it's red. That's the main thing, is it's red vision. And living warm things and fire and heat stands out as like yellow or white. I don't know, pretty much just make it good, make it really robust. Make sure the way that everything interacts is great."
- Stomps look real: the monster lifts its foot, shifts its weight and brings it down on the body where it lies; the foot lands
  on the body (no hovering or clipping through), the victim's ragdoll reacts to the weight, dust/debris and a heavy sound.
- Blows sweep: a swing hits EVERY person (and breakable thing) its claws or held item pass through along the arc, not just the
  target. A giant beast's swing can knock down a whole group standing together. Each victim reacts by where and how hard it
  was hit. Friendly-fire rules do not apply to the monster.
- Blood is natural: the right amount for the wound, dark red, soaking into clothing and ground, drips and smears that follow
  movement, no bright cartoon splashes or floating sprites; stays creepy rather than gory (DESIGN.md).

## As built (stream monster-combat)
Code: src/js/46c-monster-combat.js (the blows, grabs, tree catch, regen), with hooks in 40-sim (monsterStep, hurtMon,
struggle, trample, killStep), 11-rig (poses: claw arcs, smash, barge, stomp foot, hold, slam, throw), 41-ragdoll (feet push
bodies), 85-fx (blood, dust, stomp and fling reactions, grips while held), 87-aim-dot, 86-hud-touch, 50-ai.
- Attack picks the blow by context: something in the fist = club (monBash); galloping (>5.6 m/s) = shoulder barge; someone on
  the ground within 2.9 m in front = stomp; otherwise claw swipes. Holding attack on the first swipe for .24 s winds up the
  overhead smash (up to 1 s of charge).
- Claw combo: left across, right across, right backhand (3rd hits harder: 34-41 vs 24-31 life; the claws' tips beyond
  2.55 m rake for 55%). A press after .3 s into a swing is buffered and cuts the recovery at .58 s. Each swipe sweeps its arc
  frame by frame (.26-.58 s): EVERY standing hunter the hand passes through is hit once, pushed along the swing and away;
  loose items in the arc fly. People lying down are under the claws (that is what the stomp is for). The full blow (and
  the knock-down) lands only on the line it drives along: within .28 m of its heading's line (fading out by .45 m);
  anyone else the arm sweeps through is raked (55%, a stagger). That keeps the dodge: a sideways break as the charge
  starts is only raked from 3.5 m (MC.core; scripts/test-monster-fair.mjs).
- In deep water (swimming) it still swipes (46c monSwimStrike; the arms leave the stroke for the blow, 48-water-look);
  no stomp, barge, smash or grab from the water. Test: scripts/test-monster-swim.mjs.
- Smash: 36-74 by charge, radius 2.7-3.4 m round where the fists land 2 m in front; hits everyone, people on the ground too.
- Barge: 20-30, knocks everyone in a 1.9 m x 2.4 m box in front aside (it keeps galloping, 14% slower per body).
- Stomp: walks to stand ~1 m behind the body, lifts the foot (to .32 s), drives it down (.42 s), keeps it planted to .72 s.
  The rig plants the sole on the body where its ragdoll lies; the ragdoll is pushed out from under the foot (41-ragdoll
  ragPushers), gets a downward impulse, dust and a heavy sound. What is under the sole decides it: head = dead, torso 50-62,
  a limb 25 and it breaks, nothing (they rolled clear) = only dust. Walking over people is a real step now (40-sim
  trample): only a planted foot, only while moving: torso 16-42 and head 26-56 by speed, a limb 8 (it breaks only at a
  gallop); no instant kills.
- Hit feedback: 70 ms hit-stop on the creature's swing, camera shake and pad rumble for whoever is in it, thud/crunch,
  hurt sound, the victim's ragdoll pushed by the blow's direction (.5 stagger, 1 knock-down, 1.35-1.45 thrown).
- Blood: dark drops thrown along the blow, every third lands and leaves a small pool that soaks into the ground (the
  terrain shader), a drip trail from the wounded and the held; no mist sprites. Pools cap at 110, small spots go first.
- Grab is its own button (Aim with empty hands / F / pad aim trigger / touch Grab, which replaces Throw when empty-handed).
  Contact at .36 s (.5 s for someone low), 2.35 m. Then state 'hold': the victim's chest is anchored between the creature's
  real hands every frame (holdPlace from the rig's haL/haR), it walks 2.1 m/s (runs 4.2) carrying them. Use = slam (42,
  bystanders within 1.6 m go over), Aim release = throw along the aim (13 m/s, 16 life, bowls over anyone hit), Grab/Use
  again = finish (neck or torn in two, parts stay in its hands: killStep places the victim with holdPlace), Drop = let go.
- Held people only hurt the creature through the designed struggle: an armed victim strikes at the face every 1.1 s
  (.8 s with a gun) with a visible arm-to-face strike (ragdoll wrists pulled to the head) and a sound; escaping no longer
  damages it. Small hits while it holds someone no longer make it drop them (25+ does).
- Tree leap: in the air holding Jump (or Act), within 1 m of a trunk: it catches it if slow (<3.2 m/s) or meeting it within
  60 degrees of head-on; otherwise, coming in fast (>5.5 m/s) and partly into it, it glances off, goes down as a ragdoll for
  about a second and gets up where it lies (on its feet again about 1.5 s after the impact; damage only over 12 m/s).
  The bark and the boards stopping its hands are eased over a few frames (11-rig absorb 'hs'), so a glancing leap never
  snaps an elbow or a wrist (test-monster-tree.mjs: bone snaps under .4 m a frame).
- Aim dot: placed at the target's body (pos + 1.22 x height, .3 for low bodies) not its animated chest, glides at fixed
  rates, lock hysteresis; while holding someone it shows the throw arc landing point.
- Map (monster HUD): running hunters are a pinpoint dot at their real position, walking a medium circle (17 m), crouched
  26 m, still 62 m and slowly drifting; shots and splashes sharpen it; the circle shrinks fast and grows slowly. The AI
  monster uses the same fuzz.
- Touch: the monster has its own first/third-person button (when the view-button setting is on) beside heat sight.
- AI monster: mostly swipes, smashes when two or more are close, sometimes grabs, then throws at a nearby hunter, slams or
  finishes.

- Walls (owner message 84; 46c wallHit/wallCut/monCanTouch): no blow, grab, stomp, club or AI strike lands on anyone
  unless the line from the creature's chest to theirs is clear of building walls, door lintels and roofs (doors and the
  barn's side opening are open). Its body never shows through a wall: head, shoulders, elbows and feet that went past
  the boards push the whole body back (monWallBody, also in the client's own prediction), the wrists stop a hand's
  length short of the boards (wallStop), elbows bend away from a wall (wallElbow), and someone in its hands is never
  carried into one (monWallHold). Test: scripts/test-monster-walls.mjs (fails without the rules); pictures:
  scripts/shots-monster-walls.mjs.
- Every footfall is a stomp (owner message 85; 46c trample): each time one of its feet or knuckles comes down (the
  rig plants it: the end of a step or of a leap), the sole (ankle to toes, from the rig) is tested against the real
  body parts of anyone lying there; no area, no cooldown. Weight by speed (a step, a gallop) and by leap. Head, chest
  (12-56), limb (5-12, breaks at a run or from a leap); a leap or a gallop onto the head kills. A body curled up
  between its feet is straddled, as it would be. A leap at someone on the ground bends to come down on them
  (monPounce). Dead bodies are only pushed down. Test: scripts/test-monster-stomps.mjs.
- Bodies keep their speed: clearOf (20-world) used to write p*k/k back every frame, which the ragdoll read as a
  collision that ate its speed; a thrown person now flies ~10 m and is hurt (and can die) hitting a trunk or wall.
- Ways to die (owner message 84; 46c MON_DIE): claw, backhand, smash, ram, stomp (head), crush, trample, pounce, slam,
  thrown, thrown into a tree, thrown against a wall, bowled over by a thrown body, carried off into the dark (finished
  25 m+ from where it took them), head bitten off, torn in half, throat, clubbed with each thing it can pick up; each
  has its own words on the death screen, is credited to the creature (killH kept dropping it for smash/slam/thrown),
  and is the cause the achievements stream reads (h.how).
- Tree leap: a fast leap that scrapes along the bark and slows below 3.2 m/s no longer takes hold at a bad angle
  (m.airS, the fastest it flew on this leap).
- Its hands never flick round a trunk: a wrist reaching through a trunk stops where the reach meets the bark (46c
  trunkStop, eased over a few frames), instead of being pushed straight out of the wood, which threw a hand 1-2 m to
  the other side in one frame when a leap skimmed past a tree. test-monster-tree.mjs now judges a leap by the angle it
  really meets the trunk at (a leaning or crooked trunk is not where the aim at 2 m says) and checks bone snaps < .65 m.

## Added later by the owner (message 72): involuntary screams; screams sharpen the monster's map
"Make sure screams are involuntary so that when the monster roars, he might sometimes get screams and stuff. Make sure that
whenever players scream or stuff happens, that the circles narrow down a little bit so the monster has like a couple seconds
where he can tell where things are or stuff a little bit better."
- Screams are involuntary: people scream (voice from the audio stream) when hurt, grabbed, startled by the monster appearing
  close, or when the monster roars nearby. A roar has a chance (higher when close, when alone, when hurt, lower for bold or
  calm builds/feats) to make each hunter in earshot scream. Players cannot suppress them (a hand-over-mouth action may reduce
  the chance if it fits; optional).
- Any scream, shout, gunshot, splash or other loud noise narrows that person's circle on the monster's map for a couple of
  seconds (smaller circle, centred closer to the truth), then it relaxes back. The AI monster's senses get the same cue.

## Added later (owner messages 83-86; verbatim in docs/OWNER_REQUESTS.md)
- Stepping on people is realistic: every time a foot comes down on someone it counts as a stomp on them (contact from the real foot, not an area).
- The creature never attacks through walls, never shows through walls, never clips through geometry to grab someone; grabs and carries keep the bodies attached in its hands (never detached or floating apart).
- A plethora of unique ways to die (and the achievements for them, achievements.md).
- The creature can break furniture and get into every building (through roofs in places, never through walls; world-buildings.md).
- A heat decoy dropped by a hunter can fool the creature's heat sight and its AI (gear.md).
- The scarf gives a hunter a tiny extra chance not to have the neck ripped out. Built (46c scarfSave, MC.scarf): when the creature
  finishes someone at the head or the throat, a worn scarf gives a 9% chance the teeth catch in it: they are dropped
  alive (18 life), once a night. Test: test-monster-stomps.mjs. The chance is SCARF_SAVE (39b-gear); the Protection stat and
  the character screen show exactly what is rolled (39b biteGuard: the scarf, or a hard hat or mask at the head if better;
  test-gear.mjs checks the two agree).

## Added later (owner message 93)
- Done in 40-sim.js/90-menu-ui.js/94-play-flow.js: Normal monster life 700 (Weak 400, Tough 1100, Ridiculous 2500: "Monster
  toughness" in Advanced options), +2.5% per extra hunter, at most +15% (was 800 + 230 per hunter, e.g. 1260 with 2).
  Damage to the monster spreads widely (MON_MELEE): hands 1.5, stick 5, rock 8, bar 18, fork 30, axe 45; revolver 140,
  shotgun up to 260 close. Regen scales with life. Test: scripts/test-monster-life.mjs. stream/monster-combat
  (life 520) must merge onto this, keeping the toughness setting and these numbers unless the owner says otherwise.
- So that it can really die (fix round 1, measured in balance.md):
  - Healing: none until 30 s after its last wound, then a whole life in 4 minutes (1.5x while it feeds or with nobody
    within 30 m), so it still fills all the way back up, but wounds from one fight are still there for the next
    (was 10 s and 48 s: a revolver hit was gone in 20 s). 46c MC.regenDelay/regenRate/regenFast.
  - The AI monster leaves to lick its wounds only after a hard one (15% of its life early in the night, 26% late; was
    5.5-14%, so any hit sent it off) and rests 16-32 s (scaled as before), so it comes back still hurt. 50-ai.js.
  - The same spread for everything that hurts it: thrown (MON_THROW: stick 3, rock 6, crowbar 12, pitchfork 26, axe
    32), blows from in its hands (70% of the swing: a stick 3.5), guns (MON_GUN: revolver 140, shotgun 260 close)
    wherever they are fired, in its hands too (was 60/110 point blank).
  - Revolvers lying in the woods hold 6 rounds (owner message 83; the gear stream adds ammo to find).
  - Monster toughness has a line under it: its life in revolver shots and axe blows, and that it holds whoever plays
    the monster (AI monster is only how well the AI plays). Pictures: scripts/shots-monster-toughness.mjs.

## Added later (owner messages 365, 366): each kind fights in its own way
Owner: "make sure the monsters have different preferences and different ways they fight or whatever, so they're not just copies of
each other" and "I meant more of like their actual fighting actions look different. Because I noticed with the pale one, it's
literally the exact same moves as the beast."
Code: src/js/46e-kinds-fight.js. **MFIGHT** is one table: a row for each input, a column for each kind (MTYPES in 39b-monsters);
a kind without a column does it as the Beast does. **FMOV** holds the movements as moments in time (hips, bend, twist, head, jaw,
knees, both hands, feet), so a new kind needs a column and its moments, no new code for the pose. The Beast's own movements stay in
11-rig and its numbers in MC (46c); nothing about it changed (test-monster-combat prints the same numbers as before).
The rig asks `Rig.fight` what it is in the middle of (FK in 11-rig) and lets fightBody, fightHead, fightArm, fightLeg place the body.
On the wire an attack keeps its old name (claw, barge, stomp, smash, grab ..): an older page shows the Beast's movement for it.

| Input | The Beast | The Pale One |
|---|---|---|
| quick blow | trunk swings left, right, a backhand; the first knocks you down | three slashes: up from the ground, flat across the face, both hands raking down onto all fours, then still. The first two stagger, the third puts you down |
| at a run | shoulder, everybody in the way | springs on one person with all four limbs, goes down with them, bites |
| somebody lying | a stomp | over them on all fours: a hand, the other hand, the teeth, the head shaken |
| held | both fists down | unfolds to its full height, arms wide, then folds over them |
| grab | lifts them in front of its chest | clings: arms right round them, its mouth at their neck |
| walking with them | carried | by a leg, along the ground behind it (the held one's `an` is an ankle: fightGrip, fightDrag) |
| slam / throw | over its head and down / hurled | shaken like a rat and snapped down / drawn round behind it and jerked away |
| the end | head off, or torn in two | the throat, on the ground (65 %), or the head, in its arms |
| hurt | rears back | jerks, drops onto its hands, a step and a half to the side |
| down from a leap | | flat on all fours, still for a breath |
| a thing in its fist | a club, over the shoulder | stabs down; flings from the side |

Times: its first blow falls when the Beast's does (.36 s after the press, later from further off), so the dodge is the same; its
second and third come .12 s sooner, and after the third it is still for .4 s. A maul lasts 1.36 s, a stomp 1.2. Life taken a second (test-kinds-fight): standing 94 % of the Beast, lying 96 %.
An AI Pale One (fightAI, the row `ai`): comes in round to a side, two or three slashes, off a few steps for half a second or so, still
and listening (1.5 s on Easy, hardly on Brutal), and in again from the other side. Whoever is down it stays with.
In its own eyes (first person) the hands are held where they are looking (VA, VB, VH) and the eyes follow the head a little
(fightEye; less with the camera shake turned down).
Tests: `node scripts/test-kinds-fight.mjs` (hands where the wounds are, nothing in the ground or through its own trunk, no jumps,
damage over time against the Beast), `node scripts/test-fights-net.mjs [old=<older version>] [host=old]` (the same on every page,
an older page among them). Pictures: `node scripts/shots-fights.mjs only=quick,run views=side,vic,own kinds=b,p`. Danger of an AI
of each kind: `node scripts/measure-fights.mjs kinds=b,p`.

## Many ways to kill, and bodies in its hands (src/js/46f-ways-to-kill.js, src/js/46g-bodies-in-hand.js; messages 164, 165, 303, 360, 365)
From the hold there are two endings at a time: Finish tapped, and Finish held down (.28 s). Which two depends on the kind and on
how they were when it took hold of them (`END_BY`):

| | From the front | From behind | Off the ground |
|---|---|---|---|
| Beast | bites the head off / tears in half | pulls the head off / crushes them | breaks the back over its knee / claws them in two |
| Pale One | throat / head | bites the neck from behind / breaks the neck | throat / claws them in two |
| Skinwalker | strangles / swipes the head off | breaks the neck / pulls the head off | strangles on the ground / claws them in two |

`ENDS` has the times, sounds, cause and what comes off; the movements stand in `FMOV` with the rest (46e) and play on any kind; `END_CAM` is
the view of each. On the wire it is still 'kill' with `anim.way`, and `kv` for older pages. No blood where nothing is opened
(43b `BLOOD_BY`). Attack with a trunk or wall right in front (`dashAt`, 3.2 m) drives them into it instead of the ground. Thrown over a
drop: `over`, the monster's kill. Coming down from 2.6 m or more on somebody standing: `pounce`.

The AI (`wayHold`, `wayPick`, `wayDid`): whether it ends them is LEFT.bite as before; how, it takes from what the place offers,
never its last two ways while another fits, and the more often it has used one the seldomer. A blow that would repeat one of them
leaves them with a little life once (`waySpare`), and it takes hold of them instead. It fetches a thing it can club with (`wayClub`).

A body can be grabbed and handled like anybody (46g): state 'hold' with a dead `vic`; each page lets its own rag body hang from the hands it
draws (50d mullGrips). Let go by Drop, a leap, or a hard hit. Who dies in its hands stays there; 'limp' is the one sign of it.

Tests: `test-kill-ways`, `test-handle-bodies`. How an AI kills: `node scripts/measure-ways.mjs kinds=b,p,s`. Pictures: `shots-fights.mjs
only=pull,crush,knee,rend,choke,swipe,snap,press,nape,dash,body,bslam`.
- Somebody lying right beside the monster's feet, or behind them, is stomped (stompTarget); before, the Beast clawed the air as soon
  as a stomp had shoved the body round it, which hid how weak the Pale One's maul was. Over somebody lying: the Beast 53 life a second,
  the Pale One 43 (82 %; its maul went from .18/.20/.41 to .30/.33/.68). Somebody who lay still is woken when hands take hold (41).
- Shares of the ways after it (AI, hard 2, 4 nights of 200 s each): the Beast 18 deaths, 11 ways, most 17 %; the Skinwalker 23, 13 ways,
  most 22 %; the Pale One 19, 8 ways, neck 32 % (measured with the maul at .27/.30/.62).
- In its hands (checked with fresh eyes, Dec 31): `swung` (46f) says when who it holds goes with its hands instead of after them (slam, throw, over the knee);
  before, the hands struck the ground while the body was still over its head. Whoever is held counts as off the ground (41: `r.hit = 0`): somebody taken
  off the ground and then dropped, slammed or thrown used to stay hanging in the air. A throw may go down as steeply as `MC.throwLow` (it flew over
  everybody nearer than ten metres), an AI aims with `wayLob`. A thrown body follows the host's as it flies (`bodyKeepUp`): it lay metres apart.
  Taken from behind, they hang upright (`hangsUp`). Between pages: `test-kills-net`.

## Far roars and groups (owner messages 444, 448, 450)
- SCR.few / SCR.lone: how far a roar still reaches (70 to 170 m with four to one left, 85 m otherwise), at most every `farGap` seconds for one person. The fewer stand within 25 m of each other, the likelier a scream; of people in groups of three and more two at most scream at one roar. A far scream only gives a rough place (farR).
