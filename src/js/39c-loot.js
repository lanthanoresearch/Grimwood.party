/* ===== What lies where (owner message 225: "if you have a normal world, there should be a couple things in each building, maybe
   stuff by lights, not very much laying around in the wilderness; very scarce: hardly anything at all; very populated: tons of
   stuff in the houses, and stuff in the wilderness a lot more often") =====
   39c-amounts gave every group a fixed number for the whole woods, so with a few buildings one was full and the next one empty.
   Here each PLACE gets its things: LOOT_N says how many a place of its kind holds at each amount, LOOT_G how much of that is
   weapons, ammunition, medical, gear and lights. Each group brings its own amount (nw na nm ng nl), so with weapons at Few
   and medical at A lot a house is full of medicine and there is hardly a weapon in it. More buildings: more things in all.
   Where: hand-picked spots (LOOT_S) on tables, shelves, beds, seats, hay and floors, leaned against a wall, by the door;
   out in the woods at the foot of a tree, beside a path, on a stump or along a log.
   All of it comes from the seed, the same on every page, so nothing of it is ever sent. The host marks the night's setup
   (opt.loot, castNight): a night of a host on an older page has no mark and is filled the way that page fills it. A guest on an
   older page is told the things once (lootTell). */
const LOOT_V = 4/* 2: maps too (36d mapLoot); 3: more ammunition (LOOT_AM); 4: nobody's favourite places, and two guns keep their distance (LOOT_GE, apart) */, LOOT_ID = 300000, lootOn = o => amtOn(o) && o.loot >= 1;
const LGK = ['nw', 'na', 'nm', 'ng', 'nl'];
/* things at a place of this kind, at Few, Normal, Many and A lot. wild: in the whole of the woods */
const LOOT_N = {
  house: [.35, 2.5, 5.2, 12], cabin: [.3, 2.3, 4.2, 9], barn: [.35, 2.4, 4.8, 10.5],
  camp: [.12, 1.2, 2.4, 4.5], wreck: [.12, 1.2, 2.3, 4], lamp: [.1, .95, 1.8, 3],
  lamppost: [.02, .62, 1.1, 1.9], fire: [.03, .5, 1.1, 2], car: [.04, .55, 1.4, 2.6], silo: [.1, 1, 1.4, 2], farm: [.02, .35, 1, 2], picnic: [.02, .3, 1, 2], bench: [0, .04, .25, .7], spot: [0, .1, .45, 1],
  wild: [1, 7, 48, 340],
};
/* the same for a night with many more places (opt.dens, 20c): Few and Normal are kinder ("I'm barely finding anything"), and with Many and
   A lot there is something wherever you look, also at the small places and out in the wild */
const LOOT_N2 = {
  house: [1.6, 4.2, 7, 11.5], cabin: [1.2, 3.4, 5.4, 8], barn: [1.4, 3.8, 6.2, 9.5],
  camp: [.8, 1.9, 3, 4.5], wreck: [.7, 1.8, 2.8, 4], lamp: [.5, 1.4, 2.2, 3],
  lamppost: [.1, .8, 1.3, 1.9], fire: [.25, .9, 1.4, 2], car: [.35, 1.1, 1.8, 2.6], silo: [.6, 1.2, 1.6, 2], farm: [.25, .8, 1.4, 2], picnic: [.15, .7, 1.3, 2], bench: [0, .08, .3, .7], spot: [.12, .4, .8, 1.2],
  wild: [12, 45, 130, 380],
};
let LOOT_T = LOOT_N;
/* what a place's things are: weapons, ammunition, medical, gear, lights (each row adds up to 1). From mark 3 on there is LOOT_AM times as much
   ammunition on top, since there is a third kind of gun to feed, and more of it is the rifle's (owner message 487) */
let LOOT_AM = 1;
/* From mark 4 on a barn, a silo or a wagon holds much the same as a house: until then a silo was three quarters weapons and a barn had twice a
   house's (owner message 491: native to buildings, never in clumps, not unfair) */
const LOOT_GE = {barn: [.25, .19, .2, .13, .23], silo: [.27, .19, .2, .12, .22], farm: [.2, .15, .24, .13, .28], wild: [.07, .07, .32, .15, .39]};
const LOOT_G = {
  house: [.21, .19, .23, .13, .24], cabin: [.21, .19, .23, .13, .24], barn: [.41, .18, .12, .10, .19],
  camp: [.21, .20, .20, .13, .26], wreck: [.20, .23, .21, .12, .24], lamp: [.14, .14, .26, .12, .34], silo: [.75, .1, .05, .05, .05], farm: [.45, .1, .15, .1, .2],
  0: [.14, .13, .26, .13, .34], wild: [.13, .08, .29, .14, .36],
};
/* of each group: how often each kind (a thing of its own kind's number as near as can be, counted over all the woods), and
   where it rather lies */
