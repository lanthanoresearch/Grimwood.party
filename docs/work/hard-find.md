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

## 3. Reaching the flares
"Make sure that the game doesn't end when somebody reaches the flares, but everybody has to reach the flares, or you have to reach the flares to be safe. And then
once you make it there, you win."
- That is meant to be so already (55-modes `escape(h)`, need 1e9): each one who gets there is out, safe and has won; the night goes on for the others until each is out
  or dead. Prove it with a test in Node with several people and AI, and with a real host and joiner; fix whatever ends it early (the host getting out first, one left, all
  the rest AI). Who is out gets a clear "You made it" and can watch the others, or leave with their win kept. The results say who got out and who did not.

## 4. Watching others, refined
"2 arrows on the left and right side of touch screens ... tapping just in the center doesn't do anything, that you can move around and pretty much spectate the person. For
controller ... right and left ... Make sure that's the same thing on the keyboard".
- Arrows at both edges, keys, bumpers and D-pad are there (92d-orbit.js). Check each on its device with someone dead and someone who got out: a tap in the middle does nothing at
  all on a touch screen, a drag turns, a pinch comes closer; the arrows are easy to see and hit (56 px or more), clear of other buttons and safe areas, both ways of
  holding the phone; the name of the one you watch and "2 of 6" between them; left and right go through people in one fixed order both ways, skipping those who are gone;
  if the one you watch dies you stay a moment, then the next. The same on a controller and a keyboard, with small hints for that device only.

## Proof
Node tests for the table of levels, flares' distances, signal and Escape's end; one browser test about a minute for the finder and watching with touch, keys and a made-up controller; pictures looked at.
