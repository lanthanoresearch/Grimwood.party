# Stream: legendary finds (owner message 146, after stream/gear-rules is live)

Owner, word for word: "And eventually add heat vision goggles for players. And legendary things that players can't start with (eg.
Gattling gun, heat/night vision combo, full body armor, etc.) And make sure everything works well. Those appear on the actual map,
you can't start with them."

## What is there already (stream/gear-rules)
- Heat vision goggles for people: worn, switched on and off, chosen as starting gear or found (39g).
- One legendary gun, a belt-fed machine gun (40b, 40c), in one of three old crates far from the start, about one night in 12.
  Host choice sLeg: Never, Rare, Always. He asked for a Gatling gun by name.

## Build
1. **One list of legendary things** in one place (kind, chance, where, limits). Never in starting gear: not in the character screen as a
   choice, not in the start kit, saved setups, random or AI people, and cleanAp and the host throw them out if a changed page sends one.
   They lie in the woods only: crates, wrecks, forgotten camps, far from the start, another place every night, never two in one spot.
   Usually at most one a night at Rare; the host picks Never, Rare or Always, and can switch each kind off.
2. **Gatling gun**: turn the machine gun that is built into a real one: a ring of barrels that spins up before it fires and winds
   down after, its own sound for that, the barrels glow after a long burst. Keep the 100 rounds, the damage, the weight, the measures.
3. **Heat and night vision in one**: one pair of goggles with both, one more press goes on to the next picture (off, night, heat). Its
   own look, clearly better made than the two plain ones. It is a face thing (message 145); a hat or helmet still fits.
4. **Full body armor**: helmet with a visor, plates on chest, back, arms and legs over the clothes. It takes the claws for you: it soaks up
   a set number of hits, and plates come off one by one, seen and heard, and stay lying there. While a plate holds, that part cannot
   be torn off. The price: slower, tires sooner, louder steps, hard to climb in, and deep water pulls you down. The monster can still
   grab, throw and pin you. No skin or cloth pokes through; on every body size, in first person too, also when dead.
5. Room for more later, each with a strength and a price. Ideas to weigh, not promises: a lantern that never burns out but is seen from
   afar; a flare gun that lights up the woods for all; a surgeon's case that heals everything once.

## It must all work well
- Pick up, drop, hand over, die with it, be torn out of it, leave and come back, host changes, joins late, dawn, results, history: tested.
- The monster has a fair chance: measure whole nights with and without each thing (scripts/test-builds.mjs, test-belt-gun.mjs). A
  legendary find changes a night; it must not decide it by itself. AI people pick them up and use them with sense; AI monster reacts.
- A find feels like one: a quiet special sound and gleam up close, its own picture in the hand and on the HUD. No arrow, no notice to all.
- They stay a surprise: What's new says only that the woods hide things you have never seen.

## Built (messages 133, 146)
- **The suit** (`e.amr`, kind `armor`): six plates of 0 to 100 (chest, back, two arms, two legs), drawn from those six numbers in thirteen pieces that fall off one by one and stay lying for two minutes. No head piece: a
  helmet is its own thing. In one of the old crates (40b), never the one with the big gun.
  - It takes about two thirds of a claw, three quarters of a shot; a plate stops a broken limb. Nothing against throws, falls, fire, cold, water. Price: about 17 % slower, 30 % less stamina, half as loud again, bad in water,
    a coat or ghillie suit comes off for it (it keeps you as warm as a hunting jacket).
  - The creature that goes for the kill tears it off first: one try and a second. The dead leave it as it was.
  - Off: Drop with empty hands (touch too), or the key for goggles and helmet once those are off.
- **Night and heat in one** (kind `duo`): the switch goes up, night, heat, up. On a table, seat or shelf over 200 m out.
- Both are laid out by the host at the start (`rareLay`) and told as things. Host's switches: Things to find, Legendary finds.
- **One, at most two, in a night** (message 383): the Gatling gun, the suit and the goggles share it (`rarePick`). One in three nights of four, two in the fourth; the gun comes by its own odds and counts.
- Not built: a sound or gleam of its own for a find; AI people put them on when they pass by, they do not go looking.
