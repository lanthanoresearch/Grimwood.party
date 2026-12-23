# Stream: body-build (height, build, wits and feats that make different people)

## Owner's words (verbatim; also in docs/OWNER_REQUESTS.md)
Message 105: "Also, go ahead and fix whenever you're sizing your character's height and width or whatever. You're also like the line height, the text lines or whatever, adjust the entire page's height or whatever, so lock that in. And then also, whenever you're adjusting that, have another slider or another effect that gives you the amount of points you can have. So like if you increase something or decrease something, it gives you more points to use toward different things you want or less. Maybe like a point or two."

Message 106: "And whenever you get around to it, make sure that there's like a third thing that you can change when it comes to your person. So like, I don't know, make sure that like whenever you make your person bigger, like thicker or whatever, it'll increase his heat he gives off. A thinner person gives off less heat. Make sure that a taller person has advantages, but a smaller person, and make it where you can have like a height difference of 2 feet. Make sure that you can really go small and like hide in bushes and things on the map, and really like lock in the feats. Like, just make sure that it does stuff. If there's a third thing to show, like cognitive ability, I don't know, just something, make sure that they all intertwine together. That way you can build somebody who's not overpowered in one thing, but specialized, or you can make somebody who's specialized completely oppositely, or in another way, or just kind of rounded in all ways and not really great at anything. And just do a whole bunch of different stuff, and keep the option to randomize stuff. Just randomize a person. Make sure that going extremely short isn't super common with AIs or anything, and it has a lot of disabilities, but like you're not nearly as fast at all, but you also can hide easier. So just make sure a lot of different things work."

## Where things are
src/js/39-stats.js (heroStats, bodyMul: the one place that turns a person into numbers; the menu shows exactly what the woods do),
10-characters.js (FEAT, FPTS 12 points over six feats, random looks), 93-customize.js (the sliders, the points, the effect lines),
53-sense.js (how the monster and people notice someone: senseShape, senseCover, heat), 39b-gear.js (clothes: seen, heat, noise),
35-heat.js (heat sight as drawn), 11-rig / 12-human (the body drawn at a height and build).

## Work
1. **The page never moves while you drag.** On Customize, changing height, build or anything else must not change the height or the
   scroll place of the page: text that changes gets a fixed space (reserved lines), numbers have fixed width, bars change in place.
   Same at every size and text size, on phones upright and sideways. A test drags each slider end to end and fails on any movement.
2. **Three things shape the body**, each a slider with real costs both ways: Height, Build, and a third, **Wits** (sharp senses and a
   cool head against raw physical power). Wits high: notices sounds and tracks sooner, hears where the monster is more exactly, calmer
   (steadier aim, less shaking and noise when scared), quicker at careful work (bandaging, reloading, lighting, objectives), but less
   strength, stamina and toughness. Wits low: the reverse. A better idea is welcome if it is as clear, and every effect must be real
   in the simulation, not only a number on the page.
3. **Height covers two feet**: about 4 ft 9 in to 6 ft 9 in (the average stays in the middle), shown in feet and inches or metric.
   - Tall: longer stride and reach, faster, sees over grass and bushes, steps over more; seen and heard from further, harder to hide,
     hits its head on low things, a bigger target.
   - Short: much slower, less reach, strength and carrying, cannot see over cover; but really hides: bushes, tall grass, logs, under
     beds, low gaps cover far more of them, smaller heat, quieter steps. A very short person is hard to play, on purpose.
   - It is a real size in the world: eye height, hit shapes, cover, hiding places, doors, seats, climbing, being carried, wading and
     swimming depth, first-person arms and held things, clothes and hats, shadows, portraits, ragdolls. Adults at every height,
     natural proportions, never a scaled child.
4. **Heat follows the body**: thicker gives off more heat, thinner less, taller more, shorter less; the drawn heat sight, the AI's
   heat sense and the number on the page all use the same value, together with clothes.
5. **Points follow the body.** The body choices give or take a point or two to spend on feats: a body with more drawbacks than gains
   gives +1 or +2, a favourable one takes 1 or 2 (12 in the middle). It is shown right at the sliders ("2 extra points"), with the
   reason, in fixed space. If a change would leave more points spent than allowed, the page says so and takes them back in a clear,
   predictable way (never silently), and going back restores them.
6. **Feats do real things**, noticeable but never overpowering: go through all six, check each changes the game in ways a player feels,
   and that they work together with height, build, wits, clothes and kit. The page shows plainly what the whole person is good and
   bad at ("Hard to find, slow, weak"), and a few ready-made people to start from (Scout, Tank, Runner, Ghost, Hunter, All-rounder).
   Opposite specialists and an all-rounder must all be worth playing: no best build. Prove it with simulated nights (many seeds) per
   ready-made person: survival and usefulness within a sensible band of each other, no build above it.
7. **Randomize stays**: one button for a whole random person (looks, clothes and body, always a legal use of points), and one for only
   the body and feats. AI people get varied, believable bodies, mostly near average; extremes, above all very short, are rare.
