# Stream: how hard each mode is, finding the flares by phone, and watching others

Owner message 155 (verbatim in docs/OWNER_REQUESTS.md). Gameplay, wanted today or tomorrow. Built on stream/monster-setup or stream/hunt-chat, whichever is newer.

## 1. One difficulty for every mode
"for every single game mode, an easy mode, ... easy, normal, difficult, absolutely gut-wrenching, insane."
- One row near the top of the setup, picture buttons: **Easy, Normal, Difficult, Gut-wrenching, Insane**. It sets everything that makes this mode hard, and the
  numbers it set can still be changed one by one (Advanced options); then the row says Custom (always there, remembers your own: same rule as the amounts).
- What it sets, per mode, from what exists: how the monster plays (sHard) and its strength, how soon it wakes (never over half the night), amounts of weapons,
  ammunition, medical things, light and houses, darkness, bots' skill; Escape: how far the flares are and how well they can be found; Objectives: how many, how
  spread out; Survive the night: cold and wood; Hunt: its life, spare ammo, how often it howls. A table in this file: mode x level x numbers. No hidden cheating.
- Measured with AI nights (lib-ai-sample) so that the levels really differ, in order, for each mode, and Insane is nearly hopeless but not impossible.
- Someone who joins sees the level in the game's title and in the list of open games.

## 2. How far the flares are, and finding them
"allow you to pick how far away the flares are" ... "maybe you don't give them a direct arrow to where the flares are, or it's shaky, and you have to find
signal, or it's on your phone ... it should be like a separate button."
- Escape's own part of the setup: distance (Near, Far, Very far, The far edge) in feet or metres, fitted to the land and never across what cannot be crossed.
- On the phone in your hand (96h): a second app beside chat, with a button of its own next to the chat button (touch), a key of its own, and on the controller by the
  phone button (LB/RB change app): **a signal finder**. It shows the direction as a needle that sways and drifts and a distance that jumps; how good it is depends
  on signal bars. Signal is better on high and open ground, worse in deep woods, valleys and near the monster. Holding still steadies it. Opening it lights your
  face and takes a hand, as the chat phone does, so it has a price.
- The level decides: Easy keeps today's arrow in the corner; Normal: the phone, good signal; Difficult: poor signal; Gut-wrenching: only on high ground; Insane: no
  finder, only the red glow over the trees and the ear. The same for tasks in Objectives where it makes sense. No arrow on the screen where the phone is the way.
- The flares themselves can be seen: a faint red glow on the low clouds or the treetops, from far on a clear night, less in fog.
- AI people follow the same signal rules (they wander a bit when it is poor).

### Changed by message 158: several flares, found by looking and by telling each other
"there's flares around the map, like multiple different places, and you don't get told where they are, and you just have to wander around. And maybe you use
teamwork ... Maybe it gets messages from AI bots ... if you're friends with somebody, they tell you, but like make sure that it isn't just like a pop-up ... Or maybe
keep the pop-up ... it works good for missions and stuff and what you're supposed to do. Just make it consistent."
- Escape has several flare places (about three on a small land, more on a big one, far apart, all reachable), any of them is a way out. The host picks how far.
- Where they are is not told. The corner line keeps saying WHAT to do, the same way in every mode ("Find a way out: red flares burn somewhere"), with no arrow and no
  distance until somebody really knows a place.
- You know a place when you see its red glow yourself, or someone who saw it tells you: an AI person who finds one writes it on the phone chat in plain words
  ("Flares past the barn, north") and a person can send "I found flares" with one press; then, for those who got it, it stands on the paper map and in the finder. The
  words come over the phone, never as a pop-up. AI people act on what they were told, too. Someone with chat off still gets the mark on the map.
- The signal finder stays as the help for Easy and Normal (weak, points to the nearest one); on the harder levels only eyes, ears and each other. Missions in Objectives keep their corner
  line and their arrow as they are on Easy and Normal. One rule for all modes: the corner line says what; how well you are told where depends on the level.

### Objectives without an arrow on the screen (message 161)
"for objectives, find some other way to have you get there ... other than like a HUD element. I really want to keep those HUD elements pretty darn rare."
- The way there is in the world and in your hands, not on the screen: the paper map marks the place (and you, only as well as you would know), the phone's finder points when you take it out, and the
  place itself shows: a mast's red light above the trees, a lamp left on, smoke, a trail blaze or sign at a fork, a generator you can hear. Each kind of goal has one far sign (seen or heard from about
  100-150 m) and one near sign (30-40 m).
- On the screen: the goal in words for a few seconds when it is new or changes, then gone (it is on the map and in the pause screen; a press shows it again). No arrow, no distance, no marker.
  This replaces "Missions keep their corner line and arrow" above. A setting "Help finding goals" (off by default; on in Easy) may bring the old line back.
