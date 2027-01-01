# Stream: monster-play (combat feel, aiming, monster rules, heat vision, climbing)

## Owner's words (verbatim)
"Another issue is the monster glitches out climbing trees. The trees might be crooked, but it looks like he's climbing straight
up in the air. Different things are broken. With a shotgun or a weapon you throw, you should have a dot in your screen that shows
where you're going to throw. You pretty much have a dot in the screen showing at all times where you're going to hit. The monster
should have a lot better accuracy. So, like, he can snap 2 enemies whenever he tries to kill them. At least within a certain
degree, so that he can actually kill them. The red vision, at least from what I've seen, I don't know if it's been updated yet,
still appears to not show living beings as heat. Like, everything's red, but it doesn't, like, glowing heat show fire or people
or stuff like that. The monster shouldn't be able to use sticks or stuff. He should be able to throw things. That's pretty much
the extent. Or use them as a club. So even if he picks up a shotgun or a rock, he can only throw it or bash with it."

## Work
1. Climbing follows the real trunk: trees can be crooked/leaning/curved (see the tree generation and rayTree/trunk data in
   20-world / 22-props / 23-branches). The monster's climb path, body orientation, hand and foot grips (45-climb.js) must follow
   the actual trunk axis at every height (sample the trunk centreline and radius along its length), so it never climbs straight
   up through the air beside a leaning trunk; latching on/off, the leap onto a trunk and the top of the climb all respect the
   real geometry. Test on many crooked trees with frame sequences you look at, plus a numeric check (distance of hands/feet/
   body from the trunk surface at every frame).
2. Aim dot: an always-visible, small, unobtrusive dot (crisp, with a subtle dark outline so it reads on any background) at the
   screen point where your current action will land: the gun's hit point (shotgun: centre of the spread, optionally a faint
   ring for the spread at that distance), the landing point of a throw (predict the arc with the real throw physics and project
   the landing point to the screen), melee reach. It is part of the minimal UI allowed for hunters (DESIGN.md says no HUD for
   hunters; the owner now explicitly wants this dot — update DESIGN.md accordingly). Third and first person, keyboard/mouse,
   pad and touch. The monster gets the same dot for throws/bashes/grabs.
3. Monster accuracy: the monster's grabs, strikes, leaps and kills reliably connect when the player aims roughly right:
   aim-assist cone/magnetism and generous hit volumes for the monster's attacks (within a sensible angle and range), lunge
   correction toward the target, so a skilled monster can snap two hunters in quick succession. Hunters still have a fair
   chance (dodges, stuns, weapons) — keep the balance, document the numbers.
4. Heat vision: when the monster's vision is on, the world is a dim cool thermal view and warm things glow by their real heat:
   living people (bright, hottest at face/torso, cooler limbs and clothing; fading after death), other living creatures if any,
   fire (campfires, torches, lamps: brightest), recently-touched/warm spots and fresh blood trails (warm, cooling over time),
   warm engines/vehicles if any; cold terrain/trees/water dark. A proper thermal palette (black-blue-purple-red-orange-yellow-
   white or a deliberate red-dominant variant that still clearly distinguishes heat), heat bloom, a little noise/scanline grain;
   it must be obvious at a glance where living beings are, through foliage gaps. Implement by rendering a heat value per
   object/material (characters, fire, blood) into the pipeline rather than recolouring the final image.
5. Monster item rules: the monster cannot use items as tools (no lighting torches, no flashlights, no shooting guns, no using
   sticks the way hunters do, no medkits). It can pick things up only to THROW them or to BASH with them as a club (a shotgun or
   a rock or a stick alike). Update input prompts, AI behaviour and the network/host rules accordingly.
6. Verify everything with scripts (frame sequences you look at, numeric assertions), smoke ok.

## As built (numbers and where they live)
- Climbing (45-climb.js): every species records its trunk centreline and radius when its mesh is built (SPINE); trunkOf(t)
  turns that into world space for one tree with its lean, turn and scale. The creature climbs by axial distance along
  that line (m.tax) and angle round it (m.ta); its body lines up with the local trunk axis, and hands and feet grip the
  bark hand over hand at their own heights along the trunk. findTree/latch measure to the real trunk at body height; the
  top of the climb stops where the trunk gets thinner than 8.5 cm or reaches the crown. The leap onto the trunk carries
  the body to the bark (no snap). Test: scripts/test-climb-crooked.mjs: a real leap from 3 m out with Jump held, then
  climb, round and down on the most crooked trees near the start; distance of hands, feet and hips from the bark on every
  frame, including the leap-on (hips close on the bark without entering it), with photographs of the catch.
- Trunks for everything that flies (45-climb.js): rayTrunks tests a ray against every piece of every nearby trunk's
  centreline as a capsule (exact, no sampling gaps); trunkSlice gives a leaning trunk's centre and radius at any height for
  thrown things. Shots (40-sim fire) and the aim dot use solidRay (exact trunks, then the ground and props stepped up to
  the trunk); a creature behind a trunk is not hit through it. Thrown things (bodyStep) and the dot's predicted arc
  (aimArc) bounce off the real leaning trunk. Test: scripts/test-shot-trunks.mjs.
