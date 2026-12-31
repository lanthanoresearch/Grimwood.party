# The four monsters (owner messages 342-345; the newest words win, and this file wins over older notes)

| | The Beast | The Pale One | The Skinwalker | The Shrike |
|---|---|---|---|---|
| Look | heavy, black hair, gorilla-like | white, skinny, starved | huge hulking beast that looks dead (NOT a deer, no antlers) | thin, long folded wings |
| Ability | heat sight | sound sight | turns into a human-shaped thing | flies |
| View with it on | red, warm bodies | ALL WHITE, only movement and sound | no change at all, no heartbeats | no change at all |
| Plain view (people's own = 1) | about 1.25: standard, so the ability pays | about .6: half the Beast's (363) | about 1.6: clearly better, it has nothing else | about 1.6 |
| Life at normal toughness | 700 | 560 | 850 | 450 |
| Blows | 1 | .85 | 1.1; as a human exactly a person's | .7; falling on somebody crushes them |
| Run | 8.6 m/s (19 mph) | 8.9 (20); sight on 9.8 (22) | 7.8 (17.5); as a human half, 3.9 | 7.1 (16) on foot; 10.7 (24) flying |
| Snap range | 5.2 m | 5.2; sight on 6.8 | 5.2; as a human a person's reach | 5.2 |
| Heat it gives off | full | full | barely any (about .15), in both forms | full |
| State | live | being changed to this | being built | after the Skinwalker |
Every kind has its own speed and its own life; no two are the same (345). All numbers stay in MTYPES (39b-monsters.js) and are easy to change.

## Sight without the ability (345)
"should be about what the humans see, but a bit better than normal, so they don't have any struggle." Nobody who plays a monster should fumble in the
dark; but the Beast and the Pale One are better off using their ability. Newer (363): the Pale One's plain eyes are half as good as the Beast's, and it can click at will. The Skinwalker and the Shrike see better in general because their view never changes.

## The Pale One
- With its sight on the WHOLE view is white, like fog or blank paper; sound and movement are drawn into it as echoes. Easy on the eyes, no flashing.
- What does not move and makes no sound is not there at all: no heart glow, no body, not even in the wave of its own click. Trees, ground and houses show in the echoes.
- With it on it is a little faster, leaps a little further, and snaps to people from a little further off.

## The Skinwalker
- True form: "anything huge hulking beast that looks dead". Bigger than the Beast, slower, the most life. "the deadly original".
- The ability button shifts it into a human shape and back: 2 to 3 seconds (2.5), seen and heard; it cannot attack during the shift.
- As a human: from afar the outline and the walk of a person (owner message 375: no clothes, the same dead hide as its own body); the nearer, the plainer that it is no person (35 m nothing, 15 m something is off, 6 m no doubt). Slower, far less dangerous,
  but it CAN attack: it hits like a human does, not like a monster.
- No change of view and no heartbeats, in either form. Barely any heat in either form.
- Nothing in the game gives it away from afar (no name, no mark, no word), and nothing hides the truth close by.
- AI people are fooled from afar and wake up to it as they come near; an AI Skinwalker uses the form to come close, then shifts.

## The Shrike
- Flies or walks as it likes, for as long as it likes: NO tiring, no cool-down, no rest. Full control: hovers, stops, turns on the spot (three-monsters.md part 3 for the feel),
  never like a plane. No sight of its own: no outlines, no heartbeats.
- The weakest, but it can crush people by falling out of the sky on them: the higher the fall, the worse; from high up it is death. A miss costs it a moment on the ground.
- Its wings are heard; roofs and thick trees are safety.

## Not copies of each other (owner message 365; after the Skinwalker is in, before or with the Shrike)

"Make sure the monsters have different preferences and different ways they fight." The kinds share one AI (50-ai monAI, 46c, 50d) and differ in numbers. Each needs its own: whom it goes for, how it comes, how it fights, what it does when hurt or shot at, where it likes to be, how it searches, what it does over a body (MULL_KIND in 50d exists for that), its own few attacks and movements. First thoughts, to be tried and measured:
- The Beast: goes for whoever it sees best by their heat, straight in, by strength: grabs, lifts, throws, smashes doors and cars, charges; hurt, it gets angrier before it gives way.
- The Pale One: goes for whoever makes noise, listens and stops, comes from the side or from above, quick slashes and away again, bites; light and loud sounds bother it; hurt, it breaks off and circles.
- The Skinwalker: patient, prefers somebody alone, follows at a distance as a person, strikes from close by; hurt, it changes shape or goes off to come back.
- The Shrike: from above, picks off whoever stands in the open, lifts and drops; keeps away from trees and houses.
Also two of the same kind in one night should not act alike (temper per monster, by its number).

**What the owner means first of all (message 366): the fighting itself must LOOK different.** The Pale One has exactly the Beast's moves. Each kind gets attack movements of its own (w366/moves for the Pale One; the Skinwalker and the Shrike when they are in). The table above about whom they go for and how they behave is "fine" and comes with it.
