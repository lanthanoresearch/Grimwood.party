/* ===== Rivers: one or two long rivers per match =====
   A river is a dense polyline (a sample every RSTEP metres) that carries its own profile: water level, the waterline on
   each side, depth, thalweg, surface speed, turbulence, gravel, eddies and how far its valley reaches.
   The profile is a sequence of reaches (deep slow pools, gravel fords, runs, rapids over rocks, narrow chutes) fitted
   under the land, so the river always sits in its own valley and the level only ever falls downstream.
   Generation (called from buildLayout in 21-layout, seeded like the rest):
     riverPaths(R, land, sites)    picks the courses before the ponds are placed (ponds keep clear of them)
     riverProfiles(R)              once trails and the road exist: crossings, reaches, levels, rocks, logs, stones
   hFeat (21-layout) calls riverCarve() so terrain, physics and rendering all agree. 36-water-data answers queries. */

let RIVERS = [], RROCKS = [], RLOGS = [], RCROSS = [], RCHUNK = new Map(), RBRK = 0;
const RSTEP = 4;   // metres between river samples
/* reach types: core half width hw, max depth D, surface speed v, base turbulence tu, gravel on the bed gr,
   bank-side exponent of the cross section p (high = flat bottom, steep sides), minimum fall per metre sl, length */
const REACH = {
  pool:  { hw: [6, 8.5],   D: [1.8, 2.6], v: [.22, .45], tu: .02, gr: .3, p: 2,   sl: .0003, len: [55, 110] },
  run:   { hw: [4.2, 6],   D: [.9, 1.3],  v: [.8, 1.2],  tu: .14, gr: .7, p: 2.4, sl: .003,  len: [40, 90] },
  ford:  { hw: [6.5, 8.5], D: [.32, .5],  v: [.6, .85],   tu: .2,  gr: 1,  p: 5,   sl: .005,  len: [30, 55] },
  rapid: { hw: [3.8, 5.2], D: [.55, .85], v: [2.6, 3.4], tu: .78, gr: 1,  p: 3,   sl: .028,  len: [30, 60] },
  chute: { hw: [2.1, 2.9], D: [1, 1.35],  v: [3.3, 4],   tu: .92, gr: .9, p: 1.7, sl: .04,   len: [16, 28] },
};
const RTYPES = ['pool', 'run', 'ford', 'rapid', 'chute'];
/* the fastest and roughest a steep stretch may make each kind of reach (speed m/s, turbulence) */
const RIFFLE = { pool: [1.1, .4], ford: [.95, .34], run: [2.2, .6], rapid: [3.6, .75], chute: [3.6, .75] };
/* per-sample channels of a river (Float32Arrays) */
const RCH_ = ['X', 'Z', 'S', 'TX', 'TZ', 'K', 'L', 'HC', 'WL', 'WR', 'D', 'TH', 'PL', 'PR', 'BL', 'BR', 'UL', 'UR', 'V', 'TU', 'GR', 'ED', 'ES', 'CR', 'VS', 'FT', 'TY'];

/* the land with the rim's lowering but no water: what a river has to fit under */
function hDry(x, z) { return rimShape(hPre(x, z), rimDist(x, z)) }

/* ---------- courses ---------- */
function riverPaths(R, land, sites) {
  RIVERS = []; RROCKS = []; RLOGS = []; RCROSS = []; RCHUNK = new Map(); WGRID = new Map(); RBRK = SEED % 3;
  const want = land == 2 ? 1 : 2;
  /* what a course should avoid: the overlook, buildings (their ground is levelled), cliffs, the sunset view, the other river */
  const pen = (x, z) => {
    let p = 0;
    const r0 = hypot(x, z); if (r0 < 190) p += (190 - r0) * 6;
    for (const s of sites) { const d = hypot(x - s.x, z - s.z), m = (s.R || 8) + 62; if (d < m) p += (m - d) * 8 }
    for (const C of CLIFFS) if (cliffAdd(C, x, z) != 0 || abs(hypot(x - C.x, z - C.z) - C.R) < 40 && cliffAdd(C, x + 30, z) + cliffAdd(C, x - 30, z) != 0) p += 120;
    for (const Q of RIVERS) for (let i = 0; i < Q.n; i += 3) { const d = hypot(x - Q.X[i], z - Q.Z[i]); if (d < 260) p += (260 - d) * 6 }
    if (x < 0 && x > -160 && abs(z) < -x * .6 + 25) p += 300;
    return p;
  };
  for (let k = 0; k < want; k++) {
    let best = null;
    for (let tr = 0; tr < 48; tr++) {
      const a0 = R() * TAU, r0 = WORLD_R - 170 - R() * 300, a1 = a0 + PI + (R() - .5) * 1.7;
      const A = [cos(a0) * r0, sin(a0) * r0], B = [cos(a1) * (WORLD_R + 40), sin(a1) * (WORLD_R + 40)];
      const P = riverCourse(R, A, B);
      if (!P) continue;
      const sc = riverScore(P, pen);
      if (!best || sc < best.sc) best = { sc, P };
    }
    if (!best || best.sc > 4e5) continue;
    const P = best.P, n = P.length, Rv = { n, id: RIVERS.length };
    for (const c of RCH_) Rv[c] = new Float32Array(n);
    for (let i = 0; i < n; i++) { Rv.X[i] = P[i][0]; Rv.Z[i] = P[i][1] }
    RIVERS.push(Rv);
  }
}
/* Building sites (barn, cabin, camp, wreck, lamp) level their ground (terrainH lerps to the site's height within R+16 m),
   which would bury a river under up to several metres of ground. Every site too near a course moves out of its valley:
   to the nearest clear spot, or along the road verge for the wrecks and rest stops that stand by the road. */
