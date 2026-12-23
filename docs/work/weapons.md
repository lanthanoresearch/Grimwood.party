# Stream: weapons (reality check every weapon and tool)

Builds on stream monster-play (merged first: the aim dot shows where your action lands). Read monster-play.md.

## Owner's words (verbatim)
"reality check weapons and stuff. Like the shotgun barely aims where I'm pointing it. The pitchfork, everything else, pretty much
just points straight forward. Doesn't matter where I'm aiming. The hatchet or axe is actually upside down, so I'm hitting with the
flat side."

## Work
1. Every item that can be held (read the item tables: WPN, CARRY in 39-stats, the kit/held-prop models in 14-kit and heldProps in
   85-fx-camera-input, use logic in 40-sim): held the right way round in the right hand(s) with a real grip (axe/hatchet blade
   forward and edge leading, pitchfork tines forward, shotgun stock to the shoulder, knife edge down, torch and flashlight
   upright, rocks and sticks naturally), in first and third person, for people of every size and for the monster (club/throw).
2. Aiming is true for every weapon: the shot/throw/swing goes exactly where the camera/aim dot points, in yaw AND pitch, in first
   and third person (third person: ray from the camera through the dot, then from the muzzle/hand to the hit point, handling
   parallax near walls), with a matching body pose (arms and weapon follow the aim pitch; upper body twists toward the aim).
   Shotgun: pellets spread around the aimed point with realistic spread and falloff; rifle/pistol if any likewise; thrown items
   follow the predicted arc shown by the dot.
