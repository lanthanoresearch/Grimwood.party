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
