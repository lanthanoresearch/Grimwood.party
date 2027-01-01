/* ===== Wild animals: minds and paths =====
   Deer in ones and twos to fours, a fox, rabbits, a raccoon: seen between the trees, never reached.
   Everyone sees the same animals in the same places for very little traffic. Each group has one short record (WIL.g[i]):
   where its animals stood at a moment, and what they did then (roam, run off, walk in from out of sight). From that record
   and the seed alone every machine works out the same walks, pauses and flights, step after step (wilNext), so nothing is
   sent while they graze. Only the host decides what startles them or makes them look up; it then sends the group's new
   record (event 'wl'). The full state holds the records, so a late join, a reload or a change of host continue unchanged.
   A stare stops the group's clock (dl, tf, D below) instead of changing its plans.
   Planning costs time (a long way round trunks), so it is done in small slices, a little ahead (wilPlan), never all in the
   frame they bolt: a flight starts a fifth of a second after the word for it, and until then the old walk goes on (prev).
   They are heat, noise and life to everyone's senses, the AI's included: 34c wilHeat, 53d-noise.
   They touch nobody: no collision, no damage; but they can be hurt and killed (88w-hunted). Somebody who does get to one sees it kick out and spring away.
   Bodies and gaits: 34b; drawing, heat, eyes: 34c; birds, bats, fish, frogs: 34d. */
const WIL = {s: null, g: [], tk: 0, arr: [], ev: 0, cells: new Map(), gone: 0,
  ms: 1.2, rush: 3,        // milliseconds a frame for planning: usually, and while a flight is waiting for its way
  ahead: 3, wait: .2};     // seconds planned ahead; how long after the word a flight starts
/* the slots: two groups of deer, then single animals that come and go */
const WILS = [
  {k: 'deer', n: s => 2 + (s * 3 | 0)}, {k: 'deer', n: s => 1 + (s * 3 | 0), buck: 1},
  {k: 'fox'}, {k: 'rabbit'}, {k: 'coon'}, {k: 'rabbit'},
];
/* how each kind moves (m/s, m/s^2, seconds, metres) and how easily it is scared (owner message 269: you may come close; who walks
   gets to about 8 m from a deer, who creeps up on it to 5 or 6, who runs scares it from twenty): near = always runs from someone this close,
   nerve = how much of a sudden noise's reach (wilHear) makes it run */
