# The Skinwalker's two bodies

Owner messages 342, 345 and 375. What it does (when it changes, what it can do, how strong) is in four-monsters.md; this is what it looks like and how it moves.

## Files

- `11g-skin-move.js`: its joints (SKINJ), how it stands and moves, SkinRig: the true form's rig (`rig.B`) with a person's rig inside (`rig.hum`), and the change: both bodies hang on one set of joints that goes from one to the other with `m.fm`.
- `19w-skin-sculpt.js`: the true form as distance-field parts, made into meshes a few milliseconds at a time (`skinBuild`, `MS.skin` 1 enough to draw, 2 all of it). Only when something shows one.
- `19wm-skin-man.js`: the person (owner message 375): its own sculpt on the people's joints, and `skinInto`: where each point of the true form goes to become it.
- `19x-skin-shader.js`: the surface of both.
- `19y-skin-draw.js`: `drawSkinwalker(P, K, e, main, d)`, called by drawChars for every pass (picture, shadow, heat); `skinPort(person)`: the look to ask a portrait for.

## The person

"Dead and just about like the walker but in human shape, so no clothes but also no nudity": the same dried hide all over, plain and without sex, folds of it wound round the trunk, one sheet of it
from hip to hip; no hair, no ears, no nose to speak of, two hollows and a crooked seam for a face. Always the same figure. Nothing of a naked body is to be added to it. `m.dis` (`skinLook`)
is a constant: it gives it a person's size, and an older page, which would dress it, the dullest clothes there are.

## What drives it

- `m.fm` 0 (true form) .. 1 (person), how it moves, and how far the eye is.
- `rig.wrong` 0..1, from the distance to the camera (`skinWrong`: nothing beyond 35 m, a little at 15 m, all of it by 6 m): neck and arms too long, the head askew. `m.wrD` puts a distance in its place (pictures).
- Heat: `MTYPES[2].heat` of a living body, the same in both forms and in between.

## The change

One body turns straight into the other; the true form's mesh is the only one there until .90. Every joint goes over by itself in three short pulls with stillness between (`skinPull`, SKIN_WHEN: the left hand first, the
head last), the trunk kinks sideways, the head is wrenched about, the elbows go through where none goes (`skinJolt`: from fm alone, so everybody sees the same). It rises off its hands into standing; the height only falls.
The hide draws in bone by bone (SKIN_SEG): how far is in the last place of the first column of each bone (`B[i * 16 + 3]`), and the vertex shader moves each point to the place `skinInto` found for it. Bones push about
under it (uTwist, uTwP). From .90 to .985 the person's own mesh comes through in the same place while the other sinks 3 cm under it. The other way is the same backwards, and it can turn round at any moment.

## Checks

- `node scripts/test-skin-body.mjs`: every pose in Node (sound numbers, nothing under the ground), the change there, back, broken off and while walking (no joint jumps, both bodies on the same joints, never lower or higher than between the two), the person posed like anybody from far away, the same heat in both forms, higher than the Beast.
- `node scripts/test-shaders-node.mjs`: its shaders compile.
- `node scripts/shots-skin.mjs only=time`: how long a frame takes with it in view, next to the other two.

## Pictures

`node scripts/build.mjs && node scripts/shots-skin.mjs only=sides,face,walk,run,blows,states,size,person,man,man-walk,change` (the names are in the file; `wood` is it in a real night: moon, torch, flashlight, heat goggles, up a tree, holding somebody, dead).
