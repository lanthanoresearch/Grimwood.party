# Stream: clear-screen (nothing on the screen clashes; you remember what you carry; dark is dark)

Owner message 133 (verbatim in docs/OWNER_REQUESTS.md; read it whole). This spec has its screen parts.

## What you carry is not shown
- By default nothing says what you hold, what is on your belt or back, or how many rounds you have (gearHud in 39b-gear, the
  kitr line). You remember what you picked up and what is in the gun. No "Tourniquet on your belt" anywhere.
- A setting, off to start: show what I carry. It is separate from the one for pick-up prompts. On: a small tidy list (one
  line a thing, icon or word and a number: what is in the gun and in the pouch, medical items), in its own place.

## Nothing overlaps
- The mission line, held things, notes, prompts, clock, voice, map, life, touch buttons, monster HUD: no two may touch or
  cover each other, in any mode, at any text size, on 640x360, 844x390, 915x412, 360x740, 1280x720, 1920x1080, touch and
  not, with every setting on. Give the screen fixed areas and let things stack in them. A test measures every pair of
  visible boxes in every mode and state (dead, in water, with phone out, bleeding, asleep monster, howl note).
- No contradicting information: two lines never say different things about the same thing.

## When you are dead
- You can still see the chat: it opens by itself as a window at the right side of the screen, over nothing important,
  and follows what is written. The chat button is disabled and there is no way at all to write or talk (message 132: the
  server refuses it too, keep that). It never says who is dead. Closing it is possible; opening it again too.

## Brightness is not a cheat
- The Brightness setting makes the whole picture brighter or darker and nothing else: it must not bring out detail. In a
  very dark night, turned up, black becomes a lighter flat black and what could not be made out still cannot. Work on the
  finished picture (a lift, contrast never above what it was), not on exposure or gamma that opens up the shadows.
  A test measures it: the contrast between a dark trunk and the dark ground must not grow at any setting.
  Same check for every graphics setting and for the accessibility options.

## Pitch black
- "How dark the night is" at Pitch black: without a light you can hardly see 5 feet in front of you. Beyond that it is black.
  Fires, torches, flashlights, lightning, goggles and a monster's eyes work as they should, and matter. Measure it.
  AI people and the AI monster see as little (openDark / seeReach in 53-sense follow it). Look at it on a phone sized screen.

## How it is built (stream/clear-screen)
- `89-screen.js` + `screen.css`: every box on the night's screen has a home and is placed there clear of the touch buttons, the
  corner buttons, the phone, everything placed before it and the middle of the view, in order of importance (PLC_L). What finds
  no room waits (it is not drawn over something else); when the big words, a prompt or the ground's panel find none, the task's longer note
  and then the list of what you carry step aside. A new box on this screen: give it a line in PLC_L.
- One fact stands in one place: distances and countdowns are on the task's line only, not in the notes as well.
- The big words stand in the middle (`ctr`: broken into more lines between the task and the corner buttons rather than pushed to
  one side) and a prompt stays low (`up`: smaller and narrower before it goes above the middle of the view).
- Measuring words lays the page out, so each wording is measured once and remembered (`PLC.sz`); placing the same words again costs
  one layout.
- What you carry: nothing, unless Settings, Game, "Show what you carry" is on (`S.carry`, `86c-carry.js`). The prompts do not say it
  either: they name what you can do and what lies there ("Hold to treat your wound", "Hold to take a flame from the fire", "Take pitchfork
  · needs both hands"), never what is in your hands, on your belt or on your back. Taking the shotgun off your back has no
  prompt; How to play tells of it. A new prompt must keep to this (`test-clear-screen`, WORDS).
- Dead: `96i-dead-chat.js`, a window at the right side, to read only; it opens by itself 1.8 s after you die. X, the chat key
  or View on a controller put it away and bring it back. The Chat and talk buttons are off on the pause screen too, and nothing opens
  the panel on the game's chat or voice (friends outside the game can be written to from the Friends screen). A tap on a name blocks or
  reports. In the modes that bring you back (Hunt, the open woods) it says "until you are back", else "until the night is over"
  (`chatBack`, 96b).
- Brightness and Pitch black: end of darkness.md.
- Tests: `test-clear-screen.mjs` (every pair of visible boxes: 8 modes and roles, up to 16 states, 6 sizes, 3 levels of
  settings, touch and not), `test-dead-chat.mjs`, `test-bright.mjs`, `test-pitch-black.mjs`, `test-darkness.mjs`.