function riverClearSites(sites) {
  if (!RIVERS.length) return;
  const need = r => (r.R || 8) + 16 + 24;       /* the pad and its fade, half the widest channel, a bank */
  const rd = (x, z) => { let d = 1e9; for (const Q of RIVERS) for (let i = 0; i < Q.n; i++) d = min(d, hypot(x - Q.X[i], z - Q.Z[i])); return d };
  const ok = (r, x, z) => rd(x, z) >= need(r) && rimDist(x, z) < -140 && hypot(x, z) > 150
    && sites.every(s => s === r || hypot(s.x - x, s.z - z) > (s.R || 8) + (r.R || 8) + 30)
    && PONDS.every(P => hypot(P.x - x, P.z - z) > P.R * 1.2 + (r.R || 8) + 26)
    && CLIFFS.every(C => abs(hypot(x - C.x, z - C.z) - C.R) > (r.R || 8) + 40);
  for (const r of sites) {
    if (rd(r.x, r.z) >= need(r)) continue;
    let to = null;
    if (r.verge && ROAD) {
      /* slide along the road, keeping to the same side */
      const P = ROAD.pts, [, i0] = polyDist(P, r.x, r.z), dir0 = atan2(P[i0 + 1][0] - P[i0][0], P[i0 + 1][1] - P[i0][1]);
      for (let k = 1; k < 40 && !to; k++) for (const sg of [1, -1]) {
        const i = i0 + sg * k; if (i < 0 || i >= P.length - 1) continue;
        const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz);
        const x = a[0] - dz / l * r.verge.o * r.verge.side, z = a[1] + dx / l * r.verge.o * r.verge.side;
        if (ok(r, x, z)) { to = [x, z, atan2(dx, dz)]; break }
      }
      if (to) r.yaw += to[2] - dir0;          /* it keeps its angle to the road */
    } else {
      for (let k = 1; k <= 22 && !to; k++) for (let a = 0; a < 16; a++) {
        const g = a / 16 * TAU + k, x = r.x + cos(g) * k * 4, z = r.z + sin(g) * k * 4;
        if (ok(r, x, z)) { to = [x, z]; break }
      }
    }
    if (to) { r.x = to[0]; r.z = to[1] }
    else { r.S = false; r.t = 'pine' }        /* nowhere to stand: it was never built */
  }
}
/* a winding course from A toward B: a smoothed random chain, then meanders, resampled every RSTEP metres and cut at the rim */
function riverCourse(R, A, B) {
  const K = 7, dx = B[0] - A[0], dz = B[1] - A[1], Ln = hypot(dx, dz), nx = -dz / Ln, nz = dx / Ln;
  const ctl = [A]; let off = 0;
  for (let k = 1; k < K; k++) { off = clamp(off + (R() - .5) * 200, -240, 240); const t = k / K; ctl.push([A[0] + dx * t + nx * off, A[1] + dz * t + nz * off]) }
  ctl.push(B);
  /* Catmull-Rom through the chain */
  const raw = [];
  for (let k = 0; k < ctl.length - 1; k++) {
    const p0 = ctl[max(0, k - 1)], p1 = ctl[k], p2 = ctl[k + 1], p3 = ctl[min(ctl.length - 1, k + 2)];
    const m = ceil(hypot(p2[0] - p1[0], p2[1] - p1[1]) / 6);
    for (let j = 0; j < m; j++) {
      const t = j / m, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      raw.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  raw.push(B);
  let P = resample(raw, 6);
  /* meanders: a lateral swing whose wavelength and amplitude wander along the river */
  const ph0 = R() * TAU, sd = R() * 50; let ph = ph0;
  const Q = P.map((p, i) => {
    const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = hypot(tx, tz) || 1;
    const s = i * 6, lam = 150 + 80 * (n2(s / 400 + sd, 3) * .5 + .5);
    ph += TAU * 6 / lam;
    const amp = (14 + 22 * (n2(s / 330 + sd, 9) * .5 + .5)) * smooth(0, 60, s);
    const o = amp * sin(ph) + 6 * n2(s / 60 + sd, 1);
    return [p[0] - tz / l * o, p[1] + tx / l * o];
  });
  for (let it = 0; it < 3; it++) for (let i = 1; i < Q.length - 1; i++) { Q[i][0] = (Q[i - 1][0] + Q[i][0] * 2 + Q[i + 1][0]) / 4; Q[i][1] = (Q[i - 1][1] + Q[i][1] * 2 + Q[i + 1][1]) / 4 }
  P = resample(Q, RSTEP);
  /* end where it pours over the rim; the source must be well inside it */
  let end = -1;
  for (let i = 0; i < P.length; i++) if (rimDist(P[i][0], P[i][1]) > -2.5) { end = i; break }
  if (end < 200) return null;
  P = P.slice(0, end + 1);
  for (let i = 0; i < P.length - 40; i++) if (rimDist(P[i][0], P[i][1]) > -70) return null;   /* never along the rim */
  return P;
}
function resample(P, step) {
  const o = [P[0]]; let acc = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]);
    let s = step - acc;
    while (s <= l) { const t = s / l; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); s += step }
    acc = l - (s - step);
  }
  return o;
}
/* how much land a course would cut away, plus how much it trespasses */
function riverScore(P, pen) {
  let lv = 1e9, cut = 0, p = 0;
  const G = P.map(q => hDry(q[0], q[1]));
  for (let i = 0; i < P.length; i++) {
    let g = G[i]; for (let j = max(0, i - 3); j <= min(P.length - 1, i + 3); j++) g = min(g, G[j]);
    lv = min(lv, g - .7);
    cut += (G[i] - lv) ** 1.3;
    if (i < P.length - 30) p += pen(P[i][0], P[i][1]);
  }
  return cut * RSTEP + p * RSTEP;
}

/* ---------- profiles ---------- */
function riverProfiles(R) {
  const Rx = RIVERS; RIVERS = [];
  for (const Rv of Rx) { riverTrim(Rv); riverProfile(R, Rv); RIVERS.push(Rv) }
  for (const Rv of RIVERS) riverRegister(Rv);
  for (const Rv of RIVERS) riverDress(R, Rv);
}
/* A river's water can only fall so steeply, so where its course starts high it would sit at the bottom of a canyon.
   It rises where its level first comes near the ground instead: the head of the course before that is dropped. */
