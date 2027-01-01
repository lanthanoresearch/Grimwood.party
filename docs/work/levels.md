# Levels

Owner message 372: "It doesn't serve a purpose other than to let the person know this is a person who's this good at this. It shouldn't tell people
this person's a survivor if they have a 100 % win rate but they've only played one time. There should be multiple: if you're a hunter, it tells you
you're a really good hunter or a bad hunter. Very detailed." (Before it, message 370: win rate, games played, mode played most.)
Code: `src/js/79-levels.js`; the numbers are one table at its top (`LV_PTS`, `LEVELS`), with the reason for each.

## What there is
- A level as a **hunter** and one as the **monster**, and under each one for every mode played in that role. They change nothing in the game.
- Fewer than 5 games in a role or a mode: no level, "Too early to tell", and how many games are left.

| Games | Score | Modes | In plain words | Hunter | Monster |
|---|---|---|---|---|---|
| 5 | 0 | | Struggling | Lost Camper | Cub |
| 5 | 26 | | Learning | Camper | Prowler |
| 10 | 34 | | Fair | Scout | Stalker |
| 20 | 42 | | Good | Tracker | Predator |
| 40 | 50 | | Very good | Survivor | Slayer |
| 80 | 58 | 2 | Great | Veteran | Terror |
| 150 | 66 | 3 | One of the best | Legend | Nightmare |

- Modes: so many modes with 5 games each. Only for the level of the whole role: one mode over and over is that mode's level.
- A level goes down again when somebody loses a lot: it says how they play, not what they once reached.

## The score (0 to 100)
The average of the points of somebody's games, with 10 ordinary games of 35 points in it from the start (so a few lucky ones move it little).
- Hunter: won 60 (`nightWin`), lived through it on one life 20, did their part 20 (three hits on the monster, dressed or helped up somebody, or did a task).
- Monster: won 50, at least half of the people 20, all of them 30.
- With nobody but AI there, or against AI set to Weak: 50 for a win and nothing else, so never above Good. Somebody who left in the first three minutes was not there.
- A win by waiting (morning, or the time is up) with the monster awake for less than three minutes is no game.
- Achievements do not count: each comes only once, and the page alone says so.

## Made-up players (`node scripts/test-levels.mjs` plays them)
| Who | Role | Level | Score | Won |
|---|---|---|---|---|
| one game, won | hunter | too early to tell | | 1 of 1 |
| new and lucky: 6 games, all won | hunter | Camper | 59 | 100 % |
| plays a lot and loses: 300 games | hunter | Lost Camper | 17 | 18 % |
| ordinary: 60 games | hunter | Scout | 37 | 42 % |
| good hunter ... | hunter, 100 games | Survivor | 52 | 53 % |
| ... and bad monster, the same person | monster, 25 games | Cub | 18 | 16 % |
| only Survive: 200 games | hunter | Survivor (Legend in Survive), wants a second mode | 69 | 73 % |
| very good, all modes: 250 games | hunter | Legend | 75 | 77 % |
| very good monster: 200 games | monster | Nightmare | 74 | 83 % |
| alone against AI: 400 games | hunter | Tracker | 47 | 96 % |
| hides, never helps: 200 games | hunter | Tracker | 46 | 58 % |
| old account: 50 nights, 30 lived, 5 as the monster | hunter | Camper | 33 | 67 % of 45 |

## What a win is (`nightWin`)
- A person: alive at the end of a night that went well for the people. Escape: out, or alive when the monster dies. Objectives: everybody who did not leave, once all the pieces are together. Hunt: every
  hunter wins when it dies, also one who is down just then.
- The monster: alive at the end, and nobody got away, the hunt ran out, or it got at least half of the people (its share, with two of them).
- Leaving early is never a win. A night without a monster is played, but no game to win or lose.

## Where it is shown
- Lobby: one level by each name, for the role and mode of tonight ("Survivor, hunter (Hunt)"), else for the role, else for what they play most;
  "New player" or "Too early to tell" when there is none.
- Profile (yours and others'): both cards, with games, wins, share, score, and what the next level takes, for the role and for each mode.

## Totals
- The server keeps counts, never points: the table can change and every account is right again. `a.rl` (`rlOf`, `statAdd` in `server/social.js`):
  `{c: [n, s, m, k, g], h: {mode: [games, won, won alone, half or lived, all or did their part]}, m: the same}`; about 350 letters at most.
- `a.st` stays as it was (`g`, `v`, `md` from message 370 too). `a.rl` lies beside it, so a server from before keeps it; what that server counts
  meanwhile is an earlier night afterwards.
- Earlier nights are the difference between `st` and `rl.c`. As a hunter they are true and count (a night lived through like one won alone, as nobody
  knows who was there); as the monster nobody wrote down which were won: they are only said. They are never put into a mode.
- A page from before says nothing of who was there: its nights count as alone. One from before modes were sent counts like an earlier night.

## Somebody who makes things up
- The page says how a night went. The server only believes "with others" when it saw that account together with another one in that very night
  (`together` in `server/server.js`: the night's id from `go` and `lob`, kept in memory). Otherwise it counts as alone: Good at most, one a minute.
  After a restart of the server the same goes for a night whose page had not yet sent it in; a night still running is seen again at once.
- The host speaks for those who left ('cred') only if they really were in that night, and once for each.
- In the lobby the server puts in everybody's totals itself, so nobody shows a level they do not have.
- Not caught: two devices of one person playing each other on and on.

## Once each
Every night has a name (`d.id`: the night's own `setup.mid`, or a random one). A page keeps a night in its queue until the server has answered that
it has it, and the server keeps the last 40 names for each account (`a.ns`): a night told again (the answer was lost, a second tab, the host's word
for somebody who was cut off as it ended) counts once. Pages from before send no name and are held to one night a minute, as before.

Tests: `node scripts/test-levels.mjs` (the rules, seconds), `node scripts/test-levels-cheat.mjs` (made-up nights on the real server, two minutes), `node scripts/test-levels-live.mjs` (whole nights with four pages, minutes; `6` alone is light: two pages, two modes, both roles).
