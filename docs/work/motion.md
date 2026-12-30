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

## Status (motion stream)
- Feet: foot IK with soft reach (no straight-leg pops), swing clearance over edges/logs on a spring, landing height eased,
  reach-down over drops limited to leg length, catch-up steps instead of foot sliding, hips rise for a foot up on a ledge,
  step-ups lift the body over a moment (liftOnto) instead of popping. Monster: knuckle hands catch up instead of jumping,
  hands lift gradually to carry, gallop feet kept under the hip, knees never flip.
- Balance: reaction springs (stagger, bump, step-off), flail and air blends eased in and out, monster staggers on hard
  landings. Stepping off an edge you did not see: the reaction starts as the foot finds nothing (upper body pitches, arms
  windmill, one leg reaches while the other knee comes up), and the landing costs more balance than a jump would (a catch
  step). Big drops (2 m) can still end in a real fall; 1 m and smaller are caught and recovered.
- No pops: feet, knees and hands go through pop absorption (11-rig `absorb`): steady motion passes untouched, a sudden
  jump of a joint target is carried on and let out over ~0.2 s. Planted feet never slide from it.
- Deaths and grabs: a monster's hold closes the gap to the body at a limited speed (no teleport of the victim into the
  hands or onto the ground) and never leads the part it holds by more than ~25 cm (a torn body separates, it does not
  snap), holds pull by position only (a hold the bones resist cannot pump speed into the body), a body let go keeps only
  a third of its speed, ragdolls are drawn between their 90 Hz substeps (no short-long-short buzz at 60 fps), a body
  that dies in the monster's hands takes on the slump over 0.4 s, one that dies already lying down is not levered up,
  and a dead body is at rest by ~1-1.9 s (test-settle restAt), also with the creature standing over it: only a foot that
  can reach the body keeps it awake (it used to be any creature within 3.2 m, so most kills never got the last quieting).
- Hands: a held thing's grip twist follows the forearm but keeps its last twist when the forearm lines up with the grip
  (a torch over a raised arm no longer spins the hand from frame to frame).
- Torch: Raised / Side / Low setting, quick raise/lower (T, wheel, D-pad right; on touch a torch button shown while you
  carry a torch: tap to step up, swipe up or down), lowers when looking down, forward-low when running (third person).
  First person: your own flame is kept past the edge of the screen (standing, walking, running, raised, looking up);
  held low or looking at your feet it sits in the outer part of the view at arm's length (48-torch `torchFpClear`).
- Flashlight (owner message 352): the same three heights, setting ("Torch and flashlight position"), keys, wheel, D-pad and touch
  button (48-torch `flashHold`); nothing else has one. Low at the hip, side as before, raised beside the head and overhand: `flashFist`
  turns the fist round, the light keeps pointing (P.gr is the way it shines, never the fist's own way). Reading a map, work, lying and
  swimming take it from the side. Each of the two keeps its own height for the night. AI people hold it at the side.
  Tests: `test-flashlight.mjs` (Node), pictures: `shots-flashlight.mjs`.
  Flames stand on their torch along the view's up, so a close torch seen from above keeps its flame on its head.
- Checks: `node scripts/test-feel.mjs [role=m] [rec=1] [only=a,b] out=DIR` (numbers per scenario: root/bone jerk per frame,
  foot slip, foot below ground, balance); `python3 scripts/feel-strip.py DIR every=6` (side-view film strips from rec=1);
  `node scripts/test-settle.mjs [dump=1]` (deaths lie still; grabs blend in); `node scripts/shots-torch.mjs` (torch glare
  shots, third and first person); `node scripts/probe-fp-torch.mjs` (where your own torch and flame land on screen).
  Test loops that drive logic() without drawing call `__aim()` (lib-gp) so third-person look is not read from a stale
  camera.
- Round 2 (critic fixes): knee bend direction turns at a limited rate (no knee flipping through the leg in one frame);
  a swinging foot never goes through the ground at an edge or the wall of a hole and never sweeps round the hip faster
  than a leg swings; the hips never sink faster than legs give way; pop absorption no longer carries a stopping foot or
  hand on past where it stopped. The head turns fast but never in a frame. Monster: knuckle hands move at a capped speed
  and reset only when it lands or teleports; it now has balance (hard landings dip it and tip it over its front, hard
  turns and braking throw it outward, rough ground tips it), shown as a lean with the long arms thrown out, sent to
  other players with the pose; its own turn is capped at 7.5 rad/s. People: a long fall tucks the knees, landings from
  1.5 m and more fold the legs deep and all but stop you, and you come up out of the crouch slowly.
  Grabs: the hands go to the person where they stand and take hold before lifting; two hands on one body never stretch
  it longer than it is (a tear no longer snaps the halves back); a torn body's lower half gets no muscle pulls and no
  thigh limit (it hangs, it does not flip); the dead knee hinge correction is capped (no knee tenting up on a corpse);
  a killing claw swipe keeps its shove.
  Torch: the hand grips the shaft (the grip is kept at least ~10 degrees off the forearm line, so the fist closes round
  it instead of the palm lying flat under it); first-person torch targets are in the view's yaw frame (no broken forearm
  in view when Raised while running); touch torch button swipes no longer also turn the camera and its level shows as
  three marks; on PC a small cue shows the torch level for a moment when it changes.
- More checks: `node scripts/test-grabs.mjs [only=grab0,grab1,grab2,claw,shot,bled] [seeds=1-6] [rec=1]` (worst bone
  move and snap per frame while held and once dead, and dead-joint pops, over seeded runs; `python3 scripts/grab-strip.py`
  draws strips from rec=1); lib-gp `boot({seed})` makes Math.random seeded; `node scripts/shots-torch-hand.mjs`
  (close-ups of the torch hand at each level, prints the forearm-to-shaft angle).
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

## Added later (owner messages 83-86; verbatim in docs/OWNER_REQUESTS.md)
- Crawling and ALL animations look realistic (every movement, every interaction, every death).
