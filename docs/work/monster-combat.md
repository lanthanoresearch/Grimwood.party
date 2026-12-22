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
- The scarf gives a hunter a tiny extra chance not to have the neck ripped out.

## Added later (owner message 93)
- Done in 40-sim.js/90-menu-ui.js/94-play-flow.js: Normal monster life 700 (Weak 400, Tough 1100, Ridiculous 2500: "Monster
  toughness" in Advanced options), +2.5% per extra hunter, at most +15% (was 800 + 230 per hunter, e.g. 1260 with 2).
  Damage to the monster spreads widely (MON_MELEE): hands 1.5, stick 5, rock 8, bar 18, fork 30, axe 45; revolver 140,
  shotgun up to 260 close. Regen scales with life. Test: scripts/test-monster-life.mjs. stream/monster-combat
  (life 520) must merge onto this, keeping the toughness setting and these numbers unless the owner says otherwise.
