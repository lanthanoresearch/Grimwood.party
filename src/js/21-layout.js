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
  if (e < -7) return false;
  if (e > 60) return true;
  /* measured from the last of the ground (a river's own bed, where one goes over): nobody lives on in the face */
  const j = rimJ(p[0], p[2], e); if (j < 0) return false;
  const d = hypot(p[0], p[2]), k = (d - j - 1) / d;
  return p[1] < terrainH(p[0] * k, p[2] * k) - 9;
}
/* called once per sim step from 40-sim: whoever fell into the chasm dies */
function worldFall() {
  for (const e of G.ents) if (alive(e)) rimClear(e.pos, e.mon ? .9 : .35);   // in the air beside the face, never inside the rock (21c)
  for (const e of G.ents) if (alive(e) && worldEdgeKill(e.pos)) {
    const v = [...e.vel];
    if (e.mon) { hurtMon(e, 1e4, null, 'fell'); e.blood = 0 } else killH(e, 'fell');
    e.fallK = v; e.overV = max(9, -v[1]);   // the fall goes on: the body keeps all of its speed
  }
}
/* height of the land at the rim nearest to (x,z) */
function rimH(x, z) {
  const d = hypot(x, z) || 1, R = rimR(x, z) - 3;
  return hRaw(x / d * R, z / d * R) * .5 + 2;
}
/* AI helper: is (x,z) a bad place to step (near the rim, or a sheer drop from height y)? */
function worldAvoid(x, z, y) {
  const e = rimDist(x, z);
  if (e > -6 || e > -13 && rimJ(x, z, e) > -4) return true;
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
  /* the high side eases back down to the land well before the band ends (it used to stop dead 40 m in: a hidden wall) */
  const hd = max(0, -(r - C.R) * C.up);
  return (C.H * step + top + led) * f * (1 - smooth(14, 38, hd));
}

/* the ground with cliffs, before water is carved into it */
function hPre(x, z) {
  let h = hRaw(x, z);
  const c = FGRID.get(fgk(x, z));
  if (c) for (const C of c.cl) h += cliffAdd(C, x, z);
  return h;
}
const fgk = (x, z) => floor(x / FG) * 65536 + floor(z / FG);

