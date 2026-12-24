# Stream: realism (hands, faces and people as real as they can be)

## Owner's words (message 118, verbatim; also in docs/OWNER_REQUESTS.md)
"Allow to chose right or left hand dominant. And also make hands and faces and everything as realistic as possible"

Read docs/work/characters2.md. stream/characters2 (unmerged, about 4,500 lines) has better hair, cloth, headwear, textures and monster sculpt and fur: start
from it, take what is better than what is live, and merge it with next2, garments and body-build (one human.bin bake: see garments' modest.mjs; no
nudity, no skin through clothes, message 104).

Message 120: "Make sure the hands are realistic. Right now, from the pictures, they look disturbing, to say the least." (Seen in pictures of the
phone held in a baked hand: swollen, sausage-like fingers, no wrist. That hand has been taken out; the phone floats alone. A hand comes back round it
only when it is the player's own real hand and looks right.)

What makes a hand look wrong, so check each: fingers too thick or all one width, no taper, no knuckle or joint shape, nails like stickers, no wrist or
forearm, waxy even colour, light that comes from nowhere, a grip that does not touch. Start from a real one (the MakeHuman hand at its full
resolution, or a CC0 scan), never from tubes.

## Order of work: what players see most, first
1. **Your own hands** in first person: they fill the screen. Real proportions, knuckles, tendons that move with the fingers, nails with an edge and a
   moon, creases at the joints and palm, veins, pores, dirt and small cuts, wetness, blood that dries. Fingers wrap what they hold with no gap and
   no finger through it: every weapon, tool, light, ledge, tree, the phone. Relaxed when empty, tense when gripping, shaking when afraid or cold.
2. **Faces** at talking distance, by torch and by moon: skin with depth (light softening through ears and nose), pores, uneven colour, stubble, brows and lashes
   as hairs, wet eyes that focus on what matters and dart, lids that follow them, lips and teeth that are not painted on. Real expression: calm, listening,
   strain, fear, pain, shock, dead. Mouths move with voice chat. No two AI people look alike; no doll stare, no wax.
3. **Bodies and movement of weight**: necks, shoulders and elbows that bend without pinching; breathing you can see; breath in cold air.
4. **Hair and clothes** as in stream/characters2, with wind, rain and wet looks ready for weather.md.
5. **The monsters** to the same bar.

## Bar and limits
- Judge by pictures next to real photographs in the mind's eye, never by lists: close-ups at 1 m, 2 m and 5 m of eight different people, all skin tones, both
  sexes, young and old, six lights; hands holding every item, first person, high and low quality. Anything that looks like a doll is not done.
- Detail costs only near the eye: far people cost what they do now, phones keep their frame rate and memory (measure before and after).
- CC0 sources only (GitHub, npm, PyPI reachable), recorded in assets/CREDITS.md. Never nude, never sexualised.

## Status (looks stream)
- Built, seen in pictures: hands (15h-near-hands, 15g-grip, scripts/human/bake_hands.py): real shape, skin map, a grip fitted to each thing held.
  Faces (16b-face, scripts/human/bake_faces.py): each person's own from their name, skin tone and sex; skin map with pores, lines, lips and brows; lashes as
  hairs; eyes that look at the monster or whoever is near, lids that follow; fear, strain, pain, scream, asleep, dead; the mouth moves with the voice chat.
  Bodies (16c-breath): shoulders that come down with the arms, breathing you can see, breath in the cold, hands that shake with fear.
- Pictures and checks: `node scripts/shots-realism.mjs [faces|feel|hands|check|all] [dir] [q=high|med|low]` (a minute).
- Your own hands in first person (15f-own-hands): placed in the picture itself, so they are in view on a wide screen, a phone on its side and upright, with
  whatever is held and with nothing; both hands on two-handed things; looking down you see whole arms and sleeves. `node scripts/test-own-hands.mjs` (in the gate).
- Close to flames (30-render lAt, lKn): people and held things level off instead of burning out, one torch or several.
  It works on what the eyes' own levelling (`lknee`, darkness.md) leaves of each light, by the same exposure (`uKp`), so nothing is held back twice.
- Skin over a night (15k-skin-state): wet from the water up to where it reached, drying in about 100 s; blood dries dark and dull in about 80 s.
- Both hands really close round a branch being broken off. (People do not hold on to ledges or climb trees in this build; if they come to, use gripAt in 15g-grip.)
- Cost, before (1830046) and after, scripts/perf.mjs on a loaded machine without a graphics card, so only processor time and only roughly: high 16.3 -> 17.3 ms a frame on
  average (worst frame 62-70 -> 43 ms); low with a phone's slow processor 136-147 -> 140-142 ms, the slowest frames alike. Downloads: 1.5 MB more (faces and hands).
  Real frame rate on a graphics card and on a phone, and memory in use, are not measured yet.
- Still open: the phone in a real hand; right- or left-handed (docs/work/worn-gear.md); guns are the weapons stream's; hats and glasses made for the plain head on the
  most unusual faces; a cloak's edge beside a raised arm hangs a little stiff; wounds that differ in place from hand to hand.
- In a real night: `node scripts/shots-realism-night.mjs [out=] [q=] [w=] [h=]` (own hands with each thing held, others at 1.2 and 3 m).
- With the body shapes, weather and the edge of the world (after next7): a near face and the hair on it are made for the very shape of the body under the clothes (`headShape` uses 12b
  `morphOf`), hair and beards go with the size of the head (39c `headScale`, 19p `uHs`), rain wets hair, coat and hide as it wets skin and cloth, and what the river has soaked gets
  no darker in the rain. A severed head keeps its own face. Own hands are checked for the shortest and the tallest, standing, crouched and lying.