const LOOT_K = {
  nw: {knife: 2.7, bat: 2.4, bar: 2.4, axe: 2.3, machete: 2, fork: 1.7, spear: .8, revolver: 2.2, shotgun: 2.05, rifle: 1.6}, na: {rounds: 1.15, shells: 1, rrounds: .8/* (1.1 from mark 3 on: lootItems) */, fshell: .45}, nm: {tq: 1.1, med: 1},
  ng: {decoy: 6, helm: 2.6, nvg: .7, thg: .7}, nl: {torch: 1.25, flash: 1, flare: .75},
};
const LOOT_LIKE = {barn: {fork: .7, machete: .4, axe: .3, shells: .3, knife: -.4, bat: -.4}, house: {knife: .7, bat: .5, shotgun: .4, med: .2, flash: .2, fork: -1.2, spear: -1.2}, cabin: {rifle: .5, rrounds: .4, axe: .5, knife: .4, machete: .3, shells: .2, fork: -.8, spear: -.4}, wreck: {bat: .5, bar: .5, flare: .5, revolver: .3, flash: .4, fork: -2, spear: -2}, car: {bar: .6, bat: .4, flare: .5, flash: .4, fork: -2, spear: -2},
  camp: {torch: .5, axe: .4, knife: .4, machete: .3, flare: .3, fshell: .3}, fire: {torch: .8, axe: .4}, silo: {shotgun: 1, revolver: 1, rifle: 1.4}, lamppost: {torch: .3, tq: .2}};
/* half its length (what lies flat only fits where there is room for it), and how far its middle is over what it lies on */
const LOOT_H = {torch: .36, bar: .38, axe: .44, shotgun: .55, rifle: .58, fork: 1, bat: .40, machete: .31, spear: .98}, LOOT_UP = {map: .012, fkit: .022, walkie: .02, tq: .03, med: .05, rounds: .05, shells: .05, rrounds: .05, helm: .06, nvg: .04, decoy: .04, flash: .027, revolver: .024, torch: .04, bar: .022, axe: .022, bat: .03, machete: .018, knife: .016, spear: .026, thg: .04, flare: .018, fshell: .05, fork: .04, shotgun: .026, rifle: .026};

/* ---- the spots of each place ----
   [side, forward, height (null: the ground), room, turned, corner of the house]
   room: 1 a small thing, 2 also a torch, a crowbar or an axe, 3 anything, laid the way it is turned; 9 leaned against the wall it is turned to */
