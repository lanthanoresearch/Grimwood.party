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

## Status (stream/modes)
Built:
- `src/js/55-modes.js`: the modes (Classic, Survive the night, Hunt, Escape, Objectives, and the open woods), the
  plan of tasks made from the night's seed on every page (searches with lanterns, fixing a radio or a truck, calling
  for help, lighting signal fires, red flares to reach, a truck to board), progress kept by the host and sent as
  `mode` events and in the full state (`M`), the monsters' far start (220-360 m out) and sleep at the start
  (`setup.wake`), Hunt and open-woods respawns somewhere else, the monster coming back in Survive the night (and the
  cold: frost at the edges, AI go to the fires), escaping, win rules per mode, Classic with no time limit ending with
  the last one standing, the task line in a corner of the screen (what, how many, an arrow and the distance), lights
  at the tasks, the monster's map showing them, results in each mode's own words, "How dark the night is".
- `src/js/94b-modes-ui.js`: the mode and length as main options (2 min to 2 hours, or no limit where it makes
  sense), when the monster wakes and how dark under Advanced, Saved setups (name, save, load, delete), the lobby
  lighting up the row of whoever came in with a bell (and the tab title while in the background), Remove (with the
  server keeping them out), late join per mode explained, the open woods (one tap from the menu or Play, bots make
  way for people), the setup coming back after leaving the open woods.
- Server: `{t:'pub'}` (find or open the open woods), `{t:'kick'}`, `uninv` (take an invite back); docs/PROTOCOL.md.
- Tests: `scripts/test-modes.mjs` (every mode in the page), `scripts/test-server-modes.mjs` (pub, kick),
  `scripts/test-social.mjs` (uninvite); screenshots `scripts/shots-modes.mjs`.
- Round 2: the flares (Escape, Objectives, the open woods) and the task places are chosen so the way there from the
  start, or from the last task, crosses no river (AI got stuck at a river bank and never got out); the monsters never
  start within 170 m of a way out; the old car / the truck named by what is there; Quick play fits beside Play on short
  screens; an open game's card in the phone header shows only "OPEN GAME"; a bell when someone leaves mid-night; a
  joiner held by the mode's rule asks every 6 s; Escape's flares are 400 m out or more (AI got out in 90 s at 270 m).
- Survive the night, round 2: every campfire burns from the start; the cold takes six minutes in the open (fifteen
  with a burning torch); once you are getting cold the task line's arrow and the warning point to the nearest fire;
  AI set out for a fire at half cold (or light a dark one with their torch) and stay until warm. Before, the AI froze
  to death because the nearest fire was 420 m away and they only looked within 160 m.
- Saved setups name a weak, tough or ridiculous monster (Monster toughness, owner msg 93, is in every preset).
- More tests: `scripts/test-modes-ai.mjs` (Node, no browser: AI hunters play Objectives through its stages, run for
  the flares and get out, come back in Hunt, keep warm in Survive the night; two monsters start far and apart),
  `scripts/test-modes-live.mjs` (server + real browsers: invite, Cancel invite, Not now, Join; bell, toast and lit row
  for the host and for players; Remove and kept out; leaving heard; Quick play opens the open woods and a second
  person's Quick play takes them into the same night as an AI makes way; Escape refuses mid-night joiners, Hunt
  takes them).
Not done here: the end-of-night map with where everyone died (results stream), monster types (monster stream).
