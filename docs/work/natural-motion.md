# Stream: natural-motion (hands that grip, carrying, running, jumping, crawling)

Branch stream/natural-motion, on top of the newest version that has the real faces and own hands (next10, or next11 once
the gear rules are merged). Background: motion.md (what exists), 11-rig, 11b-crawl, 13b-hang, 15f/15g/15h (hands).

## Owner's words (message 171, verbatim)
"And another thing to examine is that hands don't wrap around objects every time the right way, and when you're carrying
things or running with things, they look a little bit surreal. They don't look realistic. Certain animations like crawling and
different things, they look good, they look a lot better than what they've been, but they need to be more realistic. More like
what you get with a motion tracksuit. Same thing with jumping. Things just need to be a lot more natural if you can."

## First: examine
Make sheets of pictures (side, front, first person; 8 or more moments of a step) of every carried thing in every way of
moving, look at each, and list what is wrong before changing anything. Things: torch, burning torch, flashlight, stick,
branch being broken, crowbar, pitchforks, axe, revolver, shotgun, rock, phone, first-aid kit, tourniquet, decoy, a carried
person, and (once merged) the machine gun, rifle, machete, knife and shovel. Ways: standing, walking, running, tired
running, crouching, crawling, climbing, wading, jumping, landing, aiming, throwing, swinging, passing a thing over, picking
up, right- and left-handed, man and woman, smallest and biggest build.

## Work, in this order
1. **Grip.** Every held thing touches the palm and the finger pads with nothing through it and no gap over 3 mm, on every hand
   size, near hands and plain ones, with and without gloves. The thumb closes on the other side. The wrist stays in a
   natural range (bend 60 degrees, sideways 25); if the thing asks for more, the elbow and shoulder move instead. The
   second hand of a two-handed thing stays on it through the whole movement. A changed hold is a short regrip, never a
   slide through the thing. Triggers: finger along the guard until aiming.
2. **Carrying and running with things.** What people do: a torch out and up, its arm swinging little while the other swings
   more; a long tool at the trail in one hand near its balance point, or held across the body at a run (port); a shotgun
   across the chest, muzzle away from friends; a rock low at the side; weight pulls the shoulder down, leans the trunk to
   the other side, shortens that arm's swing. Things lag and settle with their own weight, a flame trails behind. Nothing
   is glued stiffly to the front of the body, nothing goes through legs, trunk or head.
3. **Running and walking.** Hips and shoulders turn against each other, the pelvis drops on the swing side and moves over
   the standing foot, heel to toe at a walk and mid foot at a run, a real flight phase, the knee folds behind, the head
   stays level, elbows about 90 degrees at a run and nearly straight at a walk. Step length and rate by speed, leg length
   and tiredness. Uneven timing from step to step, a little different for each person (their own gait, kept).
4. **Jumping.** A dip first (short, so the controls feel as quick as before), arms thrown up, legs trail then come forward,
   feet reach for the ground, landing taken by ankles, knees, hips in that order, then a step out of it. Running, standing,
   from a height, over a log, tired: each its own. The jump's height, length and timing for the rules do NOT change.
5. **Crawling, crouching, getting up, climbing, wading**: the same look; crawling is liked, make it better and not different.
6. **The monster** gets the same eye for weight, last and only if time is left.

## How
- Movement stays computed on the spot (no big files): the shape of each joint's movement over a step comes from published
  walking and running studies (joint angles over the gait cycle at several speeds), kept as short tables of curves in the
  code, blended by speed, slope, load and tiredness, with the existing foot placing, balance and pop absorption on top.
  Do not fetch recordings from other repositories or sites. If a table's numbers come from a source, name it in a comment
  and in assets/CREDITS.md where its licence asks for it.
- Host, guests and AI people must look the same; nothing extra is sent over the net.
- First person: hands and things stay in a natural place, do not hide the way ahead, and move with the same steps.
- Cost: at most +3 % processor time a frame on Low with 8 people (measure live against new, side by side, several times).

## Checks
- A new test for the grip (gap and depth for every thing, five hand sizes, both hands, all ways of moving).
- A new test for the step: foot slip under 1.5 cm a step, no joint past its natural range, no jump in any joint's speed
  between frames, hips and shoulders in opposite phase, feet reach the ground when the numbers say so.
- Jump height, length, noise and energy the same as before to 1 %.
- test-motion, test-own-hands, test-jump-tired, test-body-sim, test-eyes, test-monster-life, smoke all ok.
- Picture sheets before and after, looked at, side by side.

## Message 175: every carried thing, looked at while moving
- The shotgun is held far too high when nobody is aiming, and the arm bends round the side of the grip. Not aiming: held
  low across the body (or down at the side), easy to walk and run with. It comes up only to aim or shoot, and goes down again.
- The same check for EVERY thing that can be carried, one by one, in pictures: standing, walking, running, crouching, crawling,
  jumping, turning; from the front, the side, behind and in your own view; right- and left-handed; thin, average and heavy bodies.
  For each: does it sit where a person would hold it, does the wrist stay in a natural angle, do the fingers close round the
  grip, does nothing go through the body or stand in the view.
