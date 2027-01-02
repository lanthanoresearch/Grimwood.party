# Stream: rescued by helicopter, and an ending of its own for every way a night ends

Owner messages 159 (verbatim in docs/OWNER_REQUESTS.md) and 158. On top of stream/hard-find (several flare places) and next8c (end map). Be thrifty: Node first, one browser, few pictures.

## 1. One helicopter
- One per night, run by the host (state synced, resumes with the night, survives a host change): where it is, which flare place it flies to, who is aboard, when it is back.
- Flares are only the place. When somebody stands at one, it is called there: it comes in over the trees after a wait (the host's number; about 30-60 s the first time, shown nowhere as
  a countdown: you hear it before you see it), hovers, lowers a rope or ladder, takes everyone standing there (up to 4 at a time), flies off with them, and is back later for others. People at another
  place wait their turn, first come first served, never forgotten. It leaves if a place is empty. Nobody is out before they hang on the rope.
- Everybody can see and hear it, near and far, by the same numbers on every quality: rotor sound with distance, a searchlight through trees and rain, blinking lights, trees and grass moving
  under it. So the rest learn where a place is (AI people too, and the creature hears it as well).
- It never flies through trees, cliffs or roofs, only one model, no doubles, and the creature can still strike someone waiting, or on the lowest part of the rope.

## 2. Being picked up
- At the place with the helicopter above: control is taken from you, you see your own person from outside, they go to the rope, take hold and are pulled up and away: 6-10 s, skippable, then a line ("You made it out")
  and only then watching others, or the end if no one is left. Several at once go up one after another on the same rope.
- Whoever watched that person sees them take the rope, then the view moves to the next living person, once they are partway up. Nobody can watch anyone aboard. If nobody is left to watch: the end.
- Works with one arm or leg gone, lying, carrying things, small and tall, as a guest with lag, with a host leaving in the middle, and joining again.

## 3. An ending for each way it ends (92-cutscenes startRise/riseCam)
One table: how it ended -> scene. Always show what ended it. Each scene chooses its place and camera by what is there (never inside anything, never through anyone), and has a plain fallback.
- **Morning, people alive**: the creature leaves: it walks off into the distance or close past the camera (never through it), then the living in the first light. Words: "It left." / never "back into the woods".
- **The creature killed**: the camera circles the dead creature, the living stand round it (put near it only if they were near; those far away are not shown there). With several: the last one that fell.
- **Everyone dead**: the last one killed, the creature over them, then it goes.
- **Escape**: the helicopter with those aboard over the forest at first light; if some stayed behind, the light passes over the trees.
- **Objectives**: what they finished (radio mast, truck leaving, fires burning). **Hunt, time up**: the creature goes, unharmed. **Last man standing**: the one who is left. **Public game**: short, on to the next.
- Test: every mode, every way to end, 0-3 creatures, with bodies in water, indoors, on a slope, at the rim: a scene plays, the camera is outside of everything and the results come (Node), then one picture each.

## As built
- **Before the flares too (owner message 500).** In the woods it sees a light somebody carries from 90 m (`HC.far_`), its own light is 9.5 m wide (`spot`), and once it has somebody its light stays where they were while a crown goes by
  between them (`hold`). It goes down over them, or into the nearest gap within 30 m (`heliRoom`, `gap_`): its light and the rope show where. One leg in ten goes by a light it can see from 200 m (`lights`), one in six by somebody without one (`heliOverfly`).
  Measured over 72 lone people wandering 400 s: with a light 88 % got out (before 53 %), in the dark 18 % (before 8 %), everybody it saw was taken. With more than that nobody needed the flares.
