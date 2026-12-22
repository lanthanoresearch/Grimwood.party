/* ===== Wild animals: minds and paths =====
   Deer in ones and twos to fours, a fox, rabbits, a raccoon: seen between the trees, never reached.
   Everyone sees the same animals in the same places for very little traffic. Each group has one short record (WIL.g[i]):
   where its animals stood at a moment, and what they did then (roam, run off, walk in from out of sight). From that record
   and the seed alone every machine works out the same walks, pauses and flights, step after step (wilNext), so nothing is
   sent while they graze. Only the host decides what startles them or makes them look up; it then sends the group's new
   record (event 'wl'). The full state holds the records, so a late join, a reload or a change of host continue unchanged.
   A stare stops the group's clock (dl, tf, D below) instead of changing its plans.
   Animals touch nobody: no collision, no damage; people and the AI ignore them (the creature may glance, wilGlance).
   Bodies and gaits: 34b; drawing, heat, eyes: 34c; birds, bats, fish, frogs: 34d. */
const WIL = {s: null, g: [], tk: 0, arr: [], ev: 0};
/* the slots: two groups of deer, then single animals that come and go */
const WILS = [
  {k: 'deer', n: s => 2 + (s * 3 | 0)}, {k: 'deer', n: s => 1 + (s * 3 | 0), buck: 1},
  {k: 'fox'}, {k: 'rabbit'}, {k: 'coon'}, {k: 'rabbit'},
];
/* how each kind moves (m/s, m/s^2, seconds, metres) and how easily it is scared: near = always runs from someone this close */
const WILM = {
  deer:   {r: .5, walk: 1.05, amble: .62, flee: 11.5, acc: 8, far: [85, 125], roam: [18, 42], stay: [45, 95], still: [7, 20], near: 11, ear: .60, eye: 1, mon: 42},
  fox:    {r: .25, walk: 2.6, amble: 1.2, flee: 9.5, acc: 9, far: [60, 90], roam: [25, 60], stay: [6, 14], still: [2, 6], near: 12, ear: .5, eye: .8, mon: 34},
  rabbit: {r: .18, walk: 1.1, amble: .7, flee: 8.5, acc: 14, far: [26, 42], roam: [4, 10], stay: [40, 90], still: [8, 24], near: 6.5, ear: .16, eye: .28, mon: 16},
  coon:   {r: .25, walk: .8, amble: .5, flee: 5.2, acc: 6, far: [45, 70], roam: [5, 12], stay: [30, 60], still: [4, 11], near: 10.5, ear: .38, eye: .6, mon: 30},
};
const wilR = (g, a, n, k) => h3((g.t * 8 | 0) + g.n * 131 + a * 17, n * 7 + k, (WIL.seed & 4095) + g.i * 61);
const wilQ = v => round(v * 16) / 16;
/* the members of a group, from the seed: sex, size, colour */
function wilCast(i) {
  const S = WILS[i], q = k => h3(i * 19 + k, 5, WIL.seed & 8191), n = S.n ? S.n(q(0)) : 1, out = [];
  for (let a = 0; a < n; a++) {
    const o = {k: S.k, sc: lerp(.94, 1.05, q(10 + a)), tone: lerp(.86, 1.12, q(20 + a)), sex: 'f'};
    if (S.k == 'deer') {
      if (S.buck && !a) { o.sex = 'm'; o.sc *= 1.09 } else if (a == n - 1 && n > 2 && q(3) < .7) { o.sex = 'fawn'; o.sc *= .66 }
    }
    out.push(o);
  }
  return out;
}

