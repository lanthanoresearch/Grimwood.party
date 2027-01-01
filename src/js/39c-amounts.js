/* ===== How much of everything there is (docs/work/mode-rules.md, owner message 133) =====
   Six amounts, each its own: buildings, weapons, ammunition, medical, gear and lights; 0 none, 1 few, 2 normal, 3 many,
   4 a lot (opt.nb nw na nm ng nl). A number of things in the whole woods, whatever the land and however many buildings
   there are, so that "many" is many on every map. Most lie at the buildings, camps, wrecks and lamp posts; about one in
   ten somewhere out in the forest, at the foot of a tree.
   (That was so until owner message 225. Now every place gets its own things, 39c-loot; what is here fills the woods only for a
   night whose host is on a page from before.)
   The woods are first made as always (20-world, 39b-gear), then this brings every group to its number. Setups from
   before (opt.amt, obj, ammo and no nb) make exactly the woods they always made: amtOn says which it is. */
const AMTS = [['nb', 'Buildings'], ['nw', 'Weapons'], ['na', 'Ammunition'], ['nm', 'Medical'], ['ng', 'Gear'], ['nl', 'Lights']];
const AMT_N = ['None', 'Few', 'Normal', 'Many', 'A lot'];
const amtOn = o => !!o && o.nb != null, amtLv = (o, k) => clamp(round(+(o[k] ?? 2)) || 0, 0, 4);
/* a setup from before in these amounts (changes o) */
function amtUp(o) {
  if (amtOn(o)) { for (const [k] of AMTS) o[k] = amtLv(o, k) } else {
    const n = clamp((o.amt ?? 1) | 0, 0, 3) + 1; o.nb = clamp((o.obj ?? 1) | 0, 0, 3) + 1; o.na = clamp((o.ammo ?? 2) | 0, 0, 3);
    o.nw = o.nm = o.ng = o.nl = n;
  }
  delete o.amt; delete o.obj; delete o.ammo; return o;
}
/* the groups: which kinds are in each, how many of the group are in the woods at Normal, and what more of it is made of
   (weights). A kind that is not here is nobody's: it stays as it was put */
