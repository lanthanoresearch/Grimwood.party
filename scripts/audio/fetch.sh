#!/bin/sh
# Gets the recordings bake.py cuts the game's sounds from. All of them are in the public domain (CC0): who made each
# one is in assets/CREDITS.md. Usage: sh scripts/audio/fetch.sh <empty folder>   (then: python3 scripts/audio/bake.py <it>)
set -e; mkdir -p "$1"; cd "$1"
get() { # name, repository, folders
  n=$1; r=$2; shift 2; [ -d "$n" ] || git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$r" "$n"; git -C "$n" checkout -q HEAD -- "$@"; }
O=zuujis-cc0/opengameart-sound-effect
get oga8 $O-8 female-scream-1 female-exasperated-yell female-hurt-grunts-groans please-help-somebody female-distressed-no-no-no h-hello did-you-hear-that fleshy-bone-breaksnap-sfx ripping-into-meat storm-arwen-2022
get oga9 $O-9 voice-clip-pack-male-adventurer-rpg female-high-pitched-scream-sfx cc0-deep-monster-roar t-rex-calls tree-creaking fireplace-sound-loop water-splash-and-sand-footsteps
get oga10 $O-10 female-rpg-voice-starter-pack monster-snarls big-scary-troll-sounds tiny-vicious-creature 25-cc0-mud-sfx steps-in-wood-floor crow-caw
get oga11 $O-11 male-gruntyelling-sounds grunts-male-death-and-pain oh-my-help-me-posh-english-high-pitched different-steps-on-wood-stone-leaves-gravel-and-mud fantozzis-footsteps-grasssand-stone cricket-sounds rain-loopable
get oga12 $O-12 20-rustles-dry-leaves 35-wooden-crackshitsdestructions 37-hitspunches 8-wet-squish-slurp-impacts
get oga1 $O cicada-sounds frog-croaks crow
get oga4 zuujis-cc0/opengameart-sound-effect-4 oh-you-scared-me
get Free-SFX EternityForest/Free-SFX Owlish
F='the-free-firearm-sound-library/Prepared SFX Library/Prepared SFX Library'; git -C oga11 checkout -q HEAD -- "$F/1917" "$F/Model 12" "$F/Mossberg" "$F/Marlin 336"
get lav lavenderdotpet/CC0-Public-Domain-Sounds 'bb - Novice Cello (Nov 2021)'
