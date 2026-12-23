# Stream: what the dead leave, and nothing refills (owner message 147; on top of gear-rules + looks merged)

Owner, word for word: "And everything you have when you die is usable and up for grabs if someone finds you. And ammo or usage is tracked
so it doesn't refill anything or reset to full. Same for ais."

## What is there
- Live: at death only what is in the hands falls to the ground. The gun on the back, helmet, goggles, first-aid kits, tourniquets and
  loose rounds stay on the body and nobody can take them.
- stream/looks 39d-worn-loss (lootOf, lootFor, lootTake): hold to take, one thing at a time, best first: the gun on the back, goggles,
  helmet, kits, tourniquets, rounds. Things in hands and on the back keep their own rounds and fuel (the same item object moves on).
- AI people take things off the ground but never from a body.

## Build
1. **Everything with a use can be taken**: also the kinds gear-rules adds (heat goggles, gas mask, ghillie suit, thermal cloak, gloves,
   boots, decoys) and later the legendary things. The body then no longer wears it and the taker does, by the rules of what goes
   together; what it replaces drops to the ground as it is. Plain clothes stay on: nobody is ever undressed. What was torn off, burnt
   out, broken or lost in a river or over the edge is as it was, or gone.
2. **You choose what to take** when there is more than one thing: simple pictures of what is there with their counts (4 rounds, half a
   torch), reachable with a thumb, keys and a controller, open while the woods go on around you. Taking all of it is one long hold.
3. **AI people do it too**, with the same time and the same rules: they go to a body they know of when it is safe enough, take what they
   lack, and leave the rest. They never know of a body or its things without having seen or been told.
4. **Every count is kept, for people and AI alike**: rounds in the gun, rounds in the pouch, torch burn time, flashlight charge, goggles
   (if they have a charge), kits, tourniquets, armor plates, dents and used-up things. Through: drop, throw, hand over, swap to the back,
   tear off, death, taking from a body, AI taking over for a person, the person coming back, leaving, joining again, a new host, a mode
   that brings people back. No path may hand out a fresh one.
   - Known fault: beltTake (39b) adds up to the limit and the rest of the rounds vanish with the box. Take what fits, leave the rest
     lying with the right number; the same for a kit or tourniquet over the limit.
   - Leaving and joining again must not give a new starting kit in the same night while the old things lie in the woods.
   - Every kind of thing: list where it is made (grep `fuel:`, `ammo:`, `id:G.nid++`) and show that each place is a true first making.
5. A test that adds up all rounds, kits and burn time in the whole wood through a night full of deaths, swaps, leaving, coming back and a
   change of host, people and AI: the sum never goes up.