const Pi2 = PI / 2, LSC = {
  /* the bench, the hay, the floor, the walls */
  barn: [[2.5, -4.85, .49, 1], [3.2, -4.5, .49, 2, 0], [2.55, -3.95, .49, 1], [3.25, -3.55, .49, 1], [2.55, -3.1, .49, 2, 0], [3.2, -2.55, .49, 1],
    [-2.6, -4.9, .54, 1], [-.85, -4.88, 1.08, 1], [-1.95, -3.98, 1.08, 1], [-4.5, -1.6, 0, 9, -Pi2], [-4.5, -2.7, 0, 9, -Pi2], [-4.5, 3.4, 0, 9, -Pi2], [-4.5, 4.5, 0, 9, -Pi2], [4.5, -.8, 0, 9, Pi2], [4.5, 3.2, 0, 9, Pi2], [4.5, 4.4, 0, 9, Pi2], [1.5, -6.5, 0, 9, PI],
    [-3.6, .6, 0, 2, 0], [3.6, 5.1, 0, 2, 0], [-3.2, 5.3, 0, 1], [1.0, -5.9, 0, 1], [.7, -1.5, 0, 1], [-1.5, 1.3, 0, 3, .6], [1.9, 1.7, 0, 1], [-1.0, -2.7, 0, 1], [3.5, .5, 0, 1], [2.1, 5.6, 0, 1], [-1.2, 4.2, 0, 2, 1.2]],
  /* the table, the bed, the floor, by the door */
  cabin: [[-1.95, -1.8, .75, 1], [-1.6, -1.42, .75, 1], [-2.0, -1.0, .75, 2, 0], [-1.6, -.58, .75, 1], [1.7, -2.3, .65, 2, .2], [1.55, -1.62, .65, 1], [-1.2, .4, .28, 1],
    [2.52, -.45, .035, 9, Pi2], [2.52, .55, .035, 9, Pi2], [-2.52, 1.75, .035, 9, -Pi2], [-2.52, 2.5, .035, 9, -Pi2], [1.35, 3.12, .035, 9, 0], [-.35, -3.12, .035, 9, PI],
    [.35, -2.75, .035, 2, 0], [.5, -1.3, .035, 1], [-2.25, .75, .035, 1], [-1.75, 2.55, .035, 2, Pi2], [1.45, 2.4, .035, 1], [1.45, .5, .035, 1], [.2, .9, .035, 1], [-.5, -.35, .035, 1], [-1.35, 1.5, .035, 1], [1.5, 4.2, null, 2, Pi2], [-1.75, 4.3, null, 1]],
  /* in the tent, on the crate, on the log, round the fire */
  camp: [[.35, .45, .025, 1], [.3, -.45, .025, 2, 0], [-.52, .45, .08, 1], [1.5, 1.7, .4, 1], [3.55, 1.4, .39, 1], [4.2, 1.22, .39, 1], [2.05, 1.05, null, 1], [3.95, -.25, null, 1], [1.95, -.75, null, 2], [2.9, -1.25, null, 2], [.1, 2.3, null, 1], [4.7, .5, null, 1], [-1.9, .9, null, 2]],
  /* on the seats, the hood, the boot; on the ground beside the doors */
  wreck: [[.3, .08, .72, 1], [-.3, .08, .72, 1], [.3, -.7, .72, 1], [-.3, -.7, .72, 1], [.1, 1.35, 'c', 2, Pi2], [-.3, 1.75, 'c', 1], [.15, -1.72, 'c', 2, Pi2], [1.6, -.7, null, 1], [1.45, 1.75, null, 2], [-1.5, .4, null, 1], [-1.45, -1.5, null, 2], [.4, -3.0, null, 1], [-.5, 3.0, null, 1]],
  /* on the bench under the lamp, round its foot */
  lamp: [[1.58, -.4, .45, 1], [1.58, .2, .45, 2, 0], [1.58, .8, .45, 1], [.1, 1.05, null, 1], [-.6, .55, null, 2], [.55, -.6, null, 1], [-.3, -.95, null, 1], [.75, 1.75, null, 2]],
  lamppost: [[.1, .75, null, 1], [-.55, .45, null, 2], [.6, .3, null, 1], [.3, 1.35, null, 2], [-.5, -.5, null, 1], [.45, -.6, null, 1]],
  fire: [[-.45, 1.58, .44, 1], [.4, 1.58, .44, 1], [1.35, .5, null, 1], [-1.3, .35, null, 2], [.85, -1.2, null, 1], [-.7, -1.25, null, 2]],
  picnic: [[-.55, .12, .78, 1], [0, -.1, .78, 2, Pi2], [.55, .1, .78, 1], [1.5, .3, null, 1], [-.3, .62, .47, 1]],
  bench: [[-.5, .05, .47, 1], [.35, .05, .47, 2, Pi2], [1.35, .3, null, 1]],
  carFlip: [[1.5, .4, null, 1], [-1.5, -.6, null, 2], [.4, 2.9, null, 1], [-.3, -2.9, null, 1]],
  pickup: [[.25, -1.1, .71, 1], [-.2, -1.65, .71, 2, 0], [1.35, .3, null, 1], [-1.4, .5, null, 2], [.2, -3.0, null, 1]],
  wagon: [[.55, .7, .97, 3, 0], [.5, -.7, .97, 1], [-.4, 1.2, .97, 1], [1.6, .4, null, 1]],
  tractor: [[-1.35, .1, null, 2], [1.4, .2, null, 1], [.2, 1.9, null, 1]],
  spot: [[1.35, .35, null, 1], [-1.3, .7, null, 2], [.5, 1.5, null, 1], [-.4, -1.55, null, 1]],
};
/* the farmhouse: what stands on its furniture (FARMH_IN, 22f), its mantel, floors, walls and porch; the last one says which room */
LSC.house = (() => {
  const S = [], F = FARMH.fl, H = {table: .815, cupboard: 1.195, bed: .6, daybed: .5, crate: .36, chair: .47, rocker: .455, stove: .87};
  const ON = {table: [[-.2, -.75, 1], [.18, -.38, 1], [-.12, .02, 1], [.05, .55, 2, 0]], cupboard: [[-.36, 0, 1], [0, .02, 1], [.36, 0, 1]], bed: [[-.12, .1, 2, .15], [.05, -.42, 1]], daybed: [[.1, .4, 2, 0], [.1, -.4, 1]], crate: [[0, 0, 1]], chair: [[0, .03, 1]], rocker: [[0, .05, 1]]};
  for (const [k, u, w, a] of FARMH_IN) for (const [x, z, fit, t = 0] of ON[k] || []) { const U = u + x * cos(a) + z * sin(a), V = w - x * sin(a) + z * cos(a); S.push([U, V, F + H[k], fit, t + a, w > -.4 && k != 'cupboard' || w > 0 ? 'A' : U < .6 ? 'B' : 'C']) }
  /* the two open boards of the shelf at the height of a hand */
  const [, su, sw, sa] = FARMH_IN.find(f => f[0] == 'shelf'); for (const [x, y] of [[-.36, .69], [.3, .69], [-.28, 1.30], [.34, 1.30]]) S.push([su + x * cos(sa) + .08 * sin(sa), sw - x * sin(sa) + .08 * cos(sa), F + y, 1, 0, 'A']);
  S.push([3.24, .72, 1.49, 1, 0, 'A'], [3.24, 1.68, 1.49, 1, 0, 'A']);
  S.push([1.3, 4.6, F, 1, 0, 'A'], [-3.3, 4.45, F, 1, 0, 'A'], [-1.35, 3.9, F, 1, 0, 'A'], [.3, 1.6, F, 1, 0, 'A'], [2.55, .45, F, 1, 0, 'A'], [-1.6, 4.76, F, 9, 0, 'A'], [1.36, 4.76, F, 9, 0, 'A'], [3.56, 2.3, F, 9, Pi2, 'A']);
  S.push([-2.3, -3.2, F, 2, 0, 'B'], [-.05, -1.0, F, 1, 0, 'B'], [-1.6, -4.5, F, 1, 0, 'B'], [-1.7, -2.3, F, 1, 0, 'B'], [.48, -1.95, F, 9, Pi2, 'B'], [-.45, -.54, F, 9, 0, 'B']);
  S.push([3.3, -2.05, F, 1, 0, 'C'], [2.0, -.8, F, 1, 0, 'C'], [2.3, -2.6, F, 1, 0, 'C'], [1.15, -3.7, F, 1, 0, 'C'], [.72, -2.2, F, 9, -Pi2, 'C'], [3.56, -3.75, F, 9, Pi2, 'C']);
  S.push([-2.5, 5.45, F, 1, 0, 'P'], [2.9, 5.4, F, 1, 0, 'P'], [1.45, 5.15, F, 9, PI, 'P'], [-2.9, 6.3, F, 2, Pi2, 'P']);
  return S;
})();