function riverTrim(Rv) {
  const n = Rv.n, G = new Float32Array(n), Ln = new Float32Array(n);
  for (let i = 0; i < n; i++) G[i] = hDry(Rv.X[i], Rv.Z[i]);
  let lv = 1e9;
  for (let i = 0; i < n; i++) { let g = G[i]; for (let j = max(0, i - 3); j <= min(n - 1, i + 3); j++) g = min(g, G[j]); lv = min(lv, g - .75); Ln[i] = lv }
  for (let i = n - 2; i >= 0; i--) Ln[i] = min(Ln[i], Ln[i + 1] + .06 * RSTEP);
  let i0 = 0;
  while (i0 < n - 160 && G[i0] - Ln[i0] > 2.6) i0++;
  if (!i0) return;
  for (const c of RCH_) Rv[c] = Rv[c].slice(i0);
  Rv.n = n - i0;
}
/* trails and the road that cross a river: [{s, x, z, k: 'road'|'trail', dir}] */
function riverCrossings(Rv) {
  const out = [], n = Rv.n;
  const lines = [...(ROAD ? [{ pts: ROAD.pts, k: 'road' }] : []), ...TRAILS.map(t => ({ pts: t.pts, k: 'trail' }))];
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i++) { x0 = min(x0, Rv.X[i]); x1 = max(x1, Rv.X[i]); z0 = min(z0, Rv.Z[i]); z1 = max(z1, Rv.Z[i]) }
  for (const Ln of lines) {
    const P = Ln.pts;
    for (let j = 0; j < P.length - 1; j++) {
      const a = P[j], b = P[j + 1];
      if (max(a[0], b[0]) < x0 || min(a[0], b[0]) > x1 || max(a[1], b[1]) < z0 || min(a[1], b[1]) > z1) continue;
      for (let i = 0; i < n - 1; i++) {
        const cx = Rv.X[i], cz = Rv.Z[i], ex = Rv.X[i + 1] - cx, ez = Rv.Z[i + 1] - cz, fx = b[0] - a[0], fz = b[1] - a[1];
        const den = ex * fz - ez * fx; if (abs(den) < 1e-9) continue;
        const u = ((a[0] - cx) * fz - (a[1] - cz) * fx) / den, v = ((a[0] - cx) * ez - (a[1] - cz) * ex) / den;
        if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        const s = (i + u) * RSTEP;
        if (out.some(o => abs(o.s - s) < 70)) continue;
        out.push({ s, x: cx + ex * u, z: cz + ez * u, k: Ln.k, dir: atan2(fx, fz) });
      }
    }
  }
  return out.sort((a, b) => a.s - b.s);
}
function riverProfile(R, Rv) {
  const n = Rv.n, { X, Z, S, TX, TZ, K } = Rv;
  for (let i = 0; i < n; i++) {
    S[i] = i * RSTEP;
    const a = max(0, i - 1), b = min(n - 1, i + 1), tx = X[b] - X[a], tz = Z[b] - Z[a], l = hypot(tx, tz) || 1;
    TX[i] = tx / l; TZ[i] = tz / l;
  }
  /* signed curvature (+ turning toward the left bank), smoothed over ~40 m */
  const k0 = new Float32Array(n);
  for (let i = 1; i < n - 1; i++) k0[i] = ((TX[i + 1] - TX[i - 1]) * -TZ[i] + (TZ[i + 1] - TZ[i - 1]) * TX[i]) / (2 * RSTEP);
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = max(0, i - 5); j <= min(n - 1, i + 5); j++) { const q = 1 - abs(j - i) / 6; s += k0[j] * q; w += q } K[i] = s / w }
  /* the land along the course and the highest the water may stand: below it, never rising, never steeper than 6% */
  const G = new Float32Array(n), Ln = new Float32Array(n);
  for (let i = 0; i < n; i++) G[i] = hDry(X[i], Z[i]);
  /* the banks either side must stand above the water too, or the river would need dykes along a hillside */
  const GS = new Float32Array(n);
  for (let i = 0; i < n; i++) { const nx = -TZ[i], nz = TX[i]; GS[i] = min(hDry(X[i] + nx * 10, Z[i] + nz * 10), hDry(X[i] - nx * 10, Z[i] - nz * 10)) }
  let lv = 1e9;
  for (let i = 0; i < n; i++) { let g = G[i], gs = GS[i]; for (let j = max(0, i - 3); j <= min(n - 1, i + 3); j++) { g = min(g, G[j]); gs = min(gs, GS[j]) } lv = min(lv, g - .75, gs - .3); Ln[i] = lv }
  for (let i = n - 2; i >= 0; i--) Ln[i] = min(Ln[i], Ln[i + 1] + .06 * RSTEP);
  const S_ = (n - 1) * RSTEP;
  const slopeAt = (s, w) => { const i = clamp(round(s / RSTEP), 0, n - 1), j = clamp(round((s + w) / RSTEP), 0, n - 1); return j > i ? (Ln[i] - Ln[j]) / ((j - i) * RSTEP) : 0 };
  /* crossings decide their own reach: fords for the road and every other trail, narrows under a footbridge otherwise */
  const cr = riverCrossings(Rv);
  let nb = 0;
  for (const c of cr) {
    c.R = Rv;
    if (c.s < 60 || c.s > S_ - 90) { c.t = 'none'; continue }
    /* (the road keeps its bridge or, one in four, drives through a ford; every third footbridge is broken, and has
       another way over close by: riverDress, 22b-spans) */
    c.t = c.k == 'road' ? (hsh(floor(c.x), floor(c.z), 91) < .25/* (not R: the same seed keeps its same land) */ ? 'ford' : 'bridge') : (nb++ % 3 != 1 ? 'bridge' : 'stones');
    if (c.t == 'bridge' && c.k != 'road' && (RBRK++ % 3) == 1) c.brk = 1;
    RCROSS.push(c);
  }
  const forced = cr.filter(c => c.t != 'none');
  /* the reach sequence */
  const next = { pool: [['ford', .4], ['run', .4], ['rapid', .2]], ford: [['rapid', .45], ['run', .3], ['pool', .25]], run: [['rapid', .35], ['chute', .2], ['pool', .45]], rapid: [['pool', .7], ['run', .3]], chute: [['pool', 1]] };
  const pick = (prev, g) => {
    if (S_ > 0 && prev == null) return 'run';
    const o = next[prev].map(([t, w]) => [t, w * (t == 'rapid' || t == 'chute' ? (g > .02 ? 3 : g < .004 ? .5 : 1) : t == 'pool' ? (g > .02 ? .3 : g < .004 ? 2 : 1) : 1)]);
    let tot = o.reduce((a, b) => a + b[1], 0), r = R() * tot;
    for (const [t, w] of o) if ((r -= w) <= 0) return t;
    return o[0][0];
  };
  const rch = [];
  const mk = (t, s0, s1, o = {}) => { const T = REACH[t], q = R(); rch.push({ t, s0, s1, hw: o.hw ?? lerp(T.hw[0], T.hw[1], R()), D: o.D ?? lerp(T.D[0], T.D[1], R()), v: lerp(T.v[0], T.v[1], q), q, cr: o.cr }) };
  let s = 0, prev = null, fi = 0;
  while (s < S_ - 1) {
    const f = forced[fi];
    if (f && f.s - 20 <= s + 25) {          /* the crossing's own reach */
      const a = max(s, f.s - 22), b = min(S_, f.s + 22);
      if (a > s + 2) mk(prev == 'rapid' || prev == 'chute' ? 'pool' : 'run', s, a);
      if (f.t == 'bridge') mk('run', a, b, { hw: (f.k == 'road' ? 3.1 : 2.3) + R() * (f.k == 'road' ? .6 : 1.2), D: 1.05, cr: f });
      else mk('ford', a, b, { hw: f.k == 'road' ? 7.5 : 6.5 + R() * 1.5, D: f.k == 'road' ? .3 : .38, cr: f });
      prev = rch[rch.length - 1].t; s = b; fi++; continue;
    }
    let t = pick(prev, slopeAt(s, 60));
    if (S_ - s < 100) t = prev == 'rapid' ? 'chute' : 'rapid';       /* it speeds up toward the falls */
    const T = REACH[t];
    let l = lerp(T.len[0], T.len[1], R());
    if (f && s + l > f.s - 22) l = max(12, f.s - 22 - s);
    if (S_ - (s + l) < 40) l = S_ - s;
    mk(t, s, min(S_, s + l)); prev = t; s += l;
  }
  Rv.reaches = rch;
  /* levels: each reach falls at least its own minimum; pools drop at their head and lie flat */
  const L = Rv.L;
  let Lb = Ln[0], ri = 0;
  for (const r of rch) {
    const i0 = round(r.s0 / RSTEP), i1 = min(n - 1, round(r.s1 / RSTEP)), len = max(RSTEP, r.s1 - r.s0);
    const Le = min(Ln[i1], Lb - REACH[r.t].sl * len);
    for (let i = i0; i <= i1; i++) {
      const u = (S[i] - r.s0) / len;
      const sh = r.t == 'pool' ? Le + (Lb - Le) * (1 - smooth(0, .2, u)) : lerp(Lb, Le, u);
      L[i] = min(sh, Ln[i]);
    }
    Lb = L[i1]; ri++;
  }
  for (let i = 1; i < n; i++) L[i] = min(L[i], L[i - 1]);
  /* per-sample shape, blended across reach boundaries */
  const at = s => { let k = 0; while (k < rch.length - 1 && rch[k].s1 <= s) k++; return k };
  const after = new Float32Array(n);   /* metres since the last rapid or chute ended */
  { let last = -1e9; for (let i = 0; i < n; i++) { const r = rch[at(S[i])]; if (r.t == 'rapid' || r.t == 'chute') last = S[i]; after[i] = S[i] - last } }
  for (let i = 0; i < n; i++) {
    const k = at(S[i]), r = rch[k], B = 9;
    const nb_ = S[i] - r.s0 < B && k > 0 ? rch[k - 1] : r.s1 - S[i] < B && k < rch.length - 1 ? rch[k + 1] : null;
    const w = nb_ ? .5 * (1 - smooth(0, B, nb_ === rch[k - 1] ? S[i] - r.s0 : r.s1 - S[i])) : 0;
    const T = REACH[r.t], T2 = nb_ ? REACH[nb_.t] : T, mx = (a, b) => lerp(a, b, w);
    /* where it rises it is a spring-fed trickle that widens and deepens over the first sixty metres */
    const hd = smooth(-10, 70, S[i]);
    const hw = mx(r.hw, nb_ ? nb_.hw : r.hw) * lerp(.22, 1, hd), D = mx(r.D, nb_ ? nb_.D : r.D) * lerp(.3, 1, hd);
    let v = mx(r.v, nb_ ? nb_.v : r.v), tu = mx(T.tu, T2.tu);
    /* a steep stretch inside a calm reach is a riffle: brisker and rougher, but a ford stays a ford (wadeable, under
       a metre a second, wherever the land makes its level fall) and a run never becomes a rapid */
    const sl = (L[max(0, i - 2)] - L[min(n - 1, i + 2)]) / (RSTEP * 4);
    { const rf = smooth(.01, .04, sl), cap = RIFFLE[r.t] || RIFFLE.run;
      tu = max(tu, rf * cap[1]); v = max(v, min(cap[0], lerp(v, min(3.6, .6 + sl * 70), rf))) }
    /* bends: the deep line swings to the outside, a gravel bar builds on the inside, the outer bank is undercut */
    const kk = K[i], bar = smooth(.006, .03, abs(kk)) * (r.t == 'chute' ? .3 : 1), sg = kk > 0 ? 1 : -1;
    const th = -sg * min(.5, abs(kk) * 22) * hw * smooth(.002, .012, abs(kk));
    const p = mx(T.p, T2.p), pin = lerp(p, 1.35, bar), pout = lerp(p, 7, bar);
    /* the last twenty metres before it pours off the world (38b): it feels the edge, and breaks up white */
    if (rimDist(Rv.X[n - 1], Rv.Z[n - 1]) > -8) tu = max(tu, .92 * smooth(24, 5, S[n - 1] - S[i]));
    Rv.HC[i] = hw; Rv.D[i] = D; Rv.TH[i] = th; Rv.V[i] = v; Rv.TU[i] = tu; Rv.GR[i] = mx(T.gr, T2.gr) * lerp(1, .6, bar * .5);
    Rv.WL[i] = hw; Rv.WR[i] = hw;
    Rv.PL[i] = sg > 0 ? pin : pout; Rv.PR[i] = sg > 0 ? pout : pin;
    const bsIn = lerp(.3, .05, bar), bsOut = lerp(.3, .38, bar), ucOut = .4 * bar;
    Rv.BL[i] = sg > 0 ? bsIn : bsOut; Rv.BR[i] = sg > 0 ? bsOut : bsIn; Rv.UL[i] = sg > 0 ? 0 : ucOut; Rv.UR[i] = sg > 0 ? ucOut : 0;
    /* eddies: both banks where a rapid opens into slower water, the inside of a sharp bend */
    const e1 = (r.t == 'pool' || r.t == 'run' || r.t == 'ford') ? smooth(36, 4, after[i]) * smooth(-1, 6, after[i]) : 0, e2 = (r.t == 'pool' || r.t == 'run') ? bar * .7 : 0;
    Rv.ED[i] = max(e1, e2); Rv.ES[i] = e1 > e2 ? 2 : sg;
    Rv.VS[i] = r.t == 'rapid' || r.t == 'chute' ? .5 : .36 + .1 * frac(r.q * 7);   /* walkable at a run: steeper banks trip runners */
    Rv.FT[i] = clamp(hw / 9) * smooth(1, .3, v);
    Rv.TY[i] = RTYPES.indexOf(r.t) + w * 0;
  }
  /* calm backwaters: a few bulges on the inside of bends in slow water, where the flow barely reaches */
  for (let i = 10; i < n - 10; i++) {
    const r = rch[at(S[i])];
    if ((r.t != 'pool' && r.t != 'run') || abs(K[i]) < .014 || R() > .03) continue;
    const ext = 4 + R() * 6, half = 4 + (R() * 4 | 0), sg = K[i] > 0 ? 1 : -1;
    for (let j = -half; j <= half; j++) {
      const q = i + j + 3; if (q < 0 || q >= n) continue;
      const b = ext * (.5 + .5 * cos(PI * j / (half + 1)));
      if (sg > 0) Rv.WL[q] = max(Rv.WL[q], Rv.HC[q] + b); else Rv.WR[q] = max(Rv.WR[q], Rv.HC[q] + b);
      Rv.ED[q] = max(Rv.ED[q], .4); Rv.FT[q] = max(Rv.FT[q], .6);
    }
    i += 30;
  }
  /* how far each sample's valley reaches: far enough that the walls rise out of the land around it.
     A deep valley gets steeper walls (up to about 36 degrees) rather than a reach so long the land stops it short;
     the wall slope changes slowly along the river (a moving maximum, then an average) like the reach itself. */
  const GV = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const nx = -TZ[i], nz = TX[i], W = max(Rv.WL[i], Rv.WR[i]);
    let g = G[i];
    for (const o of [W + 14, W + 34, W + 60]) { g = max(g, hDry(X[i] + nx * o, Z[i] + nz * o), hDry(X[i] - nx * o, Z[i] - nz * o)) }
    GV[i] = g;
    Rv.CR[i] = min(.72, max(Rv.VS[i], (g - L[i] - 2) / (78 - W - 22)));   /* (the wall slope it needs, for now) */
  }
  const slow = c => { const m = new Float32Array(n);
    for (let i = 0; i < n; i++) { let v = 0; for (let j = max(0, i - 6); j <= min(n - 1, i + 6); j++) v = max(v, c[j]); m[i] = v }
    for (let i = 0; i < n; i++) { let v = 0, w = 0; for (let j = max(0, i - 6); j <= min(n - 1, i + 6); j++) { v += m[j]; w++ } c[i] = v / w } };
  slow(Rv.CR); Rv.VS.set(Rv.CR);
  for (let i = 0; i < n; i++) Rv.CR[i] = min(78, max(Rv.WL[i], Rv.WR[i]) + 12 + max(0, GV[i] - L[i] - 2) / Rv.VS[i]);
  slow(Rv.CR);
  /* the source: a spring pond the river flows out of */
  /* (only where the ground holds it in all round: the biggest that fits, or none and the river rises from the ground) */
  {
    const D = 1.6 + R() * .8, k = R() * 40;
    for (const r of [20, 17, 14, 11, 8, 6]) {
      const P = { x: X[0] - TX[0] * r * .82, z: Z[0] - TZ[0] * r * .82, R: r, D, k, L: L[0], src: Rv };
      let lo = 1e9; for (let j = 0; j < 16; j++) { const a = j / 16 * TAU, q = r * 1.15 + 1.5; lo = min(lo, hDry(P.x + cos(a) * q, P.z + sin(a) * q)) }
      if (lo - .3 < P.L - .35 || pondRise(P) > 9) continue;
      P.L = min(P.L, lo - .3);                 /* a little below the river's head at most: it spills out over a riffle */
      pondAdd(P); Rv.src = P;
      /* the river leaves its pond level for the first twenty metres, so the pond never stands above the banks of its outlet */
      for (let i = 0; i < n && S[i] < 22; i++) L[i] = max(L[i], P.L);
      break;
    }
  }
}
/* put a river's segments into the feature grids: FGRID (shaping the land, 32 m) and WGRID (water queries, 8 m) */
function riverRegister(Rv) {
  for (let i = 0; i < Rv.n - 1; i++) {
    const x0 = min(Rv.X[i], Rv.X[i + 1]), x1 = max(Rv.X[i], Rv.X[i + 1]), z0 = min(Rv.Z[i], Rv.Z[i + 1]), z1 = max(Rv.Z[i], Rv.Z[i + 1]);
    const e = { R: Rv, i }, c = max(Rv.CR[i], Rv.CR[i + 1]), w = max(Rv.WL[i], Rv.WR[i], Rv.WL[i + 1], Rv.WR[i + 1]) + 9;
    fgAdd(x0 - c, z0 - c, x1 + c, z1 + c, 'rv', e);
    wgAdd(x0 - w, z0 - w, x1 + w, z1 + w, 'rv', e);
  }
}

