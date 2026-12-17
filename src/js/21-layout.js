/* ===== World layout: the rim, cliffs, ponds, the creek, the road and the trails =====
   Everything here is regenerated from the match seed by buildLayout(), which buildRegions() calls.
   baseH() (20-world) asks hFeat() for the land shape, so terrain, physics and rendering all agree. */

/* WORLD_R (the radius of the playable disc, measured to the cliff rim) is set in 20-world */
const RIM_DROP = 430;      // how far the land falls at the rim
const MASK_N = 2048, MASK_W = 2 * (WORLD_R + 80);   // world mask texture: trails, road, wet ground
let CLIFFS = [], PONDS = [], CREEKS = [], TRAILS = [], ROAD = null, MASK = null, MASKTEX = null;
let FGRID = new Map();     // 32 m cells -> features that shape the ground there
const WQs = { L: 0, out: 0 };
const FG = 32;

/* --- the rim: a slightly ragged circle --- */
function rimR(x, z) {
  const a = atan2(z, x), c = cos(a), s = sin(a);
  return WORLD_R + 20 * n2(c * 5 + 40, s * 5) + 8 * n2(c * 21, s * 21 + 9);
}
/* > 0 beyond the rim (over the drop), < 0 inside */
function rimDist(x, z) { return hypot(x, z) - rimR(x, z) }

/* Falling off the world: true once something has gone over the rim and dropped well below it,
   or is simply far out over the chasm. 40-sim kills whoever this returns true for. */
function worldEdgeKill(p) {
  const e = rimDist(p[0], p[2]);
  if (e < 1) return false;
  if (e > 60) return true;
  return p[1] < rimH(p[0], p[2]) - 14;
}
/* called once per sim step from 40-sim: whoever fell into the chasm dies */
function worldFall() {
  for (const e of G.ents) if (alive(e) && worldEdgeKill(e.pos)) { if (e.mon) hurtMon(e, 1e4, null, 'fell'); else killH(e, 'fell') }
}
/* height of the land at the rim nearest to (x,z) */
function rimH(x, z) {
  const d = hypot(x, z) || 1, R = rimR(x, z) - 3;
  return hRaw(x / d * R, z / d * R) * .5 + 2;
}
/* AI helper: is (x,z) a bad place to step (near the rim, or a sheer drop from height y)? */
function worldAvoid(x, z, y) {
  if (rimDist(x, z) > -6) return true;
  return y != null && terrainH(x, z) < y - 3.2;
}

/* --- the land before features: rolling hills, the overlook plateau, the western valley --- */
function hRaw(x, z) {
  const wx = x + 34 * n2(x / 170 + 3, z / 170), wz = z + 34 * n2(x / 170, z / 170 + 7);
  const a = 1 - abs(n2(wx / 540, wz / 540 + 20));
  let h = a * a * 46 + n2(wx / 235 + 9, wz / 235) * 17 + n2(x / 78, z / 78) * 5.2 + n2(x / 25, z / 25) * 1.25 + n2(x / 7.5, z / 7.5) * .2;
  const g = exp(-(x * x + z * z) / 5800);
  h = lerp(h, 58 + n2(x / 12, z / 12) * .35, g);
  h -= 34 * exp(-((x + 330) ** 2 / 72000 + z * z / 110000));
  return h;
}

/* cliff bands: arcs of rock where the ground steps up several metres */
function cliffAdd(C, x, z) {
  const dx = x - C.x, dz = z - C.z, r = hypot(dx, dz);
  if (r > C.R + 40 || r < C.R - 40) return 0;
  const t = abs(wrapA(atan2(dz, dx) - C.a));
  const f = 1 - smooth(C.hs - .45, C.hs, t);
  if (f <= 0) return 0;
  const jag = 2.6 * n2(x / 9 + C.k, z / 9) + 1.1 * n2(x / 3.1, z / 3.1 + C.k);
  const d = (r - C.R) * C.up + jag;               // < 0 on the high side
  const step = 1 - smooth(-C.w, C.w, d);
  const top = .18 * smooth(0, -30, d) * C.H;       // the top keeps rising a little, like a tilted slab
  /* ledges in the face */
  const led = .12 * C.H * smooth(-.6, .6, sin(d * 1.7 + n2(x / 6, z / 6) * 2)) * step * (1 - step) * 4;
  return (C.H * step + top + led) * f;
}

