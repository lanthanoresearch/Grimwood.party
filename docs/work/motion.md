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
