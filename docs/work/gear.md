# Stream: gear (clothing, kit, stealth stats, medical, decoys, advanced options)

Owner messages 83, 84 and 86 (verbatim in docs/OWNER_REQUESTS.md). The owner's bar: "every little thing matters, every
little thing changes something", "don't leave anything out and make this a top-tier AAA game". Everything here must be
real gameplay (the creature's sight and heat sight, the AI's senses, speed, protection), shown honestly in the
character screen, and look right on the body in every pose, ragdoll and death.

## Clothing and what you wear
- Base outfit is only a shirt and trousers. Every other piece of clothing and every accessory is OPTIONAL and chosen
  in the character screen; the defaults wear nothing extra. ("You can get rid of all the clothing, all the
  accessories, except for the shirt and pants.")
- Many options per slot, layered over the base: outer layers (poncho, ghillie suit, rain coat, heavy coat, hi-vis,
  thermal blanket cape...), hats and head gear (beanie, cap, wide brim, hood, helmet, night-vision goggles on the
  head), scarf ON or OFF.
- Each item has stats that really matter and are shown in the character screen in plain words:
  - visual camouflage (how hard you are to SEE in normal sight and for AI eyes): ghillie best, dark poncho good,
    bright colours worse;
  - heat signature (how bright you are in the creature's heat sight and for its AI): thermal/insulated layers cut it
    "way down";
  - some items split the difference (a bit of both) "but they don't do anything as well as one or the other would";
  - speed: some clothing lets you run a little faster (light running gear), heavy layers slow you a little;
  - noise, warmth/stamina if useful; protection: helmet for the head; the scarf gives "a tiny bit more of a chance
    not to get your neck ripped out".
- Skin tone matters a little too: bright skin is slightly more visible at night, dark a little harder to see.
- The SCARF must look like a scarf (wrapped round the neck, knotted, ends hanging and moving like cloth). The current
  one "looks gross, like an inappropriate thing": rebuild it from scratch, check it from every angle, in motion and
  in ragdoll.
- Poncho and ghillie are cloth (follow the body and arms, never rigid sheets), drawn at the highest quality on high
  and cheap on phones; built without hitches (cache by look).

## Carrying: slots and categories
- Items are categorised (weapons, tools, light, medical, utility, ammo) and the UI groups them.
- Body slots: hands (main item), back (long guns), belt (tourniquet, small items), head (helmet, NVG, hat), pockets.
  Things you store show on the body where they are stored.

## Starting kit and ammo
- You may start with night-vision goggles, guns and other gear, but guns start EMPTY: "with the super weapons like
  guns, you don't start with ammo". Ammo for every gun is found around the world (boxes, shells, cartridges, in
  buildings, camps, wrecks), not only shotgun and revolver ammo.
- The revolver holds 6 rounds (not 3) when loaded.

## Medical
- Tourniquets (stop a limb bleeding; stored on the belt), first-aid kits, med kits and similar: they treat wounds,
  stop bleeding and steady you, but do NOT fill your life back up. Life comes back only with time resting.

## Heat decoys
- A carryable item (like a torch) that you can drop and that leaves a heat signature shaped/warm like a person
  ("can trick the monster into thinking it's a person"): it fools the creature's heat sight and its AI for a while,
  then cools. Also usable by AI hunters as a strategy.

## Game setup: advanced options and defaults
- Advanced options in game setup: which weapons, utensils and items exist in this night (players "choose what they
  want in their games"), how much ammo is around, the starting kit rules.
- A toggle for the creature's night vision (ON by default).
- Review every default: "Show me what I can pick up" is ON by default; any other setting that most players want on
  should be on.

## Done means
- Every item's effect measured by a test (AI detection distance, heat brightness, speed) and visible in shots.
- Character screen shows each item's effects; works on phone, tablet, desktop, every input.
- No hitch when anyone changes clothes or joins mid-night.

## Added later by the owner (message 104; verbatim in docs/OWNER_REQUESTS.md): clothes that never let skin through, and no nudity

> Can you fix the skin poking through the garments? That needs to be flawless, and don't model nudity or anything like that just in case.

1. **Skin never comes through clothes**: zero, in any pose (all movement, swimming, crawling, climbing, carried, ragdoll, dead, first
   person), any body (male or female, every height and build), any mix of garments, any distance or quality level. The sure way is
   that skin covered by a garment is not drawn at all (cut away under each garment with a margin inside its openings), so there is
   nothing left to poke out; pushing cloth outward is only for shape. Openings (cuffs, neck, hems, slits, rips, a lost limb) must
   show no holes, gaps or see-through edges, and layers of cloth must not come through each other either.
2. **No nudity anywhere, ever.** There is no naked body in the game or its data as drawn: the base body is always wearing plain,
   opaque underclothes (a fitted shirt and shorts, for men and women alike) that are part of the body itself and cannot be taken off,
   torn off, wet through or bitten off. Under them the shape is smooth: no nipples, genitals or cleft, in geometry, normal maps or
   colour. Bodies are modest in shape and nothing is sexualised, in the menu, Customize, portraits, the night, water, wounds, deaths,
   heat sight and sound sight. This holds while kits load, at the lowest quality, and when a garment fails to build.
3. An automated test proves both: every garment and mix, body and pose; it fails on one visible skin vertex or triangle under cloth,
   and on any body triangle between neck and mid-thigh drawn in a skin material.

### Seen while checking pictures (part of message 104)
Shirts, coats and trousers follow the body so closely at the back that the crease of the buttocks shows through a flannel shirt (third
person, by day and at night; stream/chat-phone's shots-phone-body and shots-phone-hand pictures). That counts as modelling nudity. Cloth
bridges from hip to hip: no crease at the back, no navel, no nipples, no crotch shape, in any garment, body, height or build, standing,
running, crouching and crawling. Look at every garment from behind and from below.

### How it is built (for whoever changes clothes, bodies or bones next)
- Cloth that hangs (coat skirts, hems, capes, scarf ends, ghillie strips) falls in the vertex shader from the point it is sewn to:
  `src/js/13b-hang.js`. `scripts/lib-body-raster.mjs` does the same sums for the tests: change both together.
- The seat is one piece from hip to hip: the baked body (`scripts/human/modest.mjs`, run on the base body before it: whenever the base
  body changes, run it again) and every jacket and coat (`bodyLayer` in `src/js/14b-outfit.js`).
- `node scripts/test-outfit-fit.mjs` (short), `seat` (the hips, every garment, body and pose), `full`; `node scripts/shots-cloth.mjs out.png
  looks=coat+scarf bodies=man poses=dead59 views=top,low` draws any of it without a graphics card, to look at.
- Every garment follows the body to both ends of the sliders. Cloth is cut on the average man; `src/js/14f-fit-ends.js` measures the
  bodies at the ends (heaviest, thinnest, strongest, woman) and gives each point of the cloth its own way there, so it hangs over a
  belly instead of sinking in under it. Capes and ponchos are made again for each of those bodies (`tentMesh` in `14c-garment.js`),
  because a wider neck needs a wider neckline. What the hanging cloth must stay out of grows with the build: `HANG.fat`, `HANG.thin`.
- What shape a person is drawn in is `morphOf(ap)` (`src/js/12b-build-shape.js`), for the game and the tests alike. The bodies tested are
  `BODIES` in `scripts/lib-cloth.mjs`: the ends of Build and Height, not only the middle.
- `node scripts/shots-bodyfit.mjs outDir [only=people|page] [wear=poncho,...] [view=front,back,side,close,low]`: the heaviest and
  thinnest people in the game's own renderer and on the character screen, where it also checks that no text leaves its box.
