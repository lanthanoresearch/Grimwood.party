# Asset credits

## assets/games/*.webp
LanTHANZero's own other games. `ballpit-1..4` and `visualsuffering-1..4` are cut from pictures taken while playing on
https://ballpit.party (a private game, nobody else in it) and https://visualsuffering.party. The two `-icon` files are the games' own icons.

## assets/models/wild.bin
The wild animals. Made for this game by `scripts/wildlife/bake.mjs` (distance fields along our own skeletons); no outside assets.

## assets/models/farm.bin, farm_c.webp, farm_n.webp

The tractor and the pickup: modelled and painted for this game (scripts/gear/make_farm.py). No outside sources.

## assets/models/house.bin, house_c.webp, house_n.webp

The farmhouse's furniture, thinned out and packed by scripts/gear/make_house.py. All from Poly Haven, https://polyhaven.com, CC0 1.0:
`old_bed_frame`, `painted_wooden_table`, `painted_wooden_cabinet`, `vintage_day_bed`, `wooden_bookshelf_worn`, `Rockingchair_01`,
`barrel_stove`, `painted_wooden_chair_01`, `wooden_bucket_01`, `wooden_crate_01`. The bed's mattress and blanket, and the house, are made in code.

## assets/models/gear.bin, gear_c.webp, gear_n.webp
The things people hold, baked by `scripts/gear`. The axe (`wooden_axe_02`) and the crowbar (`crowbar_01`) are from Poly Haven,
https://polyhaven.com, CC0 1.0. The shotgun, revolver, flashlight, pitchfork and torch were modelled for this game.

## assets/models/human.bin, hands.bin, hands.webp, faces.bin and face.webp

Baked by `scripts/human/bake_human.py` from these sources (fetched by `scripts/human/fetch-makehuman.sh`):

| What | Source | License |
|---|---|---|
| Base body mesh (`makehuman/data/3dobjs/base.obj`), its teeth, tongue and eyelash helpers | MakeHuman 1.x, https://github.com/makehumancommunity/makehuman | CC0 1.0 (see the repository's LICENSE.md, section C, and LICENSE.ASSETS.md) |
| Skeleton and skin weights (`data/rigs/default.mhskel`, `default_weights.mhw`) | same | CC0 1.0 |
| Shape targets (macrodetails young and old male/female/average, universal weight/muscle, ideal proportions, eye closure expression units) | same | CC0 1.0 |
| Faces (faces.bin): ancestry and age of the head, nose, mouth, chin, cheek, eye, brow, ear and head shape targets, and expression units, as quantized vertex moves; the face's skin map (face.webp) is drawn by scripts/human/bake_faces.py over the plugin's region masks | same (`data/targets/macrodetails`, `head`, `chin`, `cheek`, `nose`, `eyes`, `mouth`, `ears`, `eyebrows`, `expression`) | CC0 1.0 |
| High-poly eye proxy (`data/eyes/high-poly`) | same | CC0 1.0 |
| Near hands (hands.bin, hands.webp): the same base mesh's hand at four times its resolution (Catmull-Clark), its skin map drawn by scripts/human/bake_hands.py | same | CC0 1.0 |
| UV region masks (lips, eyelids, ears, nails, face) used only to bake region fields | MPFB2, https://github.com/makehumancommunity/mpfb2 (`src/mpfb/data/textures`) | CC0 1.0 (LICENSE.ASSETS.md) |

`assets/models/feet.bin` (bare feet, and the shoes' and gloves' region fields that follow them) is baked by the same script
from the same base body mesh, weights and shape targets: MakeHuman, CC0 1.0.

The game uses no textures from these sources: skin (the hands' and the face's maps included), eyes, hair and clothing are drawn procedurally
in the character shader from the baked region fields; fabric weaves and hair strand cards are
generated on the GPU at load (src/js/18-textures.js). Everything else in the game (monster, kit,
world) is generated in code.

## assets/ui/things.webp

The pictures on the character screen (`src/js/93d-thing-pics.js`). Drawn by the game itself with
`scripts/bake-thing-pics.mjs`; no outside assets.