const AMT_G = {
  nw: {n: 19, k: {bar: 2.4, axe: 2.6, fork: 1.8, knife: 2.2, machete: 1.8, bat: 2, spear: 1.2, revolver: 1.6, shotgun: 1.5, rifle: 1.1}},
  na: {n: 12, k: {rounds: 1.2, shells: 1, rrounds: .8}},
  nm: {n: 13, k: {tq: 1, med: 1}},
  ng: {n: 6, k: {decoy: 5, helm: 4, nvg: .6, thg: .5}},
  nl: {n: 10, k: {flash: 4, torch: 1}},
};
const AMT_X = [0, .5, 1, 2, 3.5];
/* 20-world: how large a share of the regions is a place, and which kinds, on each land */
const NB_SHARE = [.02, .06, .12, .22, .34], NB_KIND = [['camp', 'cabin', 'lamp', 'wreck', 'cabin'], ['cabin', 'camp', 'lamp', 'wreck', 'barn'], ['wreck', 'camp', 'lamp', 'barn', 'cabin'], ['barn', 'wreck', 'lamp', 'camp', 'cabin'], ['barn', 'barn', 'lamp', 'cabin', 'barn', 'wreck', 'camp']];
const NB_RING = [['camp'], ['cabin', 'wreck', 'camp'], ['barn', 'wreck', 'lamp', 'cabin', 'camp'], ['barn', 'wreck', 'lamp', 'cabin', 'camp', 'cabin'], ['barn', 'wreck', 'lamp', 'cabin', 'camp', 'cabin', 'barn']];
/* on the ground at a place: inside for the first few, then round it; never in a tree, a prop or water */
function amtSpot(r, id, k) {
  for (let t = 0; t < 8; t++) {
    const a = hsh(id, t, 71), b = hsh(id, t, 72);
    if (k < 3 && !t && r.t == 'house') { const [x, z] = toW(r, (a - .5) * 1.2, 3.6 - k * 1.1); return [x, r.h + .23, z] }
    if (k < 3 && !t) { const [x, z] = toW(r, (a - .5) * 3.4, r.t == 'barn' ? 2.5 - k * 1.6 : r.t == 'cabin' ? -.2 + k * .5 : r.t == 'wreck' ? -3.2 - k * .5 : -2.6 - k * .6); return [x, r.h + .07, z] }
    const q = a * TAU, d = r.R + .8 + b * 6, x = r.x + cos(q) * d, z = r.z + sin(q) * d; if (amtFree(x, z)) return [x, terrainH(x, z) + .07, z];
  }
  return null;
}
function amtFree(x, z) {
  if (rimDist(x, z) > -25 || waterAt(x, z) != null) return false;
  for (const p of propsAt(x, z)) if (hypot(p.x - x, p.z - z) < PT[p.k].r + .35) return false;
  const i = floor(x / TS), j = floor(z / TS); for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { const t = treeAt(a, b); if (t && hypot(t.x - x, t.z - z) < t.r + .25) return false }
  return true;
}
/* out in the forest: beside a trunk, where somebody sat down and never got up; on open land also just in the grass */
function amtWild(id) {
  for (let t = 0; t < 40; t++) {
    const q = hsh(id, t, 73) * TAU, d = 60 + sqrt(hsh(id, t, 74)) * (WR - 260), i = floor(cos(q) * d / TS), j = floor(sin(q) * d / TS), T = treeAt(i, j), x0 = cos(q) * d, z0 = sin(q) * d;
    if (t > 24 && !T && amtFree(x0, z0) && !structAt(x0, z0)) return [x0, terrainH(x0, z0) + .07, z0];
    if (!T || T.r < .14) continue;
    const a = hsh(id, t, 75) * TAU, x = T.x + cos(a) * (T.r + .45), z = T.z + sin(a) * (T.r + .45), s = structAt(x, z);
    if (!s && amtFree(x, z)) return [x, terrainH(x, z) + .07, z];
  }
  return null;
}
function amountItems(o) {
  if (!amtOn(o)) return;
  const off = k => (o.items || {})[k] === false || o.guns === false && (GUNS[k] || AMMO_FOR[k]);
  const S = REGL.filter(r => r.S && rimDist(r.x, r.z) < -40), at = new Map(); let id = 40000;
  const near = p => S.some(r => hypot(r.x - p[0], r.z - p[2]) < 40 && max(abs(r.i), abs(r.j)) == 1);
  for (const g of ['nw', 'na', 'nm', 'ng', 'nl']) {
    const D = AMT_G[g], K = Object.entries(D.k).filter(([k]) => !off(k)), want = K.length ? round(D.n * AMT_X[amtLv(o, g)]) : 0;
    const mine = ITEMS.filter(i => D.k[i.k]), wild = want ? max(1, round(want * .1)) : 0, home = want - wild;
    /* too many: some go, those near the start last. Too few: more of the group's kinds, shared out over the places */
    if (mine.length > home) { const L = mine.map(i => [hsh(i.id, 3, 76) + (near(i.p) ? .7 : 0), i]).sort((a, b) => b[0] - a[0]), go = new Set(L.slice(home).map(x => x[1])); ITEMS = ITEMS.filter(i => !go.has(i)) }
    const sum = K.reduce((s, x) => s + x[1], 0);
    const add_ = p => { let w = hsh(id, 5, 77) * sum, k = K[0][0]; for (const [n, v] of K) if ((w -= v) <= 0) { k = n; break } ITEMS.push({id, k, p, yaw: hsh(id, 2, 3) * TAU, ...(k == 'torch' ? {fuel: 300, lit: 0} : AMMO_FOR[k] ? {n: AMMO_N[k][2]} : GUNS[k] ? {ammo: amtLv(o, 'na') ? GUNS[k].cap : 0} : {})}) };
    for (let n = max(0, home - mine.length); n > 0; n--) {
      id++; let p = null;
      for (let t = 0; t < 4 && !p && S.length; t++) { const r = S[floor(hsh(id, t, 78) * S.length)], k = at.get(r) || 0; if (k > 9 && t < 3) continue; p = amtSpot(r, id, k); if (p) at.set(r, k + 1) }
      if (p = p || amtWild(id)) add_(p);
    }
    for (let n = wild; n > 0; n--) { id++; const p = amtWild(id); if (p) add_(p) }
  }
}