/* ---- where things lie, for what grows and rolls about: no rock, log or fern on top of them (20-world chunk, tile) ---- */
let LOOTG = new Map(), LOOT_B = null;
function lootMark(x, z, q) { const k = floor(x / 8) * 4096 + floor(z / 8); let a = LOOTG.get(k); if (!a) LOOTG.set(k, a = []); a.push([x, z, q]) }
/* is something lying within r of here? (q 1: only what does not lie on a stump or by a log, which are what they are because of it) */
function lootAt(x, z, r, q = 0) {
  if (!LOOTG.size) return false;
  for (let j = floor((z - r) / 8); j <= floor((z + r) / 8); j++) for (let i = floor((x - r) / 8); i <= floor((x + r) / 8); i++) for (const p of LOOTG.get(i * 4096 + j) || []) if (!(q && p[2]) && hypot(p[0] - x, p[1] - z) < r) return true;
  return false;
}
/* open ground: dry, no trunk, nothing solid there */
function lootFree(x, z) {
  if (rimDist(x, z) > -25 || waterAt(x, z) != null) return false;
  const i = floor(x / TS), j = floor(z / TS); for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { const t = treeAt(a, b); if (t && hypot(t.x - x, t.z - z) < t.r * 1.15 + .2) return false }
  return !propCollide([x, terrainH(x, z) + .05, z], .16, {});
}
const lootSlope = (x, z) => hypot(terrainH(x + .3, z) - terrainH(x - .3, z), terrainH(x, z + .3) - terrainH(x, z - .3)) / .6;
/* a thing k on the ground here, turned yaw: right on the slope; null where it is too steep, or one end of it would be in something */
function lootLay(k, x, z, yaw) {
  const h = LOOT_H[k]; if (lootSlope(x, z) > (h ? .55 : .38)) return null;
  if (!h) return {p: [x, terrainH(x, z) + LOOT_UP[k], z], yaw};
  const u = sin(yaw), w = cos(yaw), y = [-1, 0, 1].map(s => terrainH(x + u * h * s, z + w * h * s)); if (h > .3 && !(lootFree(x + u * h, z + w * h) && lootFree(x - u * h, z - w * h))) return null;
  return {p: [x, max(y[1], (y[0] + y[2]) / 2) + LOOT_UP[k], z], yaw, d: norm([u, (y[2] - y[0]) / (2 * h), w])};
}

