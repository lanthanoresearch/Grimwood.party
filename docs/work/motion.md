# Stream: motion (how people move, feet, deaths, torch)

## Owner's words (verbatim)
"people literally look like they're twerking with how they die and stuff, like the jiggle physics or something. It's pretty
strange." ... "your feet need some help. The way you move and interact and walk around, stuff like that needs some help. When
you're just standing, or maybe add an option, or maybe just a way to hold the torch up out of your face so that the glare isn't
in your face and irritating and annoying." Earlier: realistic springy active ragdoll, stumbles and trips, falls onto back or
front, dynamic struggle to get up (built in 41-ragdoll.js / 42-body.js; keep what works).

## Work
1. Deaths and ragdolls: no jiggle, no oscillating hips, no bouncing or vibrating bodies. Find the root cause (under-damped
   muscle springs, solver iterations, joint limits fighting, pose targets flipping, ground contact jitter, net interpolation
   between host snapshots) and fix it: a death is a believable collapse (knees buckle, torso folds, arms go slack with a little
   protective reflex, the body settles and comes to rest within ~1-2 s and then stays perfectly still). Check every death type
   (grabbed and snapped by the monster, shot, bled out, drowned, fall from the rim, in water) and downed/get-up too, frame by
   frame, plus a numeric settle test (kinetic energy and pelvis/joint velocities go to ~0 and stay there).
2. Feet and locomotion: feet plant on the actual terrain and props (foot IK with ground raycasts, ankle tilt to the slope, no
   sliding, no floating, no sinking), stride length matched to speed (no moonwalking), smooth starts/stops/turns (turn-in-place
   steps, lean into turns, weight shift), natural idle (breathing, weight shifts, looking around, fidgets with what you hold),
   crouch/prone/crawl/climb/wade transitions, stairs/ramps/bridges/logs, interactions (picking up, giving, breaking branches,
   lighting torches) with hands reaching the actual target. Same quality on remote players (interpolation) and AI.
3. Torch glare: by default, when standing or walking, hold the torch out and up to the side (above shoulder height, away from
   the face/camera line) so its flame does not blind your own view; when running hold it out and forward-low; add a quick
   input to raise/lower it (hold high to see farther vs low to see your feet) and a setting "Torch position" (Raised / Side /
   Low). Also make sure torch light from your own torch does not wash out your own first-person view (exposure/glare handling,
   no bloom blob in the middle of the screen).
4. Verify with frame sequences you look at (third person close, first person) and numeric checks (foot height vs ground,
   foot slip per step, settle energy). Smoke ok.

## Added later by the owner (this is core; it outranks everything except the people/monster quality)
"the core mechanics, everything, the way things move. Right now, it doesn't feel as organic as it could be. Everything still feels a
little bit snappy. The goal is not to snap the player to something. It's the player is moving like a real creature in the game, and
if there isn't something, like if he's stepping and there's something that isn't there, then yes, he's going to slightly ragdoll and
lose his balance. But he's still going to be trying to regain it, and he probably will, as long as the gap or the cliff isn't too
hard."
- Physically driven, organic movement for people and the monster: momentum and acceleration curves (no instant velocity changes),
  body inertia when starting/stopping/turning, root motion consistent with the feet, no teleport-like snaps to ledges, seats,
  ladders, trunks, items or other people (every attach/detach blends through physically plausible motion over time).
- Partial ragdoll / balance system everywhere: stepping onto nothing (a hole, a drop, a bank edge, a log end, a stair edge), uneven
  footing, being bumped or hit produces a proportional loss of balance (upper body pitches, arms windmill, a catch step),
  the body actively tries to recover and usually does; only large gaps, steep drops or cliffs lead to a real fall (then the
  existing fall/ragdoll/get-up). Same for the monster (heavier, more stable, but not immune).
- Feel test: write scripted scenarios (walk off a 20 cm, 50 cm, 1 m, 2 m drop; step into a hole; walk along a log; run over
  roots/rocks; sharp turns at full run; bumping into a teammate; stopping from a sprint) and judge the frame sequences: smooth,
  weighty, reactive, never snappy; plus numeric checks (no single-frame position/rotation jumps above a threshold for any bone
  or the root, outside of deliberate teleports such as respawn).

## Added later by the owner (message 64): realistic crawling and low movement
"make crawling animations and stuff like that more realistic. I think you're already taking care of a lot of this, but just
make sure that it's realistic and something you'd actually see if a bunch of people went out and played like this."
- Crouch-walk, crawl on hands and knees / belly crawl (lying flat), getting down and up between stand, crouch and prone, and
  wounded crawling: real weight shift, alternating limbs with contact on the ground, head up looking forward, no sliding or
  floating, smooth transitions. Compare with how real people move.

## Added later by the owner (message 66): flawless physical motion; no warping
"when things ragdoll or get up, like they're not somewhere else, and then they like warp around and stuff. Make sure things are
really nice." -> Ragdolls, get-ups and every transition between animation and ragdoll stay exactly where the body is: no
teleport, no snap, no slide to another spot, in solo and multiplayer (network smoothing must not warp a ragdoll). Numeric
check: no body part moves more than a set distance in one frame across fall, lie, get-up and kill sequences.

## Added later by the owner (message 73): fall damage, steep slopes
"make sure that there are cliffs and different things and stuff that you can fall off of and die. Make sure that there's fall
damage and stuff like that. Make sure you can't run up certain slopes because they're too steep, or you can't run up as fast.
It's slower, different things. It's realism."
- Fall damage by impact speed (and landing posture): small drops nothing, a few metres a stumble/limp and injury, high falls
  broken bones or death; ragdoll on hard landings. The monster takes less but not none.
- Slopes: speed drops with uphill grade; above a limit you cannot run up (you slow to a scramble/climb with hands, then slide
  back if too steep); downhill too steep makes you slide/stumble. Same rules for AI and the monster (it is stronger).

## Added later by the owner (message 74): being on the ground
"And then make things like crawling around on the ground more realistic. Like if there's nothing wrong with you, you can get back up after a little bit, and make sure that as long as you're on the ground, it shows you like the button for touchscreen, like you are on the ground. And you can try to get up, but if you got no leg, obviously you can't. And things like you can't carry a torch, you can't have a stick, or you can have a stick, but you can like barely jab with it. You can obviously keep a shotgun or a pistol and shoot with that. Just different things, and it should be pretty good."
- Downed/knocked-down/crawling people move realistically (see message 64 above). If nothing is badly wrong with you, you can get
  back up after a short time (a "Get up" action that succeeds once you have recovered; trying early shows a failed attempt).
  With a lost or broken leg you cannot stand: the attempt fails, you crawl (or are helped by a teammate).
- While on the ground, touch shows a clear "On the ground" state and a Get up button (and keyboard/pad prompts likewise).
- What you can hold on the ground: no torch (dropped or laid down beside you, still burning), no two-handed swings; a stick or
  pitchfork only for weak jabs; pistols and shotguns can still be aimed and fired (slower, less accurate). Coordinate with the
  weapons stream (weapons.md has the matching note).
