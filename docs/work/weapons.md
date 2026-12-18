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
