
# Spec: balance (body size shapes the stats; a monster people can kill)

## Owner's words (verbatim, message 64 in docs/OWNER_REQUESTS.md)
"Make sure that scaling your person's height and weight has effect on the attributes or whatever, like his speed and stamina and
stuff like that. Thicker person means he's going to be stronger, but a little bit slower. Taller means he's going to be faster, but
maybe a little bit more unsure of his feet or a little bit not as strong. I don't know. Just scale it."
"Make sure the monster is significantly easier to kill so that it's possible that people can kill it, but that the life will fill
all the way back up."

## Work
1. Body size feeds the live stats (39-stats.js heroStatsOf, cached by kit plus feats: add height and build to the cache key).
   - Heavier/thicker build: more strength (melee damage, carry, shove, struggle-free, resist knockdown), a little slower top speed
     and acceleration, a little more stamina drain when sprinting.
   - Taller: longer stride so a little faster, sees over tall grass (maps.md), a little less sure-footed (balance recovery,
     stumble chance on rough ground; motion.md), a little less strength than the same build shorter.
   - Shorter/lighter: hides better in tall grass, quieter, nimbler turns, less strength.
   - (Since messages 105/106 the ends go further and there is a third slider, Wits: see body-build.md and 39-stats BODY_K.)
   - Effects are modest (about +/-8% at the slider extremes, none at the middle) so no shape is a trap. Show them in customize
     next to the sliders, the same way feats and kit show their stat deltas, in the chosen units. Bots and random characters
     get them too. Feats stay the main way to spend points; "Build from scratch" starts with no feat points spent.
2. The monster can really be killed by people who work together, and its life refills.
   - Tune the monster's life, armour and the hunters' damage (guns, fire, blades, clubs, traps, falls, drowning) so a group
     that coordinates (see strategies.md) can kill it in a normal night; a lone hunter rarely can. Measure with scripted
     balance runs (several team sizes, AI and scripted hunters) and record the numbers in this file: target roughly a third
     to half of evenly matched nights end with the monster dead when the hunters fight back well.
   - Its life regenerates all the way back to full when it is left alone for a while (after a short delay with no damage,
     faster while feeding or hidden), so hit-and-run alone is not enough; the HUD shows it filling.
   - Two monsters: same rules for each.
3. Tests: a stats test (height/build extremes produce the expected signed deltas, the middle is neutral, live update while
   customizing, kit dropped changes stats live), and a balance harness that prints win rates and time to kill.

## Measured (stream monster-combat, fix round 1)
`node scripts/test-balance.mjs node=1 teams=2|4 nights=2 secs=360 kinds=armed|found` (whole nights in Node, every
hunter and the monster played by the AI, the first 6 minutes of a 20-minute night; Normal toughness: 717 life with
2 hunters, 753 with 4). "armed": the hunters start with an axe, a revolver (6 rounds), a pitchfork and a shotgun
(2 shells) in turn, brave and loyal; "found": their starting kit, weapons only from the woods.

| night | before the fix (10 s / 48 s regen, AI fled at 5.5% of life, team sizes not real) | after |
|---|---|---|
| armed, 2 hunters | 0 of 3 dead, full life by dawn every night | 1 of 2 dead (at 121 s); the other ended at 345/717 |
| armed, 4 hunters | 0 of 3 dead | 1 of 2 dead (at 119 s); the other ended at 499/753 |
| found, 4 hunters | 0 of 3 dead | 0 of 2 dead (729/753, 753/753): unarmed hunters rarely can |
| found, 2 hunters (earlier builds of this round) | 0 of 3 | 0 of 3: twice it killed both hunters, once dawn came with it untouched |

So a team that fights back with real weapons kills it in about half the nights, and wounds stay: nights it survived
it was still at half to two thirds life at the 6-minute mark. A lone or unarmed team rarely does. What changed:
healing waits 30 s and takes about 4 minutes for a whole life (it still fills all the way up); the AI monster leaves
only after a hard wound and comes back still hurt; the harness brings in enough hunters for the team size (a solo
night has only two) and gives guns what a gun found in the woods holds. Tests: scripts/test-monster-life.mjs
(healing, spread of damage, fired guns), scripts/test-monster-combat.mjs (regen). The machine these ran on was
heavily loaded (6-15 minutes of real time per night), so the sample is small: run more nights before retuning.