- `54h-heli.js`: what it does and where it is. The host keeps one small record (`G.md.hl`, about 260 bytes, sent with the mode's state and saved with the night); the place, the tilt, the rope and everybody
  on it follow from that record and the night's clock, so every page and the next host work out the same. Over the woods it keeps 52 m above the highest ground about (the tallest trees are 45 m); over a
  flare place it comes down as low as the trees there let it (`heliTops`). Later messages count: no countdown anywhere, it wanders between the places with its light on the ground and zooms off across the map.
- **It searches (owner message 383, which counts over the lines above).** From the first seconds of an Escape night it is there: it goes round the flares with its searchlight (16 to 24 s), comes down over them and
  looks (8 to 13 s), flies off over the forest by one or two far places, and on to the flares it has not looked at for longest, or to those where people have waited for more than 20 s (their light is seen from afar).
- It has to SEE people (`heliSees`), for a second or so: within 90 m of it, no roof over them, lit (by the flares, a light of their own, or its own light), no living crown in between. Right at the flares only a
  roof hides anybody. Up to 40 m beside the flares it takes them from where they stand, if there is room for the rope.
- While it sees more of them coming (nearer than a moment ago, within 65 m) it waits, 75 s at most. Four at a time, one every 2.7 s, 7 to 10 s each. With anybody aboard it flies 1250 m out over the edge of the world and
  goes down 260 m below it before it is gone; it is back about 100 s later.
- One person alone, at any of the flares, from any moment on, 90 times over five lands: on the rope after 55 s as a rule, 5 to 118 s. Ten nights of AI people with one monster: nine escapes, somebody dead in seven of them, all dead in one.
- Escape has one flare place (owner message 403; it had up to three for an evening), where it always was; so have Objectives that end by air. On the rope both hands are free (what they held falls down there). Whoever is hit on it falls.
  The noise tells what hunts them where the people under it stand.
- **Its size (owner message 404).** `HC` in 54h holds it, in metres in its own frame (x to the door's side, y up, z ahead): 14.4 m from nose to fin, rotor 6.9 m (`rotor`, `mast`), tail rotor (`tail`), the whole of it
  (`hull`: half width, bottom, top, nose, tail), the cabin (`cab`: floor, roof 1.71 m over it, sill, door 2.0 by 1.6 m, the step under it, four places on the bench), the hoist's hook 0.4 m outside the step. 54i draws it from those numbers;
  places, lamps, rope, rotor discs and films use them too. `heliTops` keeps `reach` (13.4 m) round the rope free of trees.
- **Its look (owner message 406):** a matte black utility helicopter as flown at night, unarmed: blunt nose, sloped windscreen in panes, an engine housing on each side of the mast, hub and blade roots that turn with the blur, swept fin, dim red
  cabin, a small dull number on the boom. Worn at the door and the steps, sooty behind the exhausts. A thin light of the sky along its edges, the lamps and the lit cabin keep it from being a hole in the night. The hoist has a lamp of its own.
- **Coming aboard** (54j): on the rope, on the way in, on the bench and in the open door the whole body is placed in the helicopter's frame by one figure (`heliHang_`, `heliIn`, `heliBench`, `heliSill`; `Rig.heliSet` makes the bones of it),
  from the record and the clock alone. 2.6 s at the door: the legs swing up, a foot on the sill, a hand to the bar beside the door, the other to the rail under the roof, stooped over the floor and round onto the bench; the first one
  takes the place farthest back (`heliSeat`). Whoever is aboard is seen there as it flies off (`e.hab`, within 110 m; for the game itself they are out of the woods, `heliHome`). A fork or a spear on the back is left below: too long for the door.
- `54i-heli-look.js`: the model, the lamps, the searchlight, the blurred rotors, the wind (its own two shader programs: two draws for the hull and rotor, up to three for tail rotor, beam and rope).
- `54j-heli-ride.js`: your own pick-up seen from outside, Skip, "You made it out.", then the others. `63d-audio-heli.js`: two loops made by the sound lab, near and far.
- `92a-endings.js`: the table `FINALES` (how it ended -> scene). Every scene looks for a side where the camera stands free the whole way and gives up if there is none; then the plain sunrise
  (`lightSet`, `lightCam` in 92-cutscenes) is shown, which works anywhere (bodies in deep water, people in houses, at the rim).
- Tests: `scripts/test-heli.mjs`, `scripts/test-endings.mjs` (Node, under a minute each).

## The Shrike and the helicopter (54k-heli-air, owner message 404)
- Nothing a monster does changes the helicopter. Its blades kill a Shrike, its hull is solid (at speed a crash), its rope winds round a
  wing: out of hand for 1.4 s (wing bit `tan`), falling meanwhile.
- Its wind (`heliGust`) takes up to 80 % (`HAIR.hold`) of a Shrike's will under and just over the blades and throws it down and about; a fall on
  somebody through it breaks up. That is the safeguard against players: no rule that forbids anything, only air.
- Somebody on the rope who is struck by its body at more than 2.6 m/s (1.4 with one arm) is knocked off and falls with what is left of
  the blow; a jerk on the rope goes along it. Who is going in at the door is out of reach.
- Any monster on the ground can tear down who hangs within its reach (2.8 m over its feet; before this it reached at any height).
  Struck off, nobody is straight back on the rope.
- An AI keeps the blades' radius and 15 m away, and strikes at nobody in that ring from the air.
- Test: `scripts/test-heli-shrike.mjs part=air,rope,reach,ai`.

## Away from the flares, and flares that are watched (owner messages 410, 411)
- The flares are the one sure way. Anywhere else it is luck: a light in the open within `HC.eye`, or somebody its own light falls on, and it keeps its light on them
  (`h.tr`, told to every page); whom it still has after `HC.anyN` looks (a quarter of a second each) it fetches from there (place 9, `h.at`). Between two looks at the flares one such stop.
- A monster within `HC.guard` metres of the flares and nobody there: a short look only, then four or five legs over the woods with up to three stops (`h.cp`). Camping is allowed and costs the monster nothing.
- With somebody aboard it does not wait about (only for who is within 26 m and coming), and makes at most one more stop, `HC.apart` metres from the last.
- `node scripts/test-heli-woods.mjs`: in the open with a light about half are found within five minutes, in the dark hardly any.

## The drop-offs of Objectives (owner message 412)
- `G.md.hl.dp` 1: the same helicopter, another job. It goes round the five flares of `pcAir()` (55f) one after the other, never over the woods, looks for people who have pieces on them, and lets a canister
  down within seconds. Measured: 10 to 56 s from getting there to the canister hanging there, about 5 s later it goes up again. `hl.bx` is how many are in it.
- Pieces: `G.md.dl[i]`. `setup.pcs` 2. A host from before (pcs 1) plays on by the older rule.
- The canister (owner message 418; `PCAN`, `pcTin`, `pcBox`, `pcWhy` in 55f): round, its bottom pulls out. It opens only with room under it, within reach (standing or on a
  knee) and while it moves slower than `PCAN.fast`; else a line says why. Hands: `T.k == 'can'` in 11d; it is drawn as far out as `D.op` says.
- The cord is physical but never wild (owner messages 415, 416; `heliSway`, `heliKick` in 54h, `heliTouch` in 54k): blows by monsters, the Shrike, deer and people set it
  swinging and yank it up. The swing is a formula of the clock and the last three blows (`hl.kk`), the same on every page, bounded (`ROPE.most`, `ROPE.up`), still after seconds.
- `node scripts/test-pieces.mjs`, `node scripts/test-rope.mjs`, two real pages `node scripts/test-drop-online.mjs`, pictures `node scripts/shots-pieces.mjs out vp=dt only=drop,box,boxwin`
  (`fast=1`: the hands and a blow; `fast=kn`: on a knee).

## After the review of update 3
- Pieces can never be locked away: whoever has no hand left, or whose player has been gone for 15 s, lets go of them (55f pcStep). Who can only crawl still gets theirs into the canister (40-sim interact).
- Somebody who stands under the canister and puts nothing in does not keep the helicopter from people who wait at other flares (54h heliWatch, h.sk).
- The Skinwalker as a person is a person to the rope and the canister (54k). Nobody is struck while the crew lets the canister down.
- The end map: the whole sheet fills in within about two seconds (36c: the heights on a grid of 8 m); marks 10 to 14 px as the night opens (92e endMk).
