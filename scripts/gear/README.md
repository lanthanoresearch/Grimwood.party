The held things (assets/models/gear.bin, gear_c.webp, gear_n.webp; read by src/js/02d-gear.js).
1. `python3 -I fetch.py <src> crowbar_01 wooden_axe_02` gets the two Poly Haven models (CC0). They are not kept in the repository.
2. `python -I make_gear.py <src> <out>` with Blender's Python (bpy 5.x) models the others, bakes everything into two 1024 pictures.
3. `python3 pack.py <out>` writes the webp files. Copy the three files to assets/models and raise GEARV in 02d-gear.js.

The tractor and the pickup (farm.bin, farm_c.webp, farm_n.webp) are modelled for this game: `python -I make_farm.py <name>` with
Blender's Python, then `python3 pack2.py <name> <out>`. The silo and the wagon are made in code (src/js/22e-farm.js).
The farmhouse's furniture (house.bin, house_c.webp, house_n.webp): `python -I make_house.py <models> <out>` on ten Poly Haven models, then
`python3 pack2.py house <out>`. The house itself is made in code (src/js/02e-house.js).
