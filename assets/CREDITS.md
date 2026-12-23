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

The game uses no textures from these sources: skin, eyes, hair and clothing are drawn procedurally
in the character shader from the baked region fields. Everything else that is drawn (monster, kit,
world) is generated in code.

## assets/audio/*.mp3

Real recordings, cut, layered, levelled and packed by `scripts/audio/bake.py` (fetched by `scripts/audio/fetch.sh`). All of
them are in the public domain (CC0 1.0). The OpenGameArt ones were taken from the CC0 mirrors at
https://github.com/zuujis-cc0 (`opengameart-sound-effect` and `-4`, `-8` to `-12`), whose lists name each author and page;
the rest from https://github.com/EternityForest/Free-SFX and
https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds (both CC0).

| Recording | By | Page | Used for |
|---|---|---|---|
| Female Scream 1 | Nocturnal_Vanguard | https://opengameart.org/content/female-scream-1 | a woman hurt, screaming |
| Female Exasperated Yell | Nocturnal_Vanguard | https://opengameart.org/content/female-exasperated-yell | a woman hurt, screaming |
| Female Hurt Grunts & Groans | Nocturnal_Vanguard | https://opengameart.org/content/female-hurt-grunts-groans | a woman hurt, screaming |
| Please help somebody! | Nocturnal_Vanguard | https://opengameart.org/content/please-help-somebody | a woman calling |
| Female Distressed No no no | Nocturnal_Vanguard | https://opengameart.org/content/female-distressed-no-no-no | a woman hurt, screaming |
| h-Hello? | Nocturnal_Vanguard | https://opengameart.org/content/h-hello | the voice it borrows |
| Did you hear that? | Nocturnal_Vanguard | https://opengameart.org/content/did-you-hear-that | the voice it borrows |
| Fleshy Bone Break/Snap SFX | Zane Little Music | https://opengameart.org/content/fleshy-bone-breaksnap-sfx | bones, tearing |
| Ripping Into Meat | Eldritch Grim | https://opengameart.org/content/ripping-into-meat | tearing |
| Storm Arwen 2022 | Tsorthan Grove | https://opengameart.org/content/storm-arwen-2022 | wind, leaves, gusts |
| Voice Clip Pack - Male Adventurer RPG | wolfwoot | https://opengameart.org/content/voice-clip-pack-male-adventurer-rpg | a man hurt, screaming |
| Female high-pitched scream SFX | WuxiaScrub | https://opengameart.org/content/female-high-pitched-scream-sfx | a scream |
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
| Male Grunt/Yelling sounds | HaelDB | https://opengameart.org/content/male-gruntyelling-sounds | a man hurt, screaming, calling |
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
