# Stream: wildlife (the woods are alive)

## Owner's words (verbatim; also in docs/OWNER_REQUESTS.md)
Message 109: "Add some wildlife too. Like, not something you can like interact with, but like, or you can interact them, worst case scenario if you get to them, but mainly stuff like deer you see in the trees, or animals that make noises, or birds and fish and stuff. You shouldn't be able to get too close, but fun stuff to make it more natural."

## What is there today
Sounds only: owl, cricket, fox, a branch falling (60-audio SND, audioTick), and rings on calm water where a fish rises (37-water-sim).
No animal can be seen. Rig and skinning: 11-rig.js, 12-human; instanced props 22-props.js; heat sight 35-heat.js; senses 53-sense.js;
sync 72-netsync.js, docs/PROTOCOL.md. The other branches with sounds: stream/audio.

## Work
1. **Deer**, the main one: one or two small groups in a night, seen between the trees at 30 to 80 m, grazing, walking, lifting the head,
   ears turning, freezing to stare. They hear and see people coming (quiet, dark and slow gets closer; running, light and noise send them
   off early), then bolt with real bounding leaps, white tail up, and are gone into the trees. Nobody gets nearer than about 10 m in
   practice. In a light their eyes shine back for a moment. A doe, a buck with antlers, now and then a fawn.
2. **Small ground animals**: a fox crossing ahead, a rabbit bolting from the undergrowth, a raccoon near the buildings. Few and quick.
3. **Birds and bats**: an owl on a branch that turns its head and glides off without a sound; roosting birds that burst out of a tree
   when someone runs under it or a gun goes off; crows at sunset and dawn; a bat or two against the sky. Songbirds only at dawn and
   before sunset.
4. **Fish**: shapes that hold in the current of clear shallows and dart away from feet and light, one that jumps in a pond with a ring
   and a splash. **Frogs** at ponds that go quiet as you come near and plop in. **Fireflies** and moths round lights, where it fits.
5. **Sounds with a place.** Each animal's sound comes from where it is (3D, muffled like the others): hooves, wingbeats, a deer's snort
   as it bolts, frogs, owl, fox bark, coyotes far off. Made by the sound lab like all others. Never so many that the night is no longer
   tense: silence is part of it. **When the monster is near, the animals go quiet or flee from it**: attentive players can read that.
6. **Fair play.** Everyone in a game sees the same animals in the same places (a friend says "a deer!" and you see it): from the night's
   seed and clock where possible, with the host's word for what startled them, in few bytes; correct after a late join, a reload and a
   change of host. Animals never block, push, trap or hurt anyone, are never in a doorway, and never hold up an AI person. In heat
   sight they are warm like real animals, smaller than people, so they can fool the monster for a moment; the AI monster may turn its
   head, never hunts them for long.
7. **If someone does reach or hit one**: it kicks free and flees. No killing, no blood, no hunting score. A thrown rock or a shot near it
   scares it off.
8. **Looks.** Real proportions and gaits, checked against anatomy: a deer that slides, floats, clips through trunks or bends wrong is worse
   than no deer. Fur colours that sit in the night. Own models made in code or CC0 with source and license in assets/CREDITS.md. Look at
   frame sequences of every gait from the side and front, in first person, at sunset, at night, by torch and in heat sight.
9. **Cheap.** At most about a dozen animals awake at once, instanced or skinned with one small shader, simple shapes far away, nothing
   simulated beyond ~120 m, fewer on phones. No measurable cost in frame time on the low setting; no new memory each night (test-gl-leaks).
10. An on/off is not needed. Tests in Node: a night long, animals stay on the ground and out of trunks, houses and deep water, never come
   within reach of a walking person, and two clients agree on them.

## Animals fool every sense (owner message 115, verbatim)
"Make sure that animals mess with stuff too. They are heat, life and noise."
- **Heat**: every warm animal glows in the Beast's heat sight and through a hunter's goggles, sized and shaped as itself. A deer behind
  brush passes for a crouching person at a glance; fish and frogs are cold and do not show.
- **Noise**: their steps, wing beats, calls and splashes are real sounds in the world, not decoration: they make waves in the Pale One's
  sound sight, rings on the monster's map like any sound of that loudness, and an AI monster hears them and may go and look. Startled
  birds and a bolting deer give away whoever startled them, hunter or monster; both sides, AI included, can use that.
- AI is fooled fairly: it may check an animal out, tells it is one when it gets a real look, and does not run after the same deer all night. AI
  hunters may start at a crack in the brush. Enough animals to make every sign doubtful, not so many that signs mean nothing.
- The host decides the sounds and heat that matter to play, so everyone in a game has the same deer in the same place.
- A Node test: an animal is in the heat list, its steps reach the AI's ears and the monster's map, and the AI lets it go again.

## In the films (owner message 378: "Birds freeze in the opening scene?")
The night's clock `G.t` stands still in the sunset and in the sunrise. The animals run on `wlfNow()` (34d) instead, which goes through both
and meets `G.t` exactly when the sunset ends. Anything new that flies, glows or walks by itself takes its time from there, never from
`G.t`. The first flock of crows flies home across the sunset, in both seasons; bats come down out of the sky as it gets dark.
Test: `scripts/test-film-birds.mjs` (places and wings frame by frame, through the sunset, the first of the night and the sunrise).

## Merging
- `86-hud-touch.js` drawMap calls `noiseMap(c, P, k)`; three-monsters has its own drawMap (`86c`), which draws `MMAP.pings` instead.
- With the weather of stream/sky, `wilCalm` follows `wxHush`, `noiseMade` uses `wxEar`, and `wildSeen` reads the moon through `senseMoon`.
- `50-ai.js`: one line at the start of the prowl's search (`wildCurio`).
