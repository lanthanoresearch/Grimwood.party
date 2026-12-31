# The Skinwalker's two bodies

Owner messages 342 and 345. What it does (when it changes, what it can do, how strong) is in four-monsters.md; this is what it looks like and how it moves.

## Files

- `11g-skin-move.js`: its joints (SKINJ), how it stands and moves, SkinRig: the true form's rig (`rig.B`) with a person's rig inside (`rig.hum`), and the change: both bodies are hung on one set of joints that goes from one to the other with `m.fm`.
- `19w-skin-sculpt.js`: the true form as distance-field parts, made into meshes a few milliseconds at a time (`skinBuild`, `MS.skin` 1 enough to draw, 2 all of it). Only when something shows one.
- `19x-skin-shader.js`: its surface; the people's shaders made once more for the person it goes about as.
- `19y-skin-draw.js`: `drawSkinwalker(P, K, e, main, d)`, called by drawChars for every pass (picture, shadow, heat); `skinPort(person)`: the look to ask a portrait for.

## What drives it

- `m.fm` 0 (true form) .. 1 (person), `m.dis` (the person's look), how it moves, and how far the eye is. `m.form` only decides whether it stands up for the change.
- `rig.wrong` 0..1: how wrong the person looks, from the distance to the camera (`skinWrong`: nothing beyond 35 m, a little at 15 m, all of it by 6 m). `m.wrD` puts a distance in its place (pictures).
- Heat: `MTYPES[2].heat` of a living body, the same in both forms and in between.

## The change

fm 0 .. .12 it shudders and doubles up; .08 .. .58 the limbs draw in first, the back last; .40 the person is there under the hide, still all hide itself; .44 .. .74 the hide comes apart from the belly round to the back; .56 .. .86 the person's own clothes and skin come through; it stands up straight. The other way is the same backwards, so it bursts out of its own back. It can turn round at any moment.

## Checks

- `node scripts/test-skin-body.mjs`: every pose in Node (sound numbers, nothing under the ground), the change there, back, broken off and while walking (no joint jumps, both bodies on the same joints), the person posed like anybody from far away, the same heat in both forms, higher than the Beast.
- `node scripts/test-shaders-node.mjs`: its shaders compile.
- `node scripts/shots-skin.mjs only=time`: how long a frame takes with it in view, next to the other two.

## Pictures

`node scripts/build.mjs && node scripts/shots-skin.mjs only=sides,face,walk,run,blows,states,size,person,change` (the names are in the file; `wood` is it in a real night: moon, torch, flashlight, heat goggles, up a tree, holding somebody, dead).
