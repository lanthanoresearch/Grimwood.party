# Destruction (owner messages 197, 222, 298, 301, 302)

What there is on fix/dry: 88h-walls.js (holes torn in walls; corners always stand), 88m-roof.js (a roof caves in under the
creature, floors and lofts not), 88-crossings*.js and 22c-natural-ways.js (logs, and the "snag" you push over water),
46c monTreeCatch (the creature leaps into trees). One list of what is broken (wallsOf) feeds what stops you, sight, sound,
the way the AI walks, and the picture. Everything new goes into that one list too, or into one like it for trees.

## A. Buildings that really come down
1. A hole is a hole, for everything and everybody: walk, crawl, fall, look, shoot, throw, light, rain, sound, snow and
   warmth go through it, on every page, at every quality. Nothing invisible in it, nothing that looks open and is not, nothing
   that looks whole and lets you through. Test: thousands of rays and steps through each hole, compared with the picture.
2. Where a ceiling, loft or floor looks as if it could give way, it does: the creature through roofs, lofts and boards; people
   through rotten boards that show it; whatever stood on it comes down too.
3. Every wall can go, corners as well. Each building knows what carries what (posts, walls, beams, roof). Take away enough on a
   side and that side sags, creaks, dust falls, and then the roof comes down there; take away enough in all and the
   whole house falls in on itself, in the direction it was weakest. A second or two of warning, always the same on every page.
4. What falls hits: whoever is under it is killed or badly hurt (somebody at the edge less), the creature is hurt and pinned for a moment.
   What is left is a heap one can climb over, hide behind, dig a way through, with loot and missions still reachable or moved out.
5. Sizes: barn, cabin, farmhouse, silo, sheds, whatever fix/plenty adds. Dust, sound, shaking ground, a fire under it burns on.

## B. Trees
1. An axe fells any tree (298): a notch that grows on the side that is struck, chips, a sound that changes, a number of blows by the
   thickness; it leans, cracks, and falls away from the notch (and the slope, and its lean). Dead ones are quicker. Other tools do not fell.
2. The creature can bash any tree over if it takes the time: more blows for thicker ones.
3. The fall is real: it turns about its stump, gathers speed, brushes past or hangs in other trees (never through them), breaks its top off,
   knocks thin ones over, comes to lie on ground, water, rocks, a roof (which it breaks: A). Then it is a log: solid, walked on, crawled
   under, hidden behind, a bridge if it lies over a stream.
4. Whatever is under it dies or is badly hurt, people, creature and animals; a shout of warning by AI people, they step aside.
5. The creature up in a tree comes down with it: hurt, on the ground for a moment.
6. Trees by a river can no longer be pushed over (the snag's push goes, for people and creature): felling is the only way there
   (the creature bashes it like any other). The words, the hints, the AI and the tests that push are changed.

## C. The creature and falling
It never goes limp or is hurt from a jump or from falling however far; it lands heavily. Only a leap INTO a tree (or being
under what falls) does that.

## For all of it
Host decides, everybody sees the same thing at the same moment; late joiners, a new host and saved nights get the world as it is.
Small messages (what, where, which way, when) and the same sum on every page, not positions of planks. Phones keep their speed:
measured with ten trees and three houses down. AI people and creature walk round, over and through what has changed. Checked
from outside, frame by frame, and in both kinds of eyes.

## What is built (messages 298, 301)
Files: 88t-trees (rules), 88ta-tree-looks (pictures), 88u-down (rules), 88ua-down-looks (pictures). Tests: test-trees-fall,
test-houses-fall. Pictures: `node scripts/shots-falling.mjs only=cut,fall,run,beat,house,cabin,barn` (SEA=1: winter).
- **Trees.** One list (TREEF) of what is cut and what is down. The chunks leave a felled tree out, so everything that asks for trees
  knows; the lying trunk is a log like the others (natSolid). Blows of an axe: `treeBlows`, about half a minute for a trunk of 20 cm, a minute for
  30 cm, more for a giant (messages 382 to 384); every person who helps adds their own blows, tired ones less; what is cut stays cut. A machete only up
  to 12 cm. It falls away from the side that was cut, turned a little when a thick trunk is in the way; thinner ones it takes along; with
  no free way it lodges in the other. Dead trees over the water are cut, or beaten by the creature, never pushed.
- **The creature and trees.** Only what is dead and weak (`treeWeak`: thin, far over, or rotten: grey wood without bark, bare limbs, about half of the
  dead ones) and only with a straight charge or both fists or a boulder, twice at least (`TREEHIT`), so it cracks first. A living tree is shaken. The
  computer's creature does it only when somebody stands where the tree would fall, and seldom (`treeReason`).
- **Nowhere to hide.** A creature up in a tree that is cut comes down with it, hurt and stunned; the computer's feels the axe and mostly
  leaves in time (`treeNerve`). In Hunt the computer's people with a gun shoot it there, those with an axe chop (up to four at a trunk), the
  others keep clear (`huntTree`). Bullets go through walls, tin and boards and stop at trunks, stone and earth: test-nowhere-safe shoots at it from a ring of places in each spot.
- **Houses.** `downLeft` is what still carries: outer walls by length, inner ones for less than half, the barn's posts. Under .52 of it (or one
  whole side gone and under .7) it comes down: 1.5 s of groaning and shaking, then the fall. A heavy tree on the roof counts as well.
  From then on the place is of kind 'xbarn', 'xcabin', 'xhouse', which nothing takes for a building; `ruinTop` is the heap.
  The creature needs half a minute or more for one, somebody with an axe several minutes; a crowbar does it slower still.
- **Cheap.** At most 44 trunks lie about (the oldest goes where nobody is within 60 m), at most two heaps near the eye have their own mesh,
  the others share one of two for their kind. Jobs that take long are done a few milliseconds a frame.
- **Not built.** The silo stands whatever happens to its walls (its roof and stairs break). The computer's people do not use a felled tree as a
  bridge (natural logs and the dead trees over the water they do). A kept night looked at later shows its bodies, not the fallen trees or
  houses (nor did it show the holes before). The snow on a roof is gone from the first hole on, as before.

## Wells, pits and holding on (owner messages 444, 447, 448)
- `22h-wells.js`: a well is a hole 14 m deep (WELL). Broken it leaves a pit twice as wide, for the whole night. Nothing extra goes over the wire: the hole follows from the well being broken. `surf` knows the bottom; creatures stand over it (`surf.nh`), only their feet go in.
- Creatures do not fit. An AI one walks round it; who plays one may put a foot in. Faster than 3.4 m/s with its middle over the pit it falls its length (`45c-cling.js`, moveBody).
- `45c-cling.js`: holding on to an edge (wells, pits, the end of the world). CLG has all numbers. Goes over the wire in slot 12 of packCross.
- Tests: test-wells (parts). Pictures: shots-wells.
