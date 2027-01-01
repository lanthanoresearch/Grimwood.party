/* ===== The same land at every amount of places (owner message 383; docs/work/places.md) =====
   "The only difference when you turn up the density of objects would be like the man-made objects ... It doesn't really change the
   density of the forest in general or of the landscape."
   Until now the amount (opt.nb) also chose the hills' cliffs, the rivers and ponds, and which kind of wood stood where: Few and A lot of
   the same seed were two different woods. With the mark opt.dens 3 (20c DENS_V) the land is always made as it is at Normal: its
   regions, cliffs, water, road, trails, fields, bridges, fallen trunks, boulders. Only then the amount says what people built on it:
   at None and Few some of the places of that land were never built (their clearing stays, a glade among the trees), above that others
   are added (20c), and those keep off what was there first. A tree or a rock is missing only where something stands, or a way to its
   door runs. */
const LAND1 = 1, LANDNB = 2;      // the steps of the older scales the one land is made with: those of Normal
/* a place that was never built: the wood round it is what it would have been */
const GLADE = {barn: 'glade1', wreck: 'glade2', lamp: 'glade3', camp: 'glade4', cabin: 'glade5', house: 'glade6'};
for (const k in GLADE) RT[GLADE[k]] = RT[k];
/* what is there before anybody builds: taken as [x, z, radius], and the boulders */
const FIRSTL = {taken: [], rocks: []};
/* the places of Normal find their level ground (22g) before any of them is left out: where one goes to, and its trails with it, hangs on
   which others there are */
function landSettle(sites) { for (const r of sites) { r.h = hFeat(r.x, r.z); r.set = 1; if (!siteWalk(r.x, r.z, r.h, r.R)) siteSettle(r, sites) } }
/* called when the water, the road and the trails are there, with the places of Normal, and before any is added or left out */
function landFirst(sites, v) {
  PROPS = []; PGRID = new Map(); PCH = new Map(); PLIGHTS = []; ROCKC = [];
  const taken = [], R = rng((SEED * 48611 + 29) >>> 0); spansBuild(R, sites, taken);
  const free = (x, z, r) => hypot(x, z) > 20 && rimDist(x, z) < -30 && taken.every(t => hypot(t[0] - x, t[1] - z) > t[2] + r) && sites.every(s => hypot(s.x - x, s.z - z) > (s.R || 8) + r + 4) && !CLIFFS.some(C => abs(hypot(x - C.x, z - C.z) - C.R) < 9 + r) && waterAt(x, z) == null;
  const slope = (x, z) => abs(hPre(x + 2, z) - hPre(x - 2, z)) + abs(hPre(x, z + 2) - hPre(x, z - 2));
  /* rock outcrops, and fallen rock at the foot of every cliff (as 22-props has them for a night without the mark) */
  for (let k = 0; k < 16; k++) for (let i = 0; i < 30; i++) {
    const a = R() * TAU, d = 90 + R() * (WORLD_R - 150), x = cos(a) * d, z = sin(a) * d; if (!free(x, z, 10) || slope(x, z) >= 2.2) continue;
    ROCKC.push({x, z, r: 6 + R() * 10, n: 3 + (R() * 6 | 0), s: 1 + R() * 1.6, seed: R() * 1e6 | 0}); taken.push([x, z, 10]); break;
  }
  FIRSTL.big = ROCKC.slice();
  for (const C of CLIFFS) for (let i = 0; i < 9; i++) {
    const t = (R() - .5) * 2 * C.hs * .85, a = C.a + t, rr = C.R + C.up * (4 + R() * 6);
    ROCKC.push({x: C.x + cos(a) * rr, z: C.z + sin(a) * rr, r: 3 + R() * 4, n: 2 + (R() * 3 | 0), s: .8 + R() * 1.2, seed: R() * 1e6 | 0});
  }
  CRAGS = []; if (v > 3) landCrags(taken, free);   /* rock formations and shallow caves (22i) */
  FIRSTL.taken = taken; FIRSTL.rocks = ROCKC;
}
/* may a place whose own ground reaches f metres stand at (x, z)? Not on a bridge or its end, a crossing, or among boulders */
const landFree = (x, z, f) => !spNear(x, z, f + 3) && !natNear(x, z, f + 2) && !FIRSTL.big.some(C => hypot(C.x - x, C.z - z) < C.r + f + 3) && !FIRSTL.taken.some(t => hypot(t[0] - x, t[1] - z) < t[2] + f + 2);
/* which places of Normal were never built: at None all but the camps, at Few about every second */
function landLess(lv) {
  if (lv > 1) return;
  for (const r of REGL) if (r.S && (lv ? hsh(r.i, r.j, 19) < .5 : r.t != 'camp')) { r.S = false; r.wa = 1; r.t = GLADE[r.t] || r.t }
}
