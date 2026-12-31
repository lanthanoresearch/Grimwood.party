# Stream: ai (monster stuck on bodies + independent teammates)

OWNER'S WORDS: "the monster seems to get stuck staring at a dead body, so maybe keep that as something that needs checked." And: "And the AIs need to do something different than just follow me around. Sometimes I don't want to be followed."

Branch: stream/monster-ai. Write scripts/test-ai-stuck.mjs: runs many solo nights headless (player as hunter controlled by the hunter AI or idle, and player as monster with AI hunters; several seeds, difficulties, team sizes, all the way through kills, downs, deaths, eating, bodies lying around, people climbing trees, hiding, near water/props/buildings/the rim), sampling every AI every 0.5 s, and flags STUCK states: the monster staying within ~2 m for > 6 s while living hunters exist (unless deliberately stalking/hiding by design — make the design intent explicit in code and the test), facing a dead or downed body for > 4 s, oscillating between two targets/modes, pushing into a tree/rock/wall, circling, or idle with no goal; also hunters stuck similarly. Reproduce the owner's bug (monster staring at a dead body), find the ROOT cause (e.g. a dead hunter's stale entry in the knowledge map still winning target selection, eat/blood timers, lookAt on a corpse, a mode that never exits, a path target on the body), fix it so after a kill the monster does something believable (brief feed/sniff if that is a designed behaviour, then moves on to hunt the living using its senses, mimic, etc.), and fix every other stuck state your test finds. Make the test print a summary table and exit non-zero on failures.
SECOND PART — AI teammates with their own minds (read 50-ai.js aiThink, 52-ask.js, docs/DESIGN.md "Teammates and asking for things"): today the hunter AIs mostly just follow the player. Give each AI teammate a personality (bold/cautious/curious/loyal, seeded) and its own goals chosen from the game's real activities: scouting and searching areas for useful items/lights, keeping lamps/fires lit, holding a defensible spot, checking on a downed teammate, hiding when the monster is near, regrouping when scared, sticking with a buddy (often another AI) rather than always the player, and only some of the time following the player. They should spread over the map like a real group of players would, meet up and split again, and talk/gesture through existing barks/emotes if any. Respect the player's wishes: add a simple, discoverable command to tell nearby teammates "Follow me" or "Go on your own" (e.g. a short tap/press on the existing ask/interact key while looking at a teammate, a radial/quick option, or a pause-free contextual prompt; works on keyboard/mouse, pad and touch; show a brief on-screen confirmation consistent with the no-HUD rule: a small transient prompt is fine), and by default most teammates are NOT following you. Followers keep a respectful distance and stop following automatically if you keep walking away from them for a long time; they never body-block you. Keep the existing torch-lighting and item-asking behaviours. Make sure the AI is still cooperative (helps when you are hurt/downed, gives items when asked) and believable in multiplayer (host-run). Extend scripts/test-ai-stuck.mjs (or add scripts/test-ai-teammates.mjs) to measure over long runs: fraction of time each AI follows the player (default should be low, < 30% unless commanded), spread of the group, that 'Go on your own' stops following within a few seconds and 'Follow me' starts it, that nobody gets stuck. Look at a few overhead screenshots (hand-driven frames) of where the team goes over a night. Run until clean, plus smoke. 

## Added later by the owner (message 64): smarter teammates that form their own groups; you can get away
"make sure that AI aren't completely clueless, and if you actually just run away from them enough that you can split up into
multiple groups and have it where if there are like a ton of players, then maybe the AI will want to create fractured groups of
its own, so like 2 or 3 groups, or I don't know, but not just where it's always one group, and make it where if you are always
running away, you can manage to just get away and be on your own."
- AI hunters are capable: they find and use items, light fires, fight back, heal, hide, and react to the monster sensibly.
- Group dynamics: with many people the AI forms 2-3 groups of its own (sometimes a loner), groups split and merge over a night.
- If you keep running away from AI teammates, they stop chasing after you and let you go off alone (they may check on you
  later if you get hurt). Measure: a player who walks away for ~30-60 s ends up alone.

## Added later by the owner (message 71): AI that only sees what a person could see; hiding works, but not forever
"the monster and people need to be, like AIs, need to be programmed a lot more about what a person could actually see, so that
hiding from a monster is actually realistic, but you're not going to be able to just hide for the whole game."
- Perception model for every AI (AI monster and AI hunters): sight depends on light at the target (moon/clouds, torches, lamps,
  fires, the target's own light), distance, the viewer's field of view and facing, line of sight through trees, foliage, tall
  grass, rocks and buildings, the target's posture (standing, crouched, prone, in tall grass), movement and clothing
  (ghillie/thermal); hearing depends on noise (running, splashing, shots, voices) and distance; the AI monster's heat/night sight
  (darkness.md) sees warmth through darkness but not through solid cover. No AI knows positions it could not perceive.
- Hiding works: a still, dark, well-covered hunter can stay unseen even close by. It does not work forever: the monster
  searches likely places (last known position, noise, blood trails, smells/tracks if designed, lit fires and lamps), widens and
  narrows its search, and the night (dawn timer, the monster's growing hunger/aggression, events) pushes players to move.
- Tests: measure detection distances per light/posture/cover; scripted hide-and-seek runs showing hiding succeeds for a while
  and the monster eventually finds people who never move.

## Added later (owner messages 83-86; verbatim in docs/OWNER_REQUESTS.md)
- AIs 'pick up on pretty much everything': light, sound, heat, movement, posture, clothing camouflage and heat stats, skin tone at night, foliage cover, hiding spots under beds and tables, heat decoys (which can fool an AI creature for a while). AI hunters use gear, ammo found in the world, medical kits, decoys and hiding places well.

## Logs and footbridges (49-water-ai wNarrow; scripts/test-ai-logs.mjs, in the release gate)
- Every river log and footbridge has one line of its own (rvNarrows): onto it at the end, straight along it at a walk with no
  steering round things, off at the other end. A straight way or a "shallow place" that happens to run over one is not used.
- Beside it instead of on it: back to the end and on again; the third time, that way over is left alone for 150 s.
- One direction at a time over a log. Someone up on one without a plan goes on along it.
- The ground had to be right too: the bank under a log no longer slides you off it (42b slopeMove), a log is solid in every
  chunk it reaches into (35-rivers), the end of a footbridge is a step and not a wall (22-props).
- Cliffs and ridges: someone stuck twice within 40 s searches for a whole way round on foot (aiWay in 49-water-ai: a 3 m grid,
  gentle ground first), 8 cells a step so no frame waits for it, and walks it point by point (A.dto.q). Solved: seed 7 with
  6 trips, -307,536 to -291,466, and seed 4's ridge at -955,-280. Seed 7's 215,417 to 205,337 is not stuck: it walks 900 m
  round by a ford, longer than the test allows.

LATER (owner message 360): the monster stays over a body on purpose now, sometimes far too long (50d-over-the-dead.js, A.why 'over'), because leaving at once told everybody
that somebody was dead. It always does something there and always goes; a monster that only stares is still a fault (test-ai-stuck, test-over-dead).

LATER (owner messages 226, 265, 289): AI people find the night's places for themselves (55h-know.js; see modes.md) and use ladders and the silo stairs (51b-lookout.js, `A.lo`): a crew's
leader goes up a stand, a tower or a silo near by to look round, somebody chased goes up when the ladder is nearer to them than the monster is, and they come down the way they went up.
`standClear` (55i-help.js) moves whoever stands idle at a ladder's foot or in a doorway for five seconds. `scripts/test-seekers.mjs` checks all of it.