const WILM = {
  deer:   {r: .5, walk: 1.05, amble: .62, flee: 11.5, acc: 12, far: [85, 125], roam: [18, 42], stay: [45, 95], still: [7, 20], near: 6.2, nerve: 1, ear: .30, eye: 1.1, mon: 42},
  fox:    {r: .25, walk: 2.6, amble: 1.2, flee: 9.5, acc: 14, far: [60, 90], roam: [25, 60], stay: [6, 14], still: [2, 6], near: 6.5, nerve: 1, ear: .27, eye: .85, mon: 34},
  rabbit: {r: .18, walk: 1.1, amble: .7, flee: 8.5, acc: 18, far: [26, 42], roam: [4, 10], stay: [40, 90], still: [8, 24], near: 4.6, nerve: .6, ear: .10, eye: .4, mon: 16},
  coon:   {r: .25, walk: .8, amble: .5, flee: 8.2, acc: 15, far: [45, 70], roam: [5, 12], stay: [30, 60], still: [4, 11], near: 6, nerve: .8, ear: .20, eye: .6, mon: 30},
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
/* everything that stands in or within WILR of a square of 8 m: x, z, radius, one after the other. Made once a night, then
   only looked up; a rock or branch taken away makes them new, so every machine plans with the same woods. A generator: it
   pauses after each piece of ground that may have to be made first */
const WILC = 8, WILR = 1.2;
function* wilCellMake(i, k) {
  const key = i * 8192 + k, c = [], X = i * WILC, Z = k * WILC, x1 = X + WILC, z1 = Z + WILC;
  const put = (x, z, r) => { const m = r + WILR; if (x > X - m && x < x1 + m && z > Z - m && z < z1 + m) c.push(x, z, r) };
  for (let b = floor((Z - 2) / CH); b <= floor((z1 + 2) / CH); b++) for (let a = floor((X - 2) / CH); a <= floor((x1 + 2) / CH); a++) { chunk(a, b); yield }
  for (let b = floor((Z - 2) / TS) - 1; b <= floor((z1 + 2) / TS) + 1; b++) for (let a = floor((X - 2) / TS) - 1; a <= floor((x1 + 2) / TS) + 1; a++) { const cx = floor(a / TC), cz = floor(b / TC), t = chunk(cx, cz).tc[(b - cz * TC) * TC + a - cx * TC]; if (t) put(t.x, t.z, t.r * 1.05) }
  yield;
  for (let b = floor((Z - .8) / TL); b <= floor((z1 + .8) / TL); b++) for (let a = floor((X - .8) / TL); a <= floor((x1 + .8) / TL); a++) { const t = tile(a, b); if (!t.sap) t.sap = t.o.filter(o => o[0] == 5 || o[0] == 8); for (const o of t.sap) put(o[1], o[3], .05 + o[4] * .12); yield }
  solids(X + WILC / 2, Z + WILC / 2, WILC / 2 + 12, q => {
    for (const r of q.rocks) { const m = max(r.k[0], r.k[2]); if (m > .22) put(r.x, r.z, m) }
    for (const l of q.logs) { const dx = l.b[0] - l.a[0], dz = l.b[2] - l.a[2], n = ceil(hypot(dx, dz) / .4); for (let j = 0; j <= n; j++) put(l.a[0] + dx * j / n, l.a[2] + dz * j / n, l.r) }
    for (const p of q.props) put(p.x, p.z, PT[p.k].r);
  });
  if (WIL.cells.size > 6000) WIL.cells.clear();
  WIL.cells.set(key, c); return c;
}
const wilCellAt = (x, z) => WIL.cells.get(floor(x / WILC) * 8192 + floor(z / WILC));
function wilCell(x, z) { let c = wilCellAt(x, z); if (!c) { const G_ = wilCellMake(floor(x / WILC), floor(z / WILC)); let r; while (!(r = G_.next()).done); c = r.value } return c }
/* the ground they might run over, made ready little by little while they graze: from where they are outwards */
function* wilWarm(X, Z, R) {
  const a = floor(X / WILC), b = floor(Z / WILC), n = ceil(R / WILC);
  for (let r = 0; r <= n; r++) for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k += abs(i) == r ? 1 : 2 * r || 1) if (hypot(i, k) <= n && !WIL.cells.has((a + i) * 8192 + b + k)) { yield* wilCellMake(a + i, b + k); yield }
}
/* what stands within reach of (x, z), at most WILR away: f(x, z, radius) */
function wilSolids(x, z, R, f) { const c = wilCell(x, z); for (let i = 0; i < c.length; i += 3) f(c[i], c[i + 1], c[i + 2]) }
function wilWet(x, z) { if (SEA.n && waterAt(x, z) != null) return 9; /* (never out on the ice) */ const w = waterInfo(x, z); return w ? w.d : 0 }
/* may an animal of radius r be here? (wet: how deep it may wade) */
function wilOk(x, z, r, wet = .06) {
  if (worldAvoid(x, z)) return false;
  if (structNear(x, z, 9) || wilWet(x, z) > wet) return false;
  let ok = true; wilSolids(x, z, r + 1.2, (X, Z, q) => { if (hypot(X - x, Z - z) < q + r * .8) ok = false });
  if (!ok) return false;
  const h = terrainH(x, z); return abs(terrainH(x + 1, z) - h) < .85 && abs(terrainH(x, z + 1) - h) < .85;
}
/* a way from a to b (points about 1.2 m apart) round the trunks, or null when there is none worth taking. A generator, so a
   long one can be spread over several frames; what comes out does not depend on where it paused */
