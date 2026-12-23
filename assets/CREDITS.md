# Asset credits

## assets/models/wild.bin
The wild animals. Made for this game by `scripts/wildlife/bake.mjs` (distance fields along our own skeletons); no outside assets.

## assets/models/human.bin

Baked by `scripts/human/bake_human.py` from these sources (fetched by `scripts/human/fetch-makehuman.sh`):

| What | Source | License |
|---|---|---|
| Base body mesh (`makehuman/data/3dobjs/base.obj`), its teeth, tongue and eyelash helpers | MakeHuman 1.x, https://github.com/makehumancommunity/makehuman | CC0 1.0 (see the repository's LICENSE.md, section C, and LICENSE.ASSETS.md) |
| Skeleton and skin weights (`data/rigs/default.mhskel`, `default_weights.mhw`) | same | CC0 1.0 |
| Shape targets (macrodetails young male/female/average, universal weight/muscle, ideal proportions, eye closure expression units) | same | CC0 1.0 |
| High-poly eye proxy (`data/eyes/high-poly`) | same | CC0 1.0 |
| UV region masks (lips, eyelids, ears, nails, face) used only to bake region fields | MPFB2, https://github.com/makehumancommunity/mpfb2 (`src/mpfb/data/textures`) | CC0 1.0 (LICENSE.ASSETS.md) |

`assets/models/feet.bin` (bare feet, and the shoes' and gloves' region fields that follow them) is baked by the same script
from the same base body mesh, weights and shape targets: MakeHuman, CC0 1.0.

The game uses no textures from these sources: skin, eyes, hair and clothing are drawn procedurally
in the character shader from the baked region fields. Everything else in the game (monster, kit,
world) is generated in code.

## assets/ui/things.webp

The pictures on the character screen (`src/js/93d-thing-pics.js`). Drawn by the game itself with
`scripts/bake-thing-pics.mjs`; no outside assets.