/* the ground with cliffs, before water is carved into it */
function hPre(x, z) {
  let h = hRaw(x, z);
  const c = FGRID.get(fgk(x, z));
  if (c) for (const C of c.cl) h += cliffAdd(C, x, z);
  return h;
}
const fgk = (x, z) => floor(x / FG) * 65536 + floor(z / FG);

/* Final shape of the land: features, water and the rim. Used by baseH. */
function hFeat(x, z) {
  let h = hPre(x, z);
  const c = FGRID.get(fgk(x, z));
  if (c) {
    /* only the nearest creek segment shapes the ground, so neighbouring banks never refill a channel */
    let cs = null, cq = 1e9, inPond = false;
    for (const s of c.cr) { const q = segD(s, x, z) - s.wb; if (q < cq) { cq = q; cs = s } }
    for (const P of c.po) { h = pondCarve(P, x, z, h, cq < 3); if (hypot(x - P.x, z - P.z) < P.R + 3) inPond = true }
    if (cs) h = creekCarve(cs, x, z, h, inPond);
  }
  /* the rim: a low lip, then a sheer drop into the chasm. Rivers (35-rivers) cut their valleys after the lip
     is shaped, so their water levels hold right up to the edge */
  const e = rimDist(x, z);
  h = rimShape(h, e);
  if (c && c.rv.length) h = riverCarve(c.rv, x, z, h);
  if (e > -3) {
    const j = e + 3.2 * n2(x / 7, z / 7 + 3) + 1.5 * n2(x / 2.3, z / 2.3);
    h -= RIM_DROP * .78 * smooth(-1, 16, j) + RIM_DROP * .22 * smooth(16, 180, e);
    h -= 9 * smooth(2, 6, j) * (1 - smooth(6, 12, j)) * (n2(x / 5, z / 5) * .5 + .5);  // ledges
  }
  return h;
}
/* the land lowers toward the rim and rises in a low lip just before it */
function rimShape(h, e) {
  if (e > -140) {
    h = lerp(h, h * .5 + 2, smooth(-140, -30, e));
    h += 1.2 * smooth(-30, -6, e) * (1 - smooth(-6, 0, e));
  }
  return h;
}

/* ponds: a bowl below the water line, banks held just above it */
function pondCarve(P, x, z, h, noBank) {
  const d = hypot(x - P.x, z - P.z) * (1 + .12 * n2(x / 9 + P.k, z / 9));
  if (d > P.R + 14) return h;
  if (d < P.R) h = min(h, P.L - .25 - P.D * (1 - (d / P.R) ** 2));
  else if (!noBank) {
    const bank = P.L + .18 + (d - P.R) * .45;
    const hb = max(min(h, bank), P.L + .14);
    h = lerp(hb, h, smooth(P.R + 3, P.R + 14, d));
  }
  return h;
}
/* the creek: a channel cut below its own water line */
function segD(s, x, z) {
  const ax = s.a[0], az = s.a[1], bx = s.b[0] - ax, bz = s.b[1] - az;
  const t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz));
  return hypot(x - ax - bx * t, z - az - bz * t);
}
function creekCarve(s, x, z, h, noBank) {
  const ax = s.a[0], az = s.a[1], bx = s.b[0] - ax, bz = s.b[1] - az, L2 = bx * bx + bz * bz;
  const t = clamp(((x - ax) * bx + (z - az) * bz) / L2), d = hypot(x - ax - bx * t, z - az - bz * t);
  const w = lerp(s.wa, s.wb, t);
  if (d > w + 12) return h;
  const lv = lerp(s.la, s.lb, t);
  if (d < w) return min(h, lv - .18 - s.D * (1 - (d / w) ** 2));
  const bank = lv + .12 + (d - w) * .5;
  const hb = noBank ? min(h, bank) : max(min(h, bank), lv + .1);
  return lerp(hb, h, smooth(w + 2, w + 12, d));
}
/* waterAt(x, z), the water surface height or null, lives in 36-water-data with the rest of the water queries */