function* wilPath(x0, z0, x1, z1, r, wet) {
  const D = hypot(x1 - x0, z1 - z0), n = clamp(ceil(D / 1.2), 2, 120), X = [], Z = [];
  for (let i = 0; i <= n; i++) { X.push(lerp(x0, x1, i / n)); Z.push(lerp(z0, z1, i / n)) }
  /* the straight line runs through a house, a lake or off the land: not that way at all */
  for (let i = min(4, n); i <= n; i += min(4, max(1, n - i))) { if (worldAvoid(X[i], Z[i]) || structNear(X[i], Z[i], 6) || wilWet(X[i], Z[i]) > wet + .3) return null; if (i == n) break }
  yield;
  const cell = function* (x, z) { return wilCellAt(x, z) || (yield* wilCellMake(floor(x / WILC), floor(z / WILC))) };
  for (let k = 0; k < 5; k++) {
    for (let i = 1; i <= n; i++) {
      const c = r + (i < n ? .22 : 0), L = wilCellAt(X[i], Z[i]) || (yield* cell(X[i], Z[i]));
      for (let j = 0; j < L.length; j += 3) {
        let dx = X[i] - L[j], dz = Z[i] - L[j + 1]; const q = L[j + 2] + c; if (dx > q || dx < -q || dz > q || dz < -q) continue;
        let d = hypot(dx, dz); const m = q - d; if (m <= 0) continue;
        if (d < .05) { dx = z1 - z0; dz = x0 - x1; d = hypot(dx, dz) || 1 } X[i] += dx / d * m; Z[i] += dz / d * m;
      }
    }
    if (k < 4) for (let i = 1; i < n; i++) { X[i] = X[i] * .5 + (X[i - 1] + X[i + 1]) * .25; Z[i] = Z[i] * .5 + (Z[i - 1] + Z[i + 1]) * .25 }
    yield;
  }
  const S = [0]; let py = terrainH(x0, z0);
  for (let i = 1; i <= n; i++) {
    const ax = X[i - 1], az = Z[i - 1], bx = X[i] - ax, bz = Z[i] - az, d = hypot(bx, bz), L2 = bx * bx + bz * bz || 1, L = wilCellAt(X[i], Z[i]) || (yield* cell(X[i], Z[i]));
    S.push(S[i - 1] + d);
    for (let j = 0; j < L.length; j += 3) { const x = L[j], z = L[j + 1], u = clamp(((x - ax) * bx + (z - az) * bz) / L2), e = hypot(ax + bx * u - x, az + bz * u - z); if (e < L[j + 2] + r * .75 && (i > 1 || e < hypot(ax - x, az - z) - .04)) return null }   // (standing against a trunk it may only step away from it)
    const y = terrainH(X[i], Z[i]); if (abs(y - py) > .35 + d * .95) return null; py = y;          // too steep
    if (worldAvoid(X[i], Z[i]) || (i > 2 && wilWet(X[i], Z[i]) > wet) || structNear(X[i], Z[i], 7.5)) return null;
    if (i > 2) { const mx = (X[i - 1] + X[i]) / 2, mz = (Z[i - 1] + Z[i]) / 2; if (worldAvoid(mx, mz) || wilWet(mx, mz) > wet || structNear(mx, mz, 7.5)) return null }
    if (i % 12 == 0) yield;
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
   dl, tf, D: seconds its clock has already stood still, when and for how long it stands still now; w: who it looks at
   (an id, or a spot [x, z] in decimetres where something made a noise); k: 1 when somebody was right on top of it */
function wilSet(i, r) {
  const o = WIL.g[i], C = o && o.C || wilCast(i);
  if (o && o.n == r.n && o.t == r.t) { Object.assign(o, r); return o }                       // only its clock changed
  const f0 = o && o.an && o.an.find(q => !q.gone), near = f0 && f0.ok && hypot(f0.o.x - r.x[f0.a * 2] / 10, f0.o.z - r.x[f0.a * 2 + 1] / 10) < 6;
  if (o) o.prev = null;
  const g = WIL.g[i] = {...r, i, C, A: null, an: null, al: 0, prev: near ? o : null, gen: null, gq: null, cal: o ? o.cal : null, awake: o ? o.awake : undefined};
  g.an = C.map((c, a) => { const x = r.x[a * 2], z = r.x[a * 2 + 1], keep = o && o.an && o.an[a];
    return {c, a, i, n: 0, leg: null, L: [], x: (x ?? r.x[0]) / 10, z: (z ?? r.x[1]) / 10, yaw: r.d / 100, x0: (x ?? r.x[0]) / 10, z0: (z ?? r.x[1]) / 10, o: {}, rig: keep ? keep.rig : null, vy: keep ? keep.vy : null, gone: x == null || !!r.hp && !(r.hp[a] > 0)} });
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
function* wilNext(g, q) {
  const M = g.hp && g.hp[q.a] < WILIFE[q.c.k] * (q.c.sex == 'fawn' ? .5 : 1) ? {...WILM[q.c.k], flee: WILM[q.c.k].flee * .62, walk: WILM[q.c.k].walk * .8}/* hurt: slower, but it keeps going */ : WILM[q.c.k], n = q.n++, L0 = q.leg, t = L0 ? L0.t1 : g.t, x = q.x, z = q.z, R = k => wilR(g, q.a, n, k), fawn = q.c.sex == 'fawn';
  const still = (s, act, o) => q.leg = {t0: t, t1: t + s, act, x, z, yaw: q.yaw, ...o};
  const go = (P, v, acc, act) => {
    const T1 = v / acc, dec = act == 'flee' ? 3.2 : acc, T2 = v / dec, d = P.L; let V = v; if (V * V / 2 * (1 / acc + 1 / dec) > d) V = sqrt(2 * d / (1 / acc + 1 / dec));
    const a = V / acc, b = V / dec, c = (d - V * a / 2 - V * b / 2) / V; q.leg = {t0: t, t1: t + a + b + c, act, P, V, a, b, c, acc, dec}; const o = {}; wilAlong(P, d, o); q.x = wilQ(o.x); q.z = wilQ(o.z); q.yaw = o.yaw;
    P.X[P.X.length - 1] = q.x; P.Z[P.Z.length - 1] = q.z; return q.leg };
  /* a flight that was blocked, or cut short, goes on */
  const off = g.m == 1 && (n == 0 || n < 4 && L0 && (L0.P ? L0.act == 'flee' && L0.P.L < M.far[0] * .5 : L0.act == 'look')), wet = g.m == 1 && n < 4 ? .45 : .10;
  if (off) {
    /* run: each a little apart from the others, the way the host chose; if it is blocked, nearly that way */
    const acc = M.acc * (g.k ? 2.2 : 1), d = g.d / 100, S = wilStop(g, t), px = cos(d), pz = -sin(d), side = ((q.a % 2 ? 1 : -1) * ((q.a + 1) >> 1)) * 3.2 + (R(1) - .5) * 2;
    for (let k = 0; k < 14; k++) {
      const a = (k + 1 >> 1) * (k & 1 ? .17 : -.17), l = hypot(S.x - x, S.z - z) * (1 - max(0, k - 7) * .09) + (R(2) - .5) * 8, e = atan2(S.x + px * side - x, S.z + pz * side - z) + a;
      const P = yield* wilPath(x, z, x + sin(e) * l, z + cos(e) * l, M.r, wet);
      if (P) return go(P, M.flee * lerp(.92, 1.06, R(3)) * (fawn ? .9 : 1), acc, 'flee');
    }
    /* hemmed in: any gap that leads away, a shorter one if need be, brushing past the trunks */
    for (const l of [30, 14, 7]) for (let k = 0; k < 11; k++) { const e = d + (k + 1 >> 1) * (k & 1 ? .3 : -.3), P = yield* wilPath(x, z, x + sin(e) * l, z + cos(e) * l, M.r * .5, .8); if (P) return go(P, M.flee, acc, 'flee') }
    return still(n < 3 ? .3 : 1, 'look');
  }
  if (g.m == 1 && L0 && L0.act == 'flee') {
    /* a flight can cross shallow water: if it ended there, walk out onto dry ground before stopping to look back */
    if (wilWet(x, z) > .08) for (let k = 0; k < 12; k++) {
      const e = q.yaw + (k + 1 >> 1) * (k & 1 ? .35 : -.35), l = 8 + k * 2.5, X = x + sin(e) * l, Z = z + cos(e) * l;
      if (wilWet(X, Z) > .06 || !wilOk(X, Z, M.r)) continue;
      const P = yield* wilPath(x, z, X, Z, M.r, max(.3, min(.55, M.r * 1.8))); if (P) return go(P, M.walk, 1.2, 'flee');
    }
    return still(lerp(6, 14, R(1)), 'back');                                                                         // stopped, looking back
  }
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
    const P = yield* wilPath(x, z, X, Z, M.r, wet); if (P) return go(P, (far ? M.walk : M.amble) * lerp(.9, 1.1, R(3)), far ? 1.2 : .7, 'go');
  }
  return still(lerp(4, 9, R(7)), R(6) < .7 ? 'graze' : 'look');
}
/* plan the group a little past its time t, for as long as the frame can spare (B.end). Always the animal whose step ends
   first: they keep clear of each other's places, so somebody who joins late must plan in the same order */
function wilPlan(g, t, B) {
  /* a flight that is still being worked out leaves the animals standing where they were: once a group is
     running, do enough work every tick to finish its way at once, however busy the machine is */
  const urgent = g.m == 1 && g.an.some(q => !q.gone && !q.leg), floor = urgent ? 512 : 8; let steps = 0;
  for (;;) {
    if (!g.gen) {
      let q = null, b = t + WIL.ahead; for (const p of g.an) { if (p.gone) continue; const e = p.leg ? p.leg.t1 : -1e9; if (e < b) { b = e; q = p } }
      if (!q) return; g.gq = q; g.gen = wilNext(g, q);
    }
    while (!g.gen.next().done) if (++steps > floor && performance.now() > B.end) return;
    const q = g.gq; g.gen = g.gq = null; if (q.leg.t1 - q.leg.t0 < .05) q.leg.t1 = q.leg.t0 + .5; q.L.push(q.leg);
    if (steps > floor && performance.now() > B.end) return;
  }
}
/* one animal at the group's time t, into o */
function wilAt(q, t, o = q.o) {
  while (q.L.length > 1 && q.L[0].t1 < t - 1) q.L.shift();
  const L = q.L.find(l => t <= l.t1); if (!L) return null;
  const u = max(0, t - L.t0); o.act = L.act; o.leg = L;
  if (!L.P) { o.x = L.x; o.z = L.z; o.yaw = L.yaw; o.v = 0; return o }
  let s, v; if (u < L.a) { v = L.acc * u; s = v * u / 2 } else if (u < L.a + L.c) { v = L.V; s = L.V * (L.a / 2 + u - L.a) } else { const r = max(0, L.t1 - t); v = L.dec * r; s = L.P.L - v * r / 2 }
  wilAlong(L.P, s, o); o.v = v; return o;
}
/* its new record has not begun yet, or its way is not worked out yet: it goes on with what it was doing, then waits there */
function wilHold(g, q, T, c) {
  const p = g.prev && g.prev.an[q.a], late = c >= g.t;
  if (p && !p.gone && wilAt(p, wilClock(g.prev, min(T, g.t)), q.o)) { if (late) q.o.v = 0; return true }
  if (late && c - g.t > 1.2) return false;                                                 // somebody who has just come in: seen once it is known where
  Object.assign(q.o, {x: q.x0, z: q.z0, yaw: q.yaw, v: 0, act: 'look', leg: q.leg0 || (q.leg0 = {t0: 0, t1: 0})}); return true;
}

/* --- the night --- */
function wilOn() { return G.setup && (G.phase == 'play' || G.phase == 'cut' || G.phase == 'over' || G.phase == 'rise') }
/* a new night: the deer start out feeding somewhere the first walk can pass */
function wilFresh() {
  if (WIL.s === G.setup) return; for (const g of WIL.g) g && g.an.forEach(q => q.rig = null);
  WIL.s = G.setup; WIL.seed = codeSeed(String(G.setup.seed ?? G.setup.mid ?? 1) + 'wild') >>> 0; WIL.g = []; WIL.arr = WILS.map((S, i) => 25 + 40 * h3(i, 3, WIL.seed & 4095)); WIL.ev = 0;
  WIL.cells.clear(); WIL.q = []; WIL.dg = WIL.dp = null; WIL.dn = 0; wilLifeReset();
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
const wilRec = g => ({n: g.n, t: g.t, x: g.x, d: g.d, m: g.m, dl: r2(g.dl), tf: r2(g.tf), D: g.D, w: g.w, ...(g.k ? {k: 1} : null), ...(g.hp ? {hp: g.hp} : null)});
const wilState = () => (wilFresh(), {g: WIL.g.map(g => g ? wilRec(g) : 0), b: wilLifeState(), ...(WIL.dg && WIL.dg.an.length ? {k: wilLain()} : null)/* the dead: 88w */});
function wilApply(s) { wilFresh(); if (!s || !Array.isArray(s.g)) return; WILS.forEach((_, i) => { if (s.g[i]) wilSet(i, s.g[i]) }); if (s.b) wilLifeApply(s.b) }

/* where everyone is now. Groups far from the camera (and, on the host, from every player) are not worked out at all */
function wilTick(dt) {
  if (!wilOn()) return; wilFresh();
  if (WIL.gone != GONE.size) { WIL.gone = GONE.size; WIL.cells.clear() }
  const cam = CAMV.pos || [0, 0, 0], t = max(G.t, wlfNow()), L = WIL.g.filter(g => g);
  for (const g of L) {
    const c = g.c = wilClock(g, t), S = wilStop(g, c); g.near = min(dist2([S.x, 0, S.z], cam), dist2([g.x[0] / 10, 0, g.x[1] / 10], cam)); let d = g.near;
    if (G.host) for (const h of G.ents) if (alive(h)) d = min(d, hypot(h.pos[0] - S.x, h.pos[2] - S.z), hypot(h.pos[0] - g.x[0] / 10, h.pos[2] - g.x[1] / 10));
    g.awake = d < 210; g.rush = g.awake && c < g.t + 2 && g.an.some(q => !q.gone && !q.leg);
  }
  /* who is about to run first */
  const rush = L.some(g => g.rush && g.m == 1), at0 = performance.now(), B = {end: at0 + (rush ? WIL.rush : WIL.ms)};
  for (const w of [1, 0]) for (const g of L) if (g.awake && !!g.rush == !!w && (w || performance.now() < B.end)) wilPlan(g, g.c, B);
  /* (one piece of new ground can take longer than a frame's share: then it waits until that is paid back) */
  if (!rush && !(WIL.debt > 0) && (Q !== QUAL.low || frameNo % 3 == 0)) for (const g of L) {
    if (!g.awake || g.m == 1 && g.c < g.t + 6 || performance.now() >= B.end) continue; const S = wilStop(g, g.c);
    if (!g.warm || hypot(g.wx - S.x, g.wz - S.z) > 24 || g.wg != WIL.gone) { g.warm = wilWarm(g.wx = S.x, g.wz = S.z, WILM[WILS[g.i].k].far[1] + 8); g.wg = WIL.gone }
    while (performance.now() < B.end && !g.warm.next().done);
  }
  WIL.debt = clamp((WIL.debt || 0) + performance.now() - at0 - WIL.ms, 0, 20);
  for (const g of L) {
    if (!g.awake) { for (const q of g.an) q.ok = false; continue }
    let wait = g.c < g.t;
    for (const q of g.an) if (!q.gone) { q.wt = !(g.c >= g.t && wilAt(q, g.c)); q.ok = !q.wt || wilHold(g, q, t, g.c); if (q.wt) wait = true }
    if (!wait) g.prev = null;
  }
  wildNoise();
  if (G.host && G.phase == 'play') { WIL.tk -= dt; if (WIL.tk <= 0) { WIL.tk = .15; wilHost(.15) } }
}

/* --- the host's part: what startles them --- */
/* how far away e scares this kind (seen: with a clear view of it) */
function wilFear(M, e, noise, light) {
  if (e.mon && monShown(e)) return M.mon;
  const v = hypot(e.vel[0], e.vel[2]), low = e.prone || e.state == 'crawl' ? .5 : e.crouch ? .66 : 1;
  return max(noise * M.ear, lerp(7, 15, clamp(light)) * low * (v > .4 ? 1 : .6) * M.eye, M.near);
}
function wilHost(dt) {
  const T = G.t, E = G.ents.filter(e => e.mon ? e.state != 'dead' : alive(e) || e.state == 'crawl');
  /* sudden noises: a shot, a crash, a scream or a roar scare everything around */
  const loud = WIL.q; WIL.q = [];
  for (const g of WIL.g) {
    if (!g || !g.awake || g.an.some(q => !q.ok && !q.gone)) continue;
    const k = WILS[g.i].k, M = WILM[k], an = g.an.filter(q => !q.gone); if (!an.length) continue;
    /* (a flight whose way is still being worked out is a flight too: nothing may stop it to stare) */
    const running = g.m == 1 && T < g.t + 1.5 || an.some(q => q.o.act == 'flee' || g.m == 1 && q.wt); if (T < g.t || running && T - g.t < 5) continue;
    let al = -dt * .25, who = null, wd = 1e9, flee = 0, from = [0, 0], look = null, hark = null, hot = null;
    for (const e of E) {
      let d = 1e9, n = null; for (const q of an) { const u = hypot(q.o.x - e.pos[0], q.o.z - e.pos[2]); if (u < d) { d = u; n = q } }
      if (d > 75) continue;
      const nz = noiseOf(e), li = e.mon ? 0 : senseLight(e); let R = wilFear(M, e, nz, li);
      /* behind trunks or a hill it goes by ear and nose only */
      if (d < R * 1.8 && d > 4 && !los([e.pos[0], e.pos[1] + 1.4, e.pos[2]], [n.o.x, terrainH(n.o.x, n.o.z) + (k == 'deer' ? 1 : .3), n.o.z])) R = max(nz * M.ear, e.mon ? R * .8 : M.near * .7);
      /* a beam held on them */
      if (!e.mon && e.lt && e.lt.lit && e.lt.k == 'flash' && e.ld && d < 55) { const D = norm([n.o.x - e.pos[0], 0, n.o.z - e.pos[2]]); if (D[0] * e.ld[0] + D[2] * e.ld[2] > .97) R = max(R, 13 * M.eye) }
      const w = 1 / max(d * d, 4); if (d < R * 1.6) { from[0] += (n.o.x - e.pos[0]) * w; from[1] += (n.o.z - e.pos[2]) * w }
      if (d < R) { al = max(al, 0) + dt * (.5 + 5 * (R - d) / R); if (d < M.near * .8) flee = 1; if (d < .7 + M.r) hot = e }
      if (d < R * 1.7 && d / R < wd) { wd = d / R; look = e }
    }
    /* a noise close by sends them off; one a little further away only makes them look there */
    for (const q of loud) {
      let d = 1e9, n = an[0]; for (const a of an) { const u = hypot(q.p[0] - a.o.x, q.p[2] - a.o.z); if (u < d) { d = u; n = a } }
      if (d < q.r * M.nerve) { flee = 1; const w = 4 / max(d * d, 4); from[0] += (n.o.x - q.p[0]) * w; from[1] += (n.o.z - q.p[2]) * w } else if (d < q.r * M.nerve * 2.4) hark = q;
    }
    g.al = clamp(g.al + al, 0, 2);
    if (g.al > .55 || flee) { wilRun(g, an, from, hot || look, hot); continue }
    if (hark && !look && !running && T > g.tf + g.D + 1.5) {
      wilSay(g.i, {...wilRec(g), dl: r2(g.dl + (g.D ? g.D - .4 : 0)), tf: r2(T), D: r2(lerp(3.5, 7, h3(T * 7 | 0, g.i, 1))), w: [round(hark.p[0] * 10), round(hark.p[2] * 10)]}); continue;
    }
    /* heads up: they stop and stare at it */
    if (look && k != 'rabbit' && !running && T > g.tf + g.D + 2.5) {
      const dl = g.dl + (g.D ? g.D - .4 : 0), D = lerp(4.5, 9, h3(T * 7 | 0, g.i, 1));
      wilSay(g.i, {...wilRec(g), dl: r2(dl), tf: r2(T), D: r2(D), w: look.id});
    }
  }
  wilArrive(E, dt); wilLifeHost(E, loud);
}
/* off they go: away from what scared them, where there is room to run */
function wilRun(g, an, from, w, hot) {
  const M = WILM[WILS[g.i].k], a0 = from[0] || from[1] ? atan2(from[0], from[1]) : an[0].o.yaw, x = an[0].o.x, z = an[0].o.z, len = M.far[0] * .8; let best = a0, bs = -1e9;
  for (let k = 0; k < 13; k++) {
    const a = a0 + (k + 1 >> 1) * (k & 1 ? .24 : -.24); let s = -abs(a - a0) * 14, run = 0;
    for (let d = 6; d <= len; d += 6) { const X = x + sin(a) * d, Z = z + cos(a) * d; if (worldAvoid(X, Z) || wilWet(X, Z) > .5 || structNear(X, Z, 9)) break; run = d; for (const e of G.ents) if (alive(e) && e !== w && hypot(e.pos[0] - X, e.pos[2] - Z) < 13) s -= 6 }
    s += run * .9; if (s > bs) { bs = s; best = a }
  }
  /* it starts a moment from now (at once when somebody is on top of it), from where each will be by then */
  const close = w && g.an.some(q => !q.gone && hypot(q.o.x - w.pos[0], q.o.z - w.pos[2]) < 9), t = r2(G.t + (hot ? .05 : close ? .1 : WIL.wait)), X = [], o = {};
  const l0 = an[0], lp = wilAt(l0, wilClock(g, t), {}) || l0.o;   // (the place of a dead one: where the first of the living is)
  for (const q of g.an) if (q.gone || g.hp && !(g.hp[q.a] > 0)) { const dead = g.hp && !(g.hp[q.a] > 0); X.push(dead ? round(lp.x * 10) : null, dead ? round(lp.z * 10) : null) } else { const p = wilAt(q, wilClock(g, t), o) || q.o; X.push(round(p.x * 10), round(p.z * 10)) }
  wilSay(g.i, {n: g.n + 1, t, x: X, d: round(wrapA(best) * 100), m: 1, dl: 0, tf: 0, D: 0, w: w ? w.id : -1, ...(hot ? {k: 1} : null), ...(g.hp ? {hp: g.hp} : null)});
}
/* when nobody has seen a kind for a while it wanders in again, out of sight, near where people are */
function wilArrive(E, dt) {
  /* near somebody who is really playing, the creature too (it startles them); near a helper only when nobody else is out */
  const T = G.t, P = E.filter(e => !e.ai), H = P.length ? P : E.filter(e => !e.mon); if (!H.length) return;
  const i = WIL.ev++ % WILS.length, k = WILS[i].k, g = WIL.g[i]; if (T < WIL.arr[i]) return;
  if (g) { let d = 1e9; const S = wilStop(g, wilClock(g, T)); for (const h of H) d = min(d, hypot(h.pos[0] - S.x, h.pos[2] - S.z)); if (d < (k == 'deer' ? 105 : 75) || T - g.t < 30) return }
  const h = H[floor(random() * H.length)], v = hypot(h.vel[0], h.vel[2]), a0 = v > .5 ? atan2(h.vel[0], h.vel[2]) : random() * TAU, C = wilCast(i);
  const [r0, r1, keep] = k == 'deer' ? [46, 82, 42] : k == 'fox' ? [32, 52, 29] : k == 'rabbit' ? [20, 38, 17] : [26, 70, 25];
  WIL.arr[i] = T + 3;
  for (let q = 0; q < 6; q++) {
    let x, z;
    if (k == 'coon') { let b = null, bd = 1e9; for (const r of REGL) if (r.S || r.t == 'camp') { const d = hypot(r.x - h.pos[0], r.z - h.pos[2]); if (d < bd) { bd = d; b = r } } if (!b || bd > 130) return; const a = random() * TAU, l = 10 + random() * 5; x = b.x + sin(a) * l; z = b.z + cos(a) * l }
    else { const a = a0 + (random() - .5) * (v > .5 ? 2.2 : 6.2), l = lerp(r0, r1, random()) + (h.mon ? 14 : 0); x = h.pos[0] + sin(a) * l; z = h.pos[2] + cos(a) * l }
    x = wilQ(x); z = wilQ(z);
    if (!wilOk(x, z, .7) || rimDist(x, z) > -40) continue;
    let ok = true; const y = terrainH(x, z) + .6;
    for (const e of E) { const d = hypot(e.pos[0] - x, e.pos[2] - z); if (d < (e.mon ? e.ai ? 60 : max(48, keep) : keep) || (!(e.mon && e.ai) && k != 'rabbit' && d < 100 && los([e.pos[0], e.pos[1] + 1.6, e.pos[2]], [x, y, z]))) { ok = false; break } }
    if (!ok) continue;
    const X = []; C.forEach((c, b) => { for (let m = 0; m < 14; m++) { const e = b * 2.4 + m * .9, l = b ? 2.6 + m * .35 : 0, u = x + sin(e) * l, w = z + cos(e) * l; if (wilOk(u, w, .5) && !X.some((p, j) => !(j & 1) && hypot(p / 10 - u, X[j + 1] / 10 - w) < 1.9)) { X.push(round(u * 10), round(w * 10)); return } } });
    /* the fox crosses in front of them; deer drift past, not straight at them */
    const to = atan2(h.pos[0] - x, h.pos[2] - z), d = to + (k == 'fox' ? .62 : k == 'deer' ? .75 : 1.2) * (random() < .5 ? 1 : -1);
    WIL.arr[i] = T + (k == 'deer' ? 60 + random() * 80 : k == 'fox' ? 70 + random() * 100 : k == 'rabbit' ? 45 + random() * 70 : 60 + random() * 60);
    return wilSay(i, {n: (g ? g.n : 0) + 1, t: r2(T), x: X, d: round(wrapA(d) * 100), m: k == 'deer' || k == 'fox' ? 2 : 0, dl: 0, tf: 0, D: 0, w: -1});
  }
}
/* noises the host's events make: from fxHook, for the next look round (wilHost). How far each one makes a deer run, metres */
const WIL_LOUD = {roar: 110, scream: 48, land: 40, leap: 40, shout: 30, clang: 26, snap: 20, crunch: 18, knock: 17, thud: 15, fall: 15, splash: 12, bump: 7};
function wilHear(e) {
  if (!G.host || !WIL.s) return; const r = e.type == 'shot' ? 120 : e.type == 'fgun' ? 80 : e.type == 'smash' ? 45 : e.type == 'snd' ? (WIL_LOUD[e.n] || 0) * (e.n == 'thud' ? .6 + .4 * min(1, e.v ?? 1) : 1) : 0;
  if (r) { const p = e.p || e.a || e.o; if (p && p.length > 2) WIL.q.push({p: [...p], r}) }
}
