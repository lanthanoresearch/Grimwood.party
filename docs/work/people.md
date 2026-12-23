# Stream: people (people and monster quality, worn items)

Builds on stream/characters2 (merged first). Read characters2.md and appearance-contract.md for what exists.

## Owner's words (verbatim)
"Okay, the things on the people really need to look better. The scarf looks like a inappropriate thing, like the hockey mask,
certain things, like they're just plaster on the face and they glitch through it and stuff. They're not detailed. So you just
really need to spend some time, improve the model quality, and really make things better. As long as the people are good and
the monster is good, that's really all that needs to be done."
Earlier: realistic bodies, faces, hands, feet, heads; skin with subsurface scattering, never plastic or metallic; bandanas,
balaclavas, masks, scarves and hoods are real cloth geometry; incredible close-up detail (pores, stubble, eyelashes, fingernails,
laces, zippers, buttons, pocket flaps, wear and dirt). Monster: fleshy, deranged, creepy, scary, moving fur and hair, red glowing
eyes while its vision is on (see docs/DESIGN.md "Monster quality", "Skin and flesh", "Faces and coverings").

## Work
- Every worn item is modelled for its real shape and fitted to the actual head/body of every appearance (all head shapes, both
  sexes, all heights/builds, with hats and hair together), never interpenetrating during any animation (talk, blink, turn,
  run, fall, ragdoll, get-up, climb), and holding up in a close-up:
  - scarf: wraps the neck and lower face in thick soft folds with a knot or tuck and hanging ends; nothing about its silhouette
    may read as anything inappropriate (check from every angle, both sexes);
  - bandana: triangle over nose and mouth following the face, knot and tails at the back;
  - balaclava / hood: knit or fabric that follows the skull with openings;
  - hockey mask: a moulded shell with eye holes, vent holes and straps around the head, sitting slightly off the face on its
    straps, with scuffs and edge thickness; other masks likewise;
  - hats, glasses, gloves, boots, jackets, shirts and trousers likewise: real silhouettes, seams, stitching, thickness, layering.
  Fit by construction (generate or bake each item against the morphed head/body surface with a thickness offset, skin it with
  the same weights, add collision-style correction/pushout for the face during expressions), not by eyeballing.
- Raise the overall model quality: silhouettes, proportions, hands, feet, faces (eyes with wet cornea, iris, lashes, teeth,
  lips), skin shading (SSS, pores, no plastic shine), hair that reads as hair, cloth shading, LODs kept.
- The monster: fleshy, sculpted, deranged and scary (see DESIGN.md), fur that moves, no shiny plastic skull, eye glow while its
  vision is on.
- scripts/shots-people.mjs: close-ups (face, three-quarter, profile, back of head) of every worn item on several random
  appearances (male, female, small/large heads, hats + hair combos), mid-animation frames (talking, running, falling,
  ragdoll, climbing), and full-body turnarounds; the monster close and in motion. Look at every image and iterate.
- Automated interpenetration test: for each item and a set of appearances x animation frames, measure skin vertices inside the
  item's offset surface (or ray tests) and fail on any visible penetration.

## Added later by the owner
"The scarf still looks gross. Stuff, customization, clothing, outfits. There should be options for like Gila suits where you're
completely blended in. Different things that reduce how much your thermal gives off, like it can reduce your thermal output."
- Outfits: more and better clothing and complete outfits (hunting jacket, rain shell, wool coat, flannel, hoodie, overalls,
  camo, etc.) and a ghillie suit (shaggy strips of burlap/foliage in forest colours, real geometry/cards that move a little,
  covering head and body) that blends into the forest.
- Thermal gear: items that lower your heat signature in the monster's heat vision (ghillie suit some, a thermal/insulated
  poncho or space-blanket cloak a lot, mud/cold water briefly, a balaclava for the face). Expose heatOf(e) -> 0..1 multiplier
  per body region (head, torso, limbs) computed from the outfit (and wet/mud state if available) for the heat-vision renderer
  (stream monster-play reads it with a typeof guard). Balance in 39-stats (CARRY/kit/outfit stats: e.g. ghillie is noisy and
  slower, thermal cloak is bulky) and show these effects in the customize stats panel.

## Added later (owner messages 83-86; verbatim in docs/OWNER_REQUESTS.md)
- The SCARF must look like a scarf (owner: 'that horrible thing that looks gross, like an inappropriate thing'): rebuild it; scarf ON or OFF in the character screen.
- Base outfit is only shirt and trousers; every other clothing piece and accessory optional, with many options per slot (gear.md).