function lootItems(o) {
  LOOTG = new Map(); LOOT_B = ITEMS; LOOT_T = o.dens >= 1 ? LOOT_N2 : LOOT_N; LOOT_AM = o.loot >= 3 ? 1.45 : 1; LOOT_K.na.rrounds = o.loot >= 3 ? 1.1 : .8;
  const its = o.items || {}, off = k => its[k] === false || (k == 'flare' || k == 'fshell') && (o.fg == null || k == 'fshell' && !fgOn(o)) || o.guns === false && (GUNS[k] || AMMO_FOR[k]), KS = LGK.map(g => Object.keys(LOOT_K[g]).filter(k => !off(k))), LV = LGK.map((g, i) => KS[i].length ? amtLv(o, g) : 0), full = amtLv(o, 'na') > 0;
  /* (the old gun crates keep what 40b laid in them: all of it, or at Few now and then something) */
  const crate = i => LGK.some((g, j) => LOOT_K[g][i.k] && LV[j] && (LV[j] > 1 || hsh(i.id, 5, 889) < .3)) && GCRATES.some(c => hypot(c.x - i.p[0], c.z - i.p[2]) < .8);
  ITEMS = ITEMS.filter(i => !LGK.some(g => LOOT_K[g][i.k]) || crate(i)); let id = LOOT_ID;
  const put = (k, q, on) => { id++; ITEMS.push({id, k, ...q, ...(k == 'torch' ? {fuel: 300, lit: 0} : k == 'flare' ? {fuel: HFL.T, lit: 0} : k == 'fshell' ? {n: 1} : AMMO_FOR[k] ? {n: AMMO_N[k][2]} : GUNS[k] ? {ammo: full ? GUNS[k].cap : 0} : {})}); lootMark(q.p[0], q.p[2], on) };
  const ev = o.loot >= 4, want = (t, G_ = ev && LOOT_GE[t] || LOOT_G[t] || LOOT_G[0]) => LV.map((lv, g) => lv ? G_[g] * LOOT_T[t][lv - 1] * (g == 1 ? LOOT_AM : 1) : 0);

  /* every place: [kind of place (how much), spots, its own frame (to the world, turned, height), a number of its own] */
  const L_ = {};
  /* (gu, gw: a car or a wagon lies as the land does, 22-props propLay) */
  const add_ = (t, S, W, yaw, y, n, gu = 0, gw = 0) => (L_[t] = L_[t] || []).push({S, W, yaw, y, n, gu, gw, h: hsh(n, 7, 881)});
  REGL.forEach((r, i) => { if (r.S && rimDist(r.x, r.z) < -40) add_(r.t, LSC[r.t], (u, w) => toW(r, u, w), r.yaw, r.h, i) });
  for (const p of PROPS) {
    const lit = PLIGHTS.includes(p), k = p.k, t = k == 'lamppost' ? lit && k : k == 'fire' || k == 'fireCold' ? 'fire' : k == 'car' || k == 'carFlip' || k == 'pickup' ? 'car' : k == 'wagon' || k == 'tractor' ? 'farm' : k == 'silo' || k == 'picnic' || k == 'bench' ? k : ['well', 'tower', 'stand', 'grave', 'outhouse', 'sign'].includes(k) ? 'spot' : null;
    if (!t || p.ri || p.off) continue; const far = k == 'tower' ? 1.6 : k == 'outhouse' ? 1.25 : 1;
    add_(t, t == 'silo' ? [[sin(lerp(SILO.a1, SILO.a2, .72)) * 2.95, cos(lerp(SILO.a1, SILO.a2, .72)) * 2.95, SILO.H + .02, 1], [-.5, .3, 'g', 1], [.6, .5, 'g', 1]] : k == 'car' ? LSC.wreck : (LSC[k] || (t == 'fire' ? LSC.fire : LSC.spot)).map(s => far != 1 ? [s[0] * far, s[1] * far, ...s.slice(2)] : s), (u, w) => pW(p, u, w), p.yaw, p.y, 1000 + p.id, p.gu || 0, p.gw || 0);
  }
  /* how many of each group and kind there should be by now, less how many there are: the next one is what is most wanting. So the numbers
     come out even over the woods, and two houses are still not alike */
  const dG = LV.map(() => 0), dK = {}; for (const g of LGK) for (const k in LOOT_K[g]) dK[k] = 0;
  /* mark 4: how close the next one of its sort already lies, 1 right here to 0 far enough away: any gun for a gun, else its own kind; for a group, any of
     that group. How far is enough follows from how many of them there will be in these woods */
  const LAID = {}, TOT = LV.map(() => 0); if (ev) for (const t in LOOT_T) if (L_[t]) want(t).forEach((e, g) => TOT[g] += e * L_[t].length);
  const WA = PI * WR * WR, sort_ = k => GUNS[k] ? 'gun' : k, laid = (k, p) => { for (const q of [sort_(k), LGK.find(g => LOOT_K[g][k])]) (LAID[q] = LAID[q] || []).push(p) };
  const apart = (q, n, p) => { if (!LAID[q]) return 0; const D = clamp(.75 * sqrt(WA / max(3, n)), 30, 420); let m = D; for (const a of LAID[q]) m = min(m, hypot(a[0] - p[0], a[2] - p[2])); return 1 - m / D };
  const kind = (g, like, n, j, have, at) => {
    const K = KS[g], W = k => LOOT_K[LGK[g]][k] * (ev && GUNS[k] ? 1.4/* (as many guns as before: no place has more than its share of them now) */ : 1), s = K.reduce((a, k) => a + W(k), 0); for (const k of K) dK[k] += W(k) / s;
    return K.map(k => [dK[k] + (like[k] || 0) + .5 * hsh(n, j * 13 + g, k.charCodeAt(0) * 31 + k.length) - (have[k] ? .7 : 0) - (at ? 1.1 * apart(sort_(k), TOT[g] * (GUNS[k] ? K.reduce((a, q) => a + (GUNS[q] ? W(q) : 0), 0) : W(k)) / s, at) : 0), k]).sort((a, b) => b[0] - a[0]).map(q => q[1]);
  };
  for (const t in LOOT_T) {
    const A = L_[t]; if (!A) continue; const E = want(t), m = E.reduce((a, b) => a + b, 0); if (!m) continue;
    const like = ev && t == 'silo' ? {} : LOOT_LIKE[t] || {}, dP = LV.map(() => 0), sp = m < 1 ? 1 : clamp(m * .8, 1, 4);
    A.sort((a, b) => a.h - b.h);
    A.forEach((P, i) => {
      /* the number of things: spread evenly over the places of this kind, so that all of them together hold what they should */
      const n = floor(m + ((i + hsh(P.n, 1, 883)) / A.length - .5) * sp + .5); E.forEach((e, g) => { dP[g] += e; dG[g] += e });
      const c0 = P.W(0, 0), at = ev ? [c0[0], 0, c0[1]] : null, have = {}, hg = {}, used = [], rm = {}, free = P.S.map((s, j) => [s, hsh(P.n, j, 885)]);
      for (let j = 0; j < n; j++) {
        const gs = E.map((e, g) => [e ? dP[g] + .6 * dG[g] + .3 * hsh(P.n, j, 890 + g) - (m < 4 && hg[g] ? .6 : 0) - (ev && g == 1 ? .8 * apart('na', TOT[1], at) : 0) : -1e9, g]).filter(q => q[0] > -1e8).sort((a, b) => b[0] - a[0]);
        let done = 0;
        for (const [, g] of gs) {
          if (done) break;
          for (const k of kind(g, like, P.n, j, have, at)) {
            const h = LOOT_H[k] || 0, S = free.filter(([s]) => h ? s[3] == 9 && k != 'torch' || s[3] == 3 || s[3] == 2 && h < .5 : s[3] < 9).map(([s, q]) => [q + (rm[s[5]] || 0) * .8 - (h ? s[3] == 9 ? .8 : 0 : s[2] > .3 ? .45 : 0), s]).sort((a, b) => a[0] - b[0]);
            for (const [, s] of S) {
              const q = lootSet(P, s, k, h, P.n * 97 + j); if (!q) continue;
              if (used.some(u => h || u[4] ? hypot(u[0] - q.p[0], u[2] - q.p[2]) < .30 + (h + u[4]) * .45 && abs(u[1] - q.p[1]) < .7 : hypot(u[0] - q.p[0], u[2] - q.p[2]) < .30 && abs(u[1] - q.p[1]) < .3)) continue;
              put(k, q, 0); if (ev) laid(k, q.p); used.push([...q.p, q.lean ? .1 : h]); free.splice(free.findIndex(f => f[0] === s), 1); rm[s[5]] = (rm[s[5]] || 0) + 1; have[k] = hg[g] = 1; dK[k]--; dP[g]--; dG[g]--; done = 1; break;
            }
            if (done) break;
          }
        }
        if (!done) break;
      }
    });
  }
  lootWild(o, LV, KS, put);
  if (o.loot >= 2 && its.map !== false) mapLoot(LV[3], L_, put);   // (last, so that everything else lies where it always did)
}
/* a spot of a place for a thing of kind k: where exactly, and how it is turned (null: it does not go there) */
function lootSet(P, s, k, h, n) {
  const [u, w, y, fit, turn] = s, a = hsh(n, 3, 887), [x, z] = P.W(u, w), y0 = P.y + P.gu * u + P.gw * w;
  if (y == null) { const free = lootFree(x, z); return free ? lootLay(k, x, z, turn == null || !h ? a * TAU : P.yaw + turn + (a - .5) * .5) : null }
  if (fit == 9) {/* on end against the wall: its middle, h up and as far from the wall as it leans */
    const b = turn + (a - .5) * .25, q = P.W(u - sin(turn) * (.29 * h + .03), w - cos(turn) * (.29 * h + .03)); return {p: [q[0], y0 + y + .96 * h + .01, q[1]], yaw: P.yaw + b, lean: 1};
  }
  if (y == 'g') return {p: [x, max(P.y + siloGrain(u, w) + .02, terrainH(x, z)) + LOOT_UP[k], z], yaw: a * TAU};   // the grain in a silo
  const Y = y == 'c' ? carTop(w) + .02 : y; if (terrainH(x, z) > y0 + Y + .01) return null;   // sunk in a bank on this side
  const q = {p: [x, y0 + Y + LOOT_UP[k], z], yaw: h ? P.yaw + (turn || 0) + (a - .5) * .3 : a * TAU};
  if (h && (P.gu || P.gw)) { const t = q.yaw - P.yaw; q.d = norm([sin(q.yaw), P.gu * sin(t) + P.gw * cos(t), cos(q.yaw)]) }
  return q;
}

