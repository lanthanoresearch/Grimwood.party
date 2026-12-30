# What people do with their hands

Owner message 337: "for setting up the heat decoy, building a fire, and all the other things you do, make sure you have good
animations for it." One layer moves the body for every action: `src/js/11d-doing.js`. Nothing in it changes a rule or a time;
it only shows what `40-sim.js` already counts, so every player sees the same.

## What each thing shows

| What | What is seen |
| --- | --- |
| Heat decoy | Down on one knee. Each leg swung out and trodden in, one after another, both hands press the can down, then the column is drawn up by its rim in five pulls while the person stands up with it. The handle on top is turned and it is on. Somebody short holds it as high up as they reach. What was in the hand lies beside the knee. |
| Fire with a kit | On both knees. The stick bent over in both fists until it snaps, one half laid, then the other, the wood set up. The tin lies open beside them. Steel in one fist, flint in the other, sparks on every stroke, then bent right down to it, hands round it, and the embers glow with each breath until it burns. |
| Fire with a burning torch | Wood laid with one hand, four pieces, then the torch's flame held under it. |
| Wood on a fire | Bent legs, the face kept off the heat, laid from the side, the hand quickly back. |
| Torch relit, campfire lit, torch on the ground lit | The head of the torch brought to the flame and turned there until it has caught. |
| Torch put out | Its head pressed into the ground and turned. |
| Own leg tied | Sitting, the hurt leg out nearly straight. The band goes on, round behind, is drawn tight with both hands; then the rod of the tourniquet twisted, or the belt knotted, or the roll of bandage carried round and round. |
| Own arm tied | Sitting, the hurt arm resting on the thigh. The other hand lays the band on; one end is pulled tight with the teeth. |
| Somebody else tied | The same on their arm or leg, kneeling when they lie. The hurt one holds the arm out and looks at it. The band stays on the limb afterwards, on the dead too. |
| Helped up | A hand under each arm. |
| Name on a tag | One knee down, a hand to the neck, the tag held up and read, the other hand on the knee. |
| Task: search | Things moved aside with one hand while the other goes in after what is under them. |
| Task: fix | A wrench set, pulled round, set again (generator, beacon, car). Radio and telephone line: small parts and ends of wire pushed home one after another. Gas valve: both hands on its wheel, and the wheel goes round with them. Digging up the box: earth clawed off the lid, one hand after the other. |
| Task: engine | The key turned and held, a hand on the wheel. |
| Task: call | A dial turned, the microphone at the mouth. |
| Tent | Taken hold of low, lifted and shaken out, then its pegs pushed in. |
| Picked up | Down to it with the legs, the hand closes on it, up again. The other hand on the knee, or the gun held out beside them. |
| Put at the belt | The hand goes to its place at the hip. |
| Put down | Held out low and let go. |
| Given and taken | Both reach, both look up. A torch stays upright from hand to hand. |
| Asked for | An open hand held out, palm up. |
| Told an AI teammate | A wave, or the way pointed out. |
| Changed over (belt, back) | The hand goes to the belt, or over the shoulder by way of the outside; the trunk turns after it. |
| Gun loaded | Brought up and tipped, the other hand to the belt and to the gun, twice. Revolver, shotgun and flare gun. With one hand the gun is only tipped. |
| Hand flare struck | Held out, the cap drawn across its end. |
| Goggles up or down, helmet or goggles put on | One hand to the edge of them; both hands. |
| Branch broken off, sitting down, throwing | As before, without the snap at the end of each. A throw goes over the shoulder, not through it. |
| Monster picks something up | It bends and a hand goes down for it (a boulder: both), and it comes up with it. |

There are no doors to open in the game (they all stand open), and nothing to eat or drink. People do not drag bodies; the monster does
(41-ragdoll). Climbing is 45-climb and 45b-ladder, the map in the hands 36d, hitting 11-rig: not changed here.

## How it works

- `DOK.<kind>(C)` says, for how far along the work is (`C.u`, 0 to 1), where each hand is, what is worked on (`foc`) and looked at
  (`look`), and how low it is (`st`: kneel, stoop, stand, sit). `doBody` finds the least bent pose in which the arms reach that.
- Everything runs through springs. Whatever starts, stops or changes over takes over from where the hand and the body are, so it can be
  broken off at any moment.
- `doWatch` sees the small things nobody waits for (a gun loaded, goggles moved, a helmet put on) from what changed on the person.
- `doClock` counts on between two messages from the host, so others see it as smoothly as the one who does it.
- What stands at a task (a crate of odds and ends, radio, generator, telephone junction, gas valve, beacon, half buried lid) is drawn by
  `55h-task-things.js` from the night's plan, so every page has the same; on the ground it stands on a crate or a drum. `tkOf(task).y` is
  the height the hands work at. Nothing blocks the way.
- What a limb is tied with is `e.bnd` (set in `doUse`, sent with the person, kept with the night), so somebody who comes in later and a
  new host know it too. It is drawn until the wound opens again. Tools and bands are drawn by `doProps`, what is laid down by `doLaid`.
- Own eyes: `doGlance` turns the view to the work, as far as it takes to see the hands, and back after. The mouse or stick still turns it.
- Own eyes, something quick (`D.vq`, 85 camFor): the eyes go down with the head as fast as the body bends, a little ahead of the collar, no
  deeper than the old crouch did. They must stay within .9 m of the head, or 12-human draws your own head in front of you.
- `doRoom`: no hand is sent nearer to its own shoulder than a folded arm lets it come. Closer than that the elbow whips round.
- An elbow keeps to the place on its circle nearest to where it was and speeds up and slows down (`kneeTurn` in 11-rig).

A new action: add a `DOK` function with the same name as `use.k` or `act.k`, a set-up in `scripts/lib-doing.mjs`, and run the two tools.

## Kept steady

- A thing that points right along the forearm (a torch down to a flame) leans up from it (11-rig), or the hand shakes round it.
- What another player does at a branch arrives in steps; the body runs its own clock between them (`brkView`, 44-branch).
- An arm let go of from above the head comes down in front of the shoulder, not through it (11-rig).

## Tools

- `node scripts/shots-doing.mjs out=DIR only=decoy,fire` pictures each action at its start, 25, 50, 75 and 97 % and after, from two sides
  and through their own eyes. `plain=1` does it in Node in seconds (plain colours, straight fingers). `ap=`, `lt=torch`, `slope=1`,
  `crouch=1`, `left=1` change who does it and where.
- `node scripts/test-doing.mjs part=walk|bodies|odd|peer|cut` walks through every action and checks that the hands are on it, no joint jumps
  between two frames, limbs keep their length, nobody sinks in, and they stand again; also broken off halfway, tall, small, heavy, on a
  slope, crouched, with one arm, with a torch, at 20 steps a second, on another player's page, and (cut) with a new host, a death or a fall in the middle.

## Not there yet

- Starting the engine is done from outside the open door, so the hands are over the sill and not on the wheel.