/* --- the ground they may use --- */
/* what stands within reach of (x, z): f(x, z, radius) for trunks, saplings, rocks, props; logs as their nearest point */
function wilSolids(x, z, R, f) {
  treesNear(x, z, t => f(t.x, t.z, t.r * 1.05));
  sapsNear(x, z, o => f(o[1], o[3], .05 + o[4] * .12));
  solids(x, z, R, c => {
    for (const r of c.rocks) { const q = max(r.k[0], r.k[2]); if (q > .22 && abs(r.x - x) < R + q && abs(r.z - z) < R + q) f(r.x, r.z, q) }
    for (const l of c.logs) { const dx = l.b[0] - l.a[0], dz = l.b[2] - l.a[2], u = clamp(((x - l.a[0]) * dx + (z - l.a[2]) * dz) / (dx * dx + dz * dz || 1)), X = l.a[0] + dx * u, Z = l.a[2] + dz * u; if (abs(X - x) < R + 1 && abs(Z - z) < R + 1) f(X, Z, l.r) }
  });
  for (const p of propsAt(x, z)) f(p.x, p.z, PT[p.k].r);
}
function wilWet(x, z) { const w = waterInfo(x, z); return w ? w.d : 0 }
/* may an animal of radius r be here? (wet: how deep it may wade) */
function wilOk(x, z, r, wet = .06) {
  if (worldAvoid(x, z)) return false;
  if (structNear(x, z, 9) || wilWet(x, z) > wet) return false;
  let ok = true; wilSolids(x, z, r + 1.2, (X, Z, q) => { if (hypot(X - x, Z - z) < q + r * .8) ok = false });
  if (!ok) return false;
  const h = terrainH(x, z); return abs(terrainH(x + 1, z) - h) < .85 && abs(terrainH(x, z + 1) - h) < .85;
}
/* a way from a to b (points about 1.2 m apart) round the trunks, or null when there is none worth taking */
function wilPath(x0, z0, x1, z1, r, wet) {
  const D = hypot(x1 - x0, z1 - z0), n = clamp(ceil(D / 1.2), 2, 120), X = [], Z = [];
  for (let i = 0; i <= n; i++) { X.push(lerp(x0, x1, i / n)); Z.push(lerp(z0, z1, i / n)) }
  for (let k = 0; k < 5; k++) {
    for (let i = 1; i <= n; i++) {
      const c = r + (i < n ? .22 : 0);
      wilSolids(X[i], Z[i], c + 1, (x, z, q) => { let dx = X[i] - x, dz = Z[i] - z, d = hypot(dx, dz); const m = q + c - d; if (m <= 0) return; if (d < .05) { dx = z1 - z0; dz = x0 - x1; d = hypot(dx, dz) || 1 } X[i] += dx / d * m; Z[i] += dz / d * m });
    }
    if (k < 4) for (let i = 1; i < n; i++) { X[i] = X[i] * .5 + (X[i - 1] + X[i + 1]) * .25; Z[i] = Z[i] * .5 + (Z[i - 1] + Z[i + 1]) * .25 }
  }
  const S = [0]; let py = terrainH(x0, z0);
  for (let i = 1; i <= n; i++) {
    const d = hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]), y = terrainH(X[i], Z[i]);
    S.push(S[i - 1] + d);
    if (abs(y - py) > .35 + d * .95) return null; py = y;                                   // too steep
    if (worldAvoid(X[i], Z[i]) || (i > 2 && wilWet(X[i], Z[i]) > wet) || structNear(X[i], Z[i], 7.5)) return null;
    let hit = 0; { const ax = X[i - 1], az = Z[i - 1], bx = X[i] - ax, bz = Z[i] - az, L2 = bx * bx + bz * bz || 1; wilSolids(X[i], Z[i], r + 1, (x, z, q) => { const u = clamp(((x - ax) * bx + (z - az) * bz) / L2); const e = hypot(ax + bx * u - x, az + bz * u - z); if (e < q + r * .75 && (i > 1 || e < hypot(ax - x, az - z) - .04)) hit = 1 }) }
    if (hit) return null;                                                                   // (standing against a trunk it may only step away from it)
  }
  if (S[n] > D * 1.7 + 4) return null;
  return {X, Z, S, L: S[n]};
}
/* a point s metres along it, and the way it points there */
function wilAlong(P, s, o) {
  const at = s => { s = clamp(s, 0, P.L); let a = 0, b = P.S.length - 1; while (b - a > 1) { const m = a + b >> 1; P.S[m] <= s ? a = m : b = m } const u = (s - P.S[a]) / (P.S[b] - P.S[a] || 1); return [lerp(P.X[a], P.X[b], u), lerp(P.Z[a], P.Z[b], u)] };
  const c = at(s), p = at(s - .9), q = at(s + .9), m = at(s - .35), n = at(s + .35);
  o.x = (c[0] * 2 + m[0] + n[0]) / 4; o.z = (c[1] * 2 + m[1] + n[1]) / 4; o.yaw = atan2(q[0] - p[0], q[1] - p[1]);
}

