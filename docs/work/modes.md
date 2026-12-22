# Stream: modes (game modes, lengths, start rules, the always-on public game, presets, lobby clarity)

Owner message 88 (verbatim in docs/OWNER_REQUESTS.md). Fit the original vibe: creepy and dark.

## Game modes (in-depth, each with clear rules, win/lose, results)
- Classic: survive the monster (last one standing / until time runs out).
- Survive the night: survive the map until morning.
- Hunt: the point is to kill the monster; hunters have unlimited lives and respawn at different places round the map.
- Reach: make it to a certain point (an exit, a radio tower, a boat...).
- Objectives: achieve certain things (reach a point, then do something there: start a generator, light a beacon,
  find keys/parts...), multi-step, varied per map and seed.
- Every mode works with 1-2 monsters, AI on or off, and solo.

## Length and start
- Lengths: 2, 5, 10, 15, 20, 25, 30, 45 minutes, 1 hour, 2 hours, or infinite (last one standing).
- The monster starts plenty far away from the hunters; it can start at the same time, or 30 s, 1 min (and more)
  after.

## Joining rules that cannot be cheated
- Modes where joining late would be unfair (e.g. survive till morning: joining at 30 s left and "winning") never let
  anyone join mid-night; others decide per mode sensibly (Hunt and Objectives can take joiners).
- Rejoining keeps you the same player (net.md).

## The always-on public game
- There is always a public game anyone can join from the menu in one tap, no code: an open-ended mode (tasks,
  roaming, objectives that keep coming), not survive-till-morning, so joining in the middle always makes sense.
- AI fill the places and fade out as real players join (an AI leaves when someone is waiting to take a place).
- Waiting, joining and leaving make perfect sense and work as you'd expect; the server keeps it running.

## Lobby and invites
- In your lobby it is obvious who is in: a clear notification (sound + toast) when someone joins or leaves, the
  player list updates visibly.
- Invites work (send, accept, decline), un-invite / cancel an invite, kick; all tested with real browsers.

## Presets and settings
- Name your game and save a game setup (mode, map, length, monster, rules, items) as a preset to load later.
- Settings are organised: main settings on the main screen; Advanced settings hold the rest (hidden until opened);
  "a ton of settings" with control over pretty much everything, incl. how dark the map is.
