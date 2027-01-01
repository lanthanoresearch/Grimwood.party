# The Shrike's body

What it does (the button, the flight, the fall, how strong) is in shrike.md; this is what it looks like, how it moves and what it sounds like.

A starved thing on its knuckles: its arms are its wings, folded back from the wrist when it is on the ground. A long bare neck, a beak of bone with teeth, a horn at the back of its head, eyes that are only white light, quills down its back and round its legs. The skin of its wings is thin enough for a light behind it to show the veins, and torn along the edge.

## Files

- `11h-shrike-move.js`: its joints (`SHRJ`), its own bones (`SHRB`: two more in the neck, claws, toes), `ShrikeRig`. On foot the pose is the rig's of every monster (11-rig, `this.wings`); `own()` puts over it, by how much each is so, the perch, the air, the fall, being struck, lying helpless (`perchPose`, `airPose`, `stunPose`, mixed by `shrMix`), then makes the neck, the four long fingers of each wing (`fingers_`) and the claws. A dead one's neck sinks to the ground.
- `46g-shrike-moves.js`: its blows, as moments between which it goes (46e says how): wing slashes, the beak, the leap, the talons, both wrists, the snatch, the hold, dashing down, throwing, the screech, being hit, landing. `SHR_MOVE` says which for what. In the air it strikes with its feet (`airPose`, `kick`).
- `19t-shrike-sculpt.js`: the body as distance-field parts, made into meshes a few milliseconds at a time (`shrikeBuild`; `MS.shr` 1 enough to draw, 2 all of it), only when something shows one. Low quality has the coarse meshes alone.
- `19u-shrike-shader.js`: the surface of body and wings, and both for heat goggles.
- `19v-shrike-draw.js`: `drawShrike(P, K, e, main, d)`, called by drawChars for every pass; `shrWingFill`: the skin between fingers, arm, flank and leg, new for every pose, slack when folded and round when there is air under it.
- `69r-shrike-voice.js`: screech, rattle, hiss, yelp, wing beats, folding, the fall, the crash, knuckles; `shrikeWings` starts the wing sounds on every page from `wingOf(m)`: one beat for every `n`, louder by `hard`.
- Small places: 85 (its eyes are further back than the others' and see its wings; the glow of its eyes), 45 (hands round a trunk), 95a (its portrait is of the head), 20f (its tracks), 88 (sounds that can be shown), 55c (its call is a screech).

## What drives it

`e.wing` as shrike.md lists it: `air`, `k`, `dive`, `stun`, `hit`, `perch`, `t`, `b`, `hard`; else what every monster has. Nothing here changes the rules: the moves carry no times of their own for what they do to people.

A card with few places for bones (`CHNB` 18) gets the same shape with the neck, claws and toes in one piece (`SHR_ON`).

## Checks

- `node scripts/test-shrike-body.mjs`: every movement in Node: sound numbers, nothing under the ground, limbs keep their length, wing skin never pulled out, no joint faster than it may be.
- `node scripts/test-shaders-node.mjs`: its shaders compile.

## Pictures

`node scripts/build.mjs && node scripts/shots-shrike.mjs only=sides,light,face,walk,run,hover,takeoff,forward,glide,landing,dive,stun,hit,perch,own,blows,blows2,states,size out=DIR` (`q=low` for low quality).
`node scripts/shots-shrike-ends.mjs [only=spear,shroud,hack,pluck,pin,rip,dash,club,body,bodyair] [a=1.2] [q=low]`: every end of its own as a strip; in a real night `node scripts/shots-fights.mjs kinds=f day=0 only=spear,pin,...`.