/* --- plans --- */
/* a group's record. x: decimetres, m: 0 roam, 1 run off, 2 come in from there; d: the way (hundredths of a radian);
   dl, tf, D: seconds its clock has already stood still, when and for how long it stands still now; w: who it looks at */
function wilSet(i, r) {
  const o = WIL.g[i], C = o && o.C || wilCast(i);
  if (o && o.n == r.n && o.t == r.t) { Object.assign(o, r); return o }                       // only its clock changed
  const g = WIL.g[i] = {...r, i, C, A: null, an: null, al: 0};
  g.an = C.map((c, a) => { const x = r.x[a * 2], z = r.x[a * 2 + 1], keep = o && o.an && o.an[a];
    return {c, a, n: 0, leg: null, x: (x ?? r.x[0]) / 10, z: (z ?? r.x[1]) / 10, yaw: r.d / 100, o: {}, rig: keep ? keep.rig : null, vy: keep ? keep.vy : null, gone: x == null} });
  return g;
}
/* the group's clock: it stops while they stare */
function wilClock(g, t) {
  if (!g.D || t <= g.tf) return t - g.dl;
  const u = t - g.tf, r = .4, D = g.D, b = g.tf - g.dl;
  if (u < r) return b + u - u * u / (2 * r);
  if (u < D - r) return b + r / 2;
  if (u < D) { const q = u - D + r; return b + r / 2 + q * q / (2 * r) }
  return b + u - D + r;
}
/* where the group is headed over time: stops near which its animals feed */
function wilStop(g, t) {
  const M = WILM[WILS[g.i].k];
  if (!g.A) { const w = g.m == 1 ? lerp(M.far[0], M.far[1], wilR(g, 0, 0, 90)) : g.m == 2 ? 34 : 0, d = g.d / 100; let x = wilQ(g.x[0] / 10 + sin(d) * w), z = wilQ(g.x[1] / 10 + cos(d) * w); g.A = [{x, z, t: g.t + (w ? 12 : 0) + lerp(M.stay[0], M.stay[1], wilR(g, 9, 0, 91)), d}] }
  let A = g.A[g.A.length - 1];
  while (t > A.t) {
    const n = g.A.length; let best = null;
    for (let k = 0; k < 8 && !best; k++) { const a = A.d + (wilR(g, 9, n, k) - .5) * (1.6 + k * .7), l = lerp(M.roam[0], M.roam[1], wilR(g, 9, n, 20 + k)), x = wilQ(A.x + sin(a) * l), z = wilQ(A.z + cos(a) * l); if (wilOk(x, z, .8) && rimDist(x, z) < -30) best = {x, z, d: a} }
    A = best ? {...best, t: A.t + lerp(M.stay[0], M.stay[1], wilR(g, 9, n, 40))} : {...A, d: A.d + 2, t: A.t + M.stay[0]}; g.A.push(A);
    if (g.A.length > 400) break;
  }
  let k = g.A.length - 1; while (k > 0 && g.A[k - 1].t > t) k--; return g.A[k];
}
/* the next thing one animal does, from where the last one ended */
function wilNext(g, q) {
  const M = WILM[q.c.k], n = q.n++, L0 = q.leg, t = L0 ? L0.t1 : g.t, x = q.x, z = q.z, R = k => wilR(g, q.a, n, k), fawn = q.c.sex == 'fawn';
  const still = (s, act, o) => q.leg = {t0: t, t1: t + s, act, x, z, yaw: q.yaw, ...o};
  const go = (P, v, acc, act) => {
    const T1 = v / acc, dec = act == 'flee' ? 3.2 : acc, T2 = v / dec, d = P.L; let V = v; if (V * V / 2 * (1 / acc + 1 / dec) > d) V = sqrt(2 * d / (1 / acc + 1 / dec));
    const a = V / acc, b = V / dec, c = (d - V * a / 2 - V * b / 2) / V; q.leg = {t0: t, t1: t + a + b + c, act, P, V, a, b, c, acc, dec}; const o = {}; wilAlong(P, d, o); q.x = wilQ(o.x); q.z = wilQ(o.z); q.yaw = o.yaw;
    P.X[P.X.length - 1] = q.x; P.Z[P.Z.length - 1] = q.z; return q.leg };
  const wet = g.m == 1 && n < 2 ? .45 : .10;
  if (g.m == 1 && n == 0) {
    /* run: each a little apart from the others, the way the host chose; if it is blocked, nearly that way */
    const d = g.d / 100, S = wilStop(g, t), px = cos(d), pz = -sin(d), side = ((q.a % 2 ? 1 : -1) * ((q.a + 1) >> 1)) * 3.2 + (R(1) - .5) * 2;
    for (let k = 0; k < 14; k++) {
      const a = (k + 1 >> 1) * (k & 1 ? .17 : -.17), l = hypot(S.x - x, S.z - z) * (1 - max(0, k - 7) * .09) + (R(2) - .5) * 8, e = atan2(S.x + px * side - x, S.z + pz * side - z) + a;
      const P = wilPath(x, z, x + sin(e) * l, z + cos(e) * l, M.r, wet);
      if (P) return go(P, M.flee * lerp(.92, 1.06, R(3)) * (fawn ? .9 : 1), M.acc, 'flee');
    }
    const P = wilPath(x, z, x + sin(d) * 22, z + cos(d) * 22, M.r * .5, 3); if (P) return go(P, M.flee, M.acc, 'flee');
    return still(1, 'look');
  }
  if (g.m == 1 && n == 1) return still(lerp(6, 14, R(1)), 'back');                                // stopped, looking back
  const S = wilStop(g, t), an = q.a * 2.4 + S.x, rr = g.an.length > 1 ? lerp(2.2, 6.5, R(4)) + q.a * .7 : 0, far = hypot(S.x - x, S.z - z) > 11;
  const walked = L0 && L0.P;
  if (!far && (walked || n < 1 || R(5) < .35)) {
    const r = R(6), T = lerp(M.still[0], M.still[1], R(7));
    if (q.c.k == 'deer') return still(r < .72 ? T : T * .45, r < .72 ? 'graze' : r < .90 ? 'look' : 'chew');
    return still(T, r < .6 ? 'graze' : 'look');
  }
  /* a few steps to the next mouthful, or on with the others */
  for (let k = 0; k < 9; k++) {
    let X, Z;
    if (far) { const a = an + (R(8 + k) - .5) * 1.2, l = max(1.5, rr); X = S.x + sin(a) * l; Z = S.z + cos(a) * l; const D = hypot(X - x, Z - z); if (D > 60) { X = x + (X - x) * 60 / D; Z = z + (Z - z) * 60 / D } if (k > 2) { const b = atan2(X - x, Z - z) + (k & 1 ? .5 : -.5) * (k - 1) * .5, m = min(D, 14); X = x + sin(b) * m; Z = z + cos(b) * m } }
    else { const h = k < 5 ? q.yaw + (R(8 + k) - .5) * 1.8 : R(8 + k) * TAU, l = lerp(1.6, 5, R(20 + k)) * (M.r + .5); X = x + sin(h) * l; Z = z + cos(h) * l; if (hypot(X - S.x, Z - S.z) > 10) { const b = atan2(S.x - x, S.z - z) + (R(30 + k) - .5); X = x + sin(b) * l; Z = z + cos(b) * l } }
    if (g.an.some(p => p !== q && !p.gone && hypot(p.x - X, p.z - Z) < 1.7)) continue;         // not on top of another
    const P = wilPath(x, z, X, Z, M.r, wet); if (P) return go(P, (far ? M.walk : M.amble) * lerp(.9, 1.1, R(3)), far ? 1.2 : .7, 'go');
  }
  return still(lerp(4, 9, R(7)), R(6) < .7 ? 'graze' : 'look');
}
/* plan the group up to its time t; budget: how many new steps may still be planned this frame. Always the animal whose
   step ends first: they keep clear of each other's places, so somebody who joins late must plan in the same order */