/* ---------- the shape of the land around a river (called from waterCarve in 21-layout) ---------- */
/* the floor and ceiling a river gives the land at (x,z) (see waterCarve in 21-layout). The grid entries of one river
   come in runs of neighbouring segments; within a run, every segment about as near as the nearest one has a say,
   weighted by how near it is. Near the water only the nearest counts (the window is a fraction of the distance), far up
   the valley walls a few do, so on the inside of a bend, where the nearest point on the river jumps from one stretch to
   another, the land still changes smoothly. */
const RSH = { lo: 0, fl: 0, hi: 0, fc: 0 };
function runBlend(list, x, z, river) {
  let k0 = 0;
  while (k0 < list.length) {
    /* the run: entries k0..k1-1 */
    const e0 = list[k0], key = river ? e0.R : e0.ci;
    let k1 = k0 + 1, li = river ? e0.i : e0.i, dmin = 1e9, rmax = 0;
    for (; k1 <= list.length; k1++) {
      const e = list[k1 - 1];
      if (k1 - 1 > k0 && ((river ? e.R : e.ci) !== key || e.i - li > 3)) break;
      li = e.i;
      const d = river ? rvSegD(e.R, e.i, x, z) : segD(e, x, z);
      if (d < dmin) dmin = d;
      const r = river ? max(e.R.CR[e.i], e.R.CR[e.i + 1]) : e.cr;
      if (r > rmax) rmax = r;
    }
    k1--;
    if (dmin < rmax) {
      const win = clamp(dmin * .4, .4, 9);
      let W = 0, lo = 0, fl = 0, hi = 0, fc = 0;
      for (let k = k0; k < k1; k++) {
        const e = list[k];
        let t, d;
        if (river) { const Rv = e.R, i = e.i, ax = Rv.X[i], az = Rv.Z[i], dx = Rv.X[i + 1] - ax, dz = Rv.Z[i + 1] - az; t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); d = hypot(x - ax - dx * t, z - az - dz * t) }
        else { const ax = e.a[0], az = e.a[1], bx = e.b[0] - ax, bz = e.b[1] - az; t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)); d = hypot(x - ax - bx * t, z - az - bz * t) }
        const q = (d - dmin) / win;
        if (!(q < 1)) continue;
        const w = (1 - q) * (1 - q) * (1 - q);
        if (river) riverShape(e.R, e.i, t, d, x, z); else creekShape(e, t, d, x, z);
        W += w; lo += RSH.lo * w; fl += RSH.fl * w; hi += RSH.hi * w; fc += RSH.fc * w;
      }
      if (W > 0) wcPush(lo / W, fl / W, hi / W, fc / W);
    }
    k0 = k1;
  }
}
function rvSegD(Rv, i, x, z) {
  const ax = Rv.X[i], az = Rv.Z[i], dx = Rv.X[i + 1] - ax, dz = Rv.Z[i + 1] - az;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
  return hypot(x - ax - dx * t, z - az - dz * t);
}
function riverShapes(list, x, z) { runBlend(list, x, z, 1) }
/* one segment's say: sets RSH (inside the water floor = ceiling = the bed; outside a low levee and the banks) */
function riverShape(Rv, i, t, d, x, z) {
  const cr = rvI(Rv, 'CR', i, t);
  const ax = Rv.X[i], az = Rv.Z[i], dx = Rv.X[i + 1] - ax, dz = Rv.Z[i + 1] - az;
  const u = (-dz * (x - ax - dx * t) + dx * (z - az - dz * t)) >= 0 ? d : -d;   /* + left of the segment */
  const L = rvI(Rv, 'L', i, t), wl = rvI(Rv, 'WL', i, t), wr = rvI(Rv, 'WR', i, t);
  const dep = rvDepth(Rv, i, t, u);
  if (dep >= 0) {
    /* the bed: the cross section, a little uneven away from the edges; it meets the bank at the waterline */
    const g = rvI(Rv, 'GR', i, t), inset = u >= 0 ? wl - u : u + wr, m = smooth(0, 1.2, inset);
    RSH.lo = RSH.hi = L + WEDGE - dep - (WEDGE + .06 + (.04 + .05 * g) * (n2(x / 6.5, z / 6.5) * .5 + .5)) * m; RSH.fl = RSH.fc = 0;
    return;
  }
  /* banks: a gravel bar on the inside of a bend, an undercut bank on the outside, then the valley walls */
  const left = u >= 0, xo = left ? u - wl : -wr - u;
  const bs = rvI(Rv, left ? 'BL' : 'BR', i, t), uc = rvI(Rv, left ? 'UL' : 'UR', i, t), vs = rvI(Rv, 'VS', i, t);
  RSH.lo = L + WEDGE + .06 * xo; RSH.fl = smooth(4, 10, xo);
  RSH.hi = L + WEDGE + uc * smooth(0, 2.6, xo) + bs * xo + (vs - bs) * max(0, xo - 6) * smooth(4, 10, xo) + .35 * n2(x / 11, z / 11) * smooth(1, 6, xo) + wallUp(xo, cr - d + xo, 26, .009);
  RSH.fc = smooth(cr - 10, cr, d);
}
/* nearest river segment to (x,z) among the grid entries (water queries, 36-water-data) */
function rvNear(list, x, z, o) {
  let bd = 1e9, bR = null;
  for (let k = 0; k < list.length; k++) {
    const e = list[k], Rv = e.R, i = e.i, ax = Rv.X[i], az = Rv.Z[i], dx = Rv.X[i + 1] - ax, dz = Rv.Z[i + 1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = hypot(x - ax - dx * t, z - az - dz * t);
    if (d >= bd) continue;
    bd = d; bR = Rv; o.i = i; o.t = t;
  }
  if (!bR) return null;
  o.R = bR; o.d = bd;
  const Rv = bR, i = o.i, dx = Rv.X[i + 1] - Rv.X[i], dz = Rv.Z[i + 1] - Rv.Z[i];
  const ax = x - Rv.X[i] - dx * o.t, az = z - Rv.Z[i] - dz * o.t;
  o.u = (-dz * ax + dx * az) >= 0 ? bd : -bd;
  return o;
}
const rvI = (Rv, c, i, t) => { const a = Rv[c]; return a[i] + (a[i + 1] - a[i]) * t };
/* depth below the water line at lateral offset u (signed metres, + left) of a river cross section; < 0 outside */
function rvDepth(Rv, i, t, u) {
  const th = rvI(Rv, 'TH', i, t), wl = rvI(Rv, 'WL', i, t), wr = rvI(Rv, 'WR', i, t);
  if (u >= wl || u <= -wr) return -1;
  const span = u >= th ? wl - th : wr + th, q = (u >= th ? u - th : th - u) / span, D = rvI(Rv, 'D', i, t);
  /* the side's steepness, but never a wall: at most about 50 degrees where it meets the bank */
  const p = min(u >= th ? rvI(Rv, 'PL', i, t) : rvI(Rv, 'PR', i, t), 1.05 * span / D);
  return D * (1 - pow(clamp(q), p));
}

/* ---------- rocks, logs and stepping stones ---------- */
function riverDress(R, Rv) {
  const n = Rv.n, rocks = [];
  const put = (x, z, r, top, o = {}) => {
    if (rocks.some(q => hypot(q.x - x, q.z - z) < (q.rr + r) * .95)) return null;
    const b = terrainH(x, z), y = b - r * (o.sink ?? .35), k1 = max(.15, top - y), yaw = R() * TAU;
    const q = { x, z, y, k: [r * (.95 + .35 * R()), k1, r * (.8 + .3 * R())], yaw, v: floor(R() * 3), c: cos(yaw), s: sin(yaw), rr: r, river: 1, ...o };
    q.c = cos(q.yaw); q.s = sin(q.yaw);
    rocks.push(q); return q;
  };
  for (let i = 2; i < n - 2; i++) {
    const ty = RTYPES[Rv.TY[i] | 0], L = Rv.L[i], hc = Rv.HC[i];
    const dens = ty == 'rapid' ? 1.1 : ty == 'chute' ? .7 : ty == 'ford' ? .14 : ty == 'run' ? .12 : .025;
    let m = dens; while (m > 0) {
      if (R() > m) break; m -= 1;
      const u = (R() * 2 - 1) * (ty == 'chute' ? 1.05 : .88) * hc, x = Rv.X[i] - Rv.TZ[i] * u + Rv.TX[i] * (R() - .5) * RSTEP, z = Rv.Z[i] + Rv.TX[i] * u + Rv.TZ[i] * (R() - .5) * RSTEP;
      const r = ty == 'rapid' ? .35 + R() * .8 : ty == 'chute' ? .7 + R() * .9 : ty == 'pool' ? .9 + R() * .8 : .22 + R() * .3;
      const em = R() < (ty == 'pool' ? .7 : ty == 'ford' ? .8 : .58);
      put(x, z, r, L + (em ? .08 + R() * r * .45 : -.06 - R() * .22));
    }
    /* boulders along the banks of fast water */
    if ((ty == 'rapid' || ty == 'chute') && R() < .35) { const sg = R() < .5 ? 1 : -1, W = sg > 0 ? Rv.WL[i] : Rv.WR[i], u = sg * (W + R() * 1.2); put(Rv.X[i] - Rv.TZ[i] * u, Rv.Z[i] + Rv.TX[i] * u, .7 + R() * 1, L + .5 + R() * .8, { sink: .5 }) }
  }
  /* long stretches with no way over (no trail or road crosses there): stepping stones across a natural ford, or across
     a narrow run, every few hundred metres */
  {
    const S_ = (n - 1) * RSTEP, have = RCROSS.filter(c => c.R === Rv).map(c => c.s);
    for (const pass of ['ford', 'run']) for (const r of Rv.reaches) {
      const s = (r.s0 + r.s1) / 2, i = round(s / RSTEP);
      if (r.t != pass || r.cr || s < 60 || s > S_ - 90 || have.some(q => abs(q - s) < 320) || pass == 'run' && Rv.HC[i] > 4.6) continue;
      RCROSS.push({ s, x: Rv.X[i], z: Rv.Z[i], k: 'none', dir: atan2(-Rv.TZ[i], Rv.TX[i]), R: Rv, t: 'stones' }); have.push(s);
    }
    /* never more than 250 m along the water without a sure way over: where neither a crossing nor a ford lies between,
       an old bridge at the narrowest place about halfway */
    const wild = (s, t) => { const i = round(s / RSTEP); RCROSS.push({ s, x: Rv.X[i], z: Rv.Z[i], k: 'none', dir: atan2(-Rv.TZ[i], Rv.TX[i]), R: Rv, t }) };
    const narrow = (a, b, no) => { let bi = -1, bw = 9; for (let i = max(8, round(a / RSTEP)); i <= min(n - 14, round(b / RSTEP)); i++) { const w = max(Rv.WL[i], Rv.WR[i]) + (RTYPES[Rv.TY[i] | 0] == 'chute' ? 3 : 0) + abs(Rv.K[i]) * 20; if (w < bw && !(no && abs(i * RSTEP - no) < 24)) { bw = w; bi = i } } return bi < 0 ? null : [bi * RSTEP, bw] };
    const sure = () => [0, ...RCROSS.filter(c => c.R === Rv && (c.t == 'bridge' && !c.brk || c.t == 'stones')).map(c => c.s), ...Rv.reaches.filter(r => r.t == 'ford').map(r => (r.s0 + r.s1) / 2), S_].sort((a, b) => a - b);
    for (let k = 0; k < 16; k++) {
      const q = sure(), g = q.findIndex((s, j) => j < q.length - 1 && q[j + 1] - s > 212); if (g < 0) break;
      const a = q[g], m = q[g + 1] - a < 400 ? (a + q[g + 1]) / 2 : a + 205, w = narrow(m - 45, m + 40) || narrow(a + 40, min(a + 240, q[g + 1] - 30)); if (!w) break;
      const r = Rv.reaches.find(r => w[0] >= r.s0 && w[0] < r.s1);
      wild(w[0], r && r.t == 'run' && w[1] < 5.4 && R() < .45 ? 'stones' : 'bridge');
    }
    /* and what is left of older ones */
    let old = 0;
    for (let k = 0; k < 9 && old < 3; k++) { const s = 90 + R() * (S_ - 200), w = narrow(s - 30, s + 30); if (w && !RCROSS.some(c => c.R === Rv && c.t != 'none' && abs(c.s - w[0]) < 42)) { wild(w[0], 'bridge'); RCROSS[RCROSS.length - 1].brk = 1; old++ } }
    /* a broken bridge is never the only way: stepping stones, or a sound bridge, within a couple of minutes' walk */
    for (const c of RCROSS.filter(c => c.R === Rv && c.brk)) {
      if (RCROSS.some(o => o !== c && o.R === Rv && !o.brk && o.t != 'none' && abs(o.s - c.s) < 125) || Rv.reaches.some(r => r.t == 'ford' && abs((r.s0 + r.s1) / 2 - c.s) < 125)) continue;
      const q = narrow(c.s - 115, c.s + 115, c.s); if (q) wild(q[0], 'bridge'); else c.brk = 0;
    }
  }
  /* stepping stones and logs at the crossings */
  for (const c of RCROSS) {
    if (c.R !== Rv) continue;
    const i = min(n - 2, floor(c.s / RSTEP)), tx = Rv.TX[i], tz = Rv.TZ[i], L = Rv.L[i];
    if (c.t == 'stones') {
      const W0 = -Rv.WR[i] - .3, W1 = Rv.WL[i] + .3;
      let k = 0;
      for (let u = W0 + .4; u < W1; u += .78 + R() * .12, k++) {
        const along = (k % 2 ? .16 : -.16) + (R() - .5) * .1, x = c.x - tz * u + tx * along, z = c.z + tx * u + tz * along;
        const q = put(x, z, .36 + R() * .08, L + .14 + R() * .06, { sink: .3, stone: 1 });
        if (q) { q.k[0] = max(q.k[0], .4); q.k[2] = max(q.k[2], .36) }
      }
    }
  }
  /* fallen logs across narrow fast water, away from the crossings; every river gets at least two
     (a second, looser pass takes any narrow enough stretch where the first found too few) */
  let logs = 0;
  for (const [pr, hcMax, any] of [[.14, 5, 0], [1, 6.4, 1]]) for (let i = 24; i < n - 24 && logs < (any ? 3 : 5); i += 6) {
    const ty = RTYPES[Rv.TY[i] | 0];
    if ((!any && ty != 'rapid' && ty != 'run' && ty != 'chute') || Rv.HC[i] > hcMax || R() > pr) continue;
    if (RCROSS.some(c => c.R === Rv && abs(c.s - i * RSTEP) < 45) || RLOGS.some(l => l.R === Rv && abs(l.i - i) < 40)) continue;
    const ang = (R() - .5) * .7, nx = -Rv.TZ[i], nz = Rv.TX[i], dx = nx * cos(ang) + Rv.TX[i] * sin(ang), dz = nz * cos(ang) + Rv.TZ[i] * sin(ang);
    const half = max(Rv.WL[i], Rv.WR[i]) + 2.2 + R() * 1.5, rd = .28 + R() * .14, x = Rv.X[i], z = Rv.Z[i];
    const ax = x - dx * half, az = z - dz * half, bx = x + dx * half, bz = z + dz * half;
    const ya = terrainH(ax, az) + rd * .55, yb = terrainH(bx, bz) + rd * .55;
    if (abs(ya - yb) > 1.6 || min(ya, yb) < Rv.L[i] + .15) continue;
    const l = 2 * half, lg = { x, z, l, r: rd, yaw: atan2(dx, dz), a: [ax, ya, az], b: [bx, yb, bz], R: Rv, i, river: 1 };
    RLOGS.push(lg); logs++;
  }
  for (const q of rocks) { RROCKS.push(q); wgAdd(q.x - q.rr * 1.6, q.z - q.rr * 1.6, q.x + q.rr * 1.6, q.z + q.rr * 1.6, 'rk', q) }
  const at = (x, z) => { const k = floor(x / CH) * 4096 + floor(z / CH); let a = RCHUNK.get(k); if (!a) RCHUNK.set(k, a = { rocks: [], logs: [], ends: [] }); return a };
  for (const q of rocks) at(q.x, q.z).rocks.push(q);
  for (const l of RLOGS) if (l.R === Rv) {
    const own = at(l.x, l.z); own.logs.push(l);
    /* a log that reaches into the next chunk is solid there too (its end was air: you walked in under it) */
    for (let t = 0; t <= 1; t += .125) { const c = at(lerp(l.a[0], l.b[0], t), lerp(l.a[2], l.b[2], t)); if (c !== own && !c.ends.includes(l)) c.ends.push(l) }
  }
}
/* 20-world asks for these when it builds a chunk */
function riverChunk(cx, cz) { return RCHUNK.get(cx * 4096 + cz) }
