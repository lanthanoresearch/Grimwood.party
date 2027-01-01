# Each monster at a level of its own (owner message 373)

"make sure that you can set all monsters difficulty, so you can have like the normal monster being ridiculous, or the white monster being weak ...
full customization."

- **Simple by default** (427, 428): one level for all of them, with the monsters in the setup and in the lobby's pop-up: Weak, Normal, Tough, Ridiculous, each a
  picture, and one line of words on what it means. With two or three monsters the switch **One level for all** stands over the cards; off, each card has the row
  for its own monster. Back on, the first one's level counts for all; off again brings back what each had.
- **Details** (a pop-up) has what a level is made of: life, how hard it hits, speed, eyes and ears, how clever (only while the AI may play it), its power, and in
  Survive the night whether it comes back. What differs from the level is lit; Undo changes puts it back. No numbers on any of it: the kinds differ, so a level
  means something else for each. The others in the lobby read the level. The public game has none of it.
- It was in two places before (Strength, AI and power for the game in Advanced options, and a difficulty of its own on each card). `mxFold` turns what an older
  save has there into the level. `opt.tough`, `opt.hard` and `opt.mnv` still work in the simulation, for tests and for older pages.
- **Random**: first in the list of kinds, for one or for all of them; Random can be (`SET.no`) leaves out kinds, and two always stay on.
- **The numbers** (`39bb-mon-each.js`, easy to change), by step Weak to Ridiculous: life 400, 700, 1100, 2500 times its kind's share; how clever Easy to
  Brutal; blows .7, 1, 1.25, 1.6; speed .9, 1, 1.07, 1.15; eyes and ears .75, 1, 1.25, 1.5. The kinds' own numbers (39b) stay underneath.
  Leaps, heals, grabs and kills in its hands are as they were; a Skinwalker as a person goes and hits as a person whatever is set.
- **In the code**: `x` in a plan's entry (39ba), `SET.each` whether each has its own (`mxEach`; for all, `mcPlan` gives everyone the first one's), `mx` on the night's setup and on the monster. Ask `hardOf(m)`, `monLife(m)`, `monBlow(m)`, `monMul(m, k)`, `monSen(m)`,
  `monSightOn(m)`, `monReturnOn(m)`, always with the monster: without one they answer for the game. Whatever comes from outside goes through `mxClean`.
- **Pages from before** know nothing of it. As guests they see such a monster right (the host reckons). If one of them plays it, its speed and eyes stay
  usual, since their page moves it too (`px` in `join`: this page knows). If one becomes the host, the monsters keep their life and go on as the game has it.
- With nothing set, a night is step for step the night it was (compared with the code of before: three kinds, five people, two minutes, same dice).

Tests: `test-mon-each` (part=1 in Node, part=2 the page).