## The four difficulties (owner message 251)
`TEMPER` in 50-ai.js holds what a difficulty changes in the AI monster: how long it rests, when the first hunt starts, how much pain it takes
before it breaks off, how well it sees and aims, how much it plays games. It never knows more than it has seen, heard or smelled: on Brutal it only
wastes no time with what it knows. `node scripts/test-difficulty.mjs n=6 secs=420 seeds=1,2,3 hard=0,1,2,3 check=1` plays whole AI nights.
First measurement, six people, seven minutes, woods 1: Easy 3 dead, Normal 5, Hard 6 (the last after 6 min), Brutal 6 (all within 83 s). Before: Normal 1, Brutal 4.

## Left for dead, lives, and a warier monster in Hunt (owner messages 264, 266)
**Left for dead** (`LEFT` in 50c-left.js): each time somebody goes down it is decided once whether the AI monster leaves them: about 70 / 60 / 45 / 25 in a
hundred (Easy / Normal / Hard / Brutal). It goes for somebody else, or on the easier nights often back into the dark, and it may come back later for
one nobody helped. A deadly blow only brings them down in about 80 / 65 / 40 / 15 in a hundred. Shooting or stabbing it from the ground draws it back. A
person playing the monster is not touched. `node scripts/test-left.mjs` checks the shares, `node scripts/measure-left.mjs` plays scenes.
**Over somebody on the ground** (`MULL` in 50d-over-the-dead.js, owner message 360): the AI monster cannot tell whether whoever it struck down is dead. It
used to know, and turned away that instant, which told everybody. Now it is gone within 2.5 s in about 20 / 25 / 40 / 60 in a hundred (Easy / Normal / Hard /
Brutal), and stays 14 / 10 / 6 / 2 s in the middle of 60 deaths with nobody else near, 50 / 35 / 25 / 8 s or more in one of ten, and never over 95 / 80 / 50 / 28 s for one body, coming back included. It strikes,
stamps, lifts and shakes, drags, pushes, sniffs, stands and listens, goes round, looks up, walks off and comes back, in no order and never one thing twice running.
Nothing that chooses for it asks `alive()`: somebody living who lies still gets the same. People near by, light, shots and screams call it off by chance (within
4.5 m at once), a blow or a shot always. Somebody it let go of who bleeds to death near it means nothing to it, and when the one it stands over dies it does not notice. `MULL_KIND` gives each kind of monster its own temper by a row of
numbers (m.mtype). `node scripts/test-over-dead.mjs` (parts) checks it, `node scripts/measure-over.mjs` plays whole nights, `node scripts/shots-over-dead.mjs` makes the pictures.
**Lives** (55e-lives.js) are one in every mode, Hunt too, unless Advanced options says otherwise; the public game has no end of them.
**Hunt** (`WARY` in 50c-left.js): the AI monster does not walk into guns that point at it or into several armed people together. It circles, keeps to cover and
picks who is alone, looks away or has an empty gun, but never waits longer than about 24 / 15 / 9 / 4 s for that. `node scripts/measure-hunt.mjs` plays whole hunts.
Measured with four AI people with full revolvers, with the wariness against without. Normal, seven woods (1-6 and 8): the people win all of them both ways; 7 attacks against 12, 3 people killed
against 2. Woods 1-3 alone looked worse with it (1 attack against 6), woods 4-6 and 8 did not (6 against 6, 3 killed against 1): too few to say it is more or less dangerous. Woods 7 and 9 were cut off
on one side each and are left out. Brutal, three woods: it wins one against none, 5 killed against 2, 4 attacks against 6. An earlier, longer wait (36 / 26 / 17 / 7 s) gave fewer attacks on both (2 and 3).
Without guns it killed all four in five minutes on Normal (one wood).
Measured again from the moment it meets them (`near=60`: it starts 60 m away), Normal, woods 11-16, each with and without: with the wariness it lives longer in all six (115-218 s, on average
165, against 73-109, on average 82) and gets to attack 6 times against 1; one person killed on each side. So it is no less dangerous for it, and the hunt lasts about twice as long. Four AI people
with full revolvers still win every one of them on Normal.
The Pale One (`mk=p`, Normal, woods 11-14, `near=60`): 90 s on average with the wariness against 106 without, 3 attacks against 4, nobody killed on either side: no difference to speak of.

