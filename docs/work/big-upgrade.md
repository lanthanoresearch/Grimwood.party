# The big upgrade: how it looks, moves and sounds (owner message 189, with 180, 181, 185-188)

The way the game works stays. Every step only makes it better, goes live by itself once checked, and leaves a whole game.
It has to fit in about a day of usage: one step at a time, no crowds of helpers, a good version first and the great one after.

## Order
1. **Nothing pops** (movement). A checker plays every change from one movement to another (people and the creature: stand,
   walk, run, crouch, crawl, jump, land, swim, climb, carry each thing, aim, swing, throw, get hit, fall, get up; the
   creature's claw, slam, grab, hold, bite, rip, throw, stomp, roar, leap, tree) and finds every joint that jumps from one
   frame to the next, every limb in the rest pose (T-pose) and every foot that slides. Then fix the worst first.
2. **Hitting trees and branches.** Running fast into a trunk: you bonk your head, stagger, and for a few seconds the view
   sways, doubles and blurs and you walk unsteadily (more than now). Running fast into a low branch: it takes you off your
   feet. Walking into either does nothing much. "Less motion" keeps the sway small. AI people too, seldom.
3. **The creature's attacks and kills**, frame by frame: going down to someone on the ground, grab, bite off the head, tear in
   half. Hands and jaws are where the body is, the body follows the hands, nothing floats or slides or passes through.
4. **The creature's looks**: the same big furry gorilla, scarier: dead, patchy skin round the face, claws and feet, patchy
   fur with bare places, no pinch at the wrists and knuckles (178).
5. **Things**: guns, clubs and sticks, axe, lights, modelled finely; a bandana that covers nose and mouth; clothes and what
   people wear.
6. **The woods**: photo-scanned bark, ground, rock (Poly Haven, CC0), kept small for phones; scanned stumps, roots, rocks.
7. **Sound**: real recordings where a free one (CC0) can be had, mixed with what the game makes; everything sits in the same
   woods (same echo and distance), nothing cuts off, the creature the creepiest of all.
Young players (docs/work/young-players.md; the server half is written on fix/young) come before any extra gore.

## Recorded movement
Carnegie Mellon's library (mocap.cs.cmu.edu), allowed by the owner (188). The site answers only over plain http, which this
machine cannot reach; a copy elsewhere needs the owner's yes. Until then movement is made by hand, checked by step 1.

## Rules
- Free things only with a licence that allows use in a game and in a public repository (CC0 best); note source and licence.
- The download must not grow much: measure the page's size and the load time on a phone-sized screen at every step.

## Message 190: carrying (goes with step 1)
- Not aiming: a long gun is carried low and loose across the body, muzzle down and to the side, walking and running; a revolver hangs at the side pointing at the ground. It never points forward by itself.
- Aiming brings it up and it follows where you look; letting go lowers it again, both over a moment.
- The carried thing has weight: it swings with the steps, lags behind a turn, dips on a landing, settles on a stop. The angle changes, nothing is static.
- The elbow never goes through the gun, and the arms do not swing as if they were empty.
- Same in your own view (first person) and for the AI. Check: scripts/test-carry.mjs.

## How every step is checked (msg 193)
Pictures of every change from outside (the whole body, frame by frame) as well as from your own eyes, before it goes live.

## Message 194 (goes with steps 1 and 2)
- Posts that hold up a roof and all furniture stop you: walk into every one from all sides (test-indoors).
- Both hands really on the shotgun: the back hand round the grip with the stock under the forearm, the front hand under the fore-end, in every carry and in the change between them; looked at close up from both sides.

## Message 195
- The car: a modelled car (body, wheels, glass, seats), not boxes; it stays put; shots and thrown things go through its windows.
- The tent: cloth on poles, pegged down. Run into it and it caves in and nearly always trips you; the creature tramples it flat; crawl and you are inside it.
- Every way of holding, setting down, moving, being carried, thrown, torn, mauled and killed looked at from outside.
- Then the waiting screen (UI) updates, whatever is left to fix, and the whole queue shown to the owner with rough times.

## Message 196 (with the car and the tent, number 3 of the queue)
- Models and surfaces of every held thing better: shotgun (new one made), revolver, sticks, clubs, axe, bar, fork, torch, light.
- A stick looks like the branch it came from; every stick on the ground differs. Every small rock you see can be picked up. Rocks and
  sticks are the common weapons; big rocks are the creature's; it can lift and throw nearly anything.
- Breaking a branch off: you walk to where you can reach it, turn to it, take hold where the hands really are, pull, it bends, snaps and
  comes away in your hand. Never a jump to another spot.
- A branch at a run nearly always wipes you out; only a thin tip whips (in the first update).
