# The sound of the game

What the owner asked for (messages 51, 66, 72, 140, 326, 337): sounds that are richer and more real but the same in tone, nothing raspy
"like it's generated"; people who really scream, also when they do not want to; more going on in the woods; an eerie music that never
takes over; a slider for each kind of sound; silent when you leave the app. This page says how it works now and what was measured.

## How it works

Every sound exists twice. The **lab** (`60-audio.js`, `61` voices, `62` things, `63`, `63b`, `63c` nature, animals, gear) makes all of
them in two workers when the page opens; they play from the first touch. The **recordings** (`assets/audio/*.mp3`, all CC0, who made them:
`assets/CREDITS.md`) are fetched one group after the other once sound is on, voices first, and take the place of the lab's sound of the
same name (`64b-audio-rec.js`). What never arrives, or somebody who saves data, keeps the lab's. What only a winter night needs is made and
fetched when the first one starts.

| File | What it does |
|---|---|
| `64-audio-engine.js` | the mixer (music, game sounds, voices of people and monsters, woods, far bed), rooms with a real echo, what stands between you and a sound, emitters (sounds that last and move), how many sounds at once |
| `64a-audio-recdata.js` | made by `bake.py`: where each clip lies in its file, how loud, whose voice |
| `65-audio-env.js` | what is around you: how dense the trees are, cliffs, a roof, what is underfoot (snow and ice too) |
| `66-audio-amb.js` | the night: wind that moves through the trees, leaves, rain, insects, owls and foxes, thunder, fires, torches, flares |
| `67-audio-body.js` | your own breath (it follows how tired, hurt and afraid you are), heart, ringing ears, the shiver in the cold |
| `68-audio-music.js` | the music: single pieces of a cello, strung together by chance, closer together with danger |
| `69-audio-tick.js` | `sfx(name, place, volume, options)`, which sound that is here (`auHand`: a "click" is a shell, a stand's leg, a flint or a trigger by what the hand does), steps, shots, once a frame `audioTick` |
| `69b-audio-bell.js` | the soft bells of tasks, news and achievements |
| `38c-water-audio.js` | rivers, rapids, the lake, splashes, swimming |
| `80c-sound-mix.js` | the sliders |

Rules that hold everywhere:

- **How loud a sound is and how far it carries is part of the game.** A better sound is made as loud (its loudest 60 ms, weighed like an
  ear) as the one it replaces: `scripts/audio/levels.json` holds the old ones, `bake.py` levels the recordings by it, `AU_LV` in `64` the lab.
  `SND` in `69` holds the distances. What the creature and the computer players hear is worked out in the simulation and never asks the sound.
- One person is one throat: a scream cuts a pant short, nobody pants ten times at once. One person keeps one voice.
- Nothing goes round the mixer. `AU.ctx`, `AU.m`, `AU.x`, `AU.vg`, `auVols()`, `auDuck()` are what others use.
- Between rounds, in the menus, no loop and no music plays.
- A phone (`auLow()`): at most 24 sounds at once besides the wind, rain and music, 4 of them in full 3D, long and dull recordings kept at 16 kHz.
  A loop that is silent for three seconds (no rain, no gust, no fire) ends and gives its place back.
- The music tells nothing you could not notice yourself: the first-sight sting only when it stands in front of you within 20 m, nothing between.

## Making the recordings

`sh scripts/audio/fetch.sh <empty folder>`, then `python3 -I scripts/audio/bake.py <that folder>`: it cuts, layers, cleans, levels, writes the
mp3 files and `64a-audio-recdata.js`. With names of its parts behind it (`voices`, `steps`, `pale` ...), only those are made, and the table is
written only with `--write` (the other groups stay as they are). What everybody fetches must stay under 6 MB (it is 5.9).

## Measuring it (nobody could listen while this was made)

- `node scripts/test-sounds.mjs`: every sound, made and recorded, comes out of the game, close by and 20 m away.
- `node scripts/test-audio.mjs [--with <folder of another build>] [scenes]`: whole scenes through the game's own mixer: loudness, clipping, hiss.
- `node scripts/soak-browser.mjs`: whole nights with the sound on; it prints how much sounds, lasts and is held.
- `node scripts/test-audio-live.mjs`: in a running browser: sliders, memory, number of sounds, cost of a frame, leaving the app.
- `node scripts/test-sound-sliders.mjs`, `node scripts/test-sound-cache.mjs`: the sliders; what the service worker keeps.

## The monsters' own voices, and the last generated sounds (owner message 378: "the new sounds sound rough")

What the Pale One (69p) and the Skinwalker (69q) made was only the lab's: throats with a hard edge in every pulse, pitch and strength that
jumped from one pulse to the next, white noise as breath and grit up to 16 kHz, and takes that hardly differed. In numbers: up to 19 % of the
energy above 8 kHz (the recorded voices: under 0.1 %), as flat as noise (0.2 to 0.38; recorded: under 0.05), a wave that jumped its whole height from
one sample to the next. Now:

- `pale()`, `skin()` in `bake.py`: recordings. A peacock, a screech somebody made and a ghoul's rattle for the shriek; a bat's chatter slowed to a throat's ticks; a finger's
  snap and small bones for the clicks (with a few late, dull copies off the trunks near by); bears, a gorilla and moans played far too slowly through an
  empty trunk for the Skinwalker; bones, cucumber and creaking wood for its change, a throat in it that runs backwards into the last break (2.3 s, as
  `SKW.t` ends); somebody's humming cut into the old tunes; a person's hello, backwards, for its call. Names, lengths and loudness are as they were.
- A foot is heard when it lands: the Skinwalker's steps strike within 15 ms of their start (`foot()`; cut like the Beast's, some struck only after 0.2 s). Its two deep
  growls have more above 350 Hz than the bears gave, or a phone's speaker would play nothing of them; there they are now as loud as the Beast's.
