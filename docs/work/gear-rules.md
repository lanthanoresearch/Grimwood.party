# Stream: gear-rules (what you wear and carry works as you would expect)

Owner messages 133 and 134 (verbatim in docs/OWNER_REQUESTS.md; read them whole). This spec has their gear and character screen parts.
mode-rules.md has the modes, setup, open woods and joining; clear-screen.md the HUD, chat when dead, brightness, pitch black.

## The character screen: one place for one kind of thing (message 134; this shapes everything below)
- One list per kind of thing. Looking for a hat, you go to Head and every hat is there. No second menu elsewhere with other
  hats. Kinds, as few as make sense: Body, Face and hair, Head, Mask, Top, Over it, Hands, Legs, Feet, In your hands, Belt.
- Each list has the ordinary things, then a marked section "Power items": the ones that do a lot (Head: helmet, night
  vision goggles, heat vision goggles; clothing: ghillie suit, thermal cloak...; In your hands: the guns, heat decoy; Belt:
  first-aid kit...). You pick BOTH: an ordinary one and, if you like, a power one. Both picks are plainly marked, and it is
  plain which one you wear in a game with power items and which one without.
- A game that allows power items uses the power pick, otherwise the ordinary one: with guns not allowed you still have your
  second choice. Clothing, power clothing too, is allowed practically always. The host's choice: power items allowed or
  not, in the setup screen (this stream owns that row: it takes over the "start kit" choice, sKit / opt.kit, which old
  setups still carry: anything = allowed, no guns = guns not allowed, basics and torch only = not allowed). What is found in
  the woods is a separate matter (the amounts, mode-rules.md).
- The helmet and hat rule below is this same rule: hat picked, helmet picked as power item: in a game you wear the helmet
  and no hat; without power items the hat. The hat is kept in the character screen and shown greyed while the helmet is on.
- Simple to use with a thumb: few taps, no scrolling sideways through a dozen tabs, no explaining sentences. The person in the
  picture always wears what you are looking at.
- "None" is always a choice and always gives something: bare hands, bare head, barefoot.
  Barefoot: the quietest and the best footing of all, and the least protection. Gloves (new: a few kinds): protect the hands,
  cost some feel (hands work slower, less grip). Everything worn protects by its own amount against what makes sense for
  it (claws, cold, thorns and rocks underfoot, falls) and costs something (heat, noise, speed, being seen). Show it by the
  stats, balance it with scripts/test-builds.mjs so there is no single best outfit. Real bare feet and gloved hands, modelled
  to the same bar as everything else (stream/looks works on hands: keep yours in its own file).
- Saved people from before load with the same look and kit.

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
  It changes completely when another thing is picked or tapped: only the numbers that thing has, never a gun's numbers at
  zero or empty while no gun is picked. Remove gun, light and decoy rows from YOU. No explaining sentences (message 108 still holds).

## A woman's body
- Choosing it makes a significant difference: clearly slower, less strong, less agile (speed, strength, footing, and what
  follows from them), and far less body heat. It is shown in YOU like every other body choice. No extra points make up
  for the speed. The heat difference must be big enough to matter against a monster that sees heat, and to do nothing
  against one that does not. Measure both with scripts/test-builds.mjs and write the numbers here. AI people follow it too.
- Built (39-stats FEM_B), against a man of the same height, build and points: speed 5.3 instead of 6.3 m/s (-16%), strength
  72 instead of 100, footing 80 instead of 100, body heat 32 instead of 100. Feat points add on top for both alike.
- How far off the creature's heat sight finds someone goes with their body heat (53-sense: a tenth of its reach plus nine
  tenths times the heat), so a thermal cloak, coats and mud count for more too.
- Measured (`node scripts/test-builds.mjs set=alone heat=1|0`), standing in the open dark without a light: a creature with
  its heat sight on notices a man from 39.6 m and a woman from 21.1 m, and at 20 m makes her out 60% more slowly (0.184
  against 0.454 a second); with no heat sight it is 17.8 m and 0.101 a second for both, no difference at all.
- One AI person alone in the dark for 150 s, the same night once as a man and once as a woman, 36 pairs each: with heat
  sight she lives 5 s longer (luck 7), better in 16 and worse in 11; without it 2 s longer (luck 6), better in 14 and
  worse in 18. So over a whole night the heat about makes up for the lost speed and no more; it does not decide nights.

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
- Built (40b-belt-gun rules, sight and sound; 40c-belt-gun-mesh shapes). Three old crates with iron bands stand in every
  wood more than 230 m from the start, one near a building or wreck, two at burnt-out fires; one night in about 11 one of
  them holds the gun, else small finds. Host choice under Advanced options, Things to find.
- Measured (`node scripts/test-belt-gun.mjs`): 12 a hit; a person who holds it steadily from 12 m lands 63% of the belt and
  kills a normal creature (700) with about 90 rounds, a tough one keeps 25%; badly held from 18 m it leaves a quarter.
  Two people firing at once cost the page 0.12 ms a frame; firing adds about 770 bytes a second to what the host sends
  (rounds are counted by each page itself, damage and noise are gathered up).

