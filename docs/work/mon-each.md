# Each monster at a level of its own (owner message 373)

"make sure that you can set all monsters difficulty, so you can have like the normal monster being ridiculous, or the white monster being weak ...
full customization."

- **Two rows** (438): Life (Weak, Normal, Tough, Ridiculous, with pictures) and When AI plays it (Easy, Normal, Hard, Brutal), with the monsters in the setup and in
  the lobby's pop-up. Simple by default (427, 428): the same for all of them. With two or three monsters the switch **The same for all** stands over the cards; off,
  each card has the rows for its own monster. Back on, the first one's count for all; off again brings back what each had.
- **More** (a pop-up) has whether it has its power, and in Survive the night whether it comes back. No numbers on any of it: the kinds differ, so a step means
  something else for each. The others in the lobby read it on one line. The public game has none of it.
- Speed, eyes and ears, and how hard it hits were settings until 438 ("Life and brutally are enough"). They are gone from the page and from the night. There is no
  setting for jumps either.
- It was in two places before (Strength, AI and power for the game in Advanced options, and a difficulty of its own on each card). `mxFold` turns what an older
  save has there into x. `opt.tough`, `opt.hard` and `opt.mnv` still work in the simulation, for tests and for older pages.
- **Random**: first in the list of kinds, for one or for all of them; Random can be (`SET.no`) leaves out kinds, and two always stay on.
- **The numbers** (`39bb-mon-each.js`, easy to change), by step Weak to Ridiculous: life 400, 700, 1100, 2500 times its kind's share; how clever Easy to
  Brutal. The kinds' own numbers (39b) stay underneath.
  Leaps, heals, grabs and kills in its hands are as they were; a Skinwalker as a person goes and hits as a person whatever is set.
- **In the code**: `x` in a plan's entry (39ba), `SET.each` whether each has its own (`mxEach`; for all, `mcPlan` gives everyone the first one's), `mx` on the night's setup and on the monster. Ask `hardOf(m)`, `monLife(m)`, 
  `monSightOn(m)`, `monReturnOn(m)`, always with the monster: without one they answer for the game. Whatever comes from outside goes through `mxClean`.
- **Older saves and pages**: one step for everything (`l`) is read as life and how brutal; `d`, `r` and `s` are left out. A page from before reads `t` and `h` right. This page
  no longer says `px` when it joins, so a host from before leaves its speed and eyes as usual.
- With nothing set, a night is step for step the night it was (compared with the code of before: three kinds, five people, two minutes, same dice).

Tests: `test-mon-each` (part=1 in Node, part=2 the page).