/* how far past the broken line of the lip (0: the last of the ground). The line itself is drawn in 21c-rim-cliff */
function rimJ(x, z, e = rimDist(x, z)) { return e - rimAt(rimLine().out, atan2(z, x)) }
/* Final shape of the land: features, water and the rim. Used by baseH. top: the ground as if it went on past the lip */
function hFeat(x, z, top) {
  const e = rimDist(x, z);
  let h = rimShape(hPre(x, z), e);
  const c = FGRID.get(fgk(x, z));
  if (c && (c.po.length || c.cr.length || c.rv.length)) h = waterCarve(c, x, z, h);
  if (c && c.gu.length) h -= gullyCut(c.gu, x, z);   /* dry ditches: 21b-gullies */
  /* the rim: a sheer drop into the chasm (rivers pour over it) */
  if (e > RIM_IN && !top) {
    const j = rimJ(x, z, e);
    if (j <= 0) return h;
    h -= 46 * smooth(0, 1.7, j);                                             // straight down: nowhere to climb, no slope to slide
    h -= RIM_DROP * .68 * smooth(1.2, 15, j) + RIM_DROP * .22 * smooth(16, 180, e);
    h -= 9 * smooth(2, 5, j) * (1 - smooth(6, 12, j)) * (n2(x / 5, z / 5) * .5 + .5);   // ribs and hollows in the face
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

/* ---- water in the land: ponds, creeks and rivers ----
   Every body of water near a point gives a FLOOR (the land is raised to at least this: low banks that hold the water in)
   and a CEILING (the land is cut down to at most this: the bed, then the banks rising away from the water), each with a
   fade (0 = full effect, 1 = none). All floors are applied first, then all ceilings, so a channel always cuts through
   any bank it meets and features never fight over a point. Every profile is a continuous function of position, the
   bed meets the bank exactly at the waterline (both at level + WEDGE), and within one creek or river only the nearest
   segment of each run of neighbouring segments shapes the ground, so there are no steps, cracks or seams anywhere.
   (Before, the nearest feature or segment won outright and banks were switched on and off, which made walls and
   ledges where two of them met; scripts/test-banks.mjs checks this.) */
const WEDGE = .04;                       // the land at the waterline stands this far above the water
/* Near the outer edge of a feature's reach its bank keeps steepening (up to about 1:1 at the edge), so where the land
   around stands higher than the reach allows for, the bank climbs to meet it instead of ending in a step at the fade.
   o: metres out from the waterline, reach: where the feature's say ends (same measure); it starts no nearer than 8 m. */
const wallUp = (o, reach, len, k) => { const q = o - max(reach - len, 8); return q > 0 ? k * q * q : 0 };
const WCF = new Float64Array(4 * 48);    // scratch: lo, fl, hi, fc per contributing feature
let WCN = 0;
function wcPush(lo, fl, hi, fc) { if (WCN < 48) { const k = WCN++ * 4; WCF[k] = lo; WCF[k + 1] = fl; WCF[k + 2] = hi; WCF[k + 3] = fc } }
function waterCarve(c, x, z, h) {
  WCN = 0;
  for (let k = 0; k < c.po.length; k++) pondShape(c.po[k], x, z, h);
  if (c.cr.length) creekShapes(c.cr, x, z);
  if (c.rv.length) riverShapes(c.rv, x, z);
  for (let k = 0; k < WCN; k++) { const lo = WCF[k * 4], fl = WCF[k * 4 + 1]; if (fl < 1 && lo > h) h = lerp(lo, h, fl) }
  for (let k = 0; k < WCN; k++) { const hi = WCF[k * 4 + 2], fc = WCF[k * 4 + 3]; if (fc < 1 && hi < h) h = lerp(hi, h, fc) }
  return h;
}
/* ponds: a bowl below the water line, a shore that rises gently from it. P.F: how far out the banks reach, longer
   where the pond lies deep below the land around it, so its sides stay walkable slopes */
/* how much the land around a would-be pond rises above its water: ponds only go where the ground holds them gently */
function pondRise(P) {
  let up = 0;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; up = max(up, hDry(P.x + cos(a) * (P.R * 1.15 + 14), P.z + sin(a) * (P.R * 1.15 + 14)) - P.L) }
  return up;
}
/* how far out the banks reach: until the bank (rising .3 m a metre) stands above all the land around, then a fade
   over the last 8 m that changes nothing (a fade across land still above the bank would make a steep step) */
function pondReach(P) {
  let up = 0;
  for (const o of [4, 10, 18, 28, 40]) for (let i = 0; i < 12; i++) {
    const a = (i + .5 * (o & 1)) / 12 * TAU, r = P.R * 1.15 + o;
    up = max(up, hDry(P.x + cos(a) * r, P.z + sin(a) * r) - P.L);
  }
  return clamp(10 + up / .3, 16, 70);
}
function pondAdd(P) {
  P.F = pondReach(P);
  PONDS.push(P);
  const m = P.R * 1.15 + P.F + 2;
  fgAdd(P.x - m, P.z - m, P.x + m, P.z + m, 'po', P);
}
function pondDist(P, x, z) { return hypot(x - P.x, z - P.z) * (1 + .12 * n2(x / 9 + P.k, z / 9)) }
function pondShape(P, x, z, h) {
  const d = pondDist(P, x, z);
  if (d > P.R + P.F) return;
  if (d < P.R) {
    const q = d / P.R, bed = P.L + WEDGE - (P.D + WEDGE) * (1 - q * q) - .12 * (1 - q * q) * (n2(x / 7 + P.k, z / 7) * .5 + .5);
    wcPush(bed, 0, bed, 0);
  } else {
    const o = d - P.R;
    wcPush(P.L + WEDGE + .05 * o, smooth(2, 7, o), P.L + WEDGE + .3 * o + wallUp(o, P.F, 22, .016), smooth(P.F - 8, P.F, o));
  }
}
/* the creek: a channel cut below its own water line. Segments carry .ci (which creek) and .i (index along it) */
function segD(s, x, z) {
  const ax = s.a[0], az = s.a[1], bx = s.b[0] - ax, bz = s.b[1] - az;
  const t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz));
  return hypot(x - ax - bx * t, z - az - bz * t);
}
function creekShapes(list, x, z) { runBlend(list, x, z, 0) }
function creekShape(s, t, d, x, z) {
  const w = lerp(s.wa, s.wb, t), lv = lerp(s.la, s.lb, t);
  if (d < w) {
    const q = d / w;
    RSH.lo = RSH.hi = lv + WEDGE - (s.D + WEDGE) * (1 - q * q) - .06 * (1 - q * q) * (n2(x / 6 + 7, z / 6) * .5 + .5); RSH.fl = RSH.fc = 0;
  } else {
    const o = d - w;
    RSH.lo = lv + WEDGE + .05 * o; RSH.fl = smooth(1.5, 5, o); RSH.hi = lv + WEDGE + .32 * o + wallUp(o, s.cr - w, 16, .025); RSH.fc = smooth(s.cr - 6, s.cr, d);
  }
}
/* waterAt(x, z), the water surface height or null, lives in 36-water-data with the rest of the water queries */

