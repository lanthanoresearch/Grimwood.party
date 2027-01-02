/* ===== More places (owner message 263: "make sure the density of objects scales way higher ... I'm barely finding anything in the game") =====
   20-world makes the woods out of regions with one place in some of them: even at the top setting there were 13 to 25 buildings in four
   square kilometres, and people walked past all of them. Here, once the land, its water, the road and the trails are there, places are
   added until the way to the nearest one is as short as the setting says (DENS), on every land and from every seed:
     1. buildings, always where the way to the nearest is longest;
     2. more buildings beside some of them: farmyards (house, barn, hut, silo), hamlets of huts round a green;
     3. small places in the gaps (camps, old cars, lamps), some camps in twos and threes;
     4. a trail from every new door to the nearest path, and things that stand about by themselves (denseProps, from 22-props).
   A place that is added is like any other (in REGL, S, its own walls, things, light), only that it is not one of the 150 m regions:
   it has numbers of its own (i from 100, so reg(i, j) finds it and the net can name it) and is looked up in a grid (sitesAt).
   The host marks the night (opt.dens, castNight 94). A night without the mark is made exactly as it always was: nothing here runs. */
/* the mark of a night's woods (opt.dens). 3: the land itself is the same at every amount (20g-same-land); 2: everything stands on its ground (22g);
   1: more places (this file), as pages from before make them. densOn: which of them a night is, 0 for none of it */
const DENS_V = 5 /* 4: with rock formations and caves (22i); 5: spread as people settle, not evenly (siteThin) */, densOn = o => !amtOn(o) ? 0 : o.dens >= 3 ? o.dens : o.dens >= 1 && amtLv(o, 'nb') > 0 ? o.dens : 0;
/* which mark a page must know to make these woods */
const densNeed = o => o && o.dens >= 2 ? o.dens : densOn(o) ? 1 : 0;
/* at None, Few, Normal, Many, A lot.  b: metres to the nearest building, on average over the woods; p: to the nearest place of any kind;
   first: how far at most from the start to the first building; way: how far a trail goes from a new door; yard: how many of the buildings have others beside them, and up to how many; camps: how many camps are more than one tent;
   lone: things standing by themselves; lit: how many buildings have a lamp at the door; smoke: how many chimneys smoke */
const DENS = {
  b: [0, 230, 150, 100, 64], p: [0, 150, 104, 72, 48], yard: [0, .12, .3, .45, .66], more: [0, 1, 2, 3, 4], camps: [0, 0, .2, .35, .55], lone: [0, 6, 18, 48, 110],
  first: [0, 190, 135, 105, 82], way: [0, 300, 280, 190, 140], lit: [0, .55, .5, .45, .4], smoke: [0, .4, .36, .32, .28],
};
/* what the added buildings are, on each land */
const DENS_K = [{cabin: .6, house: .3, barn: .1}, {cabin: .4, house: .36, barn: .24}, {cabin: .24, house: .4, barn: .36}, {cabin: .3, house: .38, barn: .32}, {cabin: .16, house: .42, barn: .42}];
/* How thin people are on the ground here, for what c (2 buildings, 3 small places): under 1 they live close together, over 1 it is a long way to
   the next. Two soft waves over the land, by its own number: a few houses, a bit of woods, one by itself, a wide gap, the next few. Until mark 5
   the next one always went where the way was longest, so they all stood equally far apart (owner message 492: natural, not a pattern) */