- `pale`, `skin` and `more` share one row of dice: make them in one go (`bake.py <folder> pale skin more --write`), or takes change that nobody touched.
- The groups `pale` (302 KB) and `skin` (369 KB) are fetched with the first night that has one (`auRecMon` in 64b, once a second), before what is still waiting;
  they are kept at 16 and 12 kHz, there is nothing above that in them. `more` (307 KB, everybody): `more()`, what else was still generated and hissed.
- Until they are there the lab's play: `vox` has `soft` (folds that close rounded, roughness that wanders), all at 16 kHz with a filter behind it, half the memory of
  before and no more time to make.
- Still only the lab's: a cricket close by, a drop, the abyss, the Gatling gun's motor, the glass notes, mm-hm, uh-uh and murmuring, the bells and the phone's
  beeps. They have nothing above 8 kHz and no hard edges (measured). The walkie-talkie is made to crackle (96d).

Before → after: how many takes, length, loudest 60 ms, share above 4 and 8 kHz, how noise-like it is between 0.5 and 9 kHz (0 a voice, 1 white noise), how much the takes differ. Of recorded steps and voices for comparison: scream_f 4.1, 0.1, 0.01, 0.33;
roar 0.05, 0.01, 0.00, 0.11; step_leaves 29, 6, 0.43, 0.10. Numbers and pictures only: nobody has listened to them.