## Rules
- Everything new is in What's new only when it is released; the legendary gun is NOT mentioned there (a surprise).
- Worn gear that the monster tears off, helmets and goggles on the body, hands and faces are also worked on in stream/looks
  (docs/work/worn-gear.md): keep mesh changes in separate functions or files so the two merge.

## How it was built (second round)
- Gloves (14h-gloves): their own shapes over the hand (thick hide, fat knit, cut fingers) with cuffs over the sleeve's end;
  the hand inside is never drawn as skin. scripts/test-gloves.mjs paints the skin magenta and counts it.
- Boots (14g-feet): closed round toes, the sole follows the upper, a tongue and laces of their own per kind.
- Helmet (39k-helmet): a pressed steel shell in worn olive paint, higher over the brow than the neck so a gas mask's
  eyepieces have room under it, a flared lip, a dark lining. scripts/test-worn-pairs.mjs measures masks against the lip as
  well as the shell, and first proves it would notice a helmet pulled down 14 mm.
- Goggles pushed up (39g gogPose, gogSeat): the bracket turns and slides back, so they lean on the forehead, the beanie or
  the helmet, measured for each head.
- Heat decoy (39i, 35-heat): in heat sight it is a solid warm body, not a glow. It is set up before you and to the right,
  the side the camera looks over; the camera comes up a little while you kneel at it.
- The legendary gun (40b mgHold, mgGlow): held at the hip beside you in third person, up in the corner of your own view in
  first person (narrower screens bring it in), its flash carries over from round to round instead of blinking.
- The character screen (93-customize seenAp): your person takes off what hides the page you are on (a coat on Top, a long
  one on Legs, hats and masks on Face and hair); the numbers stay those of all you wear. A choice is marked when it is on
  the person in the picture; a pick kept for other nights has a dashed edge. The thing card shows clothes as a close
  picture of you wearing them (95a PORT_CLOSE), made between frames.

## Correction by owner message 145 (newest wins)
- **Night vision goggles (and heat goggles) belong with the face things**: glasses, sunglasses, masks. One on the face at a time.
- **The helmet belongs with the hats**, as the better one: a power item in the same list. One on the head at a time. Goggles and a
  hat or helmet go together (face and head are two places) unless the two really cannot be worn at once.
- Every place that lists them follows: the character screen, the things to find, the power items rows, what you carry, the
  pictures. Things are shown by their picture first, with one short word; no walls of the same text.

## Message 168 (newest wins)
- **Both picks in every list that has power things** ("give everything that thing, like shirts"): the everyday one and the power one, shown as two marked places at the top of the list (Everyday, Power). A game with power things uses the
  power pick, otherwise the everyday one. A list without power things shows one pick only.
- **What the maker of a game decides about gear is short**: Guns (yes, no) and Other power things (yes, no). Never clothes, looks or bodies: "the maker should only really have control over ... guns. Other than that, they really don't
  need to have control over a ton of different things." Everything else a maker chooses is about the night itself (mode, land, weather, monsters, amounts).
- Not greyed out: picking one takes the other off (face-wear.md, message 168, point 4).
## How it was built (third round)
- Goggles are a face pick (`fg`: 1 night vision, 2 heat), the helmet a head pick (`sg` 2); 39e-wear-rules says what cannot be
  worn at once and the picture is crossed out with the reason above it. Older saved looks are carried over (splitPicks).
- The legendary gun is held in both hands whenever it is out, walking, crouching or firing (40b mgHold, 11-rig).
- Trouser legs (14g-feet CUFFS): the body's own hem is cut off straight at CUFF_Y and the leg goes on in a piece measured on
  the body's own triangles, which changes shape with it. Hiking boots have the trousers inside them, the others outside.
  `node scripts/test-cuffs.mjs` measures six bodies in all footwear and first proves it would notice cloth 12 mm tighter.
- Pictures of things: `node scripts/bake-thing-pics.mjs` after any change to how a thing looks (assets/ui/things.webp).
- Numbers of materials in 30-render: 33 corn, 34 dry stalks, 36 brass, 37 walnut, 38 army paint, 39 red enamel. A new one
  takes the next free number; two things sharing one is not an error anybody reports.

## Hands, back and belt (owner messages 241, 242, 318 to 324; newest wins, slots.md has the rules)
- What you carry has one place each: `39m-slots.js` is the only code that moves things between hands, back and belt; `39n-slot-looks.js`
  draws them there. Hands: what is in use. Back: one long thing. Belt: five loops, one kind of thing to a loop.
- On the belt are two kinds. To pull out whenever you like: revolver, flashlight, flare gun, knife, heat decoy, flares. For when somebody is
  hurt: first-aid kits and tourniquets; they wait and are never among the things to pull out.
- The heat decoy and the flare gun are belt things now, never the main weapon. A decoy is taken out with Belt and set up with Use, as before.
- Two rifles are never carried: the better loaded one is traded for the one you have. Nothing is dropped unasked: the prompt says "Trade".
- Nobody has a flare gun or flares for nothing. Those who did not pick one find them: some flare guns lie where the woods had only shells
  (54c flareLay), as many as the Ammunition amount gives.
- Tests: scripts/test-slots.mjs (every rule by name, then thousands of random moves), scripts/shots-slots.mjs (pictures, and how deep
  anything goes into the body), scripts/play-slots.mjs (on the real page by touch, keys and controller).
