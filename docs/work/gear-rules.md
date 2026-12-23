# Stream: gear-rules (what you wear and carry works as you would expect)

Owner message 133 (verbatim in docs/OWNER_REQUESTS.md; read it whole). This spec has its gear and character screen parts.
mode-rules.md has the modes, setup, open woods and joining; clear-screen.md the HUD, chat when dead, brightness, pitch black.

## Goggles
- Night vision goggles switch on and off while worn (a key, a touch button that is there only while you wear them, a line in
  Controls, reassignable like the others). Off: they sit up on the forehead and you see normally. A small click each way.
- Heat vision goggles for people: same slot and same switch, chosen as starting gear AND found in the woods, with their own
  look (not the night vision mesh recoloured) and their own picture (people's, monster's, animals' warmth, fires, warm decoys;
  not through walls or trunks; plain terrain is hard to read: that is the price). Reuse the monster's heat pass (35-heat).
  AI people use and pick up both sensibly. Host's item choice lists them. In the network state and the balance tests.

## What can be worn together
- One rule table in one place, used by the character screen, the start kit, AI people, random people and cleanAp (an old
  save or another player's page can never bring in an impossible set).
- Helmet and hat: never both. Choosing the helmet shows the hat as None and greys the hat choice out, saying why in a few
  words. The hat you had is remembered: take the helmet off in the character screen and it is back. In a game you join
  with the helmet only: if it comes off there is no hat under it.
- Masks: one at a time (hockey mask, gas mask, ... are one choice already; keep it so). Goggles go OVER a face mask and must
  look right on every one of them; helmet over masks without anything poking through. What cannot be made to fit cleanly is
  not allowed together, and the choice is greyed out with the reason. Hood of an outer layer with hats and helmets: same.
- Test every pair of head things (hat, helmet, goggles up and down, face, hair, hood) by picture on several heads, and by a
  script that measures one mesh through another. Look at every picture.

## Boots
- Work boots, trail runners and hiking boots have clearly different shapes, soles, laces, heights and materials, seen at
  character screen and at play distance. Nothing of the foot or trousers pokes through.

## Heat decoy
- Setting it up takes at least 5 seconds of holding Use, crouched over it, with the person's hands working on it and it
  unfolding in stages; letting go keeps how far you got or folds it again (choose what feels right). It never pops up.
- Then it warms up, runs for its time (the number the stats show), cools and dies away over some seconds. After that it
  stays standing there, cold: a creepy still figure in the dark for the rest of the night. AI and monster rules follow.

## The character screen
- The numbers and the up/down amounts never touch or cover a stat's name, at any text size setting and any screen size
  (the owner sees them clash on the left at larger text). Test by measuring boxes at every text size on 640x360, 844x390,
  360x740, 1280x720, 1920x1080.
- Two clearly separate parts: YOU (what the body, points, clothes and shoes do to your person: up and down amounts are right
  here) and THE THING YOU HAVE PICKED (its own name, picture and its own plain numbers: a gun shows range, damage, rounds it
  holds, how fast it fires; a light how far and how long; a helmet what it stops; and so on). The second part has no up/down
  amounts and must never read as a bonus to the person: a gun found in the woods is exactly as good as this one.
  It changes when another thing is picked or tapped. No explaining sentences (message 108 still holds).

## A woman's body
- Choosing it makes a significant difference: clearly slower, less strong, less agile (speed, strength, footing, and what
  follows from them), and far less body heat. It is shown in YOU like every other body choice. No extra points make up
  for the speed. The heat difference must be big enough to matter against a monster that sees heat, and to do nothing
  against one that does not. Measure both with scripts/test-builds.mjs and write the numbers here. AI people follow it too.

## The legendary gun
- One automatic gun with a 100-round belt or drum, 10 rounds a second, no ammunition for it anywhere else. Super rare: never
  more than one a game, in most games none; the host can choose Never, Rare (normal) or Always. It lies somewhere worth
  finding (a wreck, a crate, a forgotten camp), different every night, never next to the start.
- A full one, fired by someone who manages to keep most of it on target, kills a normal monster (life 600-800) and little
  more. It is a beast: strong climb and wander while firing, slower to carry and to turn, both hands, very loud, a muzzle
  flash that lights the woods and gives you away. Belt, bolt, shells flying out, smoke, sound that fits: a real gun design,
  no brand. It feels great on a phone too. Hits on trees, ground and water show. Friendly fire follows the setting.
- 10 shots a second must not cost frames or flood the network: measure both.
- Older branch stream/weapons (db062c5) adds a rifle to GUNS: keep GUNS open to more guns. Put new gun code in its own file.

## Rules
- Everything new is in What's new only when it is released; the legendary gun is NOT mentioned there (a surprise).
- Worn gear that the monster tears off, helmets and goggles on the body, hands and faces are also worked on in stream/looks
  (docs/work/worn-gear.md): keep mesh changes in separate functions or files so the two merge.
