# Stream: turning and leaving (upright or sideways chosen for you, a layout for each, a back button that behaves)

## Owner's words (message 123, verbatim; also in docs/OWNER_REQUESTS.md)
"Make sure back button on browser and mobile works like you'd expect. Like it should verify and pause the game if you go to leave with the back button or whatever. Be like, are you sure? But otherwise it should act like an exit button and stuff. By default, the way settings should work is whatever orientation you have, that's the way it goes into the game. The game's control layouts should be separate for upright and sideways. And then you should also have it where if you enter the game upright and you just play it in upright, it'll stay in upright. If you play it in sideways, it'll automatically start and then rotate sideways when you enter the app and stuff like that. It should be pretty special. And then in the settings, you should have an option if you want to dictate which orientation you want. Otherwise, it should just kind of automatically choose. And then you should also have settings for whether you want special, like switch to this when in the menus and this in gameplay."

Message 124, later the same day: "No pause should ever interrupt gameplay. The games are live. They do not pause anything." This overrides "pause the game" above and message
49 ("automatically pause if I leave the app"): **nothing pauses a night**, not a question, a menu, a help card, leaving the app or playing alone. (Done on fix/leave-pause.)

Goes with controls (message 103: a layout editor, separate layouts for upright and sideways; stream/controls2) and immersion.md.

## What exists
- 98-back.js: back goes up one screen everywhere, asks in a game, leaves from the bare main menu. Since fix/leave-pause the night goes on while it
  asks, for everyone. test-back.mjs covers it on a desktop and an Android phone.
- 80-settings.js: S.land ("Turn sideways when playing", on): a phone is always turned sideways for a night, and let go in the menus. That is what this replaces.

## 1. Back and leaving
- Keep what exists. Also: closing or reloading the tab in a night asks with the browser's own question (only in a night, only when something would be lost; it must not
  break returning to a night after a reload); the installed app and gesture navigation behave the same; back closes the phone, the keyboard and the layout editor first.
- In full screen, the phone's back gesture leaves full screen first in some browsers: the game must notice and ask at once, never leave without asking or need two tries.
- The world never stops: the question is small, off the middle of the view, quick to answer, and the body stands still or crouches meanwhile.

## 2. Which way up: automatic by default
- **Automatic** (default): the way you hold the phone is the way the night starts. Start upright: it stays upright, no turning, no prompt. Start sideways: sideways.
- It learns: the way your last nights were really played (most of the time in play) is kept on this device. If that was sideways, the app opens, shows its title
  upright if that is how the phone is, then turns into sideways with one smooth, deliberate move (the scene swings with it), and is locked so for as long as you play.
  Turning the phone yourself in the menus is always obeyed and is what counts from then on. Never turn someone in the middle of a night.
- **Choose it yourself** (Settings, Display): "Screen": Automatic / Upright / Sideways. And one switch, "Different in menus": then two choices, "In menus" and "In the
  game", each Automatic / Upright / Sideways. With symbols of a phone upright and on its side.
- Turning in a night when nothing is locked re-lays the screen in one step: no jump in the view, no lost touches, the camera's width of view right for each.
- Where a browser cannot turn the screen (iPhone in the browser; anything not in full screen): never a wall that says "turn your phone". The game plays well
  both ways, and at most a small symbol of a phone turning shows once in the menu when Sideways was chosen.
- S.land: true with no other sign becomes Automatic; false becomes Automatic with upright allowed. Nobody's choice is lost. Settings kept per device, not in the account.

## 3. A layout for each
- Touch controls have two layouts, upright and sideways, each with its own places, sizes, ready-made layouts and edits; the editor edits the one you are in and has
  a tab for the other. Old placements become the sideways layout; the upright default is designed for thumbs at the bottom of a tall phone, not scaled.

## Proof
- Page tests with the screen API faked (allowed, refused, missing): every setting x upright and sideways start x menu, night, results, back, reload; the learning rule;
  no turn in a night. test-back.mjs extended for 1. Pictures of a night at 390x844, 360x640, 844x390, 667x375 with both default layouts and with edits.