function fgAdd(x0, z0, x1, z1, key, f) {
  for (let i = floor(x0 / FG); i <= floor(x1 / FG); i++) for (let j = floor(z0 / FG); j <= floor(z1 / FG); j++) {
    const k = i * 65536 + j;
    let c = FGRID.get(k);
    if (!c) FGRID.set(k, c = { cl: [], po: [], cr: [], rv: [] });
    c[key].push(f);
  }
}

/* distance from (x,z) to a polyline [[x,z]...]; returns [d, segIndex, t] */
function polyDist(P, x, z) {
  let b = 1e9, bi = 0, bt = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), d = hypot(x - ax - dx * t, z - az - dz * t);
    if (d < b) { b = d; bi = i; bt = t }
  }
  return [b, bi, bt];
}

/* ---- generation ---- */
function buildLayout(land) {
  const R = rng((SEED * 2654435761 >>> 0) ^ 0x5eed);
  CLIFFS = []; PONDS = []; CREEKS = []; TRAILS = []; ROAD = null; FGRID = new Map();
  const sites = REGL.filter(r => r.S);
  const farFromSites = (x, z, m) => sites.every(r => hypot(x - r.x, z - r.z) > (r.R || 8) + m);
  const inDisc = (x, z, m) => hypot(x, z) < WORLD_R - m;

  /* cliffs */
  const nCl = land == 0 ? 4 : land == 2 ? 6 : 5;
  for (let k = 0, tries = 0; k < nCl && tries < 200; tries++) {
    const a = R() * TAU, r = 230 + R() * (WORLD_R - 420), x = cos(a) * r, z = sin(a) * r;
    const C = { x, z, R: 38 + R() * 70, a: R() * TAU, hs: .45 + R() * .7, H: 6 + R() * 8, w: 1.1 + R() * .9, up: R() < .5 ? 1 : -1, k: R() * 50 };
    const ex = C.x + cos(C.a) * C.R, ez = C.z + sin(C.a) * C.R;
    if (!inDisc(ex, ez, 200) || hypot(ex, ez) < 190 || !farFromSites(ex, ez, C.R + 50)) continue;
    if (CLIFFS.some(o => hypot(o.x - C.x, o.z - C.z) < o.R + C.R + 60)) continue;
    CLIFFS.push(C); k++;
    fgAdd(C.x - C.R - 42, C.z - C.R - 42, C.x + C.R + 42, C.z + C.R + 42, 'cl', C);
  }

  /* rivers pick their courses first; their profiles wait for the trails and the road they cross (35-rivers) */
  riverPaths(R, land, sites);

  /* ponds sit in hollows */
  const nPo = land == 0 ? 2 : 3;
  for (let k = 0, tries = 0; k < nPo && tries < 300; tries++) {
    const a = R() * TAU, r = 160 + R() * (WORLD_R - 330), x = cos(a) * r, z = sin(a) * r;
    if (!farFromSites(x, z, 60) || PONDS.some(p => hypot(p.x - x, p.z - z) < 220)) continue;
    if (CLIFFS.some(C => hypot(C.x - x, C.z - z) < C.R + 70)) continue;
    if (RIVERS.some(Q => { for (let i = 0; i < Q.n; i += 2) if (hypot(Q.X[i] - x, Q.Z[i] - z) < 75) return true })) continue;   /* rivers have their own valleys */
    let ring = 0; for (let i = 0; i < 8; i++) ring += hPre(x + cos(i) * 40, z + sin(i) * 40);
    if (hPre(x, z) > ring / 8 + .5 && tries < 220) continue;   // prefer low ground
    const P = { x, z, R: 13 + R() * 15, D: 1.2 + R() * 1.2, k: R() * 40 };
    P.L = hPre(x, z) - .4;
    PONDS.push(P);
    fgAdd(x - P.R - 20, z - P.R - 20, x + P.R + 20, z + P.R + 20, 'po', P);
  }

  /* the road: an old county road that crosses the forest from rim to rim */
  {
    const th = R() * TAU, off = 260 + R() * 260, nx = cos(th), nz = sin(th);
    const L = sqrt(max(0, (WORLD_R - 10) ** 2 - off * off));
    const pts = [];
    for (let t = -L; t <= L; t += 9) {
      const wob = 26 * n2(t / 260 + 11, 3) + 7 * n2(t / 70, 7);
      pts.push([nx * (off + wob) - nz * t, nz * (off + wob) + nx * t]);
    }
    ROAD = { pts, w: 2.6 };
  }
  /* rest stops and wrecks near the road move onto its verge */
  for (const r of sites) {
    if (r.t != 'wreck' && r.t != 'lamp') continue;
    const [d, i, t] = polyDist(ROAD.pts, r.x, r.z);
    if (d > 95 || max(abs(r.i), abs(r.j)) <= 1 && r.t == 'lamp') continue;
    const a = ROAD.pts[i], b = ROAD.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz);
    const px = a[0] + dx * t, pz = a[1] + dz * t, side = ((r.x - px) * -dz + (r.z - pz) * dx) > 0 ? 1 : -1;
    const o = r.t == 'wreck' ? 4.6 : 4.2;
    const nxp = px - dz / l * o * side, nzp = pz + dx / l * o * side;
    if (!farFromSites(nxp, nzp, 0) && sites.some(s => s !== r && hypot(s.x - nxp, s.z - nzp) < 30)) continue;
    r.x = nxp; r.z = nzp;
    r.yaw = atan2(dx, dz) + (r.t == 'lamp' ? (side > 0 ? -PI / 2 : PI / 2) : (R() - .5) * .5 + (R() < .5 ? PI : 0));
  }

  /* trails: a spanning tree over the sites, the overlook and the ponds, plus spurs to the road */
  {
    const nodes = [[0, 0], ...sites.map(r => [r.x, r.z]), ...PONDS.map(p => [p.x + p.R + 6, p.z])];
    const inT = [0], out = nodes.map((_, i) => i).slice(1), edges = [];
    while (out.length) {
      let best = null;
      for (const a of inT) for (const b of out) {
        const d = hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]);
        if (!best || d < best[2]) best = [a, b, d];
      }
      inT.push(best[1]); out.splice(out.indexOf(best[1]), 1);
      if (best[2] < 520) edges.push(best);
    }
    for (const [a, b] of edges) {
      const A = nodes[a], B = nodes[b], L = hypot(B[0] - A[0], B[1] - A[1]), n = max(2, ceil(L / 8));
      const nx = -(B[1] - A[1]) / L, nz = (B[0] - A[0]) / L, ph = R() * 50, amp = min(40, L * .12);
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, w = sin(t * PI) * (amp * n2(t * L / 140 + ph, 2) + 4 * n2(t * L / 30 + ph, 5));
        pts.push([lerp(A[0], B[0], t) + nx * w, lerp(A[1], B[1], t) + nz * w]);
      }
      TRAILS.push({ pts, w: .85 + R() * .3 });
    }
  }

  riverProfiles(R);

  /* the creek runs downhill from a spring until it finds a pond, a hollow or the rim */
  for (let n = 0, tries = 0; n < (land == 2 ? 1 : 2) && tries < 40; tries++) {
    const a = R() * TAU, r = 250 + R() * 500;
    let x = cos(a) * r, z = sin(a) * r;
    if (!farFromSites(x, z, 40)) continue;
    { const w = waterSample(x, z, WQs, 0); if (w && w.out < 30) continue }
    const pts = [[x, z]];
    let dir = R() * TAU, lv = hFeat(x, z) - .5;
    const lvs = [lv];
    let end = null;
    for (let i = 0; i < 300; i++) {
      const e = 3, gx = hPre(x + e, z) - hPre(x - e, z), gz = hPre(x, z + e) - hPre(x, z - e);
      const want = atan2(-gx, -gz);           // straight downhill (x,z order matches sin/cos below)
      const g = hypot(gx, gz);
      dir = dampA(dir, want, g > .05 ? 1.2 : .25, 1) + (R() - .5) * .35;
      x += sin(dir) * 7; z += cos(dir) * 7;
      if (!farFromSites(x, z, 18) || CLIFFS.some(C => abs(hypot(x - C.x, z - C.z) - C.R) < 16)) break;
      lv = min(lv - .025, hFeat(x, z) - .45);       /* hFeat: river valleys are already cut */
      pts.push([x, z]); lvs.push(lv);
      if (rimDist(x, z) > -150) { end = 'rim'; break }
      const P = PONDS.find(p => hypot(p.x - x, p.z - z) < p.R);
      if (P) { end = P; break }
      const w = waterSample(x, z, WQs, 0);          /* a tributary: it ends where it meets a river */
      if (w && w.k == 1 && w.out < 0) { end = { L: w.L, river: 1 }; break }
    }
    if (pts.length < 25) continue;
    if (end == null && PONDS.length < 5) {     // it pools where it stops
      const P = { x, z, R: 10 + R() * 8, D: 1, k: R() * 40, L: lv + .05 };
      PONDS.push(P); fgAdd(x - P.R - 20, z - P.R - 20, x + P.R + 20, z + P.R + 20, 'po', P);
      end = P;
    }
    if (end && end.L != null) {               // the creek must arrive above the pond's water line
      for (let i = 0; i < lvs.length; i++) lvs[i] = max(lvs[i], end.L + (lvs.length - 1 - i) * .02);
    }
    const W0 = .8 + R() * .4, W1 = 1.8 + R() * 1.4;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const s = { a: pts[i], b: pts[i + 1], la: lvs[i], lb: lvs[i + 1], wa: lerp(W0, W1, i / pts.length), wb: lerp(W0, W1, (i + 1) / pts.length), D: .45 + .35 * i / pts.length };
      segs.push(s);
      fgAdd(min(s.a[0], s.b[0]) - 16, min(s.a[1], s.b[1]) - 16, max(s.a[0], s.b[0]) + 16, max(s.a[1], s.b[1]) + 16, 'cr', s);
    }
    CREEKS.push({ pts, lvs, segs, end: end == 'rim' ? 'rim' : end && end.river ? 'river' : 'pond' });
    n++;
  }

  waterIndex();
}

