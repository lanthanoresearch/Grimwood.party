# Stream: profiles and the player directory (message 68), plus the lobby items of message 64

Builds on main's friends work (server/social.js, src/js/95-friends.js, docs/work/friends.md: automatic per-device accounts,
friend codes, requests, presence, invites, push). Read friends.md fully first, including its message 64 section.

## Owner's words (verbatim, message 68)
"Make sure that when it comes to friends, the way it works is there is going to be the list of all players or whatever, and you can invite anyone you want to be your friend. But it's up to them. They'll see your friend request and they can either accept or decline. And that's how you can get your list. But you should be able to search them by their name or by their code. And you can give your code to people. Your code should be available to be seen in your profile. Everyone should have a profile which shows what they currently look like, shows any achievements they have, shows pretty much all the details about them. Optional things in profiles that should be off by default but can be turned on is when you join, when you started playing or whatever, how many friends you have. Those should be off by default, but you can turn them on. Make sure that everything's robust. The whole game plays really well, and you don't have to worry about anything."

## Work
1. Player directory: a list of all players (accounts) you can browse, newest/online first, paged, and a search box that finds
   people by name (case-insensitive, partial match) or by their friend code (exact). Each row: their current look (small
   portrait), name, online/in-game state if they allow it, and a "Add friend" button (or "Asked", "Friends").
2. Friend requests: sending is open to anyone; the other person sees the request (card, Friends panel, push if enabled) and
   chooses Accept or Decline. Only accepted requests make friends. Decline is quiet (the sender sees "Asked" until it expires
   or is withdrawn); add Block for people you never want requests from. Rate-limit requests on the server.
3. Profiles: everyone has one. Opening a player (from the directory, the Friends panel, the lobby, results) shows their
   profile: a lit 3D render of how they currently look (the same character renderer as the menu), name, friend code (always
   on your own profile, with Copy and Share), achievements unlocked (with the achievements stream's icons and names; show
   a count and the list; if the achievements system is not on main yet, design the profile slot and read whatever exists
   with typeof guards), and their details: stats from play (nights played, nights survived, times as the monster, kills
   as the monster, favourite map, etc., whatever the game records; add recording where missing), their feats/build.
   Optional fields, OFF by default, each with its own toggle in your own profile settings: when you joined (account
   creation date), when you started playing, how many friends you have. Your own profile is editable: name, look (opens
   customize), privacy toggles (also: show online status to everyone / friends / nobody).
4. Message 64 lobby items (friends.md "Added later by the owner (message 64)"): "Let people join mid-game" toggle in game
   setup main options, on by default; open (listed) games show only a Share link, no code; private games keep code + Share.
5. Robust: server-side validation and limits on every new op (names through cleanText and the family filter, sizes, rates),
   persistence that survives restarts (accounts.json writes are atomic), sensible behaviour offline/solo, no crashes on bad
   data. Update docs/PROTOCOL.md.
6. Layout: professional, fits every screen (phones sideways and upright, tablets, desktop), keyboard/mouse, controller and
   touch all work (focus order, Back closes).
7. Tests: server unit tests (directory, search, requests accept/decline/block, privacy toggles), a multi-browser test (two
   people find each other by name and by code, request, accept, see each other's profile with the right fields hidden by
   default and shown when toggled), screenshots at phone and desktop sizes that you look at.

## Status (done on stream/profiles)
- Server (`server/social.js`): ops `dir` (search by name or code, online first or newest, 24 a page, 40 a minute), `prof`
  (the optional fields only when turned on), `pv` (three toggles, all off at first, and online to everyone / friends /
  nobody), `blk` (block and unblock), quiet `no`, `cancel`; play totals and achievements in `stat`/`save`; accounts.json
  written to a temporary file and renamed into place. `lob` meta and the open list carry `late`. See docs/PROTOCOL.md.
- Page: the Friends panel has three tabs: Friends, Find players, Your profile (`src/js/95b-profiles.js`,
  `src/css/social2-profiles.css`). Rows everywhere (friends, requests, Find players, people in this game, recent
  players, the lobby list, the results) show a small portrait and open the profile. A profile shows the look in 3D
  (drag to turn), name, presence, friend code (Copy, and Share on your own), what you can do (Add friend, Accept /
  Decline, Cancel request, Join, Invite, Mute, Remove, Block / Unblock), totals, achievements (read with typeof guards
  until the achievements system lands: `achInfo`, `achTotal`, `achMine`), the build (feats and starting kit) and the
  details the owner turned on. Your own: rename in place, Change look (opens Customize from the main menu), privacy.
  Back from a profile returns to the list it was opened from. Settings > Account has "Your profile".
- Lobby (message 64): "Let people join mid-game" (on by default; off: a joiner during a night waits and is let into the
  party on the results). Open games show only Share link (lobby, pause card); private games keep the code, Copy and Share.
- Tests: `scripts/test-profiles.mjs` (server), `scripts/test-profiles-ui.mjs` (browsers), `scripts/shots-profiles.mjs`.