| Sound | What | Takes | Length s | Loudest dB | Above 4 kHz % | Above 8 kHz % | Like noise | Takes differ |
|---|---|---|---|---|---|---|---|---|
| pshriek | shriek | 3 → 3 | 3.3 → 3.2 | -6 → -6 | 8.8 → 7.5 | 3.32 → 0.01 | 0.11 → 0.01 | 0.01 → 0.06 |
| pchit | in place of a growl | 3 → 3 | 1.9 → 1.8 | -15 → -15 | 37.2 → 5.2 | 19.32 → 0.00 | 0.29 → 0.01 | 0.01 → 0.12 |
| pwheeze | breath | 3 → 3 | 2.9 → 2.6 | -13 → -13 | 13.5 → 3.3 | 0.46 → 0.01 | 0.14 → 0.00 | 0.02 → 0.22 |
| pyelp | hurt | 3 → 3 | 1.2 → 1.2 | -6 → -7 | 15.3 → 7.6 | 6.41 → 0.07 | 0.18 → 0.04 | 0.01 → 0.03 |
| ptongue | its clicks | 3 → 4 | 0.4 → 0.6 | -20 → -20 | 27.4 → 11.1 | 15.75 → 0.04 | 0.27 → 0.06 | 0.89 → 0.07 |
| pclack | the click at will | 3 → 5 | 0.4 → 0.5 | -12 → -13 | 5.0 → 2.7 | 2.92 → 0.02 | 0.09 → 0.02 | 0.26 → 0.02 |
| pslash | a blow | 3 → 4 | 0.6 → 0.6 | -9 → -9 | 32.1 → 2.8 | 12.30 → 0.03 | 0.38 → 0.07 | 0.01 → 0.06 |
| pstep | feet | 5 → 5 | 0.1 → 0.2 | -14 → -14 | 6.2 → 10.9 | 1.73 → 0.14 | 0.37 → 0.15 | 0.12 → 0.07 |
| pcreep | creeping | 4 → 4 | 0.2 → 0.3 | -18 → -18 | 11.7 → 15.0 | 2.91 → 0.06 | 0.38 → 0.11 | 0.92 → 0.07 |
| skroar | roar | 3 → 3 | 4.2 → 4.2 | -8 → -8 | 5.3 → 0.1 | 2.39 → 0.00 | 0.21 → 0.00 | 0.00 → 0.03 |
| skgrowl | growl | 3 → 3 | 2.0 → 1.8 | -10 → -10 | 13.3 → 0.0 | 6.25 → 0.00 | 0.32 → 0.00 | 0.00 → 0.04 |
| skrattle | breath | 3 → 3 | 3.6 → 3.3 | -12 → -12 | 28.0 → 0.2 | 13.06 → 0.00 | 0.28 → 0.00 | 0.00 → 0.10 |
| skhurt | hurt | 3 → 3 | 1.5 → 1.5 | -8 → -9 | 15.7 → 0.1 | 7.34 → 0.00 | 0.34 → 0.00 | 0.00 → 0.05 |
| skturn | the change | 3 → 3 | 2.7 → 3.0 | -10 → -10 | 7.2 → 0.9 | 3.85 → 0.00 | 0.20 → 0.01 | 0.03 → 0.04 |
| skpain | struck as a person | 3 → 3 | 0.9 → 0.9 | -11 → -11 | 29.1 → 0.1 | 13.84 → 0.00 | 0.37 → 0.00 | 0.01 → 0.07 |
| skhum | hum and call | 5 → 5 | 1.9 → 1.9 | -12 → -14 | 5.2 → 0.0 | 2.41 → 0.00 | 0.23 → 0.00 | 0.18 → 0.10 |
| skstep | steps | 5 → 5 | 0.8 → 0.9 | -18 → -18 | 1.5 → 2.0 | 0.36 → 0.10 | 0.26 → 0.22 | 0.02 → 0.09 |
| skdrag | creeping | 4 → 4 | 0.7 → 0.7 | -14 → -15 | 11.0 → 5.8 | 2.28 → 0.07 | 0.28 → 0.09 | 0.04 → 0.12 |
| L_roof | rain on a roof | 1 → 1 | 7.0 → 7.0 | -14 → -12 | 9.8 → 3.2 | 0.14 → 0.28 | 0.19 → 0.07 | 0.00 → 0.00 |
| L_flare | a flare | 1 → 1 | 4.4 → 6.0 | -11 → -11 | 16.8 → 1.0 | 0.07 → 0.00 | 0.17 → 0.04 | 0.00 → 0.00 |
| fburn | a flare, close | 3 → 3 | 1.6 → 1.6 | -10 → -11 | 16.4 → 0.9 | 0.07 → 0.00 | 0.17 → 0.03 | 0.00 → 0.02 |
| fhiss | a flare flies | 2 → 2 | 2.9 → 3.0 | -9 → -8 | 14.4 → 1.1 | 0.05 → 0.00 | 0.14 → 0.04 | 0.00 → 0.00 |
| burstb | a covey of birds | 3 → 3 | 2.5 → 2.7 | -12 → -13 | 2.6 → 5.5 | 0.51 → 0.69 | 0.12 → 0.06 | 0.02 → 0.01 |
| papflap | paper in the wind | 4 → 4 | 0.4 → 0.6 | -15 → -15 | 2.6 → 7.0 | 0.03 → 0.01 | 0.07 → 0.07 | 0.70 → 0.18 |
| frogb | bullfrog | 2 → 3 | 0.6 → 0.9 | -17 → -17 | 0.0 → 0.0 | 0.00 → 0.00 | 0.00 → 0.00 | 0.00 → 0.01 |
| chitter | raccoon | 2 → 3 | 0.8 → 1.0 | -11 → -13 | 4.8 → 2.6 | 0.31 → 0.01 | 0.09 → 0.01 | 0.14 → 0.21 |
| blow | a deer's alarm | 4 → 4 | 0.7 → 0.7 | -8 → -8 | 10.8 → 3.9 | 0.25 → 0.01 | 0.18 → 0.03 | 0.66 → 0.55 |

