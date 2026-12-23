# Stream: three-monsters (every monster has its own sense; full control over who is which; a third one that flies)

## Owner's words (verbatim; also in docs/OWNER_REQUESTS.md)
Message 113: "Also make sure that like you can set which monster is being played, which monster you're playing as or whatever in advanced settings, and make sure that there's a even like more advanced, like not more advanced, but like in advanced settings you can set which monster you're playing with or both. And then you can like set out of the two monsters which monster is which and stuff. Like you have full control over what monsters are playing. Maybe create a third monster that can fly, but I'm not really positive on that one or how exactly it works. I'm just thinking of monsters with different things, and each one should have like an ability. Like the main monster, his ability is see frickin' heat vision or whatever, like the standard monster. The other monster is more of a it can see sound, it can do that. It's a little bit faster than the normal monster, but its eyesight is a whole lot worse normally. And then you can make like a monster that can fly or something that can also walk. I don't know. Make sure that it's not like a flight, like a plane where you're always moving when you're in the air or something. Like you should have really good control over it. The disadvantage is you can't really see anybody from the ground. The advantage of that one should pretty much be like outlined night vision, where when you look with your ability, you don't really see heat, but you see everything outlined really clearly."

Read docs/work/monsters.md on stream/monsters too: the Beast and the Pale One exist there (kinds in 39b-monsters.js, the Pale One's body
10b-pale.js, senses 53b-pale-sense.js, sound sight 87c-echo.js, monster map 86c, map of the night 92b). Build on it.

## 1. One monster, one ability
| | Beast | Pale One | the Shrike (working name) |
|---|---|---|---|
| Ability (the sight button) | sees heat | sees sound, and faintly life, while it is still and quiet | sees outlines |
| Without it | normal eyes | nearly blind | cannot pick people out below it |
| Moves | heavy, strong | a little faster (about 1.2x the Beast; 1.3x now) | flies and walks |
| Life | full | about 80% | the least, about 65%; wings can be hurt |
The game says it with a symbol and a few words each (simple-ui.md): "Sees heat", "Sees sound", "Flies". No paragraphs.

## 2. Full control over the monsters (Advanced options)
- Advanced options has one group "Monsters": how many (One, Two), then a row for each: **what it is** (Beast, Pale One, Shrike, Random) and
  **who plays it** (Random, Me, a person here, AI). Any mix, two of a kind too. With two monsters it is plain at a glance which is which.
- Outside Advanced stays only "Who is the monster" as today; set there, it fills the first row. The two never contradict each other.
- Playing alone as the monster: the same rows, so you choose what you play as. Everyone in the lobby sees the choice (symbol and name).
- Works for late joiners, a host change, saved setups, quick play, and old saved settings; old clients never break a night.

## 2b. The Pale One senses life, and its own noise blinds it
Message 114 (verbatim): "Second monster also kinda sees life but gets his vision messed up when he moves or makes noise."
- With its sight on, standing still and silent, living things near it (people, the other monster, animals) show as a faint pulse of life, a
  soft beat at the chest, not a body shape: close ones clear, far ones barely, gone past about 35 m or behind solid walls. Fear, running
  and wounds beat faster and stronger; someone still and calm is only just there. The dead show nothing.
- Its own movement and noise mess the picture up: walking blurs and ripples it, running, landing, striking and roaring tear it to static
  with its own waves washing over everything, life pulses first of all. Stop, and it settles again over about a second and a half.
  So it plays stop, listen, rush. Its clicks still show the woods for a moment at the price of the pulses.
- Loud things close to it (a shot, someone banging, a scream) wash its picture out for a moment too: hunters can blind it with noise.
- It must look intended and beautiful, never like a broken screen, and stay comfortable (the calm setting softens it; no hard flashing).
- Animals are heat, life and noise too (wildlife.md, message 115): they show to all three senses and can fool each of them. In outline sight
  they are lines like everything else.
- The AI plays by the same rule: it stops to sense, finds still people only near and only then, and is fooled while it runs or right after
  a loud noise.
- In the game's words: "Sees sound and life" and "Keep still to see".

## 3. The Shrike: a monster that flies and walks
- **Flight you fully control.** Never a plane: let go and it hangs still in the air, wings beating. Move goes where you look, level;
  Jump rises, Crouch sinks; turning is instant enough to look straight down and drift sideways round a clearing. Quick to start and
  stop, no drift after letting go beyond a natural half metre. Running while flying is a fast glide; a dive with Attack ends in a strike.
  The same on keyboard, touch (two clear up and down buttons that appear in the air) and controller. The camera never clips trees and
  never makes you sick (calm setting respected).
