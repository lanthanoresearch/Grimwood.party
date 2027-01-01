# Stream: how many monsters, when they wake, and a setup screen that fits every device

Owner messages 153, 154 (verbatim in docs/OWNER_REQUESTS.md). Wanted TODAY or tomorrow; built on stream/setup-tiles (picture buttons).

## 1. The monster never wakes after half the night
"the monster can't wake up more than halfway into a game ... if you set the game limit to 2 minutes, you only have the options to have
him wait up to a minute. If you have it set for 5 minutes, you only have up to 2 minutes. 3 minutes is not allowed."
- Only waits up to half of the night's length are offered (whole choices, never over half). Changing the length brings a longer wait down to the
  longest allowed one. A night without a limit keeps today's choices. The host's page AND the start of the night (castNight, 55-modes, saved
  setups, a restart, the public game) both hold to it, so no way in can start a night where it wakes too late. One function, tested in Node.

## 2. How many monsters: 0, 1, 2, 3
"You should also be able to have it where there is no monster ... how many monsters do you want? It should be 0, 1, 2, and I'd actually like you
to allow up to 3 monsters ... have it with the same slider as who plays".
- One row at the top of the monster part, the same kind of control as the rows beside it (who plays, how many people): 0 1 2 3.
- 0: no monster at all: nothing spawns, sounds, howls, wakes or is waited for; the rows about it (who plays it, wake, strength) hide; nobody
  can be made the monster and the wish to be one is not asked; each mode still works and ends rightly: Classic, Survive the night, Escape and
  Objectives go on (cold, hunger for time, the way out, dawn); Hunt the monster needs at least 1, so 0 is not offered there (say why in two
  words, do not just grey it). AI people do not act afraid of nothing. Achievements about surviving it do not unlock.
- 3: works like 2 does now (check every place that thinks of one or two: castNight, starts far apart, names, skins, map, end of the night, who won,
  picking several people as the monster, life bars, the results, AI hunting together, speed on a phone). When the second and the flying monster exist
  (stream/three-monsters), three means one of each kind: leave that easy. Measure the cost of 3 on Low; the people limit stays CAP().

## 3. The setup window fits every device
"hide the monster stats in the advanced settings and kind of reformat the whole window thing to actually be more appropriate for different
devices. Right now it's got gaps and it looks odd, it's not balanced or anything, but keep everything nice."
- The monster's strength and numbers (life, how strong, sees heat, howls and the like) move to Advanced options (since 427 and 428 they are a level in the monsters' own section: mon-each.md). The setup itself keeps the
  number of monsters, who plays it and when it wakes.
- Balanced columns without holes: on a computer and a big monitor the window grows with the screen, columns end at about the same height, no
  large empty areas, no list that scrolls while there is room; tablet two columns; phone sideways two; upright phone one. Same look, fonts, colours and pictures.
  Measure it: a test that fails when an empty area larger than about a sixth of the window is left between or under the parts, alone and with 2, 5 and 8 people.
- See it at 390x844, 360x640, 844x390, 740x340, 820x1180, 1180x820, 1280x720, 1920x1080, 2560x1440, in every mode, and look at every picture.

## 4. The amounts button (message 153)
"few, normal, many, a lot, and then it said your mix. And then as soon as I clicked something else, it like disappeared."
- `#sAll` has a button "Own mix" that only exists while the amounts differ, and tapping another one throws the mix away. Make it always there, called
  **Custom**, last in the row: tapping it brings back your last own mix; with none yet it opens the amounts in Advanced options. Few, Normal, Many
  and A lot never delete the remembered mix. Nothing in a row of choices may ever appear or vanish because of a tap in that row: check the others.


## Proof
test-side-setup (all its sizes) and test-modes stay green; new Node test for the wake rule and 0 and 3 monsters in every mode (a whole short night each); in the must-pass list.
