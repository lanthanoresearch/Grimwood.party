# Asset credits

## assets/models/human.bin and assets/models/human-morphs.bin

Baked by `scripts/human/bake_human.py` from these sources (fetched by `scripts/human/fetch-makehuman.sh`):

| What | Source | License |
|---|---|---|
| Base body mesh (`makehuman/data/3dobjs/base.obj`), its teeth, tongue and eyelash helpers | MakeHuman 1.x, https://github.com/makehumancommunity/makehuman | CC0 1.0 (see the repository's LICENSE.md, section C, and LICENSE.ASSETS.md) |
| Skeleton and skin weights (`data/rigs/default.mhskel`, `default_weights.mhw`) | same | CC0 1.0 |
| Shape targets (macrodetails young and old male/female/average, universal weight/muscle, ideal proportions, eye closure expression units) | same | CC0 1.0 |
| Face and head targets baked as quantized morph deltas in human-morphs.bin (head shapes: oval, round, rectangular, square, triangular, inverted triangular, diamond; jaw, cheek, nose size and width, eye size, lips, ears, brow) | same (`data/targets/head`, `chin`, `cheek`, `nose`, `eyes`, `mouth`, `ears`, `eyebrows`, `forehead`) | CC0 1.0 |
| High-poly eye proxy (`data/eyes/high-poly`) | same | CC0 1.0 |
| Near hands (hands.bin, hands.webp): the same base mesh's hand at four times its resolution (Catmull-Clark), its skin map drawn by scripts/human/bake_hands.py | same | CC0 1.0 |
| UV region masks (lips, eyelids, ears, nails, face) used only to bake region fields | MPFB2, https://github.com/makehumancommunity/mpfb2 (`src/mpfb/data/textures`) | CC0 1.0 (LICENSE.ASSETS.md) |

The game uses no textures from these sources: skin (the hands' map included), eyes, hair and clothing are drawn procedurally
in the character shader from the baked region fields; fabric weaves and hair strand cards are
generated on the GPU at load (src/js/18-textures.js). Everything else in the game (monster, kit,
world) is generated in code.
