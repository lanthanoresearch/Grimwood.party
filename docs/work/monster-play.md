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
  top of the climb stops where the trunk gets thinner than 8.5 cm or reaches the crown. Test: scripts/test-climb-crooked.mjs
  (distance of hands, feet and hips from the bark on every frame, on the five most crooked trees near the start).
- Aim dot (87-aim-dot.js): a 6 px light dot with a dark outline, ember when the action would hit someone. Guns: where the
  shot stops (the shot itself now stops at the same real trunks, solidRay); shotgun: a faint ring for the .95 m spread.
  Throws: aim and release (hold Aim, the dot follows the arc to the landing point from the same physics the item flies
  with, let go to throw). Melee, claws and clubs: the person the blow locks on to, or the end of the reach.
  Test: scripts/test-aim-dot.mjs (predicted landing vs real landing, dot ray vs shot direction, screenshots).
- Creature accuracy (46-monster-play.js, MA): lock-on within 5.2 m and 52 degrees of where it looks (anyone within 1.2 m
  always counts); lunge up to 10 m/s during the wind-up so a swing from 4-5 m lands; aim magnetism toward the chest, full
  inside 9 degrees, none past 29; leap homing 1.4 rad/s toward someone within 35 degrees and 10 m; mid-air grab reach
  2.6 m. Kills play at 2.2x for a victim caught unaware, down or under half health, 1.4x otherwise; the victim can still
  shoot, stab, burn or fight free in that time. Test: scripts/test-monster-accuracy.mjs.
- Heat vision (35-heat.js): a heat buffer drawn per object (people by body region and clothing, heatOf(e) when the people
  stream provides it, the creature, fire, lamps, torches, flashlight bulbs, fresh blood and warm spots, cooling over time),
  occluded by the scene's depth, then mapped to an iron palette with bloom, grain and faint scanlines. Test: scripts/shots-heat.mjs.
- Items (40-sim, 46-monster-play): the creature uses nothing as a tool. A torch it picks up goes out; it cannot light one,
  fire a gun, use a flashlight, goggles, helmet or tourniquet as such. Use clubs with whatever it holds (BASHD damage per
  item, sticks and torches break after 3 blows), Aim throws it. The host runs the creature's input through the same rules.
- Measured (headless, logic only): aim dot vs real landing within 0.45 m for hunter rocks (8-19 m throws) and within 0.3 m
  for the creature's rocks and boulders (8-52 m); dot ray vs shotgun direction 0.00 deg. Creature swings at standing
  hunters 2.4-5 m away with up to 10 deg aim error: 30/30 connect, 20 of them grabs; two hunters killed in 5.2 s. With a
  shotgun in its fist the creature clubs (ammo untouched); a burning torch it picks up goes out. Climbing five of the most
  crooked trees near the start: no frame with a hand, foot or the hips off the bark band.
- Thrown rocks now lose speed on the forest floor (they skidded 20 m+ after landing, now about 6-8 m from a 15 m/s throw).
