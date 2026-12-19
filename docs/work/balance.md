
# Spec: balance (body size shapes the stats; a monster people can kill)

## Owner's words (verbatim, message 64 in docs/OWNER_REQUESTS.md)
"Make sure that scaling your person's height and weight has effect on the attributes or whatever, like his speed and stamina and
stuff like that. Thicker person means he's going to be stronger, but a little bit slower. Taller means he's going to be faster, but
maybe a little bit more unsure of his feet or a little bit not as strong. I don't know. Just scale it."
"Make sure the monster is significantly easier to kill so that it's possible that people can kill it, but that the life will fill
all the way back up."

## Work
1. Body size feeds the live stats (39-stats.js heroStatsOf, cached by kit plus feats: add height and build to the cache key).
   - Heavier/thicker build: more strength (melee damage, carry, shove, struggle-free, resist knockdown), a little slower top speed
     and acceleration, a little more stamina drain when sprinting.
   - Taller: longer stride so a little faster, sees over tall grass (maps.md), a little less sure-footed (balance recovery,
     stumble chance on rough ground; motion.md), a little less strength than the same build shorter.
   - Shorter/lighter: hides better in tall grass, quieter, nimbler turns, less strength.
   - Effects are modest (about +/-8% at the slider extremes, none at the middle) so no shape is a trap. Show them in customize
     next to the sliders, the same way feats and kit show their stat deltas, in the chosen units. Bots and random characters
     get them too. Feats stay the main way to spend points; "Build from scratch" starts with no feat points spent.
2. The monster can really be killed by people who work together, and its life refills.
   - Tune the monster's life, armour and the hunters' damage (guns, fire, blades, clubs, traps, falls, drowning) so a group
     that coordinates (see strategies.md) can kill it in a normal night; a lone hunter rarely can. Measure with scripted
     balance runs (several team sizes, AI and scripted hunters) and record the numbers in this file: target roughly a third
     to half of evenly matched nights end with the monster dead when the hunters fight back well.
   - Its life regenerates all the way back to full when it is left alone for a while (after a short delay with no damage,
     faster while feeding or hidden), so hit-and-run alone is not enough; the HUD shows it filling.
   - Two monsters: same rules for each.
3. Tests: a stats test (height/build extremes produce the expected signed deltas, the middle is neutral, live update while
   customizing, kit dropped changes stats live), and a balance harness that prints win rates and time to kill.
