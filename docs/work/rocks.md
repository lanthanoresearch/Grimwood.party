# Rock formations, shallow caves and steep rock (owner messages 197, 456, 464)

"Caves shouldn't be elaborate ... they might go back for a few feet, and they need to be big enough for the monsters to get in after you. Or if
they're small, then the monster should at least be able to grab you and pull you out." And: "it kind of lets you climb any surface when it
comes to rock".

## What stands in the woods (src/js/22i-crags.js)
Rare on purpose (owner message 465: "more of the rare parts of the landscape, with cliffs being rare too"): nine in the whole land, 2 dens, 2 cracks,
2 slabs and one each of the others, 105 m or more apart, and 2 cliffs instead of 5. In the land of every night made since DENS_V 4 (20c-dense.js). A night with an older page in it gets the older land.

| kind | what it is | how a monster gets you there |
| --- | --- | --- |
| den | a cave 6 m wide that goes back 7 m | it walks in |
| crack | 2 m wide, 1.3 m high: one lies down and crawls in | it lies down at the mouth, reaches in and drags you out (88u deepIn) |
| arch | a bridge of rock over a way through | it walks through |
| pillar | a table of rock on a stump | nobody gets up there |
| cleft | a narrow way between two walls | it walks through |
| slabs | tilted slabs: a cliff in front, a walk up from behind | round the back and up (cragVia) |

Each kind is made once, as distances to its face in a grid (cragField): blocks leaning on each other, cut by flat faces, less the way through.
The picture (cragMesh), what stops a body (cragPush), what one stands on (cragTop) and what stops a shot or a look (cragHit) all read that grid.
Inside it is dry (31b wxUnder) and dark. Nothing else is built within its circle; the ground it stands on is not levelled.

## Steep rock (src/js/88rb-rock-climb.js), old boulders and new rocks alike
- People: a rise of more than half a metre within a stride is a wall. Walking up a slope of rock costs speed like a hill does.
- Jump in front of it: the hands find a ledge from .5 to 2.25 m up with room to stand, and up you go, as onto a car (88r).
- Who comes down on a side too steep to stand on slides off it.
- Monsters go over rock as they always did: nobody is safe up there.

## Cliffs inland
Two of them: arcs where the ground steps up 6 to 14 m (21-layout cliffAdd). No tree and no boulder in the face of one any more (onFace).

## Tests and pictures
`node scripts/test-rocks.mjs` (shapes, same land on every page, walking and climbing), `node scripts/test-reach.mjs rocks=1` (a monster gets to
you in, on and behind each), `node scripts/shots-rocks.mjs k=den view=front,in` (also k=cliff).