function wilPlan(g, t, B) {
  for (;;) {
    let q = null, b = t; for (const p of g.an) { if (p.gone) continue; const e = p.leg ? p.leg.t1 : -1e9; if (e < b) { b = e; q = p } }
    if (!q) return; if (B.n <= 0) return; B.n--; wilNext(g, q); if (q.leg.t1 - q.leg.t0 < .05) q.leg.t1 = q.leg.t0 + .5;
  }
}
/* one animal at the group's time t */
function wilAt(g, q, t) {
  if (!q.leg || t > q.leg.t1) return null;
  const L = q.leg, o = q.o, u = max(0, t - L.t0); o.act = L.act; o.leg = L;
  if (!L.P) { o.x = L.x; o.z = L.z; o.yaw = L.yaw; o.v = 0; return o }
  let s, v; if (u < L.a) { v = L.acc * u; s = v * u / 2 } else if (u < L.a + L.c) { v = L.V; s = L.V * (L.a / 2 + u - L.a) } else { const r = max(0, L.t1 - t); v = L.dec * r; s = L.P.L - v * r / 2 }
  wilAlong(L.P, s, o); o.v = v; return o;
}

/* --- the night --- */
function wilOn() { return G.setup && (G.phase == 'play' || G.phase == 'cut' || G.phase == 'over' || G.phase == 'rise') }
/* a new night: the deer start out feeding somewhere the first walk can pass */
function wilFresh() {
  if (WIL.s === G.setup) return; for (const g of WIL.g) g && g.an.forEach(q => q.rig = null);
  WIL.s = G.setup; WIL.seed = codeSeed(String(G.setup.seed ?? G.setup.mid ?? 1) + 'wild') >>> 0; WIL.g = []; WIL.arr = WILS.map((S, i) => 25 + 40 * h3(i, 3, WIL.seed & 4095)); WIL.ev = 0;
  WIL.q = []; wilLifeReset();
  for (let i = 0; i < 2; i++) {
    const C = wilCast(i), base = h3(i, 1, WIL.seed & 4095) * TAU;
    for (let k = 0; k < 40; k++) {
      const a = base + k * 2.4 + i * 2.5, r = 62 + i * 45 + (k % 7) * 9, x = wilQ(sin(a) * r), z = wilQ(cos(a) * r); if (!wilOk(x, z, .8)) continue;
      const X = []; C.forEach((c, b) => { for (let m = 0; m < 12; m++) { const e = b * 2.4 + m * .9, l = b ? 3 + m * .4 : 0, u = x + sin(e) * l, v = z + cos(e) * l; if (wilOk(u, v, .5) && !X.some((p, j) => !(j & 1) && hypot(p / 10 - u, X[j + 1] / 10 - v) < 2)) { X.push(round(u * 10), round(v * 10)); return } } });
      wilSet(i, {n: 0, t: 0, x: X, d: round(h3(i, 2, WIL.seed & 4095) * 628), m: 0, dl: 0, tf: 0, D: 0, w: -1}); break;
    }
  }
}
/* the host tells everyone (and itself, through fxHook) */
const wilSay = (i, r) => emit('wl', {i, r});
function wilEvent(e) { wilFresh(); if (e.i >= 20) return wilSmallEvent(e); if (!WILS[e.i]) return; const o = WIL.g[e.i]; wilSet(e.i, e.r); wilCue(e.i, e.r, o) }
const wilRec = g => ({n: g.n, t: g.t, x: g.x, d: g.d, m: g.m, dl: r2(g.dl), tf: r2(g.tf), D: g.D, w: g.w});
const wilState = () => (wilFresh(), {g: WIL.g.map(g => g ? wilRec(g) : 0), b: wilLifeState()});
function wilApply(s) { wilFresh(); if (!s || !Array.isArray(s.g)) return; WILS.forEach((_, i) => { if (s.g[i]) wilSet(i, s.g[i]) }); if (s.b) wilLifeApply(s.b) }