/* ---- out in the woods ---- */
function lootWild(o, LV, KS, put) {
  const N = LV.map((lv, g) => lv ? floor((o.loot >= 4 ? LOOT_GE : LOOT_G).wild[g] * (g == 1 ? LOOT_AM : 1) * LOOT_T.wild[lv - 1] + hsh(g, lv, 891)) : 0), all = []; N.forEach((n, g) => { for (let j = 0; j < n; j++) all.push([hsh(g, j, 892), g]) }); all.sort((a, b) => a[0] - b[0]);
  if (!all.length) return;
  const pick = (g, n) => { const D = LOOT_K[LGK[g]], w = k => D[k] * (GUNS[k] ? (o.loot >= 4 ? .2 : .45) : k == 'nvg' ? .4 : 1), s = KS[g].reduce((a, k) => a + w(k), 0); let v = hsh(n, 9, 893) * s; for (const k of KS[g]) if ((v -= w(k)) <= 0) return k; return KS[g][0] };
  const ok = (x, z) => !structAt(x, z) && lootFree(x, z) && !lootAt(x, z, 5) && !spNear(x, z, .4) && !natNear(x, z, .4) && !ROCKC.some(C => hypot(C.x - x, C.z - z) < C.r + 3), Tr = TRAILS.filter(T => T.pts.length > 1), late = [];
  all.forEach(([, g], n) => {
    const k = pick(g, n), way = hsh(n, 1, 894), yaw = hsh(n, 2, 894) * TAU;
    if (o.loot >= 4 ? n % 14 == 13 : n % 6 == 5) late.push([k, n, yaw]);
    else for (let t = 0; t < 60; t++) {
      let x, z;
      if (way < .4 && t < 30 && Tr.length) {/* dropped beside a path */
        const T = Tr[floor(hsh(n, t, 895) * Tr.length)].pts, i = floor(hsh(n, t, 896) * (T.length - 1)), f = hsh(n, t, 897), dx = T[i + 1][0] - T[i][0], dz = T[i + 1][1] - T[i][1], l = hypot(dx, dz) || 1, s = (hsh(n, t, 898) < .5 ? -1 : 1) * (1.1 + hsh(n, t, 899) * 1.3);
        x = T[i][0] + dx * f - dz / l * s; z = T[i][1] + dz * f + dx / l * s;
      } else {/* at the foot of a tree, where somebody sat down and never got up; in the open just in the grass. More of them where people are */
        const a = hsh(n, t, 900) * TAU, d = way < .75 && !(o.loot >= 4) ? 45 + sqrt(hsh(n, t, 901)) * 470 : 60 + sqrt(hsh(n, t, 901)) * (WR - 150); x = cos(a) * d; z = sin(a) * d;
        const T = treeAt(floor(x / TS), floor(z / TS)), b = hsh(n, t, 902) * TAU; if (T && T.r > .12) { x = T.x + cos(b) * (T.r * 1.25 + .4); z = T.z + sin(b) * (T.r * 1.25 + .4) } else if (t < 25) continue;
      }
      if (hypot(x, z) < 32 || !ok(x, z)) continue; const q = lootLay(k, x, z, yaw); if (!q) continue;
      put(k, q, 0); break;
    }
  });
  /* on a stump, or along a fallen log: those near the start, in the ground that is made first in any case (chunk) */
  if (!late.length) return; const S = [], R = LV.some(v => v > 3) ? 3 : 2;
  for (let j = -R; j < R; j++) for (let i = -R; i < R; i++) { const c = chunk(i, j); for (const r of c.rocks) if (r.st) S.push([r.x, r.z, r.y + r.k[1] * .93, r]); for (const l of c.logs) if (l.yaw != null) S.push([l.x, l.z, null, l]) }
  S.sort((a, b) => hsh(round(a[0] * 9), round(a[1] * 9), 903) - hsh(round(b[0] * 9), round(b[1] * 9), 903));
  for (const [k, n, yaw] of late) {
    let q = null;
    for (let i = S.length - 1; i >= 0 && !q; i--) {/* (something long goes to the next log and leaves the stumps to small things) */
      const [x, z, y, e] = S[i], h = LOOT_H[k]; if (y != null && h) continue; S.splice(i, 1);
      if (hypot(x, z) < 20 || lootAt(x, z, 4) || structAt(x, z)) continue;
      if (y != null) q = {p: [x, surf(x, z, 500) + LOOT_UP[k], z], yaw}; else {
        const s = hsh(n, 4, 905) < .5 ? -1 : 1, d = e.r + .3, X = x + cos(e.yaw) * d * s, Z = z - sin(e.yaw) * d * s; if (!lootFree(X, Z) || surf(X, Z, 500) > terrainH(X, Z) + .02) continue; q = lootLay(k, X, Z, e.yaw);
      }
    }
    if (q) put(k, q, 1); else for (let t = 0; t < 30; t++) { const a = hsh(n, t, 906) * TAU, d = 120 + sqrt(hsh(n, t, 907)) * 420, x = cos(a) * d, z = sin(a) * d; if (!ok(x, z)) continue; const w = lootLay(k, x, z, yaw); if (w) { put(k, w, 0); break } }
  }
}
/* the things of a night, from its options (90 loadWorld; ITEMS holds what the woods were made with) */
function itemsFor(o) {
  LOOTG = new Map(); LOOT_B = null; applyOpts(o); gearItems(o);
  /* single things to find switched off in Advanced options */ if (o && o.items) ITEMS = ITEMS.filter(i => o.items[i.k] !== false);
  if (lootOn(o)) lootItems(o); else { amountItems(o); flareItems(o) }
}
/* host: somebody plays from an older page (their inputs do not say otherwise, 72 nsTag), which filled the woods its own way. It is told
   once, with the next snapshot, what is not there and all that is; the others hear it too and nothing changes for them */
function lootTell(lt) {
  if (!LOOT_B || !G.setup || G.lootT === G.setup) return; G.lootT = G.setup;
  /* (one that knows the places but fills them by an older mark: its numbers run on from the same first one, so whatever is past ours is not there) */
  if (lt >= 1) { let n = LOOT_ID; for (const i of G.items) if (i.id > LOOT_ID && i.id < LOOT_ID + 1e4) { G.dirty.set(i.id, i); n = max(n, i.id) } const here = new Set(G.items.map(i => i.id)); for (let i = LOOT_ID + 1; i < n + 250; i++) if (!here.has(i)) G.dirty.set(i, null); return }
  const now = ITEMS, o = G.setup.opt; ITEMS = [...LOOT_B]; amountItems(o); flareItems({...o, loot: 0}); const was = ITEMS; ITEMS = now;
  const here = new Set(G.items.map(i => i.id)); for (const i of was) if (!here.has(i.id)) G.dirty.set(i.id, null);
  for (const i of G.items) if (i.id > LOOT_ID && i.id < LOOT_ID + 1e4) G.dirty.set(i.id, i);
}