8. **Old saves and other players**: looks saved before this keep working and look the same; missing values mean average; the server
   and every page clamp what they are sent, and points are checked by the host so nobody plays with more than allowed.

## Message 108 changes this work (newest, wins over anything above that says otherwise)
The page does not explain in words what height, build, wits, feats, ready-made people or gear do. It shows it: the stats change live
while the finger or mouse is still moving. See docs/work/show-stats.md. For this stream that means: no line of effects under a slider,
no "taller: ...", no "good at / weak at" sentences, no reasons beside the points. The number of points simply changes. A ready-made
person is a name and, when picked, the stats move. Anything a slider changes must be visible in a stat; if it is not, add the stat.

## Built (how it works now)
- Numbers: 39-stats.js only (`BODY_K` what each end of a slider does, `FEAT_K` what a feat point does, `PTS_K` points, `BUILDS` the
  ready-made people, `TALL_SPAN` the height range). Everything else asks `statOf`, `sizeOf`, `eyeY`, `reachOf`, `handsOf`,
  `scareK` (39c-body-sim.js).
- True height is `tallOf(ap)` (1 = 1.76 m). `ap.h` for a woman is stored against a woman's smaller frame, so old looks stay as they were.
- A look without `wi` was saved before wits: `cleanAp` gives it average wits and the build that draws the same shape (the ends of
  the Build slider are now drawn further out, `shapeB`).
- Wits for a player: sharp ears hear steps, breath and rustling louder, clearer and from further off (`earFor`, used by `sfx`), and
  nothing is drawn. The arc on the side a noise came from is a setting (Accessibility, "See where sounds come from", `S.hear`), off
  until someone turns it on. Plus nerve (aim, trembling, screams) and careful work. The woods have no footprints or tracks to notice yet.
- Hiding: 53-sense (cover against the size of the body, times the hiding stat). Lying under the cabin's table hides small people.
- Page: names and numbers only (message 108). One line for the points ("11 feat points", "2 left"), then the six ready-made people and
  the dice, then Height, Build and Wits, one line each: all in sight at once on every screen (scripts/test-cust-points.mjs). What the
  choices do is in "Your stats" (93b-stats-panel). Feats belong to the look they were chosen for (`wantFeats`): signing in, a newer
  look from the server or Undo can never bring back or overwrite feats of another look.
- Thin and heavy: 12b-build-shape.js adds what weight really does to the body model's two shapes when it loads (belly, seat, chest,
  shoulders, limbs, neck, cheeks); clothes share those shapes. Tall people are lean for their height and short ones sturdier, with
  heads nearer one size (`shapeOf`, `headScale`). Heavy arms hang outside the hips (11-rig). Leg and trunk lengths still scale as
  one: another leg ratio would need its own skeleton.

## Measured
- After the stats panel and the modes were merged: 18 nights again, worth of all six .93 (Ghost) to 1.03 (Scout, Hunter) (scripts/test-builds.mjs).
- Page: scripts/test-cust-still.mjs, no row, card or line moves on any tab (computer, phones upright and sideways, both text sizes).
  Every stat keeps its line on the smallest phone too: lines that came and went with what you carry moved the whole panel there.
- scripts/test-body-sim.mjs, crouched in tall grass 9 m from the creature: its eyes notice short / average / tall at 0 / .10 / .14 a
  second, its heat sight at .11 / .23 / .30. Five seconds of running: 22.2 / 26.1 / 26.9 m. Six rounds loaded: 3.5 s unwary, 2.8 average,
  2.2 sharp. Heat .62 small and thin, 1.37 big and heavy.
- scripts/test-builds.mjs, 42 nights with all six ready-made people in each (1 = the average of the six): worth of All-rounder .99,
  Scout 1.03, Tank 1.01, Runner 1.00, Ghost 1.01, Hunter .97 (staying alive .93 to 1.09, usefulness .94 to 1.07; luck about .06).
- AI people: 86% near average height, very short 1.1%, very tall 2.6%.

- Pictures from the woods (scripts/shots-body-night.mjs): in grass by night only the head and shoulders of a crouched short person
  show and most of a tall one; on a log, a bench, in the creature's grip and in water every size sits right; in 1.4 m of water the
  short are in to the neck, the tall to the waist. The creature's hands close at the chest at every height (checked in numbers too).

## What clothes still need (for the garments work)
- The drawn build now goes up to 1.7 times the model's heavy or thin shape (`shapeB`, passed as uMorph.y): check garments on
  b = 1 and b = -1 again (scripts/test-outfit-fit.mjs uses it). Poncho and ghillie suit measured the same as before.
- Seen in pictures (scripts/shots-body.mjs only=people set=clothes): the shirt shows through the shoulders of the thermal cloak on a
  tall heavy man and a little at the collar of the poncho on a short person. Hats, hoods, scarf and ghillie suit sit right at every height.
- The head bone is drawn up to 5% larger or smaller than the body's scale (`headScale`): collars and hoods that follow both chest and head.