/* where everyone is now. Groups far from the camera (and, on the host, from every player) are not worked out at all */
function wilTick(dt) {
  if (!wilOn()) return; wilFresh();
  const cam = CAMV.pos || [0, 0, 0], B = {n: 5}, t = G.t;
  for (const g of WIL.g) {
    if (!g) continue;
    const c = wilClock(g, t), S = wilStop(g, c); g.near = min(dist2([S.x, 0, S.z], cam), dist2([g.x[0] / 10, 0, g.x[1] / 10], cam)); let d = g.near;
    if (G.host) for (const h of G.ents) if (alive(h)) d = min(d, hypot(h.pos[0] - S.x, h.pos[2] - S.z), hypot(h.pos[0] - g.x[0] / 10, h.pos[2] - g.x[1] / 10));
    g.awake = d < 210; g.c = c; if (!g.awake) { for (const q of g.an) q.ok = false; continue }
    wilPlan(g, c, B); for (const q of g.an) if (!q.gone) q.ok = !!wilAt(g, q, c);
  }
  if (G.host && G.phase == 'play') { WIL.tk -= dt; if (WIL.tk <= 0) { WIL.tk = .15; wilHost(.15) } }
}

/* --- the host's part: what startles them --- */
/* how far away e scares this kind (seen: with a clear view of it) */
function wilFear(M, e, noise, light) {
  if (e.mon) return M.mon;
  const v = hypot(e.vel[0], e.vel[2]), low = e.prone || e.state == 'crawl' ? .5 : e.crouch ? .66 : 1;
  return max(noise * M.ear, lerp(12, 36, clamp(light)) * low * (v > .4 ? 1 : .6) * M.eye, M.near);
}
function wilHost(dt) {
  const T = G.t, E = G.ents.filter(e => e.mon ? e.state != 'dead' : alive(e) || e.state == 'crawl');
  /* sudden noises: a shot, a crash, a scream or a roar scare everything around */
  const loud = WIL.q; WIL.q = [];
  for (const g of WIL.g) {
    if (!g || !g.awake || g.an.some(q => !q.ok && !q.gone)) continue;
    const k = WILS[g.i].k, M = WILM[k], an = g.an.filter(q => !q.gone); if (!an.length) continue;
    const running = an.some(q => q.o.act == 'flee'); if (running && T - g.t < 5) continue;
    let al = -dt * .25, who = null, wd = 1e9, flee = 0, from = [0, 0], look = null;
    for (const e of E) {
      let d = 1e9, n = null; for (const q of an) { const u = hypot(q.o.x - e.pos[0], q.o.z - e.pos[2]); if (u < d) { d = u; n = q } }
      if (d > 75) continue;
      const nz = noiseOf(e), li = e.mon ? 0 : senseLight(e); let R = wilFear(M, e, nz, li);
      /* behind trunks or a hill it goes by ear and nose only */
      if (d < R * 1.8 && d > 4 && !los([e.pos[0], e.pos[1] + 1.4, e.pos[2]], [n.o.x, terrainH(n.o.x, n.o.z) + (k == 'deer' ? 1 : .3), n.o.z])) R = max(nz * M.ear, e.mon ? R * .8 : M.near * .7);
      /* a beam held on them */
      if (!e.mon && e.lt && e.lt.lit && e.lt.k == 'flash' && e.ld && d < 55) { const D = norm([n.o.x - e.pos[0], 0, n.o.z - e.pos[2]]); if (D[0] * e.ld[0] + D[2] * e.ld[2] > .97) R = max(R, 30 * M.eye) }
      const w = 1 / max(d * d, 4); if (d < R * 1.6) { from[0] += (n.o.x - e.pos[0]) * w; from[1] += (n.o.z - e.pos[2]) * w }
      if (d < R) { al = max(al, 0) + dt * (.5 + 5 * (R - d) / R); if (d < M.near * .8) flee = 1 }
      if (d < R * 1.7 && d / R < wd) { wd = d / R; look = e }
    }
    for (const q of loud) { const d = hypot(q.p[0] - an[0].o.x, q.p[2] - an[0].o.z); if (d < q.r) { flee = 1; const w = 4 / max(d * d, 4); from[0] += (an[0].o.x - q.p[0]) * w; from[1] += (an[0].o.z - q.p[2]) * w } }
    g.al = clamp(g.al + al, 0, 2);
    if (g.al > .55 || flee) { wilRun(g, an, from, look); continue }
    /* heads up: they stop and stare at it */
    if (look && k != 'rabbit' && !running && T > g.tf + g.D + 1.5) {
      const dl = g.dl + (g.D ? g.D - .4 : 0), D = lerp(2.5, 6, h3(T * 7 | 0, g.i, 1));
      wilSay(g.i, {...wilRec(g), dl: r2(dl), tf: r2(T), D: r2(D), w: look.id});
    } else if (look && g.D && T < g.tf + g.D && g.w == look.id && T > g.tf + g.D - .5 && g.D < 28) wilSay(g.i, {...wilRec(g), D: r2(g.D + 3)});
  }
  wilArrive(E, dt); wilLifeHost(E, loud);
}
/* off they go: away from what scared them, where there is room to run */
function wilRun(g, an, from, w) {
  const M = WILM[WILS[g.i].k], a0 = from[0] || from[1] ? atan2(from[0], from[1]) : an[0].o.yaw, x = an[0].o.x, z = an[0].o.z, len = M.far[0] * .8; let best = a0, bs = -1e9;
  for (let k = 0; k < 13; k++) {
    const a = a0 + (k + 1 >> 1) * (k & 1 ? .24 : -.24); let s = -abs(a - a0) * 14, run = 0;
    for (let d = 6; d <= len; d += 6) { const X = x + sin(a) * d, Z = z + cos(a) * d; if (worldAvoid(X, Z) || wilWet(X, Z) > .5 || structNear(X, Z, 9)) break; run = d; for (const e of G.ents) if (alive(e) && e !== w && hypot(e.pos[0] - X, e.pos[2] - Z) < 13) s -= 6 }
    s += run * .9; if (s > bs) { bs = s; best = a }
  }
  const X = []; for (const q of g.an) X.push(...(q.gone ? [null, null] : [round(q.o.x * 10), round(q.o.z * 10)]));
  wilSay(g.i, {n: g.n + 1, t: r2(G.t), x: X, d: round(wrapA(best) * 100), m: 1, dl: 0, tf: 0, D: 0, w: w ? w.id : -1});
}
/* when nobody has seen a kind for a while it wanders in again, out of sight, near where people are */
function wilArrive(E, dt) {
  const T = G.t, H = E.filter(e => !e.mon); if (!H.length) return;
  const i = WIL.ev++ % WILS.length, k = WILS[i].k, g = WIL.g[i]; if (T < WIL.arr[i]) return;
  if (g) { let d = 1e9; const S = wilStop(g, wilClock(g, T)); for (const h of H) d = min(d, hypot(h.pos[0] - S.x, h.pos[2] - S.z)); if (d < (k == 'deer' ? 150 : 90) || T - g.t < 30) return }
  const h = H[floor(random() * H.length)], v = hypot(h.vel[0], h.vel[2]), a0 = v > .5 ? atan2(h.vel[0], h.vel[2]) : random() * TAU, C = wilCast(i);
  const [r0, r1, keep] = k == 'deer' ? [78, 118, 66] : k == 'fox' ? [42, 60, 38] : k == 'rabbit' ? [20, 38, 17] : [26, 70, 25];
  WIL.arr[i] = T + 3;
  for (let q = 0; q < 6; q++) {
    let x, z;
    if (k == 'coon') { let b = null, bd = 1e9; for (const r of REGL) if (r.S || r.t == 'camp') { const d = hypot(r.x - h.pos[0], r.z - h.pos[2]); if (d < bd) { bd = d; b = r } } if (!b || bd > 130) return; const a = random() * TAU, l = 10 + random() * 5; x = b.x + sin(a) * l; z = b.z + cos(a) * l }
    else { const a = a0 + (random() - .5) * (v > .5 ? 2.2 : 6.2), l = lerp(r0, r1, random()); x = h.pos[0] + sin(a) * l; z = h.pos[2] + cos(a) * l }
    x = wilQ(x); z = wilQ(z);
    if (!wilOk(x, z, .7) || rimDist(x, z) > -40) continue;
    let ok = true; const y = terrainH(x, z) + .6;
    for (const e of E) { const d = hypot(e.pos[0] - x, e.pos[2] - z); if (d < (e.mon ? 60 : keep) || (!e.mon && k != 'rabbit' && d < 100 && los([e.pos[0], e.pos[1] + 1.6, e.pos[2]], [x, y, z]))) { ok = false; break } }
    if (!ok) continue;
    const X = []; C.forEach((c, b) => { for (let m = 0; m < 14; m++) { const e = b * 2.4 + m * .9, l = b ? 2.6 + m * .35 : 0, u = x + sin(e) * l, w = z + cos(e) * l; if (wilOk(u, w, .5) && !X.some((p, j) => !(j & 1) && hypot(p / 10 - u, X[j + 1] / 10 - w) < 1.9)) { X.push(round(u * 10), round(w * 10)); return } } });
    /* the fox crosses in front of them; deer drift past, not straight at them */
    const to = atan2(h.pos[0] - x, h.pos[2] - z), d = to + (k == 'fox' ? .62 : k == 'deer' ? .75 : 1.2) * (random() < .5 ? 1 : -1);
    WIL.arr[i] = T + (k == 'deer' ? 80 + random() * 80 : k == 'fox' ? 110 + random() * 120 : k == 'rabbit' ? 45 + random() * 70 : 60 + random() * 60);
    return wilSay(i, {n: (g ? g.n : 0) + 1, t: r2(T), x: X, d: round(wrapA(d) * 100), m: k == 'deer' || k == 'fox' ? 2 : 0, dl: 0, tf: 0, D: 0, w: -1});
  }
}
/* noises the host's events make: from fxHook, for the next look round (wilHost) */
function wilHear(e) {
  if (!G.host || !WIL.s) return; const n = e.n, r = e.type == 'shot' ? 120 : e.type == 'smash' ? 45 : e.type != 'snd' ? 0 : n == 'roar' ? 110 : n == 'scream' ? 48 : n == 'snap' ? 20 : n == 'land' || n == 'leap' ? 40 : 0;
  if (r) { const p = e.p || e.a || e.o; if (p && p.length > 2) WIL.q.push({p, r}) }
}
/* the creature hears hooves: an AI monster with nobody in sight turns its head after them for a moment, and no more */
function wilGlance(e, A) {
  const g = WIL.gl; if (!g || G.t - g.t > 1.6 || (A.mode != 'prowl' && A.mode != 'ambush') || e.pow > 0) return; const d = hypot(g.p[0] - e.pos[0], g.p[2] - e.pos[2]); if (d > 50 || d < 1) return;
  A.wy = atan2(g.p[0] - e.pos[0], g.p[2] - e.pos[2]); A.wp = -.05;
}
