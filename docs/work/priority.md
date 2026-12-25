# Priority list (owner message 245: every new wish gets its place here)

**Live since 8:00 PM Central, Dec 24: the second update** (weapons, loot, climbing monster, headshots; build 18c723015d29, commit 3f80f5d; before it: backup/live-before-weapons).
**Live since 9:4x PM Central, Dec 24: the controls with all their settings** (fix/inputs 0be16a7; published 724a093, build a47bc26ffc98; before it: backup/live-before-controls).
**Published 11:31 PM Central, Dec 24: the paper map and the square on the phone** (fix/map-release 11a4eb8, d906dba, build 157375cadac0; before it: backup/live-before-map).

**14 credits left (332, 11:55 PM Central Dec 24).** Winter and voices go out together with one full check; carrying waits, saved. Where everything lies (pushed as backup/wip-*): carrying = wip-pick + wip-kit, both built, not joined; next step: the joining prompt in docs/work/what-you-carry-next.md; bodies = wip-ragdoll, wip-crawl; person/monster/either = wip-pubrole; public game = wip-pub; voices = wip-voice; winter = wip-winter.

**ONLY THESE for now (330): the paper map, summer and winter, and how picking and carrying work. The voices are finished because they are nearly done. Everything else is paused (bodies, crawling, person/monster/either, public game, chat), to spend the owner's credits on these alone.**

**FIRST, before everything else (329): what you pick and carry (317 to 324, 327), louder voices with the sliders (326), the paper map with grid squares matching the phone (314). Each goes out as soon as it is safe; everything else waits for the machine.**

**Next, each by itself as soon as it is safe:** voices and sliders (326), Summer/Winter with fires and frost (313, 316), the paper map and grid squares (314), the public game moving you by itself (279).
**Beside the controls, out by itself as soon as it is safe (msg 326):** voices from other players much louder and all equally loud, a slider for each kind of sound, Back to normal (docs/work/sound-mix.md, fix/voice). Then the better sounds and music (stream/audio) on top.
**Right after the controls (msgs 317 to 324):** what you pick (one list per kind, a page for the points, a gun and an ordinary weapon and which you prefer, belt things) and how you carry it (hands, one long thing on the back, five loops on the belt), the same on every device; no guns / nothing at the start; the Gatling gun's own choice. docs/work/character-lists.md, slots.md; fix/pick, fix/kit. Takes the place of the old slots item (241, 242).

1. ~~Clear screen, fences, roofs, names~~ (msgs 236, 238-240): LIVE Dec 24, 1:28 PM CT.
   (part of 2, before it goes live) End map only paths and an X for the dead (msg 250); the difficulties: Brutal a massacre, by what it really knows (msg 251). Controller and all: a loaded gun aims with the other trigger, an empty one throws with it and hits with the first (msg 252).
2. **Things and weapons** (msgs 133, 134, 146, 165, 169, 230, 243, 244): Gatling gun that is really overpowered and that the
   monster is terrified of, heat goggles, gloves, boots, old helmet, better decoy (built, being merged); flare gun and hand
   flares; more things to find, by amount; machete, knife, spear, bat; start with any melee weapon.
   With it: **men and women have different stats** (msgs 134, 249): built (39-stats FEM_B), goes out in this release.
2·. **Glitches of msg 271, first of all**: a person disappears when they pick up a shotgun; ragdolls fold onto themselves (legs on the chest, in the head), no weight in them.
2··0. **The public game moves and crouches you by itself** (msg 279): found and mended before anything new (S/pub, fix/pub).
2··a. **Msg 275**: in cutscenes everybody goes on stomping on the spot; the map does not work on phones.
2··b. **Name tags** (msg 277): read only while kneeling with the tag in the hand; moving or doing anything else gets you up and lets go of it.
2··'. **The dead never stay sitting upright** (msg 282, with the bodies of 271; S/ragdoll): gravity takes them all the way down.
2··-. **The heat decoy is a plain, tallish thing that stands in the open** (msg 287), no human figure; setting it up is still an animation. In the things release (S/trip).
2··. **Msg 274**: crawling people stay out of stumps and other things (the body bends, the clothes warp all over); blood only for hits and rips: none for freezing, little for a fall (that breaks bones).
2a. ~~Quick fixes, before the weapons go out~~ (msg 247): LIVE Dec 24, 2:40 PM CT: Follow / Unfollow in plain words (touch: the button lights up and says it, no "tap"; controller: Hold …), the board lying in the way in houses, crawling with the knees in the floor.
2c. **Tags and bodies** (msg 248): worn tags big enough to see; a dead person's tag can always be looked at, and lies in the grass when they were torn apart; bodies are solid: you step over them, never through (on fix/dead, with the blows of msg 226). Holding things naturally: with 3.
2b. **More games pop-up like the other pop-ups; clothes on the menu and profile person as good as in the game** (msg 246).
   (part of 2) Slopes: up slower, across risky for poor footing only, down faster and faster with a warning, then a fall (msgs 253, 254, 256);
   a trip is a fall on your face where you are, not a leap (msg 260);
   points in footing: almost never a trip, an ankle or a slip of any kind (msg 261);
   the cold never kills outside winter and is mild (msgs 255, 256).
