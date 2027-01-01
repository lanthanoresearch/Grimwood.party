# Better endings (owner messages 403, 408)

Finished: everybody dead (finTaken), the monster killed (finKilled), morning and all pieces found (finMorning), the hunt is over (finGone).
Not changed on purpose: last one alone, nobody got out, by car. In their strips nothing clipped; a lit torch that lies about no longer stands
before the lens there either. Not touched: the helicopter (finFlown, finHeli, finSit).

- `92a-endings.js`: where everybody and the camera stand. `92aa-ending-acts.js`: how they act.
- A monster's acting is a movement in `FMOV` (key: 46e), chosen by `m.fin = {k, t, v}`. `FIN_KIND` has each kind's: distance, movement, when it goes, sounds.
- Ways on foot and in the air are worked out whole beforehand (`finTrail`, `finFly`) and read by the time: the same on every page.
- What a film changes on anybody (shape, wings, light, tool, pose) is kept by `finKeep` and put back by `finBack`; the record of the night is made
  of the night, not of the film (`keptPack`).
- The camera leaves out spots with a crown, a young tree, a close trunk, another body or a burning torch before the lens.
- Pictures: `scripts/shots-endings.mjs`. Test: `scripts/test-endings.mjs` (all four kinds; bodies as well as the camera).

Not perfect
- In deep water and in a house the plain sunrise still shows.
- On a steep slope the Beast's walk lifts all of it for a frame or two at a high step: that is the rig's, in the night as well (11-rig, `rz`).
- The Skinwalker has one dead figure as its person: it cannot wear the look of whoever it killed.