## Helpers who leave the game to you (owner messages 164, 289)
Whole nights in Node with `node scripts/measure-goals.mjs` (one Beast, five hunters, four goals, up to 15 minutes). The player stands still ("idle"), or knows every place, does the work and
fights as the AI does with half the hits ("good"), or everybody is an AI person ("none"). Before / after AI people had to find things and left the goals to players:

| Objectives, Normal, woods 1-4 | goals done | parts by the player / by AI | who gets out |
|---|---|---|---|
| idle, no monster | 13 of 16 / 3 of 16 | 0, 19 / 0, 10 | 14 AI people / nobody |
| idle, a monster | 12 of 16 / 0 of 16 | 0, 18 / 0, 5 | 3 / nobody |
| good | 10 of 16 / 7 of 16 | 5, 11 / 7, 2 | the player in 2 of 4 / in 2 of 4 |
| good, all alone (after) | 0 of 16 | 4, 0 | nobody |

So left idle the goals stay undone, a player who does their part gets out as often as before, and without helpers they do not: what helps is that the monster has others to think of, light, eyes
and guns. Good by difficulty, before / after: Easy after only, three woods: out in 2 of 3, 8 of 12 goals. Hard, woods 1-8: goals 11 / 6 of 32, the player out in none / none (one earlier run of the same rules got out
of wood 1 after 321 s). Brutal, woods 1-8: goals 4 / 1 of 32, none / none out, and in woods 4-8 the nights are shorter (93-165 s against 117-376 s). So the measured player does not win on Hard or Brutal, and did not
before; whether a really good person can is not shown by this.
Escape, woods 1-4, good: out in 4 of 4 nights before, somebody out in 3 of 4 after (first out after about 250-300 s; before 185); idle: 13 AI people out before, 7 after, nearly all once the player was dead.
Hunt, six woods, good: the people win none before and none after (the measured player is no better a shot than the AI); two of six last the whole 15 minutes now, none before.
The numbers are small and one night differs much from the next: read them as directions.
Measured again by a second pair of eyes (woods 21-26, Normal, good), after three changes: few helpers stay together and with a player who is on the move instead of splitting up, they may be one part ahead
of players who are out looking, and the measured player goes and lights a torch that went out (before, it stood waiting at the signal fires, so older "good" lines are too low on both sides):
before 16 of 24 goals in 15 minutes, parts 6 by the player and 18 by AI, the player dead in 4 of 6 nights and out in 1; after 9 of 24, parts 11 and 6, the player dead in 3 of 6; with the whole 20 minutes
of the night he gets out in 2 of the 3 he was still alive in. So it takes longer, he does most of it, and he fares no worse.
Hard, woods 21-30, whole nights, after: 9 of 40 goals, somebody out in 2 (the player in 1, after 731 s). So Hard can be won, but this player seldom does; before, woods 21-26 in 15 minutes and with the
old measured player: 11 of 24 goals (14 parts by AI, 5 by him), he himself never out. Escape, woods 21-26, Normal: the player out in 4 of 6 before and after, AI people out 16 before, 4 after.
**When AI people may do a goal** (`HELP_T` in 55i-help.js): six seconds of a player standing at it, a part done or begun by a player, players out looking (one part ahead of theirs at most), or left for 170 / 240 / 330 / 430 s (Easy / Normal / Hard / Brutal) and then at
most a third of the night's goals. With no player left alive they go on after 110 / 150 / 190 / 230 s, so the night ends. **The monster's last third** (`helpMon`): a blow of an AI person counts in full
down to 45 % of its life, then less, 6 % from a third down, while a player is among the hunted.