- Take off from standing with Jump held; lands softly by sinking to the ground; walks, climbs and strikes on foot like a lighter,
  weaker monster. It can perch on a tree top, a roof, a lamp post, and watch.
- **What keeps it fair.** From the air, people below are almost impossible to make out with plain eyes: the trees hide them and the dark
  swallows them, so it must come down or use its sight. Its wings are loud: hunters hear the beats and roughly where, more when it
  climbs, and see its shape against the sky. Wings tire: about 40 s, back with rest on the ground or a perch. Hit in the wings (a shot,
  a thrown fork) it falls and must walk for a while. It cannot fly under a roof; cover is safety. It can snatch someone, lift them
  a short way and drop them, slowly and tiring fast, and they can fight free the same way as from any grab.
- **Outline sight.** With the ability on, the world is drawn in clean thin lines: ground shape, trunks, rocks, buildings, items, people,
  crisp near and far, no colours of heat. People are lines among lines: moving ones are easy to follow, someone still in a bush or against
  a trunk is easy to miss. Real edge drawing from depth and normals in the composite pass, cheap enough for phones, stable (no crawling
  or shimmering lines), and beautiful. The Beast's heat and the Pale One's sound must stay clearly different from it.
- **A body to the same bar as the others**: gaunt, long folded wings that work as arms on the ground (it walks on its knuckles), thin wing
  skin with veins that light shows through, a hooked beak-like jaw, ragged edges. Folded, spreading, hovering, gliding, diving, landing,
  perching, walking, striking, snatching, hurt in the air, falling, dying: every one a real animation with weight, wing beats that
  match the lift. Its own voice, wing beats heard in 3D. Look at it moving, in frame sequences, from the side, below and first person.
- **AI**: perches and listens, circles where it last heard someone, uses the sight in bursts, comes down through gaps in the trees, drops on
  people in the open, gives up on people under a roof and waits. Never stuck in trees, never hovering over one spot for good. AI hunters
  react: hear it, get under trees or a roof, put lights out or shoot at it.
- Everything that knows about monsters knows this one: walls, water (it flies over), the map, the map of the night, the results, death causes,
  achievements, profiles, the opening card, spectating, net sync of height and wing state, joining mid-night.

## Order
Merge stream/monsters with next2 first (its darkness parts: see the merge notes: one darkness setting, G.setup.opt.dark), all tests green. Then
part 2 (choice), which can go live with the Pale One by itself. Then the Shrike: flight feel first with a rough body, then the sight, then
the body and animation, then the AI. The owner is not fully sure about this one: build it so it can be played and judged early, and keep
"Shrike" out of Random until it is as good as the others.

## Status (stream/three-monsters)
Done: the merge of stream/monsters and stream/darkness with next2 (one darkness setting, opt.dark; one heat sight switch, opt.mnv), parts 1, 2
and 2b. Not started: the Shrike (part 3). It takes a third letter in MTYPES, MK_NAME, MON_IC and the rows of 94d.
- **The rows** (94d-monsters-setup.js, one call in lobbyUI): SET.mk (what each one is) and SET.mw (who plays it; SET.mwA alone with AI). SET.who,
  SET.pick and SET.soloWho are now words read from and written into those rows, so older saves, setups, scripts and pages keep working. With
  two monsters the row outside is called "First monster". castMons draws them; each keeps what it is whoever plays it. A person already
  playing the other one changes places. Someone picked who left: the AI. A new host keeps the rows; the host who left is drawn again.
- **In the lobby and the night** (96g-mon-who): symbol, name and who ("Pale One: Mara"). A monster drawn by Random is only "Monster" to the
  hunted until they find out. The second of two alike is darker (brown and dark Beast, white and ashen Pale One), in the rows and in the woods.
- **Life** (53c-life.js): lifeOf(x) is the one function (alive, chest, heart rate, strength). Animals: LIFE_SRC.push(() => list), each with
  .life() giving {p, bpm, k}. paleMess(m) is the noise in its own head (own movement and noises, loud sounds near), settling in 1.5 s; the drawing
  (87c-echo echoLife, the composite pass) and the AI (paleSee, paleEars, monSearch's stops) both read it.
- Tests: scripts/test-monster-setup.mjs, scripts/test-pale-life.mjs (Node), scripts/shots-pale-life.mjs, scripts/shots-setup.mjs only=mon-two,...
