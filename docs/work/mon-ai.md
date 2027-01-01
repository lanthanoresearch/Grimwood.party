# The AI of the four monsters (owner message 401: "make sure that ai is good for each monster")

Measured in whole nights of AIs with `node scripts/measure-mon-ai.mjs [kinds=b,p,s,f] [hard=0,1,2] [seeds=1,2,3] [secs=360] [ppl=6] [out=file] [sum=file] [say=1]`
(say=1 writes down what it does second by second what is odd; `out=` goes on where it stopped). Small scenes: `node scripts/test-mon-ai.mjs [part=sky,fall,hide,near,rock,sly]`.

## What was wrong, and what it does now

| Kind | What was stupid, unfair or dull | Now |
|---|---|---|
| All | strolled about for half a minute at 45 to 70 m from somebody it knew of | it comes (50e `wayNear`), each its own way |
| All | crept over a place at 1 m/s looking for people who were far away | nobody heard or seen for 22 s: it lopes from spot to spot and creeps only the last metres (53) |
| All | never looked into a house: who sat still in a cabin was never found | houses are on its list of places (50e `wayHouses`) |
| All | turned back to an old body though it knew of somebody alive close by | not when rested (50d) |
| All | crept after people with a rock in its arms; leapt into trunks that stood in the way since it had looked | runs, and puts the rock down after 7 s (50); looks again before it lets go (88p) |
| Beast | only charged | now and then it gets down behind a thick trunk beside the way people are going and jumps up when they are close (50e, mode `hide`). Light on it, or passing at a distance, spoils it |
| Pale One | always straight in; its sight on between four walls, where who sits still is not there for it | comes round to a side; opens its eyes indoors (53b); fewer rocks |
| Skinwalker | charged as soon as it knew of somebody: nobody ever met it as a person first | out of sight it thinks of changing first (53f `skinCan`); walks up to people, so there is time for it |
| Shrike | flew into trees and walls at speed about ten times a night. With wings that fold in a crash (message 400) it killed itself | looks ahead, goes round, over or slower (53h `skyWay`); no fall through a crown (`skyFall`), the open side first (`skySide`); nobody seen for a while: down, and on foot into the nearest house; its first attack is not at the very start |

## How dangerous
`MWAY.pace` (50e) is how long each kind rests between two attacks at each difficulty, `SKA.rest` and `SKA.high` the same in the air. Change these, not the blows.
Six AI people, six minutes, two or three nights each: how many died, and when the first did.

| Kind | Easy | Normal | Hard |
|---|---|---|---|
| Beast | 1.7 (2.9 min) | 3.0 (1.8 min) | 5.0 (0.9 min) |
| Pale One | 1.0 (3.5 min) | 3.5 (0.9 min) | 5.3 (1.2 min) |
| Skinwalker | 1.0 (4.3 min) | 3.0 (3.4 min) | 4.5 (1.2 min) |
| Shrike | 0.3 (1.5 min) | 2.0 (2.7 min) | 4.3 (1.6 min) |

The people in these nights are AIs that stick together badly; people who talk do better. Three nights each are a direction, not more.
