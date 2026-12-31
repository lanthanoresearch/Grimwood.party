# Levels

Owner message 370: "Those should actually be based off of like your winning percentage, how many games you've played, and what game mode you
play the most. So like if you haven't played that many and you have a high win percentage, it doesn't necessarily bump you to amazing stats."
Code: `src/js/79-levels.js`. The numbers are one table at its top. `levelOf` works a level out, for the lobby, the profile and the tests.

## The rules
- A level needs a least number of games **and** a least win rate: Newcomer 0, Wanderer 5, Woodsman 15 (15 %), Tracker 35 (30 %), Nightwatch 70
  (38 %), Survivor 120 (45 %), Old Hand 200 (52 %), Legend 350 (58 %).
- Everybody starts as if they had won 40 % of 20 games; the games themselves move it from there.
- The games of the mode played most count twice in the rate, and its name stands beside the level once there are three of them ("Tracker, Hunt").
- A level can go down again when somebody loses a lot: it says how they play now, not what they once reached.

## What a win is (`nightWin`)
- A person: alive at the end of a night that went well for the people. Escape and Objectives: out, or alive when the monster dies. Hunt: every
  hunter wins when it dies, also one who is down just then.
- The monster: alive at the end, and nobody got away, the hunt ran out, or it got at least half of the people (its share, with two of them).
- Leaving early is never a win. A night without a monster is played, but no game to win or lose. Nights alone with AI count, as they always did.

## Totals
`g` games somebody could win, `v` won, `md` both for each mode; kept by the server (`social.js` stOf, statAdd) and in the queue on the device
(`v`, `mo`). Totals from before: nights survived are the wins, and as the monster every two kills are one, one a night at most. Everything is
cleaned on both sides: never more wins than games. Old pages and old servers simply lack the new numbers and are read as old totals.

## Once each
Every night has a name (`d.id`: the night's own `setup.mid`, or a random one). A page keeps a night in its queue until the server has answered that
it has it, and the server keeps the last 40 names for each account (`a.ns`): a night told again (the answer was lost, a second tab, the host's word
for somebody who was cut off as it ended) counts once. Pages from before send no name and are held to one night a minute, as before.
A server from before this can read the accounts and keeps all it knew; only `g`, `v` and `md` are lost, and are then worked out from the old totals again.

Tests: `node scripts/test-levels.mjs` (the rules, seconds), `node scripts/test-levels-live.mjs` (whole nights with four pages, minutes).
