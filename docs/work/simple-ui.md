# Stream: simple-ui (say what a thing is, never how it works; a main screen with what matters first)

## Owner's words (verbatim; also in docs/OWNER_REQUESTS.md)
Message 110: "It's looking amazing. The only issue is things the UI seems needlessly complicated. This is designed for a player. They don't need to know how it works. They don't need to know logistics. They just need to know what something is, like a label, maybe a subtext explaining what it does when necessary. Try to keep it simple, like a good AAA game. And when you enter the game, it's almost like it's announcing something. It looks like a game title instead of what it does. So when you say like the game is playing also, it's like it's not announcing correctly. It should say mainly the main text should be what the game is. Subtext should be by who is the monster or whatever information is relevant. Try to make the game better, rounded, a lot nicer, stuff like that."

Message 111: "and slightly the main screen. Like the share button should be a big button at the bottom of the screen. Everything else could be in the 4 grid or whatever, or a 3 grid with friends being a big button or something, but it can be slightly laid out where what's important is better, and shares at the bottom and stuff like that. And just overall, like, give everything a good polish and make sure everything's official and good."

Message 112: "if you can go ahead and just make sure that there's more like symbols and stuff used, there's some way to make the UI easier for the player to navigate at a glance and stuff, but still detailed enough that a new player can learn what everything does. And keep like the common settings out where anybody can access them, and then if you want more detailed stuff, you can go inside. Like I'd count the monster's health as a detailed or an advanced setting and stuff like that. Go ahead and do some things to just make the game a better experience."

## Symbols, and common first (message 112)
- **A symbol for everything you choose or watch**, beside its name: game modes, map, players, monsters, who can join, time, darkness, each
  settings page, each Customize tab, weapons and items, friends' states, notifications, results. One drawn set, one line weight, one size
  grid, in the style of the icons the game already has; a symbol means one thing everywhere. Names stay beside them (symbol alone only
  for things everyone knows: back, close, settings, share, microphone). In a night, symbols carry more of the weight than words.
- **A new player can still learn what everything does.** One quiet way, the same everywhere: a small "?" (or hold / hover / focus, and one
  controller button) shows one short plain line about the thing. Nothing explained that way is also written out on the page. This is
  where the few explanations worth keeping go. It must work with touch, mouse, keyboard, controller and a screen reader.
- **Common things outside, details inside.** Setting up a game shows only: mode, map, players, who is the monster, how long, who can join.
  Everything else is under Advanced options, in small groups with symbols: monster health (toughness), AI skill, darkness, when it wakes,
  bots, houses, rules, items, ammunition, two monsters. Settings the same way: each page opens with the few things people really change
  (volume, sensitivity, graphics preset, brightness, button layout), and one "Advanced" fold holds the rest. The line beside Advanced says
  only what differs from normal ("Tough monster · Pitch black"), or "Standard".
- Remember where the player was (tab, scroll, fold) when they come back to a page.

## The rule for every word on every screen
A player reads a LABEL. A line under it only when the label alone leaves them unable to choose, and then one short line about what it
does for them. Never how it works, never logistics (servers, bots taking places, saved on this device, restarts, what happens in which
half of a night), never a reason or an apology. Think of the menus of a finished big-budget game.
- A label: 1 to 3 words, a noun or a verb. A line under it: at most about 6 words, no full stop, never two sentences.
- If a setting needs a paragraph, the setting is named badly: rename it, or make its choices speak for themselves.
- The same thing has the same name everywhere (menu, pause, lobby, results, notifications).
- Errors: what happened and the one thing to do. "Can't connect" with a Retry button, not the reason why.
- Keep in full, word for word: the blood and gore warning, everything about age, safety, reporting, blocking and privacy, and what an
  irreversible button destroys. Those are not clutter. Screen reader labels stay complete.
- "A game by LanTHANZero" keeps its exact capitals. The name is Grimwood.Party.

