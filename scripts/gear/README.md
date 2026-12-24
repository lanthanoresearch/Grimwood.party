The held things (assets/models/gear.bin, gear_c.webp, gear_n.webp; read by src/js/02d-gear.js).
1. `python3 -I fetch.py <src> crowbar_01 wooden_axe_02` gets the two Poly Haven models (CC0). They are not kept in the repository.
2. `python -I make_gear.py <src> <out>` with Blender's Python (bpy 5.x) models the others, bakes everything into two 1024 pictures.
3. `python3 pack.py <out>` writes the webp files. Copy the three files to assets/models and raise GEARV in 02d-gear.js.