## No more computer-made sounds where a recording exists (owner message 425)

Rain on roofs (`L_roof`), the helicopter (`L_heli`, `L_helif`), crickets, drops and every sound of the Shrike are recordings now: groups `field`,
`shrike` and `calls` in bake.py. Still made by the computer: the hum of a chasm, the three music beds, one small whoosh and the rooms' echoes.
The recordings load two or three at a time, the ones a night needs first, and each monster's own voices only when that monster is in the night
(`AU_MONREC`). Until one is there the lab's sound plays.

## Before and after, whole scenes

The same night, the same spot, the same dice, through the game's own mixer (`test-audio.mjs --with` the live game of 30 December). "Bent" is how
much of the time the wave touches the ceiling: before, loud moments went over it and broke, which is where much of the rasp came from.

| Scene | Loudness before → after (LUFS) | Peak | Bent % | Above 4 kHz % | Above 8 kHz % |
|---|---|---|---|---|---|
| still night | -25.7 → -26.7 | 0.23 → 0.37 | 0 → 0 | 2.1 → 0.4 | 0.40 → 0.03 |
| wind | -17.6 → -18.7 | 0.54 → 0.81 | 0 → 0 | 2.2 → 0.4 | 0.42 → 0.03 |
| rain | -19.2 → -19.4 | 0.51 → 0.56 | 0 → 0 | 11.5 → 6.9 | 2.4 → 0.31 |
| walking | -24.9 → -25.7 | 0.29 → 0.34 | 0 → 0 | 3.9 → 0.8 | 0.75 → 0.03 |
| running | -23.4 → -23.8 | 0.37 → 0.37 | 0 → 0 | 8.0 → 2.5 | 1.4 → 0.02 |
| the river | -19.9 → -21.9 | 0.59 → 0.53 | 0 → 0 | 0.9 → 0.6 | 0.16 → 0.04 |
| it stands 12 m off, then comes closer (music and breath alone) | -22.4 → -22.9 | 0.51 → 0.39 | 0 → 0 | 0.19 → 0.11 | 0.05 → 0.00 |
| a storm, a strike 500 m off | -11.0 → -14.5 | 1.93 → 0.85 | 1.8 → 0 | 1.1 → 1.8 | 0.21 → 0.08 |
| a chase and a roar | -10.6 → -15.4 | 2.06 → 0.90 | 1.3 → 0.01 | 3.3 → 0.3 | 0.59 → 0.01 |
| an attack | -7.8 → -10.2 | 2.30 → 0.89 | 1.8 → 0.02 | 2.2 → 1.9 | 0.18 → 0.04 |
| guns | -14.0 → -15.4 | 2.08 → 0.91 | 1.2 → 0.05 | 3.1 → 0.9 | 0.58 → 0.03 |
| everything at once | 0.9 → -7.9 | 3.44 → 0.91 | 33 → 0.6 | 1.3 → 0.2 | 0.23 → 0.01 |

What went over full scale before was cut off by the speaker, so the loud scenes were never as loud as their number says.
On a phone all of it takes 79 MB while it plays, at most 24 sounds at once besides the wind, rain and music, and 0.1 ms of each frame (measured in software rendering).

## Before and after, sound by sound

Made with the live game's sounds of 30 December against the recordings that replace them. Loudest: the loudest 60 ms in dB, weighed like an ear.
The numbers above 4 and 8 kHz say how much of the energy lies there: the rasp and the hiss. One number only: the sound is new.
106 of them have a twin from before: above 8 kHz went from 4.4 % to 0.7 % on average, above 4 kHz from 13 % to 9 %, and there are 4.2 different takes
instead of 3.2. The loudness of the middle one moved by 0.4 dB. (Wind is lower by itself because the scene as a whole was matched.)