## Work
1. **The main screen.** What matters most is biggest and first. Top to bottom: the title; **Play**, the big one; Quick play as the clear
   second; **Friends** as a big button of its own (with who is online); the rest (Customize, Achievements, What's new, Settings) in one even
   grid of equal tiles, icon and name; and **Share** as a big button across the very bottom. One system: same radii, same gaps, same icon
   weight, aligned edges. Nothing scrolls at 1280x720, 1920x1080, 844x390, 667x375, 390x844 and 360x640, at both text sizes; the scene
   stays the star. Clear order of focus for keyboard and controller. On short sideways phones the same order in columns, Share still last
   and wide.
2. **Announcements in a night.** The big words are what the game is or what just happened; the line under them is the one relevant fact.
   The opening card is done (96g-mon-who.js: "Survive until dawn" / "Monster: Mara"). With game modes the big line is the mode's name; give
   Classic a name that says what you do, and check each mode's first line does not repeat the card right after it. One announcement at a
   time, one place and one style for all of them (opening, new task, someone died, came back, dawn soon, result). Go through every
   say(), toast(), card and mode text: "The radio needs three fuses. Search the places with a lantern burning: some are empty." becomes
   "Find 3 fuses" with a small "Search the lantern-lit places".
3. **The results** start with what happened in a few big words ("You survived", "It got you all"), then who was the monster, then the
   rest, quietly.
   (In a picture of an upright phone "Dawn / 5 people lived to see the sun." of the sunrise still lay over the list of people. Play a
   night to its end at normal speed and see whether it does that; the same words must never be on screen twice.)
4. **Play, join, open games, the lobby, setup and Advanced options, saved setups, Settings, Friends, profiles, achievements, notifications,
   the pause screen, How to play, the first-night teaching, the waiting line, dialogs:** apply the rule to all of them. Setup shows the few
   things that matter; the rest sits under Advanced options. "How to play" is a key and a verb ("Run", "Aim", "Grab"), the goal in one
   line. Merge or drop controls that say the same thing twice.
   (Customize belongs to stream/show-stats: leave 93-customize.js alone, except shared styles.)
5. **Polish.** One type scale, one set of spacing steps, one button family, one card style, one icon set, one easing for moves; hover, press,
   focus and disabled states everywhere; no element that jumps when text changes; no orphaned holes where text used to be. Compare
   side by side with the menus of finished AAA games and fix what looks home-made.
6. **Proof.** A check (scripts/test-words.mjs) that walks every screen and fails on a sub-line over the limit, two sentences in a label
   block, or a banned word (server, bots, device, restart, relay, AI makes way...), with a short written list of allowed exceptions. The UI
   fit check still passes. Before and after pictures of every screen at three sizes, looked at one by one.

## Now, not last (owner message 141, 23 December: "I'd like the UI edits and stuff faster if possible")
- The saved work (daea5d5, it holds stream/ui-fit too) is old: merge the live version first, by hand, keeping what the live version gained (hosting 95d and
  94c, weather and body in setup and Customize, notifications, phone).
- Ship in pieces, each one complete, tested and better than what is there: 1) main screen, 2) words and symbols on menus, settings, friends, results,
  3) announcements in a night, 4) setup and lobby.
- Others at work on the same files: stream/mode-rules rebuilds what setup offers, stream/clear-screen what is on screen in a night, stream/char-simple the
  Customize body page. Read their branches (git show, git diff), use their result for those parts and leave 4) until mode-rules is in.


## Owner message 143: better, not different; simple first, tons of customization behind it
- He loves the look and the mood of the game as it is. Keep fonts, colours, materials, names of places and where things are. Better
  means: it fits, lines up, reads at a glance, answers at once, and nothing is hidden or covered. No new style, no reshuffling.
- A lot of customization for setting up the game, the controls and the layout, one clear step behind a simple first view. It is
  not a developer panel: real choices in plain words, each with a sensible value already set, and a way back to the defaults.
- A phone held sideways is a first-class screen (message 142): every choice can be reached and hit at 844x340, 740x300, 667x331
  and 568x270 too, alone and with friends. Setup's sideways layout is src/css/setup3-side.css (and placeCode in 94-play-flow).


## Owner message 144: buttons with pictures, not left and right arrows
- He liked the computer version of setup: every choice laid out as buttons, with pictures or symbols on them, and real switches.
  Phones (both ways up) turn those into "<  Classic  >" steppers: take that away. Choices are laid out as buttons to tap, with a
  picture or symbol wherever it says something (modes, lands, weather, darkness, who is the monster, how strong it is, amounts);
  short values (minutes, people) are plain chips in a row. On/off stays a switch, with a symbol. All values visible at once, one tap.
- It must look great: the game's own drawn style, a clear chosen state, a small answer to the tap. Not bland. Same mood as now.
- Setup itself is done in stream setup-tiles (src/css/setup4-tiles.css); settings, controls and the rest of the screens follow
  the same pattern here in simple-ui.


Owner message 145: keep the theme, the fonts and the layout he likes; pictures you understand at a glance instead of repeated text.
Goggles are listed with the face things (glasses, masks), the helmet with the hats as the better one, marked as a power item.


## Where it stands (stream/simple-ui, 23 December)
Done: main screen; words and symbols on the menus, Settings, Friends, profiles, achievements, news, results, pause, dialogs, chat;
announcements in a night (85b-announce, `scripts/test-announce.mjs` plays every mode and reads what is said). Settings on phones: a
choice of three or more is a row of buttons under its name, all in sight (`.sr.many`, message 144); a choice may carry a symbol
(`segCtl(name, [[value, words, symbol], ...])`).
Left as on live, on purpose:
- Setup and lobby. Streams mode-rules and setup-tiles change them. When they are in: call `whatPage(root)` (97-symbols) on the new
  rows (the one line per name is ready in `WHAT`), and take create, solo, adv and lobby out of `LATER` in `scripts/test-words.mjs`.
- The character screen (stream/char-simple).
From notify-tags.md taken: "From" in Settings > Notifications with a bell per friend, the crown for the host and the crossed bell for
someone muted. Not taken: quiet hours (needs the server), symbols for how you know someone, one shared order for every list of players.
