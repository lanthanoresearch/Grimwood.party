# Stream: world-buildings (buildings, hiding, furniture, destruction, cloth props)

Owner messages 83, 85 and 86 (verbatim in docs/OWNER_REQUESTS.md).

## Buildings
- More diversity of buildings (sizes, kinds, materials, floor plans; cabins, sheds, barns, a church, a ranger station,
  ruins, a trailer, a hunting stand...), all fitting the night forest.
- No building is completely safe: the creature can get into EVERY building. It cannot bash through walls, but it can
  come down through the roof in some places, break doors, windows and weak spots. Destruction is physical and
  visible (splinters, falling boards, roof holes that stay).
- The creature never attacks through walls, never shows through walls, never clips through geometry to grab someone.

## Hiding and line of sight
- More places to hide: small caves, rock overhangs, hollow logs, ditches, dense thickets, under porches.
- Inside buildings you can hide UNDER beds and tables (and in closets, behind furniture); the creature and its AI
  must search, and hiding works but not forever (see ai.md).
- Tables, beds, chairs, shelves and other furniture are interactable (move, hide under, block a door), and the
  creature can break them.
- Foliage, bushes and trees slightly block night-vision/infrared and heat sight (partial occlusion, not a wall).

## Cloth
- Tents, tarps, flags, laundry and similar are cloth-simulated (wind, being brushed past, torn by the creature),
  cheap on phones.

## Done means
- Every building enterable by the creature (a test walks it into each one from outside).
- Hiding spots tested against the creature's AI (found sometimes, not always), screenshots from both roles.

## What looks open is open (owner message 139)
The live barn and cabin follow it now (test-gaps, BARN_HOLES, free wall ends in collide()). Carry it over to every plan-built building: doorways, broken walls and
windows (climb through a window you can see through and would fit). Furniture you can see must not be walked into either: today people walk through the hay
bales, the table and the posts in the barn and the table and stove in the cabin.
