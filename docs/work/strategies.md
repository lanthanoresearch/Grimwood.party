# Stream: strategies (many ways to beat the monster)

## Owner's words (verbatim)
"make sure that it is possible. Like there's different strategies you can try to beat the monster with, and different games,
different strategies work."

## Work
Make the hunters' side genuinely winnable in several distinct ways, with the right one depending on the match (map type, items
spawned, team size, the monster player's style), and keep the monster scary and strong. Read the current rules in 40-sim.js,
39-stats.js, 43-health.js, 50-ai.js, 52-ask.js, the item tables (CARRY, WPN) and docs/DESIGN.md first.
- Audit what exists (survive until dawn, find weapons and kill it, fire/light rules, grabs and fighting back) and measure in
  headless simulations with AI on both sides across map types and settings how often each side wins and how.
- Design and implement several viable strategies, for example: hold out until dawn in a defended spot (light, fire, barricades
  at houses/barns, lamps); stay hidden (ghillie suits, tall grass, cold water/mud against heat vision, darkness, silence);
  fight it with weapons and teamwork (flank, focus fire, stun it with light or fire, a melee combo while it grabs someone);
  traps and lures (noise makers, bait, fire traps, a car alarm/horn, snares, a bear trap if items allow); escape objectives
  (repair and start a car, light a signal fire, reach a radio and call for help to end the night early) where they fit the
  game's tone; split up vs stick together trade-offs. Each must have counterplay for the monster and be learnable.
- Make strategies emerge from systems (light, heat, noise, terrain, items) rather than scripted gimmicks; surface them through
  the world (houses with tools, cars with keys, radios) and the How to play / coaching hints, not HUD clutter.
- Balance: with competent play, hunters should win roughly 40-55% of nights against a competent AI monster across settings;
  each strategy should win sometimes. Bots must use these strategies too (coordinate with the ai stream's teammate goals:
  read stream/monster-ai if merged).
- Tests: headless balance runs (hundreds of nights at high speed) reporting win rates per strategy, map, team size; scenario
  tests for each strategy; document the numbers and the design in docs/STRATEGIES.md.

## Added by the requirements audit
- Any coaching hints or How to play text that mentions distances uses fmtLen/fmtDist (feet by default, metric by setting; msg 63).
- Owner (msg 14): "Make sure the gameplay is superb". The balance runs come with a short written play report: what felt good and
  what felt unfair for each side. polish.md D (the final play test) uses it.
