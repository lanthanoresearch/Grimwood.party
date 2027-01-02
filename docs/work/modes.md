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
- Where a monster starts is drawn anew every night (55k-mon-start, owner message 497): near (95-190 m), a fair way off, far (to 640 m) or between the people and their first task; nobody is told; it can start at the same time, or 30 s, 1 min (and more)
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
  `mode` events and in the full state (`M`), the monsters' start (anywhere: 55k) and sleep at the start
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
- Fix round 3: Hunt is a hunt. Every 38-52 s each monster howls and everyone hears where (`hk` in the progress): the
  hunters' task line points there ("Its howl, 20 s ago · 180 m"), a note says where it was, and the AI hunters head
  there and search round it; a hit marks where it is too. In Hunt the AI never break and run or hide, close in, and
  shoot from further (5 AI hunters found and killed an idle monster in about 3 minutes; against an AI monster they
  fight it). The monster's HUD says when it howls next. The monster's life bar for the hunters (bottom middle): always
  in Hunt, and for a few seconds after your own hit in any mode, flashing, the lost part red. Dead in Hunt or the open
  woods: "You died · back in N s". Out of the woods: "You got out · waiting for the others", the camera follows a
  teammate (a tap for the next), no play buttons (none while dead either). The car or truck leaving with nobody at it:
  the engine dies and has to be started again (it used to end the night as the monster's win). Task notes go in the
  corner box, not across the middle of a phone. A cold signal fire says a burning torch is needed. The task lanterns
  are storm lanterns hung from a stake beside the spot (standing on the floor indoors). The monsters' start keeps 3 m
  from trunks and clear of props. Open games and the code preview name the mode; Classic stops saying "Join now" in
  its second half and says why it holds you; bots make way for joiners in Hunt and Objectives too. Monster toughness
  shows the life of each choice. Screenshots: `scripts/shots-modes-play.mjs`.
Not done here: the end-of-night map with where everyone died (results stream), monster types (monster stream).

## Changed by stream/mode-rules (owner message 133; docs/work/mode-rules.md)
This is how it is now; where the lines above differ, these count.
- Names: Classic is **Last man standing**, Hunt is **Hunt the monster**. Every mode has its own choice and only that
  (`MODES[..].own`, `src/js/55b-mode-rules.js`): how many are left when it ends (1, 2 or 3), a length (Survive the night
  and Hunt the monster always have one), how many objectives (1 to 8), nothing for Escape. No "No limit" any more.
- A Hunt whose night is up has failed and says so. Escape and Objectives end a minute after the last real person is out
  or dead. Late joining follows: never into a win that is already made.
- The monster has its own section in setup: who plays it, how many, strength and life, when it wakes, how well the AI
  plays it, and its power on or off (`src/js/55c-monster-power.js`: heat vision; a new monster adds its own there).
- The public game (`55d-public.js`, `94e-public.js`) is a real game that moves on: every quarter of an hour a mode, land,
  weather and monster worked out from the clock. The first one in starts it with the time it has left; after its results
  the next begins by itself; near the end you wait and see when the next begins. Not on the main menu.
- Going in: straight in with a plain screen; the code screen only for a game that needs its code (`94d-join-go.js`).
- How much of everything: six amounts from none to a lot, as numbers of things in the whole woods (`39c-amounts.js`), one
  row for all beside the map and each its own under Advanced. The lands were measured and set right (`MAP_KIND2`).
- The public game takes people in for longer than any other: in Last man standing somebody new takes over from a bot that is
  still up (as many are left as before), in Objectives until somebody has got out. When it takes nobody in any more its host
  says so (`lob` cfg `shut`), and the card and the way in say you are in the next one, as soon as this one ends.
- Objectives never gives the same job twice running: with few buildings the jobs go out into the woods (a box to dig up, a
  beacon, lanterns to look at), and the plain flares are the rarest of them.
- A night without a length is paced like a fifteen-minute one, and the AI monster rests less the longer it goes on (50-ai).
- Farmland (`20b-fields.js`): a patchwork of rectangular fields with hedges, tree rows and fences between them: corn that hides
  a standing person, stubble with bales, ploughed land, uncut grain, pasture, orchards, a wood left here and there. You start
  in a stubble field with a barn in sight and corn to the west. Water, cliffs and steep hills keep their trees. The ground is
  drawn by the terrain shader from a small table of the fields (`FLD_GLSL`), near plants are undergrowth, corn further off is
  plain cards. Setups from before make the land they always made.
- Tests: `test-mode-rules`, `test-public-clock`, `test-amounts` (Node), `test-join-ways`, `test-modes-live` part 2 (real
  browsers); `scripts/survey-lands.mjs` measures the lands.

## What AI people know and do about the goals (owner messages 164, 289)
- 55h-know.js: every person has a memory of their own (`knowOf(h)`): tasks and ways out they have an idea of, places seen, ground walked. It fills by their own eyes (lamp, flares, smoke
  over the trees), by a paper map they have read, by an engine they hear, and by what somebody within 11 m tells them (a player too). Smoke far off is only a guess, so they
  sometimes arrive and find nothing. `modeAI`, `modeCrew` and `pickGoal` use nothing else. The host keeps it; after a change of host they look round again.
- 55i-help.js: `helpMay` says when an AI person may do a part while a player is in the woods. Otherwise they tell the player, watch the job for a while, or stand guard by whoever works.
- Asked to come along (the Follow command) they say which way the job is as far as they know, or that they know nothing.

## Objectives: the pieces of a recorder (messages 227 to 230, 289 and 383; src/js/55f-pieces.js)
In a sentence: a research station went silent; its recorder is in pieces, one under each blue smoke; get them all and it can be heard again.
- The host chooses 2 to 10 (an old 1 becomes 2). All are open from the first second, in any order, for anybody, several at a time.
- Ten kinds of work, each gives a piece of its own, no two alike in a night: search a place (the tape), take what lies in a crate (the
  microphone), dig up a box (the memory card), fix a generator (the power pack), close a gas valve (the circuit board), mend the telephone line
  (the program), start a beacon (the aerial), take a radio apart (the receiver), take the battery out of the old car, light a cold campfire (the
  code book). A kind whose place is not in these woods is a box to dig up out in the open instead. A campfire needs no torch: matches lie there.
- The piece goes to whoever did the work. Pieces are small: nobody walks slower, nothing is brought anywhere. Won the moment the living have
  all of them, wherever they are, also when some have died ('set' in G.winner). A win for everybody who did not leave (79-levels).
- Who dies or leaves drops theirs: each lies there with blue smoke over it until somebody takes it. Over the edge, in deep water or nowhere at
  all: the nearest place one can get at, else back where it came from (pcRest). Somebody who lost their connection or put the phone away is
  still alive in the woods and keeps theirs.
- The smoke of a place goes on until somebody holds Use at its can for two seconds. Only once the work there is done: else one person could
  hide from the others what is left. AI people put out the smoke of their own work unless something is after them, and one that was left
  burning, in passing, when no player is near it.
- What is said: who has which piece and how many of how many, what fell. The pause screen lists every piece, who has it or what has to be
  done for it; never where.
- Killing the monster still wins the night, as before; so does the monster win when everybody is dead.
- AI people: 55h finds the work, one each (two when there are hands to spare: modeCrew), 55i leaves it to the players: they do as many as the
  players did and one more, and a third of them by themselves when they are left alone for minutes.
- setup.pcs marks a night made so. A host with the page from before has none: then modePlan makes the chain of stages it had.
- Tests: scripts/test-pieces.mjs; test-modes (the page); pictures: scripts/shots-pieces.mjs. Older plan with a drop zone and heavy cases: drops.md, not built.
