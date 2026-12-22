# Stream: simple-ui (say what a thing is, never how it works; a main screen with what matters first)

## Owner's words (verbatim; also in docs/OWNER_REQUESTS.md)
Message 110: "It's looking amazing. The only issue is things the UI seems needlessly complicated. This is designed for a player. They don't need to know how it works. They don't need to know logistics. They just need to know what something is, like a label, maybe a subtext explaining what it does when necessary. Try to keep it simple, like a good AAA game. And when you enter the game, it's almost like it's announcing something. It looks like a game title instead of what it does. So when you say like the game is playing also, it's like it's not announcing correctly. It should say mainly the main text should be what the game is. Subtext should be by who is the monster or whatever information is relevant. Try to make the game better, rounded, a lot nicer, stuff like that."

Message 111: "and slightly the main screen. Like the share button should be a big button at the bottom of the screen. Everything else could be in the 4 grid or whatever, or a 3 grid with friends being a big button or something, but it can be slightly laid out where what's important is better, and shares at the bottom and stuff like that. And just overall, like, give everything a good polish and make sure everything's official and good."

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
