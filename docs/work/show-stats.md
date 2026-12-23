# Stream: show-stats (show what a choice does through the stats, do not explain it)

## Owner's words (verbatim; also in docs/OWNER_REQUESTS.md)
Message 108: "I'd rather the moving your height and weight and stuff not show people exactly like what it does, but let them see what it changes in their stats in real time. And that for like pretty much everything. Don't let the no weapon thing say. Don't let a lot of the objects say what it does. Just let people see."

## Where things are
src/js/93-customize.js: slider lines ("Average: no change to your stats"), KIT_TXT, SG_TXT, SO_TXT, FEAT_TXT, the cards' txt line and
wearTags / tagRoom, the stats panel ("What it does"); src/js/39b-gear.js WEAR[].txt; src/js/39-stats.js heroStats (the one place
that turns a person into numbers); src/css/menu.css. Pictures of today's page: run scripts/test-cust-still.mjs, it saves them.

## Work
1. **Take the explanations away.** Sliders: name and value only. Clothing, head, face, neck, shoes, starting weapon (above all "Empty
   hands"), second item and feats: the name only, no sentence about what it does and no "heat -3%" tags. Remove the code and texts that
   then have no use (tagRoom too); do not leave them hidden. Look for the same kind of explanation wherever a player picks a thing
   (Customize, the lobby, the pick-up and swap prompts in the woods) and treat it the same way: name and button, no effect text.
   Keep what is not an effect explanation: button names, warnings about the game itself, how-to-play help and settings help.
2. **The stats tell it, live.** The panel is headed "Your stats". While a slider is dragged (not only when it is let go) and the moment
   anything is picked, the bars and numbers move, and the stats that changed are briefly marked better or worse by colour AND by a sign
   with the amount, for the eye that does not see colour. Nothing else on the page moves (test-cust-still stays at zero).
   The amounts are whole and calm: no flicker while dragging.
3. **Every stat is in sight, always.** On a computer the panel is cut off today and the last stats need scrolling; on a phone
   "Heat you give off" is cut short. All stats fit at 1280x720, 1920x1080, 390x844, 360x640, 844x390 and 667x375, at both text sizes,
   with whole names, on every tab, with the person still in view. The small "base 86, +14 feats" lines may go to make room.
4. **Nothing is left unseen.** Whatever a choice really changes in the woods must show in some stat, or players can no longer find out.
   Go through every option of every choice and list the ones that change play but move no stat (night goggles, hard hat, tourniquet,
   bandage, face covers, weapons: how hard they hit, shots, reach) and give them a stat with a short plain name. No made-up numbers:
   the panel uses the same function as the game. A Node test walks every option and fails if one that changes play moves no stat.
5. A screen reader hears the changed stats after a choice, briefly, and not on every step of a drag.
6. Look at the pictures of every tab at every size yourself. It must look finished with the text gone: cards sized for a name, no
   empty holes.


## Changed by owner message 149
The marks always count from an average person with nothing special on (BASE_AP in 93b-stats-panel.js) and stay in sight. What you hold or carry
has no numbers anywhere on the character screen (no thing cards with numbers either).
