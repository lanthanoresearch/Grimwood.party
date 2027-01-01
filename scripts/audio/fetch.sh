#!/bin/sh
# Gets the recordings bake.py cuts the game's sounds from. All of them are in the public domain (CC0): who made each
# one is in assets/CREDITS.md. Usage: sh scripts/audio/fetch.sh <empty folder>   (then: python3 scripts/audio/bake.py <it>)
set -e; here=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; cd "$1"
get() { # name, repository, folders
  n=$1; r=$2; shift 2; [ -d "$n" ] || git clone -q --depth 1 --filter=blob:none --no-checkout "https://github.com/$r" "$n"; git -C "$n" checkout -q HEAD -- "$@"; }
O=zuujis-cc0/opengameart-sound-effect
get oga8 $O-8 female-scream-1 female-hurt-grunts-groans please-help-somebody female-distressed-no-no-no answer-me-0 come-on-lets-run h-hello did-you-hear-that fleshy-bone-breaksnap-sfx deep-bone-crackbreak-sfx crunch-sounds-cucumber evil-screech-1 ghostly-humming ripping-into-meat storm-arwen-2022 park-ambiences
get oga9 $O-9 voice-clip-pack-male-adventurer-rpg cc0-deep-monster-roar t-rex-calls small-dino-raspy-calls gorilla-sounds bear-growls bat-screeches bones-rattle wolf-monster-sound tree-creaking fireplace-sound-loop water-splash-and-sand-footsteps rain-long-thunder large-wings-flap
get oga10 $O-10 female-rpg-voice-starter-pack hurt-death-sound-effect-for-character monster-snarls hungry-ghoul undead-moans zombie-moans simple-fuse-sound big-scary-troll-sounds tiny-vicious-creature 25-cc0-mud-sfx 40-cc0-water-splash-slime-sfx sea-and-river-wave-sounds steps-in-wood-floor crow-caw voice-clip-packs-for-visual-novels-and-rpgs catching-fire ambient-bird-sounds
get oga11 $O-11 peacock-scream ghost-monster-voice-moaning-growling male-gruntyelling-sounds grunts-male-death-and-pain oh-my-help-me-posh-english-high-pitched different-steps-on-wood-stone-leaves-gravel-and-mud fantozzis-footsteps-grasssand-stone cricket-sounds rain-loopable skippy-fish-water-sound-collection walking-on-snow-sound
get oga12 $O-12 20-rustles-dry-leaves 35-wooden-crackshitsdestructions 37-hitspunches 8-wet-squish-slurp-impacts 40-wet-towel-clubpoundhitattack-sounds swish-bamboo-stick-weapon-swhoshes ghost-breath flare-ignition 41-snow-shoe-steps 42-snow-and-gravel-footsteps scorchers-foley-sounds heartbeat-single-sound
get opengameart-kenney-sound-effect zuujis-cc0/opengameart-kenney-sound-effect 50-rpg-sound-effects
get oga1 $O cicada-sounds frog-croaks crow
get oga4 zuujis-cc0/opengameart-sound-effect-4 oh-you-scared-me
get Free-SFX EternityForest/Free-SFX Owlish Freesound
F='the-free-firearm-sound-library/Prepared SFX Library/Prepared SFX Library'; git -C oga11 checkout -q HEAD -- "$F/1917" "$F/Model 12" "$F/Mossberg" "$F/Marlin 336" "$F/AK-47"
get lav lavenderdotpet/CC0-Public-Domain-Sounds 'bb - Novice Cello (Nov 2021)' kenney_impactsounds
# women screaming (Freesound, CC0): one from a program that ships it as it is, three from a game that packs its sounds
get sued-rs Danilo-Guedes/sued-rs assets/scream.ogg NOTICE
get gogol_viy mkhudyakov/gogol_viy index.pck.part0 index.pck.part1 THIRD_PARTY_LICENSES.md; python3 -I "$here/godot_ogg.py" gogol_viy viy
# animals and water in the wild (Freesound, CC0; that list has other licences too: only these are taken)
E=audio/compat; get audio-ecosystem-sounds-1 sawwaudio/audio-ecosystem-sounds-1 README.md $E/fox.mp3 $E/song-thrush.mp3 $E/song-thrush-2.mp3 $E/eurasian-wren.mp3 $E/nightingale-vendee.mp3 $E/rain-rapids-nz.mp3
mkdir -p animals; [ -f animals/a.zip ] || curl -fsSL -o animals/a.zip https://github.com/Diabl0269/agentsynth-sound-packs/releases/download/animals-1.0.0/animals.zip
echo "f26d21b9948e15f267d6e9c1dc676f047c4527475f5da3d507889e723b5114e7  animals/a.zip" | sha256sum -c -; (cd animals && unzip -qo a.zip)

# single clips of the ESC-50 collection that its list marks CC0 (Freesound): crows, a cock, rain on roofs, a helicopter, crickets, drops
get esc karolpiczak/ESC-50 LICENSE $(for c in 1-75162-A-9 4-188287-A-9 4-138344-A-9 3-154957-A-1 2-82367-A-10 2-73260-A-10 2-188822-D-40 4-175000-B-40 4-175000-C-40 3-162786-A-13 5-210540-A-13 3-156907-A-15 4-188293-A-15; do echo audio/$c.wav; done); mkdir -p esc50; cp esc/audio/*.wav esc50/
