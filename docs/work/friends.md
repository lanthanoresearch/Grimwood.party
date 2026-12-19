# Stream: friends (friending, presence, invites, push, parties)

Builds on the merged join-anytime work (codes kept for a game's life, join mid-night, open games list).

## Owner's words (verbatim)
"make it easier for you to like friend different people so that you can get notifications for when they're on or when they
invite you to games, and make it where once somebody joins your party or whatever, your game, when it ends, they'll be taken
back to whatever menu you go to, and it only ends when you actually leave back to the main menu. Because when it goes back to the
game and you're making up new game, it should automatically let them join again. Just, you know, a professional AAA game."
Earlier: friends system with friend codes, presence, invites, opt-in web push notifications (a friend invites you / a friend
starts playing). See docs/DESIGN.md "Friends, invites and notifications" and "Play flow and lobbies".

## Work
- Parties: once someone joins your game they stay with you: when a night ends everyone returns with the host to the same screen
  (results, lobby, game setup); a new game set up by the host automatically includes the party; the party only ends when the host
  leaves to the main menu; members can leave on their own. Host migration if the host disconnects mid-night (keep the code).
- Friending: "Add friend" right on players you meet (lobby list, pause player list, results screen, a Recent players list),
  friend codes and share links (?friend=CODE), requests that arrive as a notification to accept/decline in one tap; a Friends
  panel (online/in game/offline, Join, Invite, Remove). Identity: the existing server accounts (read server/server.js); keep
  it anonymous-friendly (no email needed), persistent per device with an optional recovery code.
- Presence and invites: real-time over the WebSocket when the app is open; Web Push (VAPID; npm "web-push" on the server is
  fine, keys generated on first run and stored in server/data) when it is closed: "<friend> is playing", "<friend> invited you",
  "<friend> wants to be friends"; clicking a notification opens the game and joins/accepts. Opt-in prompt at a sensible moment,
  per-type toggles in settings, rate-limited, respects the family-friendly filter for names.
- The service worker (src/sw.js) handles push + notificationclick.
- Tests: scripts/test-friends.mjs with a local server and several browser contexts (friend request flow, presence, invite join,
  party persistence across two nights and back to the lobby, host leaves -> party ends); push tested with the web-push library
  against a mock endpoint or the Chromium push service if available.

## Added later by the owner: accounts are automatic
"your account should be automatically created anytime someone creates a new device or something. It shouldn't even... It's not,
do you make an account? It is, what is your account? Every person gets a unique device, unless they decide, you know what? It's
always there if they want to sign in with that one on another device, unless they want to just have another one."
- Every device automatically has an account the first time the game opens (no sign-up step ever). The settings/profile shows
  "Your account" (name, friend code). To use the same account on another device: "Use this account on another device" shows a
  sign-in code/QR/link (short-lived, one tap on the other device), plus a permanent recovery code the player can save. On the
  new device, "Sign in with another account" switches to it (keeping or discarding the device's own fresh account). Friends,
  appearance, settings and stats follow the account (server-side, small).

## Added by the requirements audit
- Every name shown in the friends panel, requests, invites and push notification text goes through cleanText (family-friendly
  mode is on by default, msg 14). Names keep the 14-character limit on the client, in network data and on the server.
- Invites and parties respect the per-game cap (12 people, up to 2 monsters) and the site-wide cap and waiting line
  (join-anytime.md "player caps").
- Today accounts on main are manual (server 'acct' op, Account tab says accounts work only online). Replace this with automatic
  per-device accounts, migrating existing ones.

## Status (done on stream/join-anytime)
- Server: `server/social.js` (automatic accounts, sign-in and recovery codes, friend codes, requests, presence, invites,
  Web Push with VAPID keys made on first run in server/data/vapid.json, rate limits). Old manual accounts are migrated
  (they get a friend code; their names, looks and settings stay). Protocol: docs/PROTOCOL.md "Accounts and friends".
- Page: `src/js/95-friends.js` (account, Friends panel, cards, Add friend in the lobby, pause and results, recent
  players, links, push opt-in after the first friend, Settings: Account and Notifications), `src/js/96-qr.js` (QR code
  for the sign-in link), `src/css/social.css`, push and notification taps in `src/sw.js`.
- Parties: everyone stays with the host through results, Play again and Change settings; the host leaving to the main
  menu ends the party for the host while the game goes on for the others with a new host (join-anytime: games live
  while anyone is in them); the host's next game starts empty.
- Tests: `scripts/test-social.mjs` (server, mock push service, payload decrypted), `scripts/test-friends.mjs` (4 parts,
  several browsers; part 4 needs Chromium's new headless mode for notifications).
- Fix round 1 (critic): a reload (or Android discarding the tab) goes straight back into the party: the lobby, the
  results (the host lets a party member straight back in) or the night; the host takes its game back (20 s lobby
  grace on the server). "<friend> is online" is a push too (after ten minutes away, at most every three hours per
  friend). Cards: 5 to 14 s with a time line that stops on hover, top centre in the menus (top left on the results,
  top right in a night), one or two at a time on phones, none over the open Friends panel, buttons appear once the
  pause screen frees the pointer. Lobby heading "4 of 5 people here" (the same cap friends see). Friends panel lists
  someone once; one scrolling column on an upright phone. Add friend sits on each row of the results (no strip).
  Notification settings say where the choices arrive; friendly words when the browser refuses. Accept from a push
  waits for the friends list. Android status-bar badge (icons/badge-96.png, scripts/make-badge.mjs).

## Added later by the owner (message 64): join-anytime toggle; open games share a link, not a code
"make sure that the game being entered, like allowing people to enter the game while it's played, is a toggle that's on by
default or off by default." -> In game setup (main options), "Let people join mid-game" is a toggle, ON by default. When off,
people who join by link, code, invite or the open games list wait in the lobby for the next night ("You will be in for the
next one"). Party members and friends follow the same rule.
"If it's an open game, then make it where you only have a way to share a link to the game and it doesn't have a code." ->
An open (public, listed) game shows no code anywhere (pause card, lobby, setup header): only a Share link button (the
shareGame chain). A private (not listed) game keeps its code plus Share. Joining by link works for both.