const siteThin = (x, z, c) => { const o = c == 2 ? 0 : 61, w = 1.05 * n2(x / 290 + 17 + o, z / 290 + 43 - o) + .75 * n2(x / 125 + 71 - o, z / 125 + 5 + o); return c == 2 ? clamp(exp(2.3 * w) * 1.5, .36, 2.3) : clamp(exp(1.1 * w) * 1.1, .5, 1.95) };
/* round each: half its length and a step (nothing of its own on a path), its level ground, the ground without trees, and where its door leads out */
const DENS_T = {barn: {f: 9.6, R: 13, clr: 17, door: [0, 9.2]}, house: {f: 9.4, R: 11, clr: 14, door: [0, 8.9]}, cabin: {f: 5.6, R: 8, clr: 9.5, door: [0, 5.2]}, camp: {f: 5.2, R: 6, clr: 9, door: [2.4, 3.4]}, wreck: {f: 3.6, R: 6, clr: 7, door: [2.4, 0]}, lamp: {f: 3, R: 6, clr: 7, door: [1, 2.6]}};
/* on: this night has them. g: 64 m cells -> the places near; green: the open middles of yards and hamlets */
const XS = {on: 0, v: 0, lv: 0, g: new Map(), green: [], path: new Set(), NONE: []};
/* on one of the new trails? (nothing is put across the way to a door: 22-props free) */
const xsPk = (x, z) => floor(x) * 65536 + floor(z), xsPath = (x, z, r) => { r = min(r, 1.6); for (let i = floor(x - r); i <= x + r; i++) for (let j = floor(z - r); j <= z + r; j++) if (XS.path.has(i * 65536 + j)) return true; return false };
const XSC = 64, xsKey = (x, z) => floor(x / XSC) * 65536 + floor(z / XSC);
const sitesAt = (x, z) => XS.g.get(xsKey(x, z)) || XS.NONE;
/* the nearest place within R metres (R no more than 45: that is as far as the grid knows them) */
function siteWithin(x, z, R) { let b = null; for (const r of sitesAt(x, z)) { const d = hypot(x - r.x, z - r.z); if (d < R && !r.gn) { R = d; b = r } } return b }
/* the ground of each place is level, and eases into the land round it (20-world terrainH) */
function siteH(x, z, h) { for (const r of sitesAt(x, z)) { if (r.gn) continue; const d = hypot(x - r.x, z - r.z), R = r.lR ?? r.R, B = r.B ?? 16; if (d < R + B) h = lerp(h, r.h, 1 - smooth(R, R + B, d)) } return h }
/* can the slope from level ground (R metres round x,z, at height h) into the hillside still be walked up? Nobody runs into a bank that was not there */
function siteWalk(x, z, h, R, B = 16) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; let y0 = h, n0 = null; for (let m = max(0, R); m <= R + B; m += 2) { const g = hFeat(x + sin(a) * m, z + cos(a) * m), y = lerp(g, h, 1 - smooth(R, R + B, m)); if (n0 != null && abs(y - y0) > 1.4 && abs(y - y0) > abs(g - n0) * 1.05) return false; y0 = y; n0 = g } } return true }
/* no trees on the ground of an added place, nor on a green */
function siteClear(x, z) { for (const r of sitesAt(x, z)) if (r.clr && hypot(x - r.x, z - r.z) + (r.clr < 12 ? 2.4 : 4) * n2(x / 16, z / 16) < r.clr) return true; return false }
/* no rocks, logs or stumps on it */
function siteOpen(x, z, m) { for (const r of sitesAt(x, z)) if (hypot(x - r.x, z - r.z) < r.R + 3 + m) return true; return false }
function xsAdd(r) { const m = 45; for (let i = floor((r.x - m) / XSC); i <= floor((r.x + m) / XSC); i++) for (let j = floor((r.z - m) / XSC); j <= floor((r.z + m) / XSC); j++) { const k = i * 65536 + j; let a = XS.g.get(k); if (!a) XS.g.set(k, a = []); a.push(r) } }

