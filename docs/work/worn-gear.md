# Stream: worn-gear (what you carry shows on you, the monster tears it off; right or left handed)

## Owner's words (verbatim; also in docs/OWNER_REQUESTS.md)
Message 117: "Add an option for it to automatically show the message. And make sure it doesn't conflict with the thing(s) your carrying. 
Also make sure that the things you store and carry show up on the person, unless they go in pockets. And make sure anything on the person outside pockets can be violently ripped off if the monster hits you and attacks"
Message 118 (first half): "Allow to chose right or left hand dominant."
(The phone half of 117 is done on fix/chat-badge: an option in Settings shows a new message on a small screen under the chat button; the phone
goes to a free hand: phHand, phMine in 96h-phone.js. Keep it so.)

## What exists (next2)
39b-gear.js: e.pk {med, rv, sg, tq} counts, e.back (slung shotgun), e.nvg, e.helm; belt pouches and the slung gun drawn by heldProps (85-fx) at
fixed offsets from the pelvis or chest: they do not turn with the body, are hidden in first person, and vanish when the person dies (heldProps is
skipped for the dead). refreshHold (40-sim): the tool goes to the right hand, the light to the left, always. Helmets fly off when they save a bite.
stream/weapons adds a rifle, better grips and first-person holding; stream/show-stats and stream/body-build change stats: expect merges.

## 1. Everything you store shows on you
- One table: each kind of thing has a place on the body (back, over the shoulder, belt left, belt right, belt back, chest strap, head, forearm) or
  **pocket**. Pocket things (loose rounds and shells, a tourniquet if small, keys, matches) do not show. All others do, as the real thing, in its true
  size, with the strap, loop, holster or pouch that holds it. Two of a kind are two, half-empty looks lighter where that makes sense.
- Fixed to the skeleton (skinned or bone-bound with the body's own size), so it turns, bends and lies with the body in every pose: walk, run, crouch, crawl,
  swim, climb, sit, carried, ragdoll, **dead**. Never floats, sinks in, or cuts through coats, ponchos and the ghillie suit (it goes over or under them
  sensibly). Long things sway and bump a little when you run, and can be heard doing it.
- You see your own when you look down in first person. Everyone sees everyone's; AI people the same. The heavier the load, the more it shows.
- Putting a thing away or taking it out is a quick hand motion to that place, never a pop. When a hand is needed (the phone with both hands full, treating
  a wound, climbing) the thing goes to its place on the body or under the arm, never into thin air, and comes back after.
- The dead keep what they had: it can be seen and taken from the body.

- **As built**: in first person a long thing goes to your back and comes from it past the lower corner of the picture, never across the eyes (15u gearBetween,
  gearReach); kneeling, the eyes stay in the head. The first-aid case stands on the ground at your knee while you work from it. An arm hangs clear of a
  case on that hip and of a gun's stock (gearClear). A cloak hangs over the arm: the sling goes in through a bound slit in front and comes out behind.
  An axe hangs low, its blade away from the neck. Picking the other best hand in Customize passes what they hold across (91-menu-scene menuHands).

## 2. The monster tears it off
- Every hit, grab, throw and bite of a monster can rip off what hangs where it hits: a swipe across the back takes the slung gun, a grab at the waist
  the pouches, a blow to the head the helmet or goggles, a raking claw a strap and all with it. Chance and number grow with the force; a light hit
  mostly loosens. Pockets are safe.
- **Violent**: the strap snaps, the thing flies with the blow's direction and spin, clatters and rolls with real physics, a pouch bursts and spills
  what was in it; torn straps stay dangling. Its own sounds, close and nasty. The victim feels it: a jolt, and the thing is gone.
- It lands in the world as a normal item that anyone can pick up, never lost under ground or water, never through walls, the same for all players. A
  broken strap can be tied again when you pick the thing up. Lamps go on burning where they fall.
- Fair: a night is not over because one swipe took everything: at most two things a hit, and what saves you (a helmet's save) counts first.
- Falls from high, rapids and explosions of fast water can take loose things too, rarely.

## 3. Right or left handed
- Customize, with the body: Right or Left, two symbols, no explanation; right by default; about one in ten AI people is left-handed. Part of the
  person's look (ap), so all see it and it is remembered.
- It changes everything that has a side: which hand takes the tool, swings, stabs, throws, aims and shoulders the gun, which holds the light, which writes on
  the phone, holsters and slings (mirrored), first-person hands, and the side the third-person camera sits on. Losing or breaking the main
  arm moves things to the other, clumsier, as today.
- Every animation is mirrored properly, not patched: check each weapon and tool in both hands, first and third person, in frame sequences.
- Touch and controller layouts stay their own choice (Settings has a left-handed layout already); offer it once, with one tap, when someone picks Left.

## Proof
- Node: for each kind, stored, seen in the list of drawn things, bound to the right bone, kept when dead; hits of each type and side rip the right things, at most
  two, land above ground and can be picked up; pockets never; save, sync, rejoin and host change keep it all.
- Pictures: a person with everything on, eight angles, all poses, every coat, both bodies, both hands, three heights; frame sequences of a swipe tearing the
  gun off the back, a grab bursting a pouch, a helmet flying; from a hunter's eyes too.