- The dot in the middle (40b-aim-turn.js, 87-aim-dot.js; owner: "change the dot to where it's always pretty much the center
  of the screen and walking toward the camera and attacking makes him turn around, attack where the dot is"). It leans at
  most 5.5 % of the screen toward where a blow really lands, and goes faint when that is not what it covers (out of reach,
  something in the way). The world point under it goes with the input (I.at, e.at); every blow, throw and shot
  works out its own direction to that point, and the body turns to it at a limited speed while the blow's clock waits up to
  .35 s (blowWait). AI has no e.at and acts along its look as before. A leap, quick or loaded, goes the way it walks or runs; standing
  still it goes ahead (owner message 436). What follows
  about locks and arcs still holds. Tests: scripts/test-turn-attack.mjs, scripts/test-mon-facing.mjs.
- Running into things (owner message 434): it staggers or sinks down where it is, it does not fly back; what a glancing trunk or wall takes is
  the speed into it. A landing from a normal height (435) is a landing: no fall, no harm; only a high one costs life. Tests:
  scripts/test-monster-crash.mjs, scripts/test-monster-tree.mjs.
- Calling off a wind-up (85b-cancel.js): slide the thumb up from the button, the cancel key (Tab), or B. I.canc carries it
  to the host. Same test.
- Aim dot (87-aim-dot.js): a 6 px light dot with a dark outline, ember when the action would hit someone. Guns: where the
  shot stops; shotgun: a faint ring for the .95 m spread. Throws: aim and release (hold Aim, the dot follows the arc to
  the landing point, let go to throw); the touch Throw button aims the same way, but never raises a loaded gun (it
  throws it). The arc (aimArc) is the item's own flight replayed: the same two-ended rod at 1/120 s steps, drag,
  gravity, the same spin about the grip axis, the same per-end bounce off the real trunk and off structures. A glancing
  trunk hit flies on (as the item does); the dot stops at a trunk only when the bounce kills the forward speed. Melee,
  claws and clubs: the person the blow locks on to, or the end of the reach. On a trunk there is no dot (nothing can be
  struck from there). Both How to play lists name Aim. Tests: scripts/test-aim-dot.mjs, scripts/probe-throw-arc.mjs
  (random spots in the forest, the dot against where the item first comes down or is stopped).
- Seeing past the creature in third person (87-aim-dot seeThrough/seeU, 13-charshader uSee, 12-human drawMonster): up
  to three holes are dithered through its fur where its body hides what you go for: the hunter it locks on to (1.15 m),
  other hunters within 45 m (1 m), and the dot itself when nothing is locked (.4 m). A hole opens only when the line from
  the camera to that point passes within its body (pelvis-chest-head capsule) and fades in and out (about .1 s). The
  over-the-shoulder camera sits 2.1 m to the side (was 1.75), and the creature's aim converges on whatever is under the
  middle of the screen (monAimAt), so the dot stays on the hunter through the lunge. Test: scripts/shots-monster-view.mjs
  (claw swing frames, heat views, climb; prints the dot against the hunter's chest on screen).
- Creature accuracy (46-monster-play.js, MA): lock-on within 5.2 m and 52 degrees of where it looks (anyone within 1.2 m
  always counts); aim magnetism toward the chest, full inside 15 degrees, none past 30. A swing at a locked hunter is a
  charge and a lunge: the blow falls .36 s after the swing starts from 2.4 m or closer, .14 s later per metre further
  (.75 s at most); from further off the claws wait and come round in the last .36 s. The heading points at where the
  hunter will be when the blow falls (their velocity times the time left, at most 4.2 m), may turn .5 rad/s for .15 s, then
  is committed; the lunge (up to 10 m/s) runs along it until that point is 1.1 m ahead. When the blow falls the claws
  take them within 2.3 m centre to centre and 20 degrees of where it faces; out to +.6 m and 45 degrees the tips rake
  (11-20 damage). A player's well aimed blow (aim ray within .42 m of the body) at the hunter it locked on to always
  takes them: no random arm wound or maim (40-sim strike; the AI creature keeps its difficulty dice). Clubs reach 3 m.
  Leap homing 1.4 rad/s toward someone within 35 degrees and 10 m; mid-air grab reach 2.6 m. Kills play at 2.2x for a
  victim caught unaware, down or under half health, 1.4x otherwise. The swing's play speed (anim.sp) travels with the
  animation, so clients see the same charge. Tests: scripts/test-monster-accuracy.mjs (standing hunters, two in a row,
  item rules), scripts/test-monster-fair.mjs (the table below).
- Heat vision (35-heat.js): a heat buffer drawn per object (people by body region and clothing, heatOf(e) when the people
  stream provides it, other creatures, fire, lamps, torches, flashlight bulbs, fresh blood and warm spots, cooling over
  time), occluded by the scene's depth, then mapped to an iron palette with bloom and a little grain. Your own body is
  never in it (in third person it covered the people you look for); the cold world sits near black. Past 16 m a person
  fades into a person-shaped glyph that keeps a few pixels however far they are: an upright body glow (stretched 2.3x
  tall, on phones .45 for the low path) and a head glow, instead of a round blob. The depth test lets a heat source show
  through .22 m plus 1.2% of its distance of whatever is in front (a few grass blades do not hide someone far off;
  trunks and hills still do). Tests: scripts/shots-heat.mjs (the far view picks, from 24 angles at 38/44 m, the spot
  with the clearest lines to the fire and the people), scripts/test-heat-range.mjs (reads the heat buffer back: a
  figure, a blob or nothing for hunters at 8-40 m, first and third person).
- Items (40-sim, 46-monster-play): the creature uses nothing as a tool. A torch it picks up goes out; it cannot light one,
  fire a gun, use a flashlight, goggles, helmet or tourniquet as such. Use clubs with whatever it holds (BASHD damage per
  item, sticks and torches break after 3 blows), Aim throws it. The host runs the creature's input through the same rules.
- Thrown things on the forest floor (40-sim bodyStep): a hard landing loses most of its speed in the litter, resting
  contact drags and slow things settle. Test: scripts/test-skid.mjs.
- Measured (headless, logic only, fix round 1): shots aimed at the centre of 330-345 trunks from 8-60 m at 4 angles
  stop at the bark every time (0 through, thin trunks included; the old sampled check missed 60% at 40 m); rocks thrown
  at the 10 most leaning trunks bounce off the real trunk, the dot's arc stops there too. Aim dot vs real landing within
  0.45 m for hunter rocks and creature rocks and boulders; dot vs shotgun direction 0.00 deg. (The creature swing numbers of round 1 are replaced by
  round 2 below.) Rocks go on 0.6-2 m after landing, boulders 0.8-4 m.
- Measured (headless, logic only, fix round 2): the dot's throw arc against the real throw at 40 random forest spots:
  hunter rocks all within 0.16 m; creature rocks and boulders 39/40 within 0.54 m (one boulder grazing a trunk at the
  edge of its radius bounced in flight and fell 4.5 m short of the dot). Creature swings, camera 5.8 m behind, 3.5 m up,
  2.1 m right (scripts/test-monster-fair.mjs, 4 runs a cell, hunters sprint 5.3 m/s but take about .5 s to get going):

  | hunter, from              | 2.5 m | 3.5 m | 4.5 m | 5.1 m |
  |---------------------------|-------|-------|-------|-------|
  | standing, aim error 0-20 deg | grab | grab | grab | grab |
  | standing, aim error 30 deg   | miss | miss | miss | miss |
  | sidestep as it swings        | grab | rake | rake | miss |
  | sidestep 0.2 s late          | grab | grab | rake | rake |
  | sprints straight away (0 or 0.2 s) | grab | grab | grab | grab |
  | running across, cuts back at once  | grab | grab | rake | rake (1 miss) |
  | running across, cuts back 0.2 s late | grab | grab | grab | rake/miss |
  | running across, cuts back 0.25 s late | grab | grab | grab | grab (1 miss) |
  | running across or away already | grab | grab | grab | - |

  scripts/test-monster-accuracy.mjs: 40 swings at standing hunters 2.5-5 m away with up to 10 deg aim error, 40
  grabs; two hunters taken in a row in 5.0 s.
  scripts/test-heat-range.mjs (heat sight, a lane of hunters in the forest): at 1280x720 a person-shaped figure at
  8-33 m in first and third person; at phone size (844x390) a figure out to 24 m, at 32 m a figure 3 px tall or a
  1 px blob depending on the grass in the lane.
  Aim dot, hunter: rocks come down within 0.22 m of the dot, the shotgun's dot 0.00 deg off the shot.
  So the dodge is a sideways break as the charge starts (from 3.5 m), or within 0.2 s from 4.5 m; up close, running
  straight or turning late you are caught. Faster hunter acceleration (motion stream) would widen the window.
  Re-measured with the sweeping claw (monster-combat fix round 1: full blow only within .25-.42 m of the line it
  drives along, lead up to 4.2 m; 'grab' = full claw, 20+): sidestep as it swings grab/rake/rake/rake; 0.2 s late
  grab/grab/rake/rake; cuts back at once grab/rake (1 of 4 full)/rake/rake; 0.2 s late grab/grab/grab/rake;
  standing (aim error 0-20 deg) and running away always grab; running across already grab/grab/rake (20 of 24 led
  runners taken in full). Before the fix every sideways break and cut-back was hit in full (20 of 20 and 8 of 8).
- Gameplay tests run Chromium with the GPU in process (scripts/lib-gp.mjs): on a loaded machine the separate GPU process
  was killed for memory.
