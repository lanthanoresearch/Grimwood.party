# Stream: every menu with a controller, with only a keyboard, with a mouse, with touch

Owner messages 148, 149 (verbatim in docs/OWNER_REQUESTS.md): "hurry up on making the controllers work on everything. Because right
now, navigating menus is sometimes hard. Sometimes it's actually impossible. It's like it's not fully integrated. Make sure touch
and keyboard and mouse, and even if it just was keyboard, so you can navigate things with just keyboard if you need to. And
controllers." FAST: he plays with a controller now. Fix what exists; no new look, no rebinding work (stream/controls2 has that).

## What is there
- `padPoll` / `padNav` (src/js/86-hud-touch.js) move the focus for the D-pad and stick; arrow keys use the same (src/js/97-ui-input.js),
  but only in the screens in NAV_ROOTS: NOT the main menu, Play, the setup (lobby), settings, Advanced options, the character screen.
- Known faults from reading: the lists of screens are written by hand in three places and miss some (the age question, the chat
  panel, profiles, the touch editor, 'line', the update card, notices); a slider swallows left and right so you cannot leave it
  sideways; the next control is chosen by one formula that can skip some for good; lists redraw and lose the focus; A does
  nothing when nothing has the focus yet; text boxes and `select`s cannot be used with a controller; B does not go back everywhere.

## Work
1. One place (new file, e.g. src/js/97b-nav.js) that knows the screen on top, what can be pressed in it, and moves the focus, for the
   controller and the arrow keys alike. Every screen works, new ones without being named: find the top layer from the page.
2. Rules: a screen that opens has a sensible first focus for controller and keyboard (never for touch or mouse); the focus is always
   clearly visible (the game's own ember frame, whole, not cut off) and scrolled into view; it survives a redraw (same control, or
   its nearest neighbour); every control can be reached and left; moves go where the eye expects, along rows and down to the
   next; at an edge it goes on to the nearest control that way or scrolls. Holding repeats after a pause.
3. Sliders: left and right change it, up and down leave it; a longer hold goes faster. Tabs: bumpers (LB/RB) and Q/E or Ctrl+Tab
   change the tab from anywhere on that screen; the triggers page a long list. B / Esc / Backspace is always back, one step;
   Start / Menu does what it should. A / Enter / Space presses.
4. Typing with a controller: an on-screen keyboard for names, codes, chat and every text box (letters, numbers, space, delete, done;
   X deletes, Y space, Start done). Small, in the game's style, only for a controller.
   **The phone in a night (message 160, needed before this goes live):** "When you open your phone with an Xbox controller or whatever controller it detects, it should open up a custom keyboard. It
   shouldn't take up your whole screen ... or maybe it should just show more of your phone and show you keys you can press, but it should not just give you any custom messages that you can spam send."
   - The ready-made texts (PH_QUICK, 96h-phone) go, all of them, for everyone. With a controller (any the browser reports, its own button symbols) the phone comes out ready to type: more of the handset
     shows and its own keypad IS the keyboard (letters in rows on the phone's keys, the same moves and buttons as 97c-osk, one shared set of code), the last messages and the line being typed on its
     little screen, readable at a TV distance. The rest of the view stays free, on small and sideways screens too; you can still see what is around you.
   - View opens and closes it; B deletes the word or closes when empty; right stick still looks round and the left still walks, so you are not helpless; d-pad and A type. If the creature takes you it is put away.
     The pages of the phone (messages, friends' messages, finder when it comes) change with the bumpers. Everything on it can be seen and reached: "Make sure opening your phone works to see things".
   - No letter counts, no "slow down", no limits shown: the limits are the server's secret (fix/quiet-limits). Merge that branch.
5. Only a keyboard: the whole way from the page opening through the age question, menu, customizing, setting up and starting a game,
   joining by code and from the list, friends, settings, pause, in the night, being dead, the end map and results, back to the menu.
   Turning and looking without a mouse too if nothing is bound for it (say what you chose). Only a controller: the same way.
6. Small hints at the bottom of a screen for a controller (A select, B back, LB RB tabs) with its own button symbols, hidden for others.
7. Test: scripts/test-any-input.mjs opens every screen (alone and with friends in the lobby), at a computer and a phone size, walks it with real
   arrow keys and a made-up controller and fails when a control cannot be reached or left, when the focus is lost or unseen, or when
   something clickable can only be clicked. Parts of about a minute each; into the must-pass list. Then real ways through the game.
8. stream/setup-tiles, stream/char-simple, stream/simple-ui and next8c (the end map, endPad) change screens too: your code must not
   depend on how a screen is laid out. Merge stream/setup-tiles near the end and run the test on it.
9. Two devices at once (message 149: "you can't play from 2 devices at once"): when an account goes into a night on one device while
   another device of it is in a night, the newest goes on and the other is told plainly "You are playing on another device" with a
   button to take it back. Small, server and page; keep a reload and a lost connection working exactly as now. Do this LAST.
