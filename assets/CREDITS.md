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
generated on the GPU at load (src/js/18-textures.js). Everything else that is drawn (monster, kit,
world) is generated in code.

## assets/ui/things.webp

The pictures on the character screen (`src/js/93d-thing-pics.js`). Drawn by the game itself with
`scripts/bake-thing-pics.mjs`; no outside assets.

## assets/audio/*.mp3

Real recordings, cut, layered, levelled and packed by `scripts/audio/bake.py` (fetched by `scripts/audio/fetch.sh`). All of
them are in the public domain (CC0 1.0). The OpenGameArt ones were taken from the CC0 mirrors at
https://github.com/zuujis-cc0 (`opengameart-sound-effect` and `-4`, `-8` to `-12`, `opengameart-kenney-sound-effect`), whose lists name each author and page;
the rest from https://github.com/EternityForest/Free-SFX and
https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds (both CC0), and single clips marked CC0 (Freesound) from https://github.com/karolpiczak/ESC-50.

| Recording | By | Page | Used for |
|---|---|---|---|
| Female Scream 1 | Nocturnal_Vanguard | https://opengameart.org/content/female-scream-1 | a woman hurt, screaming |
| answer me! | Nocturnal_Vanguard | https://opengameart.org/content/answer-me-0 | a woman calling, the Skinwalker's call |
| Come on, let's run! | Nocturnal_Vanguard | https://opengameart.org/content/come-on-lets-run | a woman calling |
| Female Hurt Grunts & Groans | Nocturnal_Vanguard | https://opengameart.org/content/female-hurt-grunts-groans | a woman hurt, screaming |
| Please help somebody! | Nocturnal_Vanguard | https://opengameart.org/content/please-help-somebody | a woman calling, the Skinwalker's call |
| Female Distressed No no no | Nocturnal_Vanguard | https://opengameart.org/content/female-distressed-no-no-no | a woman calling |
| h-Hello? | Nocturnal_Vanguard | https://opengameart.org/content/h-hello | the voice it borrows, the Skinwalker's call |
| Did you hear that? | Nocturnal_Vanguard | https://opengameart.org/content/did-you-hear-that | the voice it borrows, the Skinwalker's call |
| Fleshy Bone Break/Snap SFX | Zane Little Music | https://opengameart.org/content/fleshy-bone-breaksnap-sfx | bones, tearing |
| Ripping Into Meat | Eldritch Grim | https://opengameart.org/content/ripping-into-meat | tearing |
| Storm Arwen 2022 | Tsorthan Grove | https://opengameart.org/content/storm-arwen-2022 | wind, leaves, gusts |
| Voice Clip Pack - Male Adventurer RPG | wolfwoot | https://opengameart.org/content/voice-clip-pack-male-adventurer-rpg | a man hurt, screaming |
| CC0 Deep Monster Roar | trazzz123 | https://opengameart.org/content/cc0-deep-monster-roar | the creature |
| T-rex Calls | CaveboyTup | https://opengameart.org/content/t-rex-calls | the creature |
| Tree Creaking | AntumDeluge | https://opengameart.org/content/tree-creaking | creaking trunks |
| Fireplace Sound loop | PagDev | https://opengameart.org/content/fireplace-sound-loop | fires and torches |
| Water Splash and sand footsteps | Peludo | https://opengameart.org/content/water-splash-and-sand-footsteps | gravel underfoot |
| Female RPG Voice Starter Pack | cicifyre | https://opengameart.org/content/female-rpg-voice-starter-pack | a woman hurt |
| Monster snarls | Darsycho | https://opengameart.org/content/monster-snarls | the creature |
| Big scary troll sounds | Darsycho | https://opengameart.org/content/big-scary-troll-sounds | the creature |
| Tiny vicious creature | Darsycho | https://opengameart.org/content/tiny-vicious-creature | the creature |
| 25 CC0 mud sfx | rubberduck | https://opengameart.org/content/25-cc0-mud-sfx | mud underfoot |
| Steps in wood floor | mikeask | https://opengameart.org/content/steps-in-wood-floor | boards underfoot |
| Crow caw | zeroisnotnull | https://opengameart.org/content/crow-caw | crows |
| Male Grunt/Yelling sounds | HaelDB | https://opengameart.org/content/male-gruntyelling-sounds | a man hurt, screaming, calling, the Skinwalker's call |
| grunts of male death and pain | thebardofblasphemy | https://opengameart.org/content/grunts-male-death-and-pain | a man screaming in pain |
| "Oh My", "Help me" - Posh English, high pitched | rubenwardy | https://opengameart.org/content/oh-my-help-me-posh-english-high-pitched | the voice it borrows |
| Different steps on wood, stone, leaves, gravel and mud | TinyWorlds | https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud | leaves underfoot |
| Fantozzi's Footsteps (Grass/Sand & Stone) | qubodup | https://opengameart.org/content/fantozzis-footsteps-grasssand-stone | gravel underfoot |
| cricket sounds | syncopika | https://opengameart.org/content/cricket-sounds | insects |
| Rain (loopable) | Ylmir | https://opengameart.org/content/rain-loopable | rain |
| The Free Firearm Sound Library | bart | https://opengameart.org/content/the-free-firearm-sound-library | guns |
| 20 Rustles of dry leaves | qubodup | https://opengameart.org/content/20-rustles-dry-leaves | leaves underfoot, clothes |
| 35 wooden cracks/hits/destructions | qubodup | https://opengameart.org/content/35-wooden-crackshitsdestructions | branches, bridges |
| 37 hits/punches | qubodup | https://opengameart.org/content/37-hitspunches | blows, falls, its feet |
| 8 wet squish, slurp impacts | qubodup | https://opengameart.org/content/8-wet-squish-slurp-impacts | wounds |
| cicada sounds | syncopika | https://opengameart.org/content/cicada-sounds | insects |
| Frog Croaks | EZduzziteh | https://opengameart.org/content/frog-croaks | frogs |
| Crow | fvcalderan | https://opengameart.org/content/crow | crows |
| Oh you scared me! | Nocturnal_Vanguard | https://opengameart.org/content/oh-you-scared-me | a gasp |
| Sound Effects Pack (breathing, gasps, a scream, footsteps) | Owlish | https://github.com/EternityForest/Free-SFX | breath, fear, a woman's scream, footsteps |
| Novice Cello (Nov 2021) | bb | https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds | the music |
| Park ambiences | Thimras | https://opengameart.org/content/park-ambiences | streams |
| 40 CC0 water / splash / slime SFX | rubberduck | https://opengameart.org/content/40-cc0-water-splash-slime-sfx | splashes |
| Sea and river wave sounds | RandomMind | https://opengameart.org/content/sea-and-river-wave-sounds | the lake |
| Skippy Fish Water Sound Collection | jcpmcdonald | https://opengameart.org/content/skippy-fish-water-sound-collection | swimming, going under |
| Hurt / Death sound effect for character | Badre-Eddine | https://opengameart.org/content/hurt-death-sound-effect-for-character | a man hurt, screaming |
| 41 snow shoe steps | qubodup | https://opengameart.org/content/41-snow-shoe-steps | snow underfoot, snow falling from trees |
| 42 Snow and Gravel Footsteps | qubodup | https://opengameart.org/content/42-snow-and-gravel-footsteps | snow and ice underfoot |
| Walking on snow sound | IgnasD | https://opengameart.org/content/walking-on-snow-sound | snow underfoot |
| Scorchers Foley Sounds | scorcher24 | https://opengameart.org/content/scorchers-foley-sounds | paper, foil |
| Catching fire | themightyglider | https://opengameart.org/content/catching-fire | a fire that catches |
| Heartbeat (single sound) | qubodup | https://opengameart.org/content/heartbeat-single-sound | your heart |
| Ambient Bird Sounds | isaiah658 | https://opengameart.org/content/ambient-bird-sounds | birds in the morning |
| Rain + Long Thunder | WuxiaScrub | https://opengameart.org/content/rain-long-thunder | thunder |
| 50 RPG sound effects | Kenney (www.kenney.nl) | https://opengameart.org/content/50-rpg-sound-effects | cloth, leather, metal, paper: what hands do |
| Impact Sounds | Kenney (www.kenney.nl) | https://kenney.nl/assets/impact-sounds | knocks, metal, handling |
| Deep Bone Crack/Break SFX | Zane Little Music | https://opengameart.org/content/deep-bone-crackbreak-sfx | the Skinwalker's change |
| Crunch sounds (cucumber) | cogitollc | https://opengameart.org/content/crunch-sounds-cucumber | the Skinwalker's change |
| Evil Screech 1 | Nocturnal_Vanguard | https://opengameart.org/content/evil-screech-1 | the Pale One's shriek |
| Ghostly Humming | Nocturnal_Vanguard | https://opengameart.org/content/ghostly-humming | the Skinwalker's hum |
| Peacock scream | qubodup | https://opengameart.org/content/peacock-scream | the Pale One's shriek |
| Bat Screeches | AntumDeluge | https://opengameart.org/content/bat-screeches | the Pale One, a raccoon |
| Hungry ghoul | Darsycho | https://opengameart.org/content/hungry-ghoul | the Pale One's and the Skinwalker's breath |
| Small Dino Raspy Calls | CaveboyTup | https://opengameart.org/content/small-dino-raspy-calls | the Pale One, a deer's alarm |
| Bones rattle | congusbongus | https://opengameart.org/content/bones-rattle | the Pale One's clicks, the Skinwalker's bones |
| Ghost breath | qubodup | https://opengameart.org/content/ghost-breath | breath of the Pale One and the Skinwalker |
| Swish - bamboo stick weapon swhoshes | qubodup | https://opengameart.org/content/swish-bamboo-stick-weapon-swhoshes | the Pale One's blows |
| 40 wet towel club/pound/hit/attack sounds | qubodup | https://opengameart.org/content/40-wet-towel-clubpoundhitattack-sounds | the Pale One's bare feet |
| Gorilla Sounds | AntumDeluge | https://opengameart.org/content/gorilla-sounds | the Skinwalker |
| Bear Growls | AntumDeluge | https://opengameart.org/content/bear-growls | the Skinwalker |
| Wolf Monster Sound | CaveboyTup | https://opengameart.org/content/wolf-monster-sound | the Skinwalker |
| Undead Moans | AntumDeluge | https://opengameart.org/content/undead-moans | the Skinwalker |
| Zombie moans | Darsycho | https://opengameart.org/content/zombie-moans | the Skinwalker |
| Ghost Monster Voice Moaning & Growling | qubodup | https://opengameart.org/content/ghost-monster-voice-moaning-growling | the Skinwalker |
| Flare ignition | qubodup | https://opengameart.org/content/flare-ignition | flares |
| Simple Fuse Sound | themightyglider | https://opengameart.org/content/simple-fuse-sound | flares |
| hand digging, dirt leaves crunch | splicesound | https://freesound.org/s/260130/ | what the Skinwalker drags |
| Woman Screaming | DanJFilms | https://freesound.org/people/DanJFilms/sounds/845164/ | a scream |
| Woman Screaming.wav | (Freesound 618193) | https://freesound.org/s/618193/ | a scream |
| scream_female_dry | (Freesound 844112) | https://freesound.org/s/844112/ | a scream |
| woman scream.wav | (Freesound 609973) | https://freesound.org/s/609973/ | a scream |
| Fox Cry | Simon Spiers | https://freesound.org/people/Simon%20Spiers/sounds/431302/ | foxes |
| Song Thrush.wav | Artemis_R_Swann | https://freesound.org/people/Artemis_R_Swann/sounds/517477/ | songbirds |
| Song Thrush | richwise | https://freesound.org/people/richwise/sounds/785669/ | songbirds |
| Wren song close | Sacha.Julien | https://freesound.org/people/Sacha.Julien/sounds/734533/ | songbirds |
| nightingale close up | bruno.auzet | https://freesound.org/people/bruno.auzet/sounds/852685/ | songbirds |
| Rain and rapids | Desmond178 | https://freesound.org/people/Desmond178/sounds/843888/ | rapids |
| Hooded Crow: Cawing | Mish7913 | https://freesound.org/people/Mish7913/sounds/741366/ | crows |
| Great Horned Owl Duet at Canaveral Seashore | felix.blume | https://freesound.org/people/felix.blume/sounds/612651/ | owls |
| One wolf howling (Alaska) | betchkal | https://freesound.org/people/betchkal/sounds/500646/ | howls |
| Owl hoot | breviceps | https://freesound.org/s/465697/ | owls |
| Water trickling | kaydinhamby | https://freesound.org/s/381202/ | streams |
| crow.wav (clip 1-75162-A) | nigelcoop | https://freesound.org/people/nigelcoop/sounds/75162/ | the Shrike |
| crow 1 (clip 4-188287-A) | pepv | https://freesound.org/people/pepv/sounds/188287/ | the Shrike |
| crow.wav (clip 4-138344-A) | UncleSigmund | https://freesound.org/people/UncleSigmund/sounds/138344/ | the Shrike |
| brahma-rooster.wav (clip 3-154957-A) | signorvaso | https://freesound.org/people/signorvaso/sounds/154957/ | the Shrike's screech |
| Rain on Plastic Roof.WAV (clip 2-82367-A) | gynation | https://freesound.org/people/gynation/sounds/82367/ | rain on a roof |
| Rain on car roof.wav (clip 2-73260-A) | jakobhandersen | https://freesound.org/people/jakobhandersen/sounds/73260/ | rain on a roof |
| Helicopter landing (clip 2-188822-D) | peridactyloptrix | https://freesound.org/people/peridactyloptrix/sounds/188822/ | the helicopter |
| Helicopter Fly By (clip 4-175000-B) | altfuture | https://freesound.org/people/altfuture/sounds/175000/ | the helicopter far off |
| Helicopter Fly By (clip 4-175000-C) | altfuture | https://freesound.org/people/altfuture/sounds/175000/ | the helicopter |
| CricketFX.wav (clip 3-162786-A) | Mark_Ian | https://freesound.org/people/Mark_Ian/sounds/162786/ | a cricket |
| crickets.wav (clip 5-210540-A) | Sclolex | https://freesound.org/people/Sclolex/sounds/210540/ | a cricket |
| Water drop (clip 3-156907-A) | Elfman-Rox | https://freesound.org/people/Elfman-Rox/sounds/156907/ | drops |
| Water Drop (clip 4-188293-A) | willstepp | https://freesound.org/people/willstepp/sounds/188293/ | drops |
| Large wings flap (from "fast simple chop 5", dave.des) | AntumDeluge | https://opengameart.org/content/large-wings-flap | the Shrike's wings |
| Voice Clip Packs for Visual Novels and RPGs (Mature Female) | cicifyre | https://opengameart.org/content/voice-clip-packs-for-visual-novels-and-rpgs | what the Skinwalker calls |
