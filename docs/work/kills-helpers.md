# Stream: a creature that never kills the same way twice, and helpers who leave the game to you

Owner message 164 (verbatim in docs/OWNER_REQUESTS.md). All Node first; pictures only of new kills.

## 1. How it kills
Measure first: 30 AI nights, share of each death in MON_DIE (46c), and which the player sees done to themselves and to others. Then:
- The AI creature chooses by place and moment (near a trunk: thrown into it; at the rim or a cliff: over it; on a roof or in a tree: leaps down; someone lying: stomp; two together: one thrown at the other;
  a person alone: carried off; something heavy near: clubbed) and keeps in mind what it did: the last two ways are not used again while another fits. No way above about a quarter of all deaths.
- The two finishing moves from the hold get company (at least three more, each with its own beginning, hit, end, sound and camera, and different for front, back and lying): no nudity, no more gore than now.
- The single quick blow that ends it all stays for people who are badly hurt; a healthy one has a fight first (tear loose, a friend's hit frees them), as now.
- A player as the creature gets the same choice by how they hold and press, not at random.

### Named by message 165 (the finishing moves from the hold and the blows that end it)
Crushed in its hands until they stop moving; head swiped off by a claw; head pulled off; squeezed until the head comes off; pulled in two; mauled in two (claws, on the ground). With the ones above: many, each
seen now and then, none by habit.

## 1b. People hurting people, and more weapons
"include things for friendly fire like you shoot someone in the head, or you hit them in the arm, or you accidentally decapitate them, and add more weapons like machetes, and make sure that you can cut one of your friends in half".
- What a hit does depends on the weapon and where it lands (head, neck, arm, leg, trunk), the same on the creature where it fits: a shot to the head kills, one to the arm cripples it (drops what it holds), an axe or
  machete can take an arm or a leg, the neck, and (machete or axe, a full swing at someone badly hurt or lying) cut in two; a pitchfork pins and pierces, a stick bruises and breaks. The game has severed parts, torn bodies and
  wounds: use those. Each its own line on the death screen and in the results. Friendly fire on and off is the host's as now.
- New: machete (one hand, quick, cuts brush and limbs; lies in barns, sheds, cabins). Look at stream/weapons (rifle and others) and take what is ready.
- **Start with anything**: every weapon there is can be chosen to start with (character screen and the host's rows): stick, pitchfork, machete, axe, bar, knife, rock, guns. Guns: empty at the start except in Hunt, see hunt-chat.md (messages 165, 166: two kits, Hunted and Hunter).

### Many weapons, each with its own reason (message 169)
"players can have like a ton of different things. Like they can have knives, machetes, pitchforks ... A torch, you can't relight it very easily, but there should be a burn factor, so additional damage when you use it as a weapon compared
to the flashlight, which is really just a hard item. Make sure damages are balanced out."
Today (WPN and MON_MELEE in 40-sim.js, damage to people / to the creature, seconds a swing): fist 6/1.5 .65, torch 9/6 .6, flashlight 7/4 .6, stick 16/5 .75, bar 25/18 .78, pitchfork 38/30 .85, axe 52/45 1.15, rock 15/8 .7. WPN.torch
has fire:1 and nothing reads it. Start from these and measure; the numbers below are a first guess, not a law.
| Thing | Good at | Price |
|---|---|---|
| Knife (new), about 20/14, .5 s | quickest; from behind or while held it counts far more (cuts you loose) | shortest reach |
| Machete (new), about 34/26, .75 s | one hand free for a light; cuts limbs, brush | loses to the axe in one blow |
| Hatchet (new), about 36/28, .85 s | one hand, flies true when thrown | short |
| Axe | the hardest single blow | both hands, slow, tiring |
| Pitchfork | longest reach, keeps it off you, pins | both hands, weak when it is inside your reach |
| Shovel (new), about 28/20, .95 s | reach and stun | both hands, loud |
| Sledgehammer (new), about 48/40, 1.3 s | staggers it, breaks doors and boards | heaviest, slowest |
| Bar | opens things, solid | loud |
| Stick, rock | everywhere, quiet, throw | weak, stick breaks |
| **Burning torch**, about 9/6 and **burns: about 4 a second for 3 s** | fire: it flinches and shies back for a moment, dry clothes smoulder; light and warmth | each hit eats flame (about 20 s of it) and one in
  five puts it out; it **only lights again from another flame**; rain and water put it out; it gives you away |
| Torch that is out | a short club | no light |
| **Flashlight**, about 11/5 | just a hard thing in the hand; its light goes on and off as often as you like | no burn; a hard hit makes it flicker, many break it |
- Burning: one state on whoever is hit (people too with friendly fire), does not stack, rolls out in water or rain, small flames and smoke on the spot, singed coat afterwards, its own sound. The creature under fire breaks a hold more often
  but never runs in circles; three people with torches must not lock it in place (it gets used to it: half the flinch each time within 20 s).
- No best weapon: scripts/test-weapons-balance.mjs plays each one against the creature and against a person (damage per second, per tiredness, reach, how often it got you killed) and fails when one beats another at everything. Every one is
  modelled, held, swung, stowed and thrown as itself, has its picture in the lists, lies where it belongs (knife: kitchens; shovel: graves and barns; sledge: work sites; hatchet: wood piles), and AI people use it sensibly.
- The character screen shows no numbers for things (message 149 stands); what a weapon is good at shows by three short words at most.

## 2. Helpers
"they're not doing the game for you, they're not completing all the missions ... they're going to help you and stuff, but ... it matters what you're doing."
Built in 55h-know.js (what each person knows), 55i-help.js (when AI people may do a goal, guarding, the last third of the monster's life) and 51b-lookout.js (ladders);
numbers in balance.md, `node scripts/measure-goals.mjs`, `node scripts/test-seekers.mjs`. There are no doors that open in this game, so nobody holds one.
Measure first: objectives, Escape, Hunt and Classic with a player who does nothing and one who plays well: who does what, who wins, how fast.
- With people playing, AI helpers do not finish goals on their own: they go along, carry, light, guard, look around, tell what they saw, hold a door, and do a part when a player started it, is near it or asks (a ping).
  Two people's jobs need a person. Left idle, the goals stay mostly undone (at most about a third of them, slowly) and the night goes badly; with a player who does their part the helpers clearly help.
- Hunt: they fight beside you and shoot badly enough that the last third of its life needs you. Escape: they look for flares and tell, they do not lead you by the hand. They still run, hide and save themselves believably.
- Nights with only AI people around one player stay winnable for a good player and lost for one who does nothing; the difficulty levels (hard-find.md) scale it.
- Keep balance.md's numbers up to date, and test both halves (scripts/test-kill-ways.mjs, scripts/test-helpers.mjs).
