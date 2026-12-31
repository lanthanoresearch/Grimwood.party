# Stream: notify-tags (notifications from the friends you choose, quiet hours, player rows you read at a glance)

## Owner's words (message 126, verbatim; also in docs/OWNER_REQUESTS.md)
"Make sure for notifications you can turn on notifications for your specific friends, so you can only see stuff from the friends you want to be notified for, and then you can also set quiet hours. Also, whenever you're showing a player who joined your game or a player somewhere, like, make sure like the game tag for what they're going to be, like a monster or whatever, is separate from whether you're a friend or not, or if they've been invited or all that. Make sure it's organized, it's well ordered, and you can understand things at a glance."

Build on stream/lobby-host (one card per game, who hosts) and stream/simple-ui (words, symbols), after both are merged.

## What exists
- server/social.js: a.np (kinds: inv, req, play, on; 0 is off), a.mute (one friend muted), pushTo with limits (12 an hour, "is playing" once per half hour per friend).
  95-friends.js drawNotify (settings), ncCard (cards in the game), the friends panel rows, relation tag .frtag, "Invited" on a button.

## 1. Notifications from the friends you choose
- Settings, Notifications: "From": **All friends / Chosen friends / Nobody**. Chosen friends opens the list: picture, name, a bell to switch, search when over 8. The same bell is
  on each friend's row and profile. Private: a friend is never told whether you have them on.
- The bell of one friend opens four switches for them: invites, playing, online, messages. Untouched means the general choice. Mute stays "nothing from them, cards included".
- Friend requests, sign-in codes and safety notices are not from a friend: they keep their own switches.
- New friends come in on "All friends"; on "Chosen friends" they start off, and the row right after accepting offers the bell once.

## 2. Quiet hours
- "Quiet hours" switch with From and To (default 10 PM to 8 AM), chosen in the device's own clock format, over midnight too, and the days (every day by default).
- In quiet hours: no push, no sound, no buzz, no card over the menus; everything waits, silent, in the Friends panel with its number. Not sent later in a burst: in the morning one
  notification at most, only if something still matters (an unanswered request, a message).
- Decided on the server, by the account's time zone name (sent by the device, updated when it moves; summer time right), and checked again in sw.js. "Let invites through"
  is a switch inside, off by default. A quiet-now moon button in the Friends panel: 1 hour / until morning / off.
- During a night in the game the cards already hold back; that stays (docs/work/immersion.md).

## 3. Player rows: one order, the same everywhere
Lobby, friends, open games, menu during a night, results, recent players, invite list, chat names, cards:
| Place in the row | What | How |
|---|---|---|
| 1 | picture, name, "You" | always first, name gets the most room, never cut under 8 letters |
| 2 | **what they are in the game**: Monster (which one), Hunter, Not chosen, AI, Dead, Watching | the game tag: a solid shape with symbol, the only coloured block in the row |
| 3 | host | a small crown beside the name, nothing else |
| 4 | **who they are to you**: friend, asked, wants to be friends | a small outline symbol, never the same shape, colour or place as the game tag |
| 5 | **how they stand with this game**: invited, joining, here, ready, away, left | plain small text at the end, with a dot |
| 6 | what you can do | one button at most; the rest behind the dots |
- Never two of these in one label ("Friend, invited, Monster"). Columns line up down the list. Empty places stay empty, they do not shift the others.
- Order of rows: you, then the monster(s), then friends, then others, then AI; invited and joining in a group of their own below, with a heading. Rows never jump under a finger: they glide, and not
  while one is pressed.
- Told by shape and place as well as colour; screen readers hear: name, role, host, relation, state. Every symbol is in the "?" help (simple-ui.md).
- One function makes a row; every list uses it.

## Proof
- Server tests: choices x quiet hours (over midnight, two time zones, the day summer time starts and ends), chosen friends, mute, limits; nothing leaks to the friend.
- Pictures of every list with 1, 8 and 16 people, long names, every mix of role, relation and state, at 360x640, 844x390, 1280x720. A fresh reviewer answers in one look:
  who is the monster, who hosts, who is my friend, who has not come yet.

## Owner message 135: no notifications while you are playing
- The app's notifications (push, the ones you turn on) never come in on a device that is in a game, and not on your other devices
  either while you play. The server does not send them to someone in a game; the service worker drops one that arrives
  while the game page is open and visible. What was missed waits quietly inside the game (the bell, the phone's number).

## Built (message 126, parts 1 and 2)
- Per friend: Everything, Only invites, Nothing (`95g-quiet.js`, server `a.mute` nothing, `a.oi` only invites). Set in the dots of a friend, their profile and Settings, Notifications. They are never told. New friends: Everything.
  "Only invites" also keeps their messages and loadouts quiet: the number shows in Friends.
- Quiet hours: `S.np.q` {on, a, b}, sent with the time zone's name (`np` op); `quietIn` on the server lets no push out (Settings' own test excepted) and shortens how long one may wait when they are about to begin. In the
  game a card still comes, without a sound. Every day; no days to choose, no "let invites through", no morning summary: left out to keep it to three rows.
- Test: `scripts/test-quiet-hours.mjs`.
