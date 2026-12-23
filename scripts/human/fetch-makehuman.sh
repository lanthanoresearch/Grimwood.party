#!/bin/sh
# Fetches the CC0 MakeHuman source data the human bake needs (base mesh, skeleton, weights,
# shape and face targets, eye proxy) with a sparse, blob-less clone. About 40 MB on disk.
# Usage: sh scripts/human/fetch-makehuman.sh [dir]   (default: .cache/makehuman)
# Then:  python3 scripts/human/bake_human.py [dir] && node scripts/human/modest.mjs
#        python3 scripts/human/bake_hands.py [dir]   (the near hands, after the body)
#        python3 scripts/human/bake_faces.py [dir]   (faces, expressions and the face's skin map)
set -e
D=${1:-.cache/makehuman}
if [ ! -d "$D/.git" ]; then
  git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman.git "$D"
fi
cd "$D"
git sparse-checkout set --no-cone '/*.md' \
  '/makehuman/data/3dobjs/base.obj' '/makehuman/data/rigs/*' '/makehuman/data/eyes/high-poly/*' \
  '/makehuman/data/targets/macrodetails/universal-*-young-*' '/makehuman/data/targets/macrodetails/*-young.target' \
  '/makehuman/data/targets/macrodetails/proportions/*-young-*-idealproportions.target' \
  '/makehuman/data/targets/expression/units/caucasian/*' \
  '/makehuman/data/targets/macrodetails/*-old.target' '/makehuman/data/targets/macrodetails/universal-*-old-*' \
  '/makehuman/data/targets/head/*.target' '/makehuman/data/targets/chin/*.target' '/makehuman/data/targets/cheek/*.target' \
  '/makehuman/data/targets/nose/*.target' '/makehuman/data/targets/eyes/*.target' '/makehuman/data/targets/mouth/*.target' \
  '/makehuman/data/targets/ears/*.target' '/makehuman/data/targets/eyebrows/*.target' '/makehuman/data/targets/forehead/*.target' \
  '/makehuman/data/targets/neck/*.target'
# region masks painted in the base mesh's UV space (also CC0), from the MakeHuman Blender plugin
if [ ! -d mpfb/.git ]; then
  git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/mpfb2.git mpfb
fi
(cd mpfb && git sparse-checkout set --no-cone '/LICENSE*' '/src/mpfb/data/textures/*.jpg')
echo "MakeHuman data ready in $D"