function fgAdd(x0, z0, x1, z1, key, f) {
  for (let i = floor(x0 / FG); i <= floor(x1 / FG); i++) for (let j = floor(z0 / FG); j <= floor(z1 / FG); j++) {
    const k = i * 65536 + j;
    let c = FGRID.get(k);
    if (!c) FGRID.set(k, c = { cl: [], po: [], cr: [], rv: [], gu: [] });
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
function buildLayout(land, dens) {
  const R = rng((SEED * 2654435761 >>> 0) ^ 0x5eed);
  RIML = null; CLIFFS = []; PONDS = []; CREEKS = []; TRAILS = []; ROAD = null; FGRID = new Map();
  const sites = REGL.filter(r => r.S);
  const farFromSites = (x, z, m) => sites.every(r => hypot(x - r.x, z - r.z) > (r.R || 8) + m);
  const inDisc = (x, z, m) => hypot(x, z) < WORLD_R - m;

  /* cliffs */
  const nCl = dens > 3 ? 2 /* rare (owner message 465) */ : land == 0 ? 4 : land == 2 ? 6 : 5;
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
  const nPo = land == 0 ? 5 : land == 2 ? 7 : 6;
  for (let k = 0, tries = 0; k < nPo && tries < 300; tries++) {
    const a = R() * TAU, r = 160 + R() * (WORLD_R - 330), x = cos(a) * r, z = sin(a) * r;
    if (!farFromSites(x, z, 60) || PONDS.some(p => hypot(p.x - x, p.z - z) < 220)) continue;
    if (CLIFFS.some(C => hypot(C.x - x, C.z - z) < C.R + 70)) continue;
    if (RIVERS.some(Q => { for (let i = 0; i < Q.n; i += 2) if (hypot(Q.X[i] - x, Q.Z[i] - z) < 75) return true })) continue;   /* rivers have their own valleys */
    let ring = 0; for (let i = 0; i < 8; i++) ring += hPre(x + cos(i) * 40, z + sin(i) * 40);
    if (hPre(x, z) > ring / 8 + .5 && tries < 220) continue;   // prefer low ground
    const P = { x, z, R: 13 + R() * 15, D: 1.2 + R() * 1.2, k: R() * 40 };
    /* the water stands below the lowest point of its rim, so it never needs a dam on a slope */
    P.L = hDry(x, z) - .4;
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = P.R * 1.15 + 1.5; P.L = min(P.L, hDry(x + cos(a) * r, z + sin(a) * r) - .3) }
    if (pondRise(P) > 7) continue;               /* not on a steep hillside */
    pondAdd(P); k++;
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
    r.x = nxp; r.z = nzp; r.verge = { side, o };
    r.yaw = atan2(dx, dz) + (r.t == 'lamp' ? (side > 0 ? -PI / 2 : PI / 2) : (R() - .5) * .5 + (R() < .5 ? PI : 0));
  }
  /* a building's levelled ground would bury a river: sites too near one move out of its valley (35-rivers) */
  riverClearSites(sites);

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

  riverProfiles(R); RIML = null;   /* (the lip runs differently where they pour over it) */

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
      /* (a creek never doubles back on itself in one step: a hairpin makes the channel's two sides fight over the bank) */
      { const nd = dampA(dir, want, g > .05 ? 1.2 : .25, 1) + (R() - .5) * .35, dd = atan2(sin(nd - dir), cos(nd - dir)); dir += clamp(dd, -.55, .55) }
      x += sin(dir) * 7; z += cos(dir) * 7;
      if (!farFromSites(x, z, 30) || CLIFFS.some(C => abs(hypot(x - C.x, z - C.z) - C.R) < 16)) { [x, z] = pts[pts.length - 1]; break }
      const g0 = hFeat(x, z) - .45;                   /* hFeat: river valleys and earlier creeks are already cut */
      if (g0 > lv + 1) { [x, z] = pts[pts.length - 1]; break }   /* the land rises ahead: no canyons, it pools here instead */
      /* the land falls away faster than a creek can cut down (a valley wall, a steep hillside): it soaks away here rather
         than gouge a ravine whose sides nobody could walk */
      if (g0 < lv - 2.4) { [x, z] = pts[pts.length - 1]; break }
      /* circling in a hollow: it pools here */
      let back = false; for (let k = 0; k < pts.length - 6; k++) if (hypot(pts[k][0] - x, pts[k][1] - z) < 24) { back = true; break }
      if (back) { [x, z] = pts[pts.length - 1]; break }
      lv = min(lv - .025, g0);
      pts.push([x, z]); lvs.push(lv);
      if (rimDist(x, z) > -150) { end = 'rim'; break }
      const P = PONDS.find(p => hypot(p.x - x, p.z - z) < p.R);
      if (P) { end = P; break }
      const w = waterSample(x, z, WQs, 0);          /* a tributary: it ends where it meets a river */
      if (w && w.k == 1 && w.out < 0) { end = { L: w.L, river: 1 }; break }
      /* ... or where it meets an earlier creek */
      let cm = null; for (const C of CREEKS) for (const s of C.segs) if (segD(s, x, z) < max(s.wa, s.wb) + 1) cm = s;
      if (cm) { const t = clamp(((x - cm.a[0]) * (cm.b[0] - cm.a[0]) + (z - cm.a[1]) * (cm.b[1] - cm.a[1])) / ((cm.b[0] - cm.a[0]) ** 2 + (cm.b[1] - cm.a[1]) ** 2)); end = { L: lerp(cm.la, cm.lb, t), river: 1 }; break }
    }
    if (pts.length < 25) continue;
    if (end == null) {                        // it pools where it stops
      const P = { x, z, R: 10 + R() * 8, D: 1, k: R() * 40, L: lv + .05 };
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = P.R * 1.15 + 1.5; P.L = min(P.L, hFeat(x + cos(a) * r, z + sin(a) * r) - .3) }
      if (pondRise(P) < 9 && !PONDS.some(Q => hypot(Q.x - P.x, Q.z - P.z) < Q.R * 1.15 + P.R * 1.15 + 14)) { pondAdd(P); end = P }
    }
    if (end && end.L != null) {               // the creek must arrive above the pond's water line
      for (let i = 0; i < lvs.length; i++) lvs[i] = max(lvs[i], end.L + .03);
    }
    const W0 = .8 + R() * .4, W1 = 1.8 + R() * 1.4;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      /* with nowhere to go it soaks away into the ground: narrower and shallower over its last fifty metres */
      const ta = end ? 1 : smooth(0, 7, pts.length - 1 - i), tb = end ? 1 : smooth(0, 7, pts.length - 2 - i);
      const s = { a: pts[i], b: pts[i + 1], la: lvs[i], lb: lvs[i + 1], wa: lerp(W0, W1, i / pts.length) * lerp(.15, 1, ta), wb: lerp(W0, W1, (i + 1) / pts.length) * lerp(.15, 1, tb), D: (.45 + .35 * i / pts.length) * lerp(.1, 1, ta), ci: CREEKS.length, i };
      /* how far its banks reach: until they (rising .32 m a metre) stand above the land beside it */
      let g = 0; const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l = hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, w = max(s.wa, s.wb);
      for (const f of [0, .5, 1]) for (const o of [w + 4, w + 10, w + 20, w + 32]) for (const sg of [-1, 1]) g = max(g, hDry(s.a[0] + dx * f + nx * o * sg, s.a[1] + dz * f + nz * o * sg));
      s.cr = min(44, w + 9 + max(0, g - max(s.la, s.lb) - WEDGE) / .32);
      segs.push(s);
    }
    /* changing slowly along the creek (a moving maximum, then an average), so neighbouring segments agree */
    { const m = segs.map((_, i) => { let v = 0; for (let j = max(0, i - 3); j <= min(segs.length - 1, i + 3); j++) v = max(v, segs[j].cr); return v });
      segs.forEach((s, i) => { let v = 0, k = 0; for (let j = max(0, i - 3); j <= min(segs.length - 1, i + 3); j++) { v += m[j]; k++ } s.cr = v / k;
        fgAdd(min(s.a[0], s.b[0]) - s.cr - 2, min(s.a[1], s.b[1]) - s.cr - 2, max(s.a[0], s.b[0]) + s.cr + 2, max(s.a[1], s.b[1]) + s.cr + 2, 'cr', s) }) }
    CREEKS.push({ pts, lvs, segs, end: end == 'rim' ? 'rim' : end && end.river ? 'river' : end ? 'pond' : 'sink' });
    n++;
  }

  waterIndex();
  gulliesBuild();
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
  /* the path on and off each bridge, and no trees in its way */
  for (const S of SPANS) { for (const P of S.path) stamp(P, S.k == 'road' ? 2.2 : .8, 1.3, 0), stamp(P, 1.9, 1.5, 3); stamp(spEnds(S, 1).map(e => [e[0], e[2]]), S.hw + 1.7, 1.6, 3) }
  for (const P of natLines()) stamp(P, 1.3, 1.4, 3);
  /* gullies: bare earth down in them, no trees in the bottom */
  for (const g of GULLIES) stamp(g.pts, .6, 1.6, 3), stamp(g.pts, .3, 1.9, 1, .3);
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
