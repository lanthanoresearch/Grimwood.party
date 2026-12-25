# Voices loud enough, and a slider for every kind of sound (owner messages 268 and 326)

"make sure that voices are louder ... sliders to adjust like the ambient noise, gameplay noise, and voice noise ... pretty much
control over everything and set it to where everything's normal. Right now, voices in game are really, really quiet coming from players."

Two parts. The first goes out by itself as soon as it is safe; the second follows.

## First: voices and sliders (fix/voice, on what is live)

Why a voice is quiet today (read in the code; measure it before changing anything):
- the game's own sounds go through a compressor (60-audio audioInit) that a browser raises by about 6 dB by itself; voices (96e VC.bus)
  go straight to the speakers without it;
- a microphone gives speech at very different levels, often 20 to 30 dB under full, and nothing brings it up;
- the 3D panner, trunks, walls and the filter by distance each take some more;
- on a phone an open microphone turns all sound into call sound, which can be quieter still.

What it should be:
1. **Every voice arrives equally loud**, whatever the microphone: each person's voice is measured while they speak (never in the pauses, so
   hiss and breath are not pulled up) and brought to one level, gently, within the first words, remembered for that person through the game.
   Then a compressor and a limiter for all voices together: a whisper is understood, a shout never cracks or hurts.
2. **Normal is: somebody beside you is clearly louder than the woods, rain and wind, and easily understood over fire and footsteps;**
   at 10 m plain, at 25 m softer but every word clear on a calm night, at 50 m a call in the distance, gone at 90 m. Message 268's shape stays:
   louder close by, fading off. Walls and hills still muffle, a little less than now if words are lost.
3. While somebody near you talks, the woods and the music step back a little (3 to 5 dB, softly in and out). NEVER the sounds that tell you
   something: steps, the monster, shots.
4. No later than now: no more than about 6 ms added. The gate that keeps your speakers out of your microphone must listen to the voices as loud as
   they are really played (its reference is VC.bus today).
5. **Sliders** in Settings, Sound: Everything, Voices, Game sounds (steps, tools, blows, shots, the monster), The woods (wind, rain, water, insects,
   animals, fires), Music (the drone, stings, menu). In percent, 100 % is normal and marked on the track, 0 is off, up to 200 % for voices and 150 % for the
   rest. Letting go of one plays a short example of just that kind. **Back to normal** sets them all. The voice slider is the same value
   as the one in the chat panel, and each person keeps a slider of their own there. Names of the settings: S.vol (Everything), S.volSfx,
   S.volAmb, S.volMusic, and the chat's own `vol` for voices, because the sound upgrade (stream/audio) already uses them.
6. Everything that makes a sound belongs to exactly one of these (60-audio, 38c water, 31e rim, 55 modes, 88e bonk, 96c, 96h, 34d animals, 53,
   the end film). Nothing goes round the sliders. Buttons and notifications count as game sounds.
7. Somebody who had turned voices or one person above 100 % because they were too quiet starts at normal again, once.
8. With everything at normal the game's own sounds are exactly as loud as before: how far a step is heard is part of the game.
9. Under 18: nothing changes about who may hear whom.

## Then: better sounds and music (stream/audio, messages 51, 66, 72, 140, 326)

Recorded screams, owls, foxes, water, steps; places that echo; a quiet, uneasy music under the night that grows with danger. Built two days ago on an older
version; brought up to today's game and on top of the first part's sliders, checked, then out by itself.