- Test: AI-free walk with only those signs: each goal can be found on every land in a fair time.

## 3. Reaching the flares
"Make sure that the game doesn't end when somebody reaches the flares, but everybody has to reach the flares, or you have to reach the flares to be safe. And then
once you make it there, you win."
- That is meant to be so already (55-modes `escape(h)`, need 1e9): each one who gets there is out, safe and has won; the night goes on for the others until each is out
  or dead. Prove it with a test in Node with several people and AI, and with a real host and joiner; fix whatever ends it early (the host getting out first, one left, all
  the rest AI). Who is out gets a clear "You made it" and can watch the others, or leave with their win kept. The results say who got out and who did not.

## 4. Watching others, refined
- **Zoom and view (message 163):** "while you're spectating the monster, you can zoom in and zoom out ... Same thing for all the people, so that whenever you're like swapping back and forth from first
  person view to third person view, it's not like worthless ... view him from the normal viewing distance or closer." Watching anyone, people and creature: zoom from close (face, about 1.2 m; creature
  2.5 m) over the usual playing distance (where it starts) to further out, by wheel, pinch, triggers, and + / - keys; the view key (V and its pad and touch buttons) swaps between through
  their eyes and from outside, does something for everyone (their own head and hands hidden or shown as when they play), and each keeps its zoom. Stays as you set it when you go to the next person.
"2 arrows on the left and right side of touch screens ... tapping just in the center doesn't do anything, that you can move around and pretty much spectate the person. For
controller ... right and left ... Make sure that's the same thing on the keyboard".
- Arrows at both edges, keys, bumpers and D-pad are there (92d-orbit.js). Check each on its device with someone dead and someone who got out: a tap in the middle does nothing at
  all on a touch screen, a drag turns, a pinch comes closer; the arrows are easy to see and hit (56 px or more), clear of other buttons and safe areas, both ways of
  holding the phone; the name of the one you watch and "2 of 6" between them; left and right go through people in one fixed order both ways, skipping those who are gone;
  if the one you watch dies you stay a moment, then the next. The same on a controller and a keyboard, with small hints for that device only.

## Proof
Node tests for the table of levels, flares' distances, signal and Escape's end; one browser test about a minute for the finder and watching with touch, keys and a made-up controller; pictures looked at.

## As built (stream/hard-find)

### The five levels (src/js/55f-levels.js)
A level is only the settings below; each stands in the options and can be changed on its own (then the row says Custom, which keeps your own numbers per mode).
Setups from before this are Normal.

| Setting | Easy | Normal | Difficult | Gut-wrenching | Insane |
|---|---|---|---|---|---|
| How the AI monster plays | easy | normal | hard | brutal | brutal |
| Its strength | weak | normal | normal | tough | ridiculous |
| When it wakes | 1 min | at once | at once | at once | at once |
| Bots | capable | decent | decent | decent | clueless |
| Weapons | many | normal | normal | few | few |
| Ammunition | many | normal | few | few | few |
| Medical | many | normal | few | few | none |
| Gear | many | normal | few | few | none |
| Lights | many | normal | normal | few | few |
| How dark | moonlit | dark | dark | very dark | pitch black |
| Escape: the flares | near | far | very far | very far | the far edge |
| Escape and Objectives: finding the way | shown | strong signal | weak signal | no signal | no signal |
| Objectives: how many | 3 | 4 | 5 | 6 | 8 |
| Objectives: they lie | close by | spread out | spread out | far apart | far apart |
| Survive the night: how cold | mild | cold | cold | bitter | bitter |
| Hunt: it howls | often | now and then | now and then | rarely | rarely |

Buildings stay Normal at every level: shelter and landmarks are the look of the woods, not its difficulty.
MEASURED

### The flares and the finder (55e-flares.js, 96i-finder.js)
- Places: 3 to 6 by the distance, at least 150 m apart (55e flarePlaces); near 220-340 m, far 420-560, very far 640-820, the far edge 900-1040, less on a small land.
- You know a place when you look at its glow from within 150 m on a clear night (45 in thick fog) with no hill between, or are told. G.md.kn: what each person found, G.md.tl: what everyone was told.
- Finding the way (opt.way): 0 the arrow and the distance in the corner, as before; 1 strong signal; 2 weak; 3 none. (In Escape nobody is told a place at any level: with 0 the arrow comes once somebody knows one.) From 1 on nothing about the way is on the screen: the goal stands in the corner for nine seconds
  when it changes, and a goal's own lantern or the flares' glow shows over the trees.
- The finder: Z, its button by the pause button, View on a controller (LB and RB change between chat and finder). Works alone and with chat off.
