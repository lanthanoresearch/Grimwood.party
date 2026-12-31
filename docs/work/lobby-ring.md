# The lobby is a ring round a fire

Owner message 347: "I want a huge ring of different people. And the more people join, people pose ... cool and fun to play, a great party
game for friends". The code: `94j-lobby-scene.js` (ring, walks, camera, fire and light), `94k-lobby-poses.js` (who stands how, names, the
Pose button), `11e-poses.js` (the poses themselves, in the game's own rig), `ui-play2-lobby.css`.

## The picture
- One fire in the clearing, everybody in one ring round it, 1 to 12. The ring grows with the people (`lobRingR`) and is wider or deeper with
  the shape of the free part of the screen (`lobRingKx`). You are always one of the nearest, the others go on from you round the fire.
- Three arrangements were photographed with 1, 2, 5, 8 and 12 people: everybody facing a point just before the ring; everybody facing the
  fire; the near ones turned to you and the far ones to the fire. Facing the fire shows backs and half faces. The last two look nearly the
  same, and the first one keeps every face turned to you and lit, so it is the one. Then the ring was made smaller and the camera higher until
  people were as big as they can be and nobody was hidden.
- `lobGroups` turns the whole ring by up to a third of a place so that nobody is behind anybody from the front (`lobFree` measures it).
  Three to five people have places of their own (`LOB_FEW`): evenly round, one would stand right behind the fire. Somebody low (sitting, kneeling) who would still be hidden stands, unless they chose to sit.
- The camera fits the ring into the free part of the screen (`lobFit`), drifts a little when nobody touches it, and turns as before by
  dragging, by the right stick, and back with a double tap on the ground.
- The menu's lamp post is not drawn and gives no light while the ring stands beside it (30-render, 85): the fire is the light of the place.
- With the row of poses open the ring moves up over it, so it covers nobody.
- Light: the fire (warm, the only one that throws shadows), two soft ones low from where you look so that they reach the faces and hardly the
  ground, a cold one from behind. Torches and flashlights only glow here: as strong as in a night, twelve of them burnt the ground out and took
  the few places for lights from those on the faces (`keep` in 85 keeps the lobby's own). Judge faces with 12 people AND torches.
- The ring stands in a glade (`lobGlade`, `lobPlant`): no tree within 21 m of the fire, so no branch hangs before the lens; no plants, sticks or
  stones where people stand. The plants go down as the ring opens.
- Two together in a small ring stand beside the fire, never before it.
- All of it is put away at once when the lobby is no longer what is seen (`menuCam`) and when a night starts (`startMatch`): the glade must
  never be left in the main menu or in a night, where it would take trees away.

## Poses
- `POSES` in 11e: the number of a pose goes over the net and is remembered. **Add at the end, never move one.** The head of the file says how
  one is written. The rig keeps feet where they stand, brings hands to a new place round the body, and goes on breathing, blinking and looking.
- How somebody in a pose stands comes from `poseStand`: the weight on one leg, that hip up and over its foot, the shoulders turned against it, the
  other knee loose and its foot ahead and turned out; now and then the weight changes sides. A pose says how much (`st`, 0 to 1) and may say
  which leg (`wl`). Everybody has their own side and pace, so no two move in step. A hand at rest is curled a little (`c` .3), a fist is `fg: 'fist'`.
- What is in the hands decides which poses there are (`fit`), and what is put away for one (`put`): on the belt or the back, a torch is stuck
  in the ground beside them. A hand really goes there first.
- **Normal** (owner message 363) is the stand of the main screen, not a pose: the rig runs exactly as in the menu (`plain`), with their things
  in their hands. First in the list, and the first tap of whoever never chose. Nobody who chose it is put into anything else: no wave on
  arriving, no cheer, no partner, never the lobby's own choice.
- 0 is no choice and is called **Surprise me**: the lobby picks and changes it now and then. Whoever never chose has this, because the owner likes
  the ring full of posing people (message 347); one tap on Pose is enough to stand normally instead.
- A page from before Normal (24) reads it as 0 and shows somebody posing; nothing breaks. If such a page hosts, it passes 0 on: `lobPoOf` keeps what
  they said themselves, and `lobPoseTell` says it again when somebody new is in the list.
- Whoever has not chosen gets one by their gear, never the one of the person beside them, another one after a while. From four people on two
  stand together (arm round a friend, back to back); the more people, the more of the wild ones. All of it is worked out from the lobby itself,
  so every page shows the same party.
- Crossed arms cut through a poncho or a thermal cloak: the lobby never picks them for whoever wears one, they can still be chosen.
- A joiner comes out of the dark behind the fire, where the list hides nobody, and goes round outside the ring to their place (5 to 9 s); the others make room and look, the joiner waves, then takes their pose. Who leaves walks off. A full
  lobby and the start of the night are cheered.
- Reduced motion (`S.calm`): everybody is simply in their place; no walks, no drift, no cheer.

## Yours
- Pose in your bar: the next one. Held, right-clicked, or its arrow: all of them in a row, Normal and Surprise me first. Tapping yourself does the same as the button.
- `po` (a small whole number) goes with `join`, in the host's `lob`, and at once to everybody as the message `pose`, not more than about three
  times a second. Everybody checks it (`poseN`). Older pages ignore it.

## Who is who
- Names over heads (`lobNames`): never over a face or another name. First whoever talks, just came or is pointed at, then the nearest. The
  host's crown, and the monster on whoever is it or wants to be it. A tap on a person is a tap on their row.

## What it costs
A phone (low) with 12 people, 390 x 844, software drawing, same machine: 0.6 million triangles and 202 to 206 draw calls a frame (the lobby before:
1.6 million and 342), a frame in about half the time, the same work outside drawing. Phones draw people more than 6 m off as far as they are (`h.show`).

## Tests
- `scripts/test-lobby-ring.mjs` (no browser; `part=ring|who|net|poses|walk`), `scripts/test-lobby-people.mjs` (the page).