3. Melee is a real swing in the aimed direction: pitchfork thrusts where you aim (up at a climber, down at someone on the ground),
   axe/hatchet chops with the edge (hit detection along the blade's path, the edge must lead), stick/club swings; damage, reach and
   timing per weapon, with hit reactions (works with monster-combat's hit-stop/ragdoll feedback).
4. Reality check every weapon's stats and feel: weight, swing speed, reload, ammo, noise, damage against the monster, knockback,
   stamina use; balance with 39-stats; consistent on keyboard/mouse, controller and touch.
5. Tests: a per-weapon test that aims at targets placed at different yaw/pitch/distances (above, below, left, right, near, far) in
   first and third person and asserts the hit point is within a small tolerance of the aim dot; frame sequences of each weapon's
   use that you look at (grip orientation, edge leading).

## Added later by the owner: friendly fire
"Friendly fire seems to send allies into the netherworld."
- Hitting a teammate (shotgun, melee, thrown items, fire) must never launch them out of the world, through the ground or into
  the sky: find the root cause (unclamped impulses into the active ragdoll, pellets summing huge knockback, velocity applied
  in the wrong units/frame, a NaN, ground collision skipped at high speed, net snapshots extrapolating) and fix it: clamp and
  scale impulses per hit and per frame, continuous collision for fast bodies, NaN guards, and a safety net that recovers any
  body that leaves the valid world volume. Friendly fire itself follows the Advanced option (on/off/reduced; see
  join-anytime.md) and, when on, does believable damage and reactions like any hit. Test: shotgun, axe, pitchfork, thrown
  rock and torch at point blank against a teammate on flat ground, slopes, in water, while climbing, while down; assert the
  body stays within plausible bounds and settles.

## Added later by the owner: starting kit is only a start
"make sure like your starting attributes, like what weapon you're holding, make sure that is only how you start. If you start with
something that slows you down and then you instantly drop it, you now have the speed boost of somebody with nothing. Like, that's
just showing you what each thing does and how to start."
- Stats from carried things are live: heroStatsOf(e) (39-stats.js) already recomputes from what the person holds right now
  (tool, light, nvg, helm via kitOfEnt; empty hands count as 'none'). Verify end to end that every movement/stamina/noise/etc.
  consumer reads the live value (no stat copied at spawn), that picking up, dropping, giving and throwing items change stats on
  the next frame on host and clients, and that worn outfits (ghillie, thermal gear) count only while worn. Add a test: start
  with the heaviest item, measure run speed, drop it, measure again (must equal a fresh empty-handed character's speed).
- In the customize screen, label the kit section "Starting kit" with a one-line note: "What you start the night holding. Your
  stats change with whatever you carry."

## Added later by the owner (message 66): every weapon works; ammo; a real first-person body
Owner (verbatim parts): "Make sure like pitchforks, sticks, crowbars, stab, or crowbars, axes, and different things can hit. Make
sure guns shoot. Make sure that if you find another gun, you can pick up the ammo from that gun as well. make sure that you have
control of your person in a realistic way. And when you're on the ground or whatever, if you're in first-person view, you can't
look around and stare out the back of your head like you have eyeballs. Make sure that in first-person view, you can only look
where your head can be. And if the monsters put you on your back or on your face, then you can't really look around and see things
and stuff like that. Make sure the monster, and people for that matter, even if they're running and stuff, that first-person view
isn't ever obstructed by the thing. You should be able to look down, see your torso and your body and stuff, but you shouldn't ever
be like, oh, I can't see anything." ... "Make sure the dot for where you're attacking and stuff isn't like glitching and fuzzing
around all over the place."
- Every melee item (pitchfork, stick, crowbar, axe, hatchet, knife, club, anything held) reliably hits what the dot is on, in
  reach, with the right damage and reaction; every gun fires every time it has ammo (sound, flash, hit). Test each one.
- Ammo: walking over or using a gun of the same kind takes its ammo (prompt: "Take 2 shells"); a different gun can be swapped.
- First person: the view is limited to what a neck can do relative to the body (yaw about +/-90 deg standing, less crouched;
  pitch limits), and the body turns to follow when you look further while standing. Lying on your back or face, pinned, held or
  downed: the view is locked to the head's real direction with only small free look. Never see out of the back of your head.
- First person is never blocked by your own body, arms, held item, hair, hood or the monster's own body/arms/snout, running
  included; looking down shows your torso, legs and feet in place (people and the monster). Check every animation state.
- The aim dot is steady (no jitter or flicker).

## Added later by the owner (message 72): fighting bare-handed
"when you have nothing in your hands, you can still fight with your hands. It'll do very little damage, but you can still fight
and scream or fight and do things."
- Empty hands: the attack action punches/shoves (alternating hands, a short combo), aimed like other melee, with real
  animation, reach, tiny damage to the monster (a little stagger only on a lucky hit to the head), a shove that can push a
  person, and a struggle/punch-back when grabbed (works with the existing fight-back). Same on every input.

## Added later by the owner (message 74): weapons while on the ground
On the ground (downed, knocked down, crawling): torches are dropped beside you (still lit); sticks, pitchforks and other long
items can only jab weakly; axes/clubs cannot be swung properly (weak jab or nothing); pistols and shotguns can still be aimed
and fired (slower, less accurate). The aim dot and prompts reflect it. motion.md has the getting-up side.

## Added later (owner messages 83-86; verbatim in docs/OWNER_REQUESTS.md)
- More weapons and utensils (melee, thrown, guns, tools), each held, aimed and used the right way; players choose which exist in their games (advanced options, see gear.md).
- Controls for EVERY held thing (rocks, sticks, spears, pitchforks, axes...): the MAIN button is melee/bash, the SECONDARY is throw. The touch buttons for a rock must never swap; all touch controls work as you'd expect.
- Guns start empty when chosen in the starting kit; ammo for every gun kind is found in the world; the revolver holds 6 rounds (gear.md).

## Added later by the owner (message 95; verbatim in docs/OWNER_REQUESTS.md): a first-person body that never looks broken

> Make sure that when you're using first-person view, you look down, you're not seeing the meaty part of the person, or if you're in the monster running or a person running, you're not seeing the inside of their head and stuff like that. But when you look down, you're like seeing your torso and stuff, like you naturally should, and nothing looks glitched out or broken.

- Never see the inside of your own body: no neck stump, open neck or shoulder cut ("the meaty part"), no inside of the head, jaw,
  teeth, eyes, hair, hood or hat, for people and for every monster kind, standing, walking, running, galloping, crouching,
  crawling, lying, climbing, swimming, jumping, leaping, being grabbed, carrying, dying, and at every look angle the view allows.
  The eye sits just in front of where the face is; the head and neck (and anything worn on them) are not drawn for yourself, and
  what is drawn ends cleanly with closed, skin- or cloth-covered surfaces, never open edges or backfaces.
- Looking down shows your own body as it should: chest/torso, belly, arms and hands holding what you hold, hips, legs and feet
  stepping (with clothing and worn kit), lit and shadowed like the world; the monster sees its own chest, arms and claws.
  Head-bob and running stay comfortable; the camera follows the head bone smoothly, never jitters into the mesh.
- The near plane and body are set so nothing clips at the screen edge (no slices of shoulder or jaw), and no body part fills the
  screen when running or turning fast.
- Verify with screenshot sequences you look at (every movement state above, looking straight, down at 45 and 80 degrees, and to
  the sides at the neck limit, for a man, a woman, a heavy build and each monster kind) and with an automated check that counts
  backfaces / near-plane hits of your own mesh in first person.

## Added later by the owner (message 102, cut off at the end; verbatim in docs/OWNER_REQUESTS.md): carry height for everything, slower while aiming

> Make sure the way you hold your torch up, medium, or low can apply to all your weapons, so you can like adjust how you carry them. And then make sure that if you're aiming weapon, you're slower and

1. **Carry height (low, medium, high) for every held thing**, not only the torch: melee weapons, guns, rocks, sticks, tools, lights.
   - The same controls as the torch today (T, the mouse wheel, D-pad, the touch button with tap or swipe), working whatever you hold.
     The words, icon, Settings entry and How to play no longer say only "torch".
   - Each thing has its own three natural poses: a gun low (muzzle to the ground), low ready, high ready; a long tool trailing, across
     the body, on the shoulder or upright; a one-handed weapon by the thigh, at the waist, raised to strike. Fingers and the second
     hand stay on it, nothing passes through the body or blocks the view in first person, and it blends smoothly between heights.
   - With a light in one hand and a weapon in the other, the control moves the light, as now; the weapon follows its own last height.
     A quick, discoverable way to move the weapon instead (for example holding the same control) is fine if it stays simple.
   - The height is remembered per kind of thing for the night, is seen by everyone in the game, and AI people keep sensible defaults.
   - It is a way of carrying: aiming, swinging and throwing start from it and return to it. A small natural difference (a raised
     weapon strikes a touch sooner and is easier to notice, a low one is quieter to see) is welcome only if it is fair and tiny.
2. **Aiming a weapon slows you down**, for guns, throws and any other aimed weapon, for hunters and for a monster aiming a throw:
   - clearly slower than walking, also when crouched or crawling, and you cannot run while aiming (pressing run lowers the aim, or
     aiming stops the run: one consistent rule on keyboard, controller and touch);
   - heavier weapons slow you a little more; speed eases in and out rather than snapping;
   - the client's prediction (72-netsync) uses exactly the same speeds as the host, so nobody rubber-bands.
