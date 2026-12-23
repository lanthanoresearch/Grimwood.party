#!/bin/sh
# Fetches the CC0 MakeHuman source data the human bake needs (base mesh, skeleton, weights,
# a handful of targets, eye proxy) with a sparse, blob-less clone. About 25 MB on disk.
# Usage: sh scripts/human/fetch-makehuman.sh [dir]   (default: .cache/makehuman)
# Then:  python3 scripts/human/bake_human.py [dir] && node scripts/human/modest.mjs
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
  '/makehuman/data/targets/expression/units/caucasian/*'
# region masks painted in the base mesh's UV space (also CC0), from the MakeHuman Blender plugin
if [ ! -d mpfb/.git ]; then
  git clone --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/mpfb2.git mpfb
fi
(cd mpfb && git sparse-checkout set --no-cone '/LICENSE*' '/src/mpfb/data/textures/*.jpg')
echo "MakeHuman data ready in $D"
