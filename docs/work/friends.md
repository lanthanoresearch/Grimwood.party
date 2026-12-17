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
