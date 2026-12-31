# Each monster at a level of its own (owner message 373)

"make sure that you can set all monsters difficulty, so you can have like the normal monster being ridiculous, or the white monster being weak ...
full customization."

- **On each monster's card** (setup, and the pop-up in the lobby): Difficulty, in one press: Same, Weak, Normal, Tough, Ridiculous. Same is as the game has
  it, and what everybody starts with. **More** opens all of this one monster: life, how hard it hits, speed, eyes and ears, how clever (only while the
  AI may play it), its power, and in Survive the night whether it comes back. Same there: as its difficulty says, or else the game. The card says what was
  changed; Put all back clears it. Its rows scroll, Put all back and Done stay in sight. The game's own Strength (Advanced options) says for whom it still counts. The others in the lobby read the level of each. The public game has none of it.
- **The numbers** (`39bb-mon-each.js`, easy to change), by step Weak to Ridiculous: life 400, 700, 1100, 2500 times its kind's share; how clever Easy to
  Brutal; blows .7, 1, 1.25, 1.6; speed .9, 1, 1.07, 1.15; eyes and ears .75, 1, 1.25, 1.5. The kinds' own numbers (39b) stay underneath.
  Leaps, heals, grabs and kills in its hands are as they were; a Skinwalker as a person goes and hits as a person whatever is set.
- **In the code**: `x` in a plan's entry (39ba), `mx` on the night's setup and on the monster. Ask `hardOf(m)`, `monLife(m)`, `monBlow(m)`, `monMul(m, k)`, `monSen(m)`,
  `monSightOn(m)`, `monReturnOn(m)`, always with the monster: without one they answer for the game. Whatever comes from outside goes through `mxClean`.
- **Pages from before** know nothing of it. As guests they see such a monster right (the host reckons). If one of them plays it, its speed and eyes stay
  usual, since their page moves it too (`px` in `join`: this page knows). If one becomes the host, the monsters keep their life and go on as the game has it.
- With nothing set, a night is step for step the night it was (compared with the code of before: three kinds, five people, two minutes, same dice).

Tests: `test-mon-each` (part=1 in Node, part=2 the page).