2a. **Far more to find** (msg 263), before winter: buildings, places and things. Today's fullest setting is about what "low" should be;
   every step up clearly more, the top one full of buildings and things, easy to come across.
2a'. **Left for dead, and a good Hunt** (msg 264): the monster often leaves somebody it has struck down, who can crawl off and be
2a'··. **Start with full ammo or not** (msg 278): a switch of its own when setting up any game, beside the starting gun (S/lives).
2a'·. **The end map shows the way of every life** (msg 276): all lives of a person together, each its own line (a gap where they came back, no line across), and one can go through them life by life; for people and monsters, in every mode, for old nights too as far as they hold it. After the lives work is merged.
   helped, instead of always finishing them; Lives (msg 266), in Advanced options for ANY game: one, two, three, five, unlimited; one to
   begin with, in a Hunt too (no coming back for nothing); extra ammunition only by choice, also for any game. Hunt: a switch "Everybody starts with a gun" and which guns, ammunition with it;
   monsters in a Hunt warier of armed people, but still out to kill.
2a''. **Ladders you can climb** (msgs 226, 265): up the ladder of the hunters' stands onto the platform and down again, for people, AI
   people and the monster; the same for every other ladder.
2a'''. **Dry under a roof** (msg 267): no rain, drops, splashes or wet floor inside a building, tent, car, silo or stand, but through a hole in
   the roof it falls just there.
2a''''. **Voices** (msg 268): louder close by, fading with distance, and heard from farther off.
2a'''''. **Animals** (msg 269): no shimmer or glow on deer and the others; they let you come closer before they run.
2b'''. **Inside a building nobody gets colder; every fire warms, a bigger one more** (msg 286; S/winter). Until winter is out, nobody freezes in the live game.
2b''. **A lit torch warms like a fire** (msg 280; S/winter).
2b'. **Fire burns whoever steps into it** (msg 272; with the fires, S/fires).
2a'·''. **Chat: only what you type** (msg 285): no ready-made messages offered; on a controller a typing window of our own with good word suggestions; keyboard: opens, you type; phone: a setting whether the keyboard comes up by itself. One controller button for crouch, crawl, stand (msg 284; S/inputs).
2a'·'''. **AI people do not know where missions, portals and ways out are** (msg 289): they search like anybody, know only what they saw or were told, so following them is no cheat.
With the winter: **moving warms you, jumping most; jumping on the spot over and over wins back a little heat** (msg 292; told to the winter helper).
2a'·'''''. **The public game is as good as a private one** (293, 294, 295, 297): unlimited lives in every mode, open till nearly the end (in the first update, fix/unseen2); then **Person / Monster / Either** asked on the way in when AI places are open, and got if it can be, else placed anywhere; solid either way.
2a'·'''''·m. **Monsters touch and hurt each other** unless friendly fire is off (300): bodies do not pass through each other, claws, clubs, stomps, throws, grabs land on the other monster too; what an AI monster does about it (mostly keeps clear, answers when it is hit). After hits with force, same files.
(299: bots fill the places OR joining mid-game, never both; done on fix/dry, the public game stays open.)
2a'·''''''·d. **Destruction** (298, 301, 302): docs/work/destruction.md. Starts as soon as the first update is live; takes in the axes below.
2a'·''''''·c. **A body is a person like any other** (303): the creature grabs, hits, stomps, bites, lifts, throws, slams a dead one just as a live one, with the same buttons, prompts and moves; people hit, drag and throw them too; a struck body gives a little, heavy and limp. No word, prompt, sound, mark or circle tells the creature that somebody has died. After the bodies with weight (S/ragdoll) and hits with force.
1b. **Water** (304): waves far too high, and the water clears away round whoever walks in it instead of rippling. A fault: look first, goes with the next release.
2a'·''''''·d. **Climbing onto things** (305): right next to something, the jump button climbs it; in the open, or running past, it jumps. People: onto cars, over fences, with moves that fit the thing's height (hands on it, a knee up, a swing over). The creature: onto cars, houses, silos, whatever it can reach, and a roof caves in under it. Walking up to a silo's side means climbing to its top. Look first at what fix/dry already does (reach, 88m-roof), then close the gaps. Before the houses that fall in (298), which use the same places.
1c. **Benches** (306): nobody sits on a bench the wrong way round (back to the backrest, face out). A fault, goes with the second update.
1d. **Coming back as you came** (307): every new life starts with what that person started the night with: their own clothes and worn things whole again, and the things the game gives at the start. Goes with the first update if it is small (the public game has endless lives in it).
1e. **Words in the corner, the shotgun's circle** (308): what is on your belt written in the corner of the screen is a setting, off by default; the shotgun's scatter circle only while aiming.
1f. **No dodging bullets** (309): the creature runs, weaves and takes cover as it likes, but never jumps aside the moment somebody shoots or aims. Goes with the first update.
2a¹. **Grid squares on the phone and the map** (314): the phone in your hand shows a square like H7, the paper maps have the same letters and numbers along their edges with a light grid; you match the two yourself. Wide squares, never a dot of where you are. With the paper map (fix/inkmap).
2a³. **Controls and all their settings** (315; fix/inputs): wanted at once too. Straight after the second update, beside the seasons; whichever is safe first goes first.
2a². **Do not wait** (314): whatever is finished and safe goes out by itself, in small updates if need be; seasons and new things first.
2a°. **Seasons: Summer or Winter, nothing else** (313, replaces the months, spring and autumn of 138 and after): one simple setting with two choices. Summer: always warm, no cold of any kind. Winter: snow, bare trees, ice, the cold and what keeps it off. Third update, with the fires (fix/fires), before the paper map and the falling houses.
2a. **Where a shot hits** (310): the head costs far more, for people and the creature; legs (and arms) hardly any life at once, so nobody dies of a leg shot except by bleeding out. All guns, thrown and swung things keep their own rule unless they fit it badly. A person shot in the head dies at once; the creature never dies of one shot in the head from full life, whatever the gun and however weak the host made it (311). Goes with the second update (weapons).
2a'·''''''. **Axes cut down trees**, also with the monster up in it: it comes down with the tree (298). Goes after hits with force (same swings).
2a'·''''. **The map people start with shows the objectives of that night** (msg 290): missions, the beacon, ways out, everything that stays in its place; never what moves (people, the monster, things carried). Goes with the paper map (223, S/inkmap); AI people know such a place only from a map or from seeing it (289).
2a'·'. **Hits with force** (msg 279): swings and stabs at people (and the monster) hard and blunt: a wind-up, a fast blow, a stop where it lands, the one hit thrown by it.
2b. **Months of the year and a real winter** (with a Warmth stat of its own, msg 270: from points, clothes and body mass; warm enough = no fire needed) (msgs 138, 255, 257), right after the weapons: a month chosen or by the real date, bare
   trees, snow in places with tracks, ice, cold only then. Built in part on stream seasons.
   The cold shows itself without words and without blood: frost creeping in, breath, shivering (msg 258). Summer has none of it, ever.
   **Fires you make yourself** (msg 259), in the same update: a fire kit to start with (belt), branches you collect, a fire anywhere sensible;
   warmth, light, and the monster is drawn to it. Summer too.
3. **Rifle through arms and body while walking** (msgs 171, 190, 245).
4. **A monster that gets you anywhere** (msgs 222, 226, 244): silo, roofs, houses; does not hang back.
5. **Bodies can be struck** (msg 226): built.
6. **Controls: every control can be changed** (msgs 210, 217, 237), then **slots** for what you carry (msgs 241, 242): back, belt, both hands.
7. Create a game, then its lobby, then Start (msgs 173, 209). 8. One paper map (msg 223). 9. Missions in any order, zone near
   the start (msgs 228, 229). 10. Wells deep, ladders (msgs 222, 226). 11. Animals can be killed; pots, kettles, vases and rocks
   to throw; sitting and lying on furniture (msg 226). 12. Bodies fall with their weight (msg 226).
13. Helicopter for Escape and the endings (msgs 159, 227). 14. Body armour and the heat + night vision pair as legendary finds
   (msg 146). 15. Seasons, more kills, second monster, sounds, notifications, dev controls.

Dropped (msgs 273, 274): shooting yourself, and a Give up choice. The owner does not want it; do not build it.
