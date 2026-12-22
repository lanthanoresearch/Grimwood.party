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

## Status (stream/world-buildings)
Built:
- Buildings from plans (src/js/24-bldg.js, 24b-bldg-mesh.js, 34b-bldg-render.js): log cabins, plank sheds, red barns, a
  white chapel with a belfry, a ranger station with porch and flag, a trailer home on blocks, a burnt stone ruin; two
  variants each, outbuildings beside some. Walls are laid course by course round real openings. The open-platform hunting
  stand and the water tower stay props (22-props); the creature rears up and drags people off a stand or a roof
  (43b monUp), so nowhere up high is safe.
- Breaking in (43b-bldg-play.js, 50b-bldg-ai.js): doors open and shut; the creature tears doors, windows and rotten
  weak spots into holes it fits through and comes down through rotten roof patches; nothing passes a wall; wreckage,
  splinters, dust and glass stay. State syncs to joiners (70-net BD, 'bd' events).
- Furniture (25-furn.js): beds, bunks, tables, chairs, wardrobes, lockers, closets, pews, a confessional, desks,
  workbenches, shelves, crates, barrels, hay, stalls, a wagon... Hide under/in them, drag them (block a door), the
  creature smashes them.
- Hiding out in the woods (22b-hides.js): hollow logs, rock shelters by the outcrops, thickets (big bushes and
  brambles). Your view peeks out of the hiding place (43b bldHideCam).
- The creature's search (53-sense monSearch, 50b bldSniff/bldSearchCheck): someone tucked away and still gives only a
  rough whiff; it looks into the hiding places round there; good places are never seen into, poor ones only up close.
- Cloth (26-cloth.js): tents, tarp lean-tos, washing lines, the ranger's flag; wind, pushed aside, torn by the creature.
- Foliage and heat: the heat pass is depth-tested (leaves let heat through their gaps, walls and trunks do not); the AI's
  heat sight is reduced by undergrowth cover (53-sense).
Tests (Node): scripts/test-buildings.mjs (every kind entered by the creature and by people, never through a wall),
scripts/test-hide.mjs and scripts/test-hides-out.mjs (found sometimes, not always), scripts/test-cloth.mjs.
Screenshots: scripts/shots-buildings.mjs (ROLE=m for the creature's view).
Fix round 1:
- Boards look sawn and weathered (a board texture, L.BOARD / MAT.BOARD, BOARDG), not dead-tree bark; the ruin is rough
  field stone with dark mortar, fire-blackened higher up (MAT.SOOT).
- Every kind of building turns up at every Objects density (20-world buildRegions: the bag is repeated until each
  kind has its share).
- More hiding places outdoors: 30 hollow logs, up to 14 rock shelters, ditches along the trails and the road, the
  outhouses, under porches wherever the ground leaves room. The hollow log is a grey shell with a black hole; the
  rock shelter has a slab lip and a black depth.
- Hiding views (43c-hide-view.js): the eye sits inside the piece and the piece frames the view (doors pulled almost
  shut, louvres, a grille, the underside of a bed or table, joists, leaves, rock, the log's mouth, the tent's door, the
  banks of a ditch); the head turns only as far as the opening lets you see out; leaves near the eye are no longer
  cleared. Hiding state also travels with the body packet (70-net 'hs') for anyone who missed the event.
- Hiding lasts: a look into a good place finds you about one time in five or six; a still person in a good place
  gives off a whiff only now and then.
- Tents: ridge line, guy lines and pegs, a closed back wall and two door flaps (one tied back), more give in the wind;
  the orange nylon no longer glows. Cloth is simulated only within 40 m (20 m on phones).
- Furniture: wool blankets with stripes on the beds and bunks, drawers with pulls on the desk. Window panes that are
  gone leave a shard tucked into the corner, never floating; more wreckage flies from a break.
- The paper map (owner message 65, docs/work/maps.md): 88-paper-map.js, scripts/test-paper-map.mjs. Not yet a
  starting-kit choice.