/* ---- the world mask: R trail, G wet ground, B road, A cleared ground ---- */
function maskIdx(x, z) {
  const i = floor((x / MASK_W + .5) * MASK_N), j = floor((z / MASK_W + .5) * MASK_N);
  return i < 0 || j < 0 || i >= MASK_N || j >= MASK_N ? -1 : (j * MASK_N + i) * 4;
}
/* 0..1 per channel at a world point (nearest texel) */
function maskAt(x, z, ch) { const k = maskIdx(x, z); return k < 0 || !MASK ? 0 : MASK[k + ch] / 255 }

function rasterMask() {
  MASK = new Uint8Array(MASK_N * MASK_N * 4);
  const px = MASK_W / MASK_N;
  const stamp = (P, w, edge, ch, k = 1) => {
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], R_ = w + edge;
      const i0 = floor(((min(a[0], b[0]) - R_) / MASK_W + .5) * MASK_N), i1 = ceil(((max(a[0], b[0]) + R_) / MASK_W + .5) * MASK_N);
      const j0 = floor(((min(a[1], b[1]) - R_) / MASK_W + .5) * MASK_N), j1 = ceil(((max(a[1], b[1]) + R_) / MASK_W + .5) * MASK_N);
      const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
      for (let j = max(0, j0); j <= min(MASK_N - 1, j1); j++) for (let q = max(0, i0); q <= min(MASK_N - 1, i1); q++) {
        const x = (q + .5) * px - MASK_W / 2, z = (j + .5) * px - MASK_W / 2;
        const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2), d = hypot(x - a[0] - dx * t, z - a[1] - dz * t);
        const v = (1 - smooth(w, w + edge, d)) * 255 * k, o = (j * MASK_N + q) * 4 + ch;
        if (v > MASK[o]) MASK[o] = v;
      }
    }
  };
  for (const T of TRAILS) stamp(T.pts, T.w, 1.4, 0), stamp(T.pts, T.w + 1.5, 2, 3);
  if (ROAD) stamp(ROAD.pts, ROAD.w, 1.2, 2), stamp(ROAD.pts, ROAD.w + 3, 3, 3);
  /* G: up to .5 = how wet the ground is; above .5 = under water or on a gravel bar, from silt (.5) to clean gravel (1) */
  for (const C of CREEKS) for (const s of C.segs) stamp([s.a, s.b], s.wb + 1.2, 3, 1, .5), stamp([s.a, s.b], s.wb * .85, .5, 1, .95), stamp([s.a, s.b], s.wb + 3, 3, 3);
  for (const P of PONDS) {
    const pts = []; for (let i = 0; i <= 24; i++) pts.push([P.x + cos(i / 24 * TAU) * P.R, P.z + sin(i / 24 * TAU) * P.R]);
    stamp(pts, 2.5, 4, 1, .5); stamp([[P.x, P.z], [P.x + .01, P.z]], P.R, 1, 1, .56); stamp([[P.x, P.z], [P.x + .01, P.z]], P.R + 4, 4, 3);
  }
  /* rivers: the bed by reach (silty pools, gravel fords and rapids), gravel bars inside the bends, wet margins */
  {
    const seen = new Uint8Array(MASK_N * MASK_N), o = {};
    for (const Rv of RIVERS) for (let i = 0; i < Rv.n - 1; i++) {
      const W = max(Rv.WL[i], Rv.WR[i]) + 8;
      const i0 = floor(((min(Rv.X[i], Rv.X[i + 1]) - W) / MASK_W + .5) * MASK_N), i1 = ceil(((max(Rv.X[i], Rv.X[i + 1]) + W) / MASK_W + .5) * MASK_N);
      const j0 = floor(((min(Rv.Z[i], Rv.Z[i + 1]) - W) / MASK_W + .5) * MASK_N), j1 = ceil(((max(Rv.Z[i], Rv.Z[i + 1]) + W) / MASK_W + .5) * MASK_N);
      for (let j = max(0, j0); j <= min(MASK_N - 1, j1); j++) for (let q = max(0, i0); q <= min(MASK_N - 1, i1); q++) {
        const id = j * MASK_N + q; if (seen[id]) continue; seen[id] = 1;
        const x = (q + .5) * px - MASK_W / 2, z = (j + .5) * px - MASK_W / 2, w = waterSample(x, z, o, 0);
        if (!w || w.k != 1) continue;
        const Q = WQ.R, gr = rvI(Q, 'GR', WQ.i, WQ.t), bs = rvI(Q, WQ.u >= 0 ? 'BL' : 'BR', WQ.i, WQ.t), out = w.out;
        let g = out < 0 ? .5 + .5 * gr : .5 * (1 - smooth(0, 3.5, out));
        if (out >= 0 && bs < .14) g = max(g, (.62 + .3 * smooth(.14, .05, bs)) * (1 - smooth(2, 6, out)));
        const k = id * 4;
        MASK[k + 1] = max(MASK[k + 1], g * 255); MASK[k + 3] = max(MASK[k + 3], (1 - smooth(3, 8, out)) * 255);
      }
    }
  }
  for (const p of PROPS) { const T = PT[p.k]; if (T && T.clear) stamp([[p.x, p.z], [p.x + .01, p.z]], T.clear, 1.5, 3) }
  if (gl) {
    if (MASKTEX) gl.deleteTexture(MASKTEX);
    MASKTEX = tex2(MASK_N, MASK_N, gl.RGBA8, { mips: 1 });
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MASK_N, MASK_N, gl.RGBA, gl.UNSIGNED_BYTE, MASK);
  }
}