| Sound | Takes | Loudest dB | Length s | Above 4 kHz % | Above 8 kHz % |
|---|---|---|---|---|---|
| scream_m | 3 → 18 | -6 → -6 | 1.9 → 1.6 | 4.3 → 0.5 | 0.3 → 0.2 |
| shout_m | 3 → 9 | -9 → -9 | 0.6 → 0.8 | 2.2 → 1.2 | 0.1 → 0.3 |
| hurt_m | 3 → 20 | -10 → -11 | 0.5 → 0.7 | 3.3 → 1.6 | 0.1 → 0.3 |
| grunt_m | 3 → 16 | -15 → -16 | 0.4 → 0.4 | 12 → 2.0 | 5.3 → 0.6 |
| br_out_h_m | 5 | -13 | 0.4 | 2.8 | 0.0 |
| br_in_h_m | 4 | -13 | 0.6 | 1.3 | 0.1 |
| br_out_c_m | 3 | -13 | 0.3 | 0.3 | 0.0 |
| br_in_c_m | 3 | -13 | 0.5 | 0.6 | 0.0 |
| pant_m | 3 → 3 | -13 → -13 | 2.4 → 1.8 | 0.6 → 2.6 | 0.0 → 0.1 |
| sob_m | 3 → 3 | -11 → -11 | 2.2 → 3.2 | 3.5 → 0.2 | 0.1 → 0.0 |
| gasp_m | 3 → 3 | -12 → -12 | 0.6 → 0.5 | 5.1 → 2.5 | 0.1 → 0.3 |
| br_in_f_m | 3 | -13 | 0.6 | 0.3 | 0.0 |
| br_out_f_m | 3 | -13 | 0.5 | 0.1 | 0.0 |
| br_hurt_m | 2 | -14 | 0.7 | 0.2 | 0.0 |
| mimic_m | 3 → 3 | -9 → -9 | 1.7 → 1.3 | 1.7 → 0.1 | 0.0 → 0.0 |
| scream_f | 3 → 12 | -4 → -4 | 1.8 → 1.4 | 5.7 → 4.1 | 0.3 → 0.1 |
| hurt_f | 3 → 18 | -7 → -7 | 0.5 → 0.5 | 1.7 → 3.6 | 0.1 → 0.8 |
| grunt_f | 3 → 13 | -11 → -12 | 0.4 → 0.3 | 9.1 → 4.4 | 4.1 → 0.8 |
| shout_f | 3 → 11 | -5 → -7 | 0.6 → 0.7 | 1.6 → 2.1 | 0.1 → 1.1 |
| br_out_h_f | 5 | -13 | 0.3 | 4.5 | 0.1 |
| br_in_h_f | 4 | -13 | 0.4 | 6.5 | 0.2 |
| br_out_c_f | 3 | -13 | 0.3 | 0.8 | 0.0 |
| br_in_c_f | 3 | -13 | 0.5 | 2.2 | 0.0 |
| pant_f | 3 → 3 | -11 → -12 | 2.4 → 1.8 | 0.7 → 4.0 | 0.0 → 0.4 |
| sob_f | 3 → 3 | -10 → -11 | 2.2 → 2.6 | 2.4 → 0.7 | 0.1 → 0.1 |
| gasp_f | 3 → 3 | -11 → -11 | 0.6 → 0.4 | 4.6 → 5.2 | 0.1 → 1.5 |
| br_in_f_f | 3 | -13 | 0.5 | 0.8 | 0.0 |
| br_out_f_f | 3 | -13 | 0.4 | 0.9 | 0.0 |
| br_hurt_f | 2 | -14 | 0.5 | 0.2 | 0.0 |
| mimic_f | 3 → 4 | -9 → -9 | 1.7 → 1.1 | 1.7 → 0.2 | 0.0 → 0.0 |
| roar | 3 → 3 | -8 → -8 | 3.5 → 3.3 | 14 → 0.1 | 6.1 → 0.0 |
| growl | 3 → 3 | -12 → -12 | 2.6 → 2.6 | 0.1 → 0.2 | 0.0 → 0.0 |
| snarl | 3 → 3 | -9 → -10 | 0.8 → 1.6 | 1.4 → 0.5 | 0.0 → 0.0 |
| lunge | 3 → 3 | -9 → -9 | 0.8 → 0.8 | 1.4 → 0.7 | 0.0 → 0.0 |
| mhurt | 3 → 3 | -8 → -8 | 1.5 → 1.7 | 1.5 → 1.2 | 0.0 → 0.0 |
| mbreath | 4 → 4 | -14 → -14 | 3.2 → 2.3 | 0.0 → 0.1 | 0.0 → 0.0 |
| sniff | 2 → 2 | -11 → -11 | 1.3 → 1.3 | 4.1 → 8.3 | 0.1 → 1.6 |
| clicks | 3 → 3 | -16 → -15 | 1.7 → 1.5 | 6.9 → 2.9 | 3.8 → 0.0 |
| step_leaves | 7 → 8 | -12 → -12 | 0.5 → 0.4 | 25 → 32 | 6.4 → 6.7 |
| step_needles | 7 → 6 | -12 → -13 | 0.5 → 0.4 | 25 → 5.0 | 6.4 → 0.0 |
| step_dirt | 7 → 6 | -12 → -13 | 0.5 → 0.4 | 25 → 0.1 | 6.4 → 0.0 |
| step_gravel | 7 → 6 | -12 → -13 | 0.5 → 0.4 | 25 → 26 | 6.4 → 1.1 |
| step_grass | 7 → 7 | -12 → -13 | 0.5 → 0.4 | 25 → 39 | 6.4 → 1.2 |
| step_mud | 7 → 6 | -12 → -13 | 0.5 → 0.4 | 25 → 11 | 6.4 → 0.3 |
| step_rock | 3 → 6 | -15 → -16 | 0.5 → 0.4 | 16 → 1.9 | 7.7 → 0.1 |
| step_wood | 3 → 6 | -11 → -11 | 0.5 → 0.3 | 0.2 → 0.9 | 0.1 → 0.1 |
| step_plank | 4 → 5 | -12 → -12 | 0.6 → 0.5 | 0.1 → 0.3 | 0.1 → 0.0 |
| swish | 4 → 4 | -15 → -16 | 0.5 → 0.3 | 2.1 → 55 | 0.5 → 3.2 |
| scuff | 4 → 4 | -15 → -15 | 0.5 → 0.3 | 2.1 → 43 | 0.5 → 0.7 |
| mstep_r | 4 → 5 | -14 → -14 | 0.8 → 0.8 | 11 → 2.3 | 2.9 → 0.1 |
| mstep_w | 3 → 4 | -21 → -21 | 0.8 → 0.8 | 1.3 → 0.5 | 0.3 → 0.0 |
| snap | 4 → 4 | -13 → -14 | 0.6 → 0.5 | 11 → 19 | 5.2 → 2.4 |
| snap_big | 4 → 3 | -13 → -14 | 0.6 → 1.2 | 11 → 21 | 5.2 → 3.6 |
| crackb | 4 → 3 | -12 → -12 | 0.8 → 0.7 | 6.9 → 21 | 1.7 → 3.8 |
| spfall | 2 → 2 | -10 → -11 | 2.6 → 2.6 | 3.6 → 6.0 | 1.0 → 2.1 |
| branchfall | 2 → 2 | -13 → -13 | 1.8 → 1.7 | 12 → 13 | 3.3 → 0.7 |
| crunch | 3 → 4 | -10 → -10 | 1.2 → 0.7 | 8.5 → 9.7 | 4.7 → 0.3 |
| rip | 3 → 4 | -9 → -9 | 1.1 → 0.9 | 7.3 → 13 | 3.6 → 4.8 |
| stab | 3 → 3 | -11 → -10 | 0.6 → 0.5 | 0.1 → 6.5 | 0.1 → 1.2 |
| thud | 4 → 4 | -15 → -16 | 0.4 → 0.5 | 0.5 → 2.1 | 0.3 → 0.0 |
| club | 3 → 3 | -11 → -10 | 0.6 → 0.4 | 0.1 → 9.3 | 0.1 → 1.9 |
| chop | 3 → 3 | -11 → -10 | 0.6 → 0.4 | 0.1 → 11 | 0.1 → 2.1 |
| fall | 3 → 3 | -9 → -9 | 0.9 → 0.7 | 20 → 10 | 5.2 → 2.5 |
| land | 3 → 3 | -15 → -17 | 1.3 → 1.1 | 3.7 → 2.6 | 0.9 → 0.2 |
| leap | 3 → 3 | -10 → -11 | 0.8 → 0.7 | 9.5 → 31 | 3.2 → 0.5 |
| treecreak | 3 → 3 | -11 → -12 | 3.4 → 2.1 | 0.1 → 2.9 | 0.0 → 0.1 |
| creak | 3 → 3 | -13 → -14 | 1.6 → 0.8 | 0.8 → 7.0 | 0.5 → 0.2 |
| shot_rev | 4 → 2 | -9 → -10 | 3.2 → 2.0 | 4.4 → 2.1 | 1.3 → 0.1 |
| shot_sg | 4 → 2 | -9 → -10 | 3.2 → 2.4 | 4.4 → 2.7 | 1.3 → 0.1 |
| shot_far | 2 | -17 | 3.0 | 0.0 | 0.0 |
| caw | 4 → 3 | -10 → -10 | 1.4 → 0.5 | 18 → 1.4 | 0.2 → 0.1 |
| frog | 3 → 3 | -14 → -15 | 0.6 → 0.8 | 0.0 → 2.0 | 0.0 → 0.0 |
| cloth | 3 → 6 | -11 → -11 | 0.8 → 0.7 | 40 → 7.3 | 7.6 → 1.1 |
| pick | 3 → 4 | -19 → -19 | 0.3 → 0.3 | 13 → 5.7 | 2.7 → 0.7 |
| pickg | 3 → 3 | -19 → -18 | 0.3 → 0.3 | 13 → 1.4 | 2.7 → 0.1 |
| click | 1 → 3 | -22 → -21 | 0.1 → 0.2 | 46 → 6.5 | 20 → 0.2 |
| dry | 1 → 2 | -22 → -22 | 0.1 → 0.2 | 46 → 3.9 | 20 → 0.1 |
| shellin | 1 → 3 | -22 → -21 | 0.1 → 0.4 | 46 → 6.9 | 20 → 0.0 |
| leg | 1 → 3 | -22 → -22 | 0.1 → 0.2 | 46 → 3.4 | 20 → 0.0 |
| clang | 1 → 4 | -10 → -11 | 1.0 → 0.9 | 1.3 → 1.0 | 0.1 → 0.0 |
| knock | 3 → 4 | -13 → -14 | 0.5 → 0.2 | 0.9 → 0.2 | 0.6 → 0.0 |
| paper | 3 → 3 | -12 → -12 | 0.7 → 0.7 | 71 → 77 | 15 → 3.8 |
| foil | 3 → 3 | -11 → -11 | 0.8 → 0.6 | 40 → 74 | 7.6 → 3.7 |
| flint | 1 → 3 | -22 → -21 | 0.1 → 0.2 | 46 → 42 | 20 → 2.0 |
| gogdn | 1 → 2 | -20 → -21 | 0.2 → 0.2 | 20 → 9.3 | 14 → 0.2 |
| gogup | 1 → 2 | -22 → -23 | 0.2 → 0.2 | 22 → 56 | 12 → 0.6 |
| tap | 1 → 3 | -22 → -21 | 0.1 → 0.1 | 46 → 0.0 | 20 → 0.0 |
| ignite | 2 → 2 | -13 → -13 | 1.3 → 1.3 | 0.3 → 0.3 | 0.1 → 0.0 |
| latch | 3 → 3 | -10 → -11 | 1.5 → 0.7 | 3.2 → 7.4 | 1.6 → 1.8 |
| heart_lub | 2 | -20 | 0.2 | 0.0 | 0.0 |
| heart_dub | 2 | -21 | 0.2 | 0.0 | 0.0 |
| shiv | 3 → 3 | -13 → -14 | 0.8 → 0.9 | 62 → 0.6 | 32 → 0.0 |
| mg | 5 → 5 | -11 → -12 | 0.5 → 0.5 | 1.6 → 4.1 | 0.2 → 0.1 |
| mgend | 2 → 2 | -14 → -15 | 2.8 → 2.0 | 33 → 0.5 | 15 → 0.0 |
| fthump | 2 → 2 | -10 → -11 | 2.0 → 2.2 | 0.5 → 0.0 | 0.3 → 0.0 |
| fpop | 1 → 2 | -12 → -12 | 1.1 → 1.2 | 1.2 → 2.4 | 0.3 → 0.2 |
| bird | 3 → 3 | -10 → -10 | 1.0 → 0.8 | 74 → 55 | 1.0 → 0.4 |
| creakb | 4 → 3 | -13 → -14 | 0.6 → 0.3 | 0.9 → 2.5 | 0.6 → 0.3 |
| groanw | 3 → 2 | -9 → -9 | 1.8 → 2.0 | 0.1 → 0.0 | 0.0 → 0.0 |
| icec | 3 → 3 | -13 → -14 | 0.5 → 0.4 | 11 → 0.1 | 1.8 → 0.0 |
| rock_hit | 4 → 3 | -15 → -16 | 0.4 → 0.5 | 0.5 → 0.4 | 0.3 → 0.0 |
| step_metal | 3 → 4 | -11 → -11 | 0.5 → 0.1 | 0.2 → 2.1 | 0.1 → 0.0 |
| hoof | 5 → 3 | -16 → -17 | 0.3 → 0.2 | 1.2 → 0.1 | 0.4 → 0.0 |
| whoosh | 3 → 3 | -9 → -9 | 0.3 → 0.3 | 17 → 4.4 | 7.0 → 0.5 |
| plop | 3 → 2 | -11 → -11 | 0.6 → 0.2 | 0.0 → 1.0 | 0.0 → 0.1 |
| snuff | 2 → 2 | -8 → -8 | 1.1 → 0.8 | 90 → 35 | 60 → 3.2 |
| step_snow | 6 → 7 | -10 → -11 | 0.6 → 0.6 | 16 → 5.9 | 2.7 → 0.1 |
| step_ice | 3 → 5 | -16 → -17 | 0.5 → 0.6 | 4.4 → 1.5 | 2.6 → 0.0 |
| snslump | 3 → 3 | -11 → -11 | 1.1 → 1.2 | 23 → 0.2 | 4.4 → 0.0 |
| wa_flow | 2 | -18 | 9.0 | 2.2 | 0.1 |
| wa_rapids | 2 | -23 | 9.0 | 1.5 | 0.3 |
| wa_lap | 1 | -17 | 9.5 | 0.1 | 0.0 |
| wa_splash | 5 | -12 | 0.9 | 23 | 1.9 |
| wa_plunge | 2 | -16 | 1.1 | 1.6 | 0.1 |
| wa_wade | 4 | -13 | 0.7 | 13 | 0.2 |
| wa_swim | 4 | -13 | 0.9 | 5.0 | 0.1 |
| wa_bubbles | 3 | -16 | 1.1 | 0.0 | 0.0 |
| step_splash | 7 → 5 | -12 → -13 | 0.5 → 0.3 | 25 → 17 | 6.4 → 1.3 |
| step_wade | 7 → 4 | -12 → -13 | 0.5 → 0.5 | 25 → 14 | 6.4 → 0.2 |
| owl | 2 → 4 | -6 → -6 | 2.4 → 3.2 | 0.0 → 0.0 | 0.0 → 0.0 |
| fox | 2 → 4 | -8 → -9 | 1.1 → 0.4 | 4.9 → 0.5 | 0.2 → 0.0 |
| coyote | 2 → 3 | -9 → -9 | 6.4 → 6.4 | 0.1 → 0.0 | 0.0 → 0.0 |
| song | 6 → 6 | -5 → -6 | 1.5 → 2.2 | 22 → 38 | 0.3 → 4.1 |
| L_wind | 2 → 2 | -12 → -18 | 14.0 → 14.0 | 0.0 → 0.0 | 0.0 → 0.0 |
| L_canopy | 2 → 2 | -14 → -14 | 10.5 → 12.0 | 61 → 3.7 | 15 → 0.4 |
| L_rain | 2 → 2 | -16 → -16 | 8.0 → 10.0 | 38 → 31 | 11 → 1.1 |
| L_crickets | 2 | -9 | 9.5 | 1.3 | 0.0 |
| L_katydid | 1 | -23 | 7.0 | 89 | 0.1 |
| L_camp | 1 → 1 | -13 → -12 | 8.0 → 10.0 | 2.0 → 1.5 | 0.6 → 0.3 |
| L_torch | 1 → 1 | -13 → -12 | 8.0 → 9.0 | 2.0 → 7.6 | 0.6 → 1.8 |
| thunder | 3 → 2 | -11 → -12 | 8.0 → 6.4 | 0.0 → 0.0 | 0.0 → 0.0 |
| thundc | 2 → 2 | -5 → -6 | 3.6 → 3.1 | 3.9 → 0.2 | 1.1 → 0.0 |
| gust | 2 | -12 | 5.0 | 0.3 | 0.0 |
| mu_bed | 6 | -14 | 12.5 | 0.0 | 0.0 |
| mu_deep | 2 | -19 | 13.0 | 0.0 | 0.0 |
| mu_air | 4 | -18 | 10.5 | 0.1 | 0.0 |
| mu_note | 6 | -14 | 3.8 | 0.0 | 0.0 |
| mu_near | 1 | -14 | 9.5 | 0.0 | 0.0 |
| sting | 2 → 2 | -13 → -13 | 2.6 → 7.3 | 0.1 → 0.0 | 0.0 → 0.0 |
| sting_big | 1 | -12 | 13.1 | 0.0 | 0.0 |