/* called at the end of the layout (20-world buildRegions), before the fields, the heights and the props */
function densePlaces(map, lv, v = 1) {
  XS.on = 1; XS.v = v; XS.lv = lv; XS.g = new Map(); XS.green = []; XS.path = new Set();
  const R = rng((SEED * 3266489917 >>> 0) ^ 0xd15e), S = REGL.filter(r => r.S), T = DENS_T; let nr = 0;
  for (const r of S) {
    if (r.set) { xsAdd(r); continue }   /* (20g landSettle) */
    r.h = hFeat(r.x, r.z);
    /* on a ridge or a hillside: a little higher or lower, else (a lamp, a tent, a wreck) hardly any level ground, so that one can still walk past it */
    if (!siteWalk(r.x, r.z, r.h, r.R)) if (STAND.v) siteSettle(r, S); else {
      let av = 0; for (let i = 0; i < 12; i++) av += hFeat(r.x + sin(i / 12 * TAU) * (r.R + 5), r.z + cos(i / 12 * TAU) * (r.R + 5)) / 12;
      const c = [[(r.h + av) / 2, r.R], [av, r.R], ...(HOUSE[r.t] ? [] : [[r.h, 0], [av, 0], [r.h, -16]])].find(c => siteWalk(r.x, r.z, ...c)); if (c) { r.h0 = r.h = c[0]; if (c[1] != r.R) r.lR = c[1] }
    }
    xsAdd(r);
  }
  if (STAND.v) sitesApart(S);
  /* ---- the paths, for keeping off them and for finding the way to them ---- */
  const PC = 16, PG = new Map(), pk = (x, z) => floor(x / PC) * 65536 + floor(z / PC);
  const pAdd = (P, w) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 0; k < n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n), q = pk(x, z); let c = PG.get(q); if (!c) PG.set(q, c = []); c.push([x, z, w]) } } };
  for (const t of TRAILS) pAdd(t.pts, 0); if (ROAD) pAdd(ROAD.pts, 4);
  /* paths within m: the nearest points, nearest first */
  const pNear = (x, z, m) => { const L = []; for (let i = floor((x - m) / PC); i <= floor((x + m) / PC); i++) for (let j = floor((z - m) / PC); j <= floor((z + m) / PC); j++) for (const p of PG.get(i * 65536 + j) || []) { const d = hypot(p[0] - x, p[1] - z); if (d - p[2] < m) L.push([d - p[2], p]) } return L.sort((a, b) => a[0] - b[0]) };
  /* ---- may it stand there? The height of its ground, or null. own: the others of its yard (they share one height). k: how strict ---- */
  const o = {}, RG = [[0, 1, 0], [.62, 7, .9], [1, 9, 1.35], [1.55, 9, 2.6], [2.1, 9, 3.9]];
  const fits = (t, x, z, own, h0, k) => {
    const q = T[t], e = rimDist(x, z), d0 = hypot(x, z); if (e > -(q.R + 44) || d0 < 58 + q.R) return null;
    if (x < 0 && x > -190 && abs(z) < -x * .55 + 9 + q.R) return null;   /* the view of the sunset */
    for (const r of sitesAt(x, z)) { const d = hypot(r.x - x, r.z - z); if (own && own.includes(r) ? d < (T[r.t].f + q.f) * .98 : d < r.R + q.R + 33) return null }
    if (pNear(x, z, q.f + 1).length || v > 2 && !landFree(x, z, q.f)) return null;
    if (CLIFFS.some(C => abs(hypot(x - C.x, z - C.z) - C.R) < q.R + 26)) return null;
    /* water, or a ditch, under it or under the slope that leads down from it */
    for (const [m, n] of [[0, 1], [q.R + 4, 8], [q.R + 18, 12]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, X = x + sin(a) * m, Z = z + cos(a) * m; if (waterSample(X, Z, o, 0)) return null; const c = FGRID.get(fgk(X, Z)); if (c && c.gu.length) for (const s of c.gu) if (segD(s, X, Z) < 7) return null }
    /* level enough: what has to be cut away or filled in is no more than a step here and there (a barn's slope is longer, so it may be higher) */
    k *= min(1.4, q.R / 8); const H = []; let av = 0, n = 0; for (const [f, c, m] of RG) for (let i = 0; i < c; i++) { const a = (i + f) / c * TAU, h = hFeat(x + sin(a) * q.R * f, z + cos(a) * q.R * f); H.push([h, m]); if (f <= 1) { av += h; n++ } }
    const h = h0 ?? av / n; for (const [y, m] of H) if (m && abs(y - h) > m * k * (h0 == null ? 1 : 1.25)) return null;
    if (!siteWalk(x, z, h, q.R)) return null;   /* and nobody runs into a bank */
    return h;
  };
  const add_ = (t, x, z, yaw, h, o_ = {}) => { const r = {i: 100 + floor(nr / 40), j: nr % 40, t, x, z, yaw, h, S: true, R: T[t].R, clr: T[t].clr, xs: 1, ...o_}; nr++; regs.set(r.i * 1000 + r.j, r); REGL.push(r); S.push(r); xsAdd(r); return r };
  /* ---- the way to the nearest place, over the whole of the woods ---- */
  const G_ = [], st = 46, rG = WR - 60; for (let j = -ceil(rG / st); j <= rG / st; j++) for (let i = -ceil(rG / st); i <= rG / st; i++) { const x = (i + (j & 1) * .5) * st, z = j * st; if (hypot(x, z) < rG) G_.push([x, z, 1e9, 1e9, ...(v > 4 ? [siteThin(x, z, 2), siteThin(x, z, 3)] : [1, 1])]) }
  const near = (r, c) => { for (const g of G_) { const d = hypot(g[0] - r.x, g[1] - r.z); if (d < g[c]) g[c] = d } }, far = (g, c) => g[c] / g[c + 2], mean = c => G_.reduce((a, g) => a + far(g, c), 0) / G_.length;
  for (const r of S) { if (HOUSE[r.t]) near(r, 2); near(r, 3) }
  const pickK = W => { const s = Object.values(W).reduce((a, b) => a + b, 0); let v = R() * s; for (const k in W) if ((v -= W[k]) <= 0) return k; return Object.keys(W)[0] };
  /* put places of the kinds W where the way is longest until it is down to goal */
  const fill = (c, goal, W, then) => {
    for (const k of [1, 1.55]) {
      const bad = new Set(); let m = mean(c);
      for (let n = 0; n < 2600 && m > goal; n++) {
        let top = 0; for (const g of G_) if (!bad.has(g) && far(g, c) > top) top = far(g, c); if (top < goal * .8) break;
        const L = G_.filter(g => far(g, c) > top * (v > 4 ? .2 : .74) && !bad.has(g)), g = L[floor(R() * L.length)]; let r = null;
        const t0 = pickK(W); for (let a = 0; a < 9 && !r; a++) { const t = a > 5 && c == 2 ? 'cabin' : t0, q = R() * TAU, d = sqrt(R()) * 34, x = g[0] + sin(q) * d, z = g[1] + cos(q) * d, h = fits(t, x, z, null, null, k); if (h != null) r = add_(t, x, z, 0, h) }
        if (!r) { bad.add(g); continue }
        /* its door toward the nearest path, else down the slope */
        const p = pNear(r.x, r.z, 90)[0], gx = hFeat(r.x + 9, r.z) - hFeat(r.x - 9, r.z), gz = hFeat(r.x, r.z + 9) - hFeat(r.x, r.z - 9);
        r.yaw = (p ? atan2(p[1][0] - r.x, p[1][1] - r.z) : atan2(-gx, -gz)) + (R() - .5) * .8; if (r.t == 'camp' || r.t == 'wreck') r.yaw = R() * TAU;
        near(r, 3); if (c == 2) near(r, 2); if (then) then(r); m = mean(c);
      }
      if (m <= goal) break;
    }
  };
  /* ---- a yard: the others stand round an open middle, their doors toward it ---- */
  const yard = (r, L, rad) => {
    const d0 = rad(r.t), [cx, cz] = toW(r, 0, d0); if (waterSample(cx, cz, o, 0) || hypot(cx, cz) < 64 || rimDist(cx, cz) > -80) return [];
    const own = [r], a0 = atan2(r.x - cx, r.z - cz); let n = 0;
    for (const t of L) { let done = 0; for (let k = 0; k < 14 && !done; k++) { const a = a0 + (k % 2 ? -1 : 1) * (1.15 + (k >> 1) * .33 + R() * .2), d = rad(t) + R() * 2.5, x = cx + sin(a) * d, z = cz + cos(a) * d, h = fits(t, x, z, own, r.h, 1.3); if (h == null) continue; const q = add_(t, x, z, atan2(cx - x, cz - z) + (R() - .5) * .3 + (t == 'camp' ? R() * 2 : 0), h, {yd: 1}); own.push(q); near(q, 3); if (HOUSE[t]) near(q, 2); n++; done = 1 } }
    if (n) { const g = {gn: 1, t: r.t, x: cx, z: cz, h: r.h, R: 1, clr: HOUSE[r.t] ? 11 + n * 1.5 : 7, L: own, n: XS.green.length}; XS.green.push(g); xsAdd(g) } return own;
  };
  const rad = t => t == 'barn' ? 18 : t == 'house' ? 16.5 : t == 'cabin' ? 12.5 : 7.5, more = DENS.more[lv];
  const village = r => {
    const q = v > 4 ? siteThin(r.x, r.z, 2) : 1; if (R() > DENS.yard[lv] * (v > 4 ? min(1.25, .9 / q) : 1)) return; const n = 1 + floor(R() * more + (q < .75 ? R() * .8 : 0)), L = [];
    if (r.t == 'barn') L.push('house', R() < .6 ? 'cabin' : 'barn', 'cabin', 'barn'); else if (r.t == 'house') L.push(R() < .75 ? 'barn' : 'cabin', 'cabin', R() < .5 ? 'house' : 'cabin', 'barn'); else L.push(R() < .3 ? 'barn' : 'cabin', R() < .5 ? 'house' : 'cabin', 'cabin', R() < .4 ? 'barn' : 'cabin');
    yard(r, L.slice(0, n), rad);
  };
  for (const r of S.slice()) if (HOUSE[r.t] && !r.verge && hypot(r.x, r.z) > 90 && lv > 1) village(r);
  const W_ = DENS_K[map] || DENS_K[1];
  /* one that is found from the start without looking for long (none closer than 60 m: the first steps are woods) */
  if (lv) for (let k = 0; k < (v > 2 ? 1200 : 160) && !S.some(r => HOUSE[r.t] && hypot(r.x, r.z) < DENS.first[lv]); k++) { const t = k < 90 ? pickK(W_) : 'cabin', q = R() * TAU, d = lerp(60 + T[t].R, DENS.first[lv] * (k < 160 ? 1 : 1.09), R()), x = sin(q) * d, z = cos(q) * d, h = fits(t, x, z, null, null, k < 60 ? 1 : k < 400 ? 1.55 : 2.2); if (h != null) { const r = add_(t, x, z, atan2(-x, -z) + (R() - .5), h); near(r, 2); near(r, 3); if (lv > 1) village(r) } }
  if (lv) fill(2, DENS.b[lv], W_, village);
  if (lv) fill(3, DENS.p[lv], {camp: .42, wreck: .32, lamp: .26}, r => { if (r.t == 'camp' && R() < DENS.camps[lv]) yard(r, R() < .5 ? ['camp', 'camp'] : ['camp'], rad) });
  /* ---- a trail from every new door to the nearest path (or to the next door): dry, not over a ditch or a drop, not through a wall ---- */
  const open_ = (x, z) => !waterSample(x, z, o, 0) && !S.some(s => abs(s.x - x) < 12 && abs(s.z - z) < 12 && hypot(s.x - x, s.z - z) < T[s.t].f - 1.6) && !((FGRID.get(fgk(x, z)) || XS.NONE).gu || XS.NONE).some(s => segD(s, x, z) < 5);
  const way = (a, b, amp) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, ceil(l / 6)), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, ph = R() * 50, P = []; let y = null; for (let i = 0; i <= n; i++) { const t = i / n, w = sin(t * PI) * amp * l * n2(t * l / 45 + ph, 7), x = lerp(a[0], b[0], t) + nx * w, z = lerp(a[1], b[1], t) + nz * w, h = siteH(x, z, hFeat(x, z)); if (i && !open_(x, z) || y != null && abs(h - y) > l / n * .62) return null; y = h; P.push([x, z]) } return P };
  if (v > 2) {
    /* (a second round for those with no way yet: by then the others' ways are nearer) */
    const led = new Set(), last = S.length, all = [...S, ...S];
    for (let n = 0; n < all.length; n++) {
      const r = all[n], again = n >= last; if (!r.xs || led.has(r) || r.t == 'wreck' && R() < .5 && led.add(r)) continue; const D = T[r.t].door, a = toW(r, ...D), L = pNear(a[0], a[1], DENS.way[lv]), seen = []; let P = null;
      for (const [, p] of L) { if (seen.some(s => hypot(s[0] - p[0], s[1] - p[1]) < 14)) continue; seen.push(p); if (seen.length > (again ? 14 : 9)) break; if (hypot(p[0] - a[0], p[1] - a[1]) < 3) { P = []; break } P = way(a, p, .28) || way(a, p, 0) || way(a, p, .55) || way(a, p, .4)/* (round a slope that a place now has: 22g) */ || again && (way(a, p, -.45) || way(a, p, .7)) || null; if (P) break }
      if (P) led.add(r);
      if (P && P.length) { TRAILS.push({pts: P, w: .62 + R() * .25, xs: 1}); pAdd(P, 0); for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 8; k++) XS.path.add(xsPk(lerp(P[i][0], P[i + 1][0], k / 8), lerp(P[i][1], P[i + 1][1], k / 8))) } else if (!P && n >= last) pAdd([a, [a[0] + .1, a[1]]], 0);
    }
  } else {
    const lost = [], trail = (r, far) => {
      const D = T[r.t].door, a = toW(r, ...D), L = pNear(a[0], a[1], far || DENS.way[lv]).filter(q => !far || hypot(q[1][0] - a[0], q[1][1] - a[1]) > .5/* (its own door) */), seen = []; let P = null;
      for (const [, p] of L) { if (seen.some(s => hypot(s[0] - p[0], s[1] - p[1]) < 14)) continue; seen.push(p); if (seen.length > (STAND.v ? 18 : 9)) break; if (hypot(p[0] - a[0], p[1] - a[1]) < 3) { P = []; break } P = way(a, p, .28) || way(a, p, 0) || STAND.v && (way(a, p, .55) || way(a, p, .4)) || null;/* (round a slope that a place now has: 22g) */ if (P) break }
      if (P && P.length) { TRAILS.push({pts: P, w: .62 + R() * .25, xs: 1}); pAdd(P, 0); for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 8; k++) XS.path.add(xsPk(lerp(P[i][0], P[i + 1][0], k / 8), lerp(P[i][1], P[i + 1][1], k / 8))) } else if (!P && !far) { pAdd([a, [a[0] + .1, a[1]]], 0); if (HOUSE[r.t]) lost.push(r) }
    };
    for (const r of S) if (r.xs && !(r.t == 'wreck' && R() < .5)) trail(r);
    if (STAND.v) for (const r of lost.slice()) trail(r, DENS.way[lv] * 1.6);   /* the few with none: from further away, and by the trails that are there now */
  }
  /* ---- somebody lives there, or did until tonight: a lamp at the door, a fire in the stove ---- */
  for (const r of S) if (HOUSE[r.t]) { if (R() < DENS.lit[lv]) r.lamp = 1 + floor(R() * 3); if (r.t != 'barn' && R() < DENS.smoke[lv]) r.smk = 1 }
  for (const g of XS.green) { const L = g.L.filter(r => HOUSE[r.t]); if (L.length && !L.some(r => r.lamp)) L[floor(R() * L.length)].lamp = 2 }   /* a hamlet is never quite dark */
  { let b = null; for (const r of S) if (HOUSE[r.t] && (!b || hypot(r.x, r.z) < hypot(b.x, b.z))) b = r; if (b && !b.lamp) b.lamp = 2 }   /* nor the building nearest the start: a light to walk to */
}
/* what stands in the middle of a yard, and what stands about by itself in the woods (22-props buildProps, after the farms) */
function denseProps(R, sites, put, free, slope) {
  const lv = XS.lv, near = (x, z, r) => hypot(x, z) > 20 && sites.every(s => { const R = (DENS_T[s.t] ? DENS_T[s.t].f : 8) + r; return abs(s.x - x) > R || hypot(s.x - x, s.z - z) > R }) && free(x, z, r, sites.find(s => hypot(s.x - x, s.z - z) < s.R + r + 5));
  for (const g of XS.green) {
    const at = (k, u, w, yaw, ex) => { const x = g.x + u, z = g.z + w; if (near(x, z, PT[k].r)) return put(k, x, z, yaw, ex) }, a = R() * TAU, s = (d, b = 0) => [sin(a + b) * d, cos(a + b) * d];
    if (g.t == 'camp') { const p = at('picnic', 0, 0, a); if (!p) at('bench', 0, 0, a); continue }
    const q = R(); let p = null;
    if (q < .42) { const lit = R() < .6; p = at(lit ? 'fire' : 'fireCold', 0, 0, a, {fire: 1}); if (p && lit) PLIGHTS.push(p) } else if (q < .7) p = at('well', 0, 0, a); else { p = at('lamppost', 0, 0, a, {flick: R() < .3}); if (p) PLIGHTS.push(p) }
    for (const [k, c] of [['woodpile', .7], ['picnic', .45], ['bench', .5], ['wagon', .3], ['hay', .4], ['outhouse', .35]]) if (R() < c) for (let t = 0; t < 4; t++) { const [u, w] = s(5 + R() * 6, R() * TAU); if (at(k, u, w, R() * TAU)) break }
  }
  /* the lamps at the doors: on the wall of a hut, on a post of the porch, over the gate of a barn */
  for (const r of sites) if (r.lamp) { const [u, w, y] = LAMP_AT[r.t], [x, z] = toW(r, u, w); PLIGHTS.push(addProp('lantern', x, z, r.yaw, {y: r.h + y, flick: r.lamp == 1})) }
  const K = [['well', .1], ['stand', .16], ['picnic', .13], ['fire', .2], ['wagon', .1], ['pickup', .1], ['tractor', .06], ['woodpile', .09], ['outhouse', .06], ['carFlip', .05]];
  for (let n = 0, t = 0; n < DENS.lone[lv] && t < DENS.lone[lv] * 14; t++) {
    const a = R() * TAU, d = 48 + sqrt(R()) * (WORLD_R - 130), x = cos(a) * d, z = sin(a) * d; let v = R(), k = 'fire'; for (const [q, w] of K) if ((v -= w) <= 0) { k = q; break }
    if (!free(x, z, PT[k].r + 2) || slope(x, z) > 1.3 || VEH[k] && [0, 1, 2, 3].some(i => abs(terrainH(x + [2, -2, 0, 0][i], z + [0, 0, 2, -2][i]) - terrainH(x, z)) > .7)) continue;
    if (k == 'fire') { const lit = R() < .4, p = put(lit ? 'fire' : 'fireCold', x, z, R() * TAU, {fire: 1}); if (lit) PLIGHTS.push(p) } else put(k, x, z, R() * TAU); n++;
  }
}
/* in the modes whose tasks say "where a lantern burns" (55b) the lanterns at the doors are out, and no other smoke rises than theirs */
const doorLit = () => !(G.md && /obj|roam/.test(modeId()));
/* a storm lantern on an iron arm (its light hangs at the origin, the arm goes back to the wall) */
const LAMP_AT = {cabin: [.98, 3.66, 1.72], house: [1.25, 7.12, 1.95], barn: [0, 6.86, 3.02]};
function lanternMesh() {
  const m = new Mesh(), I = 26;
  m.tube([[0, .30, -.24], [0, .32, -.1], [0, .30, 0], [0, .25, 0]], [.011, .011, .010, .007], 5, I, {ur: 1});
  m.tube([[0, .22, 0], [0, .19, 0], [0, .12, 0], [0, .11, 0]], [.02, .05, .085, .085], 10, I, {ur: 1}); m.tube([[0, -.12, 0], [0, -.16, 0]], [.08, .085], 10, I, {ur: 1, cap: I});
  m.tube([[0, -.11, 0], [0, -.05, 0], [0, .04, 0], [0, .10, 0]], [.045, .066, .062, .045], 10, 27, {ur: 1});
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, c = cos(a) * .08, s = sin(a) * .08; m.tube([[c, -.12, s], [c, .12, s]], [.005, .005], 4, I, {ur: 1}) }
  return m;
}
/* the smoke of a stove that is still warm: a few soft puffs over the roof, the nearest six chimneys */
const SMOKE_AT = {cabin: [2.2, 1.9, 4.3], house: [4, 1.2, 5.7]};
function denseSmoke(cam, parts) {
  if (!doorLit()) return;
  if (XS.smk !== REGL) { XS.smk = REGL; XS.smkL = REGL.filter(r => r.smk) }
  const L = XS.smkL.map(r => [hypot(r.x - cam[0], r.z - cam[2]), r]).filter(a => a[0] < 210).sort((a, b) => a[0] - b[0]).slice(0, 6);
  for (const [d, r] of L) {
    const [u, w, y] = SMOKE_AT[r.t], [x, z] = toW(r, u, w), a = hsh(r.i, r.j, 9) * 9, f = env.fogC;
    for (let i = 0; i < 6; i++) { const t = frac(T0 * .055 + i / 6 + a), q = 1 - t; parts.push({p: [x + t * t * 5 + .3 * sin(a + i * 2 + T0 * .3) * t, r.h + y + t * 9, z + t * t * 3], s: .3 + t * 2.1, r: .7, a: 0, t: 3, c: [f[0] * 1.9 + .01, f[1] * 1.9 + .01, f[2] * 1.9 + .012, .5 * q * q * min(1, t * 9)], sd: frac(a + i * .37)}) }
  }
}

/* ---------- on the maps (36c-ink-map) ----------
   At Many and A lot the signs of all these places covered the whole sheet: no path, no water to be seen between them. So the further apart
   they are drawn (q: px of the drawing for a metre, for a line of 1), the nearer they come to their full size */
const signSize = q => XS.on && XS.lv ? clamp(DENS.b[XS.lv] * q / 22, .5, 1) : 1;
/* and where one would lie on another (a farmyard is one spot on the whole sheet) only the first is drawn, buildings before the rest.
   m: metres that a line of 1 covers there. Gives a question: is this place, or something else standing at (x, z), shown? */
function signsShown(m, small) {
  if (!small) return null; const L = [], R = r => (HOUSE[r.t] ? 6.4 : r.t == 'camp' ? 6 : r.t == 'lamp' ? 5 : 3) * m, on = new Set();
  for (const h of [1, 0]) for (const r of REGL) if (r.S && !HOUSE[r.t] == !h && !L.some(q => hypot(q[0] - r.x, q[1] - r.z) < q[2] + R(r))) { on.add(r); L.push([r.x, r.z, R(r)]) }
  return (x, z) => z == null ? on.has(x) : !L.some(q => hypot(q[0] - x, q[1] - z) < q[2] + 3 * m);
}
