/* ===== What a house looks like as it comes down, and the heap it leaves (88u-down has the rules) =====
   The building's own boards, as they stand just then, in some sixty pieces: panels of roof and wall as long as a man, beams snapped into
   lengths. Each has a place in the heap that is its own (from its number, so it is the same on every page) and gets there by falling: the
   roof straight down, the walls over their feet. Where nobody saw it fall, or once it is far away, the heap is one that all of that kind
   share, so that a night with many of them needs no more memory than a night with one or two. */
const RUING = new Map();
/* the roof hangs and the walls lean where they carry less (88h wallMeshOf: every time the broken building is made anew) */
function sagOf(W) { if (W.sgN === W.holes.length) return W.sg; W.sgN = W.holes.length; const r = W.r; if (!WALL_RUN[r.t]) return W.sg = null; const {s} = downLeft(r); return W.sg = s.map(v => v < .8 ? (1 - v) ** 1.6 : 0) }
function sagAt(W, u, w) { const g = W.sg; if (!g) return 0; const k_ = kindWas(W.r), B = HOUSE[k_], L = WALL_RUN[k_].filter(q => q[4]); let a = 0; L.forEach(([k, c], i) => { if (g[i]) { const d = abs((k == 'u' ? w : u) - c) / (k == 'u' ? B.l : B.w); a += g[i] * max(0, 1 - d * .75) } }); return min(.42, a * .4) }
function downSag(W, m) {
  if (!sagOf(W) || !W.sg.some(v => v)) return; const B = HOUSE[W.r.t], g = W.sg, L = WALL_RUN[W.r.t].filter(q => q[4]); let lu = 0, lw = 0; L.forEach(([k, , , , out], i) => { if (k == 'u') lw += g[i] * out; else lu += g[i] * out }); const v = m.v;
  for (let i = 0; i < m.n; i++) { const o = i * 12, y = v[o + 1]; if (y < .7 || W.r.t == 'house' && v[o + 10] == L.STONE) continue; const q = smooth(.7, B.h + .4, y); v[o + 1] -= sagAt(W, v[o], v[o + 2]) * q; v[o] += lu * .16 * q; v[o + 2] += lw * .16 * q }
}
/* ---------- taken apart ---------- */
/* the parts of a building that are left: [those that stay where they are, those that fall] */
function ruinParts(k, g) {
  const D = wallModel(k), B = HOUSE[k], P = []; D.P.forEach((p, i) => { if (!g || !g.dead[i]) P.push(p) }); if (g) P.push(...g.X);
  const stay = [], go = []; for (const p of P) { const c = [0, 1, 2].map(a => (p.lo[a] + p.hi[a]) / 2), low = p.hi[1] < (B.fl || .06) + .12, stone = k == 'house' && p.T[0][0][10] == L.STONE; (low || stone || k == 'barn' && p.T[0][0][10] == 35 ? stay : go).push(p) } return [stay, go];
}
/* cut into lengths and put together in panels: [{m, c: its middle, h: half its size, n: the way it faces, w: which wall or -1 the roof, key}] */
function* ruinSplit(k, go) {
  const B = HOUSE[k], bins = new Map(), R = rng(k.length * 77 + 3), LEN = k == 'cabin' ? 2.1 : 2.5; let q = go, n = 0;
  /* long logs, purlins and whole sheets are torn across first */
  for (let pass = 0; pass < 4; pass++) { const o = []; for (const p of q) { let a = -1, l = LEN * 1.25; for (const j of [0, 1, 2]) if (p.hi[j] - p.lo[j] > l) { l = p.hi[j] - p.lo[j]; a = j } if (a < 0) { o.push(p); continue } const s = tear(p, a, lerp(p.lo[a], p.hi[a], .5) + (R() - .5) * .5, R, {cap: 29}); o.push(...s); if (++n % 12 == 0) yield } q = o }
  for (const p of q) {
    const c = [0, 1, 2].map(a => (p.lo[a] + p.hi[a]) / 2), porch = k == 'house' && c[2] > B.l + .3; let key, w = -1, N = null;
    if (porch) { key = 'p' + (c[1] > 2.2 ? 1 : 0) + floor((c[0] + B.w) / 1.9); w = c[1] > 2.2 ? -1 : 9; N = [0, c[1] > 2.2 ? 1 : 0, c[1] > 2.2 ? 0 : 1] }
    else if (c[1] > B.h - .08) { const gb = abs(abs(c[2]) - B.l) < .2 && p.hi[2] - p.lo[2] < .5; if (gb) { key = 'g' + (c[2] > 0 ? 1 : 0) + floor((c[0] + B.w) / LEN); w = c[2] > 0 ? 1 : 0; N = [0, 0, Math.sign(c[2])] } else { const s = c[0] < 0 ? -1 : 1, f = abs(c[0]) / (B.w + .4); key = 'r' + (s > 0 ? 1 : 0) + (f > .5 ? 1 : 0) + floor((c[2] + B.l + .5) / 1.75); const sl = (B.top - B.h) / B.w, l = hypot(sl, 1); N = [s * sl / l, 1 / l, 0]; if (p.hi[1] - p.lo[1] < .3 && abs(c[1] - B.h) < .22) key = 'c' + floor((c[0] + B.w) / 2.4) + floor((c[2] + B.l) / 2.4) } }
    else { let b = 1e9, bi = 0; WALL_RUN[k].forEach(([K, C], i) => { const d = abs((K == 'u' ? c[2] : c[0]) - C) + (K == 'u' ? max(0, abs(c[0]) - B.w) : max(0, abs(c[2]) - B.l)) * .2; if (d < b) { b = d; bi = i } }); const [K, C] = WALL_RUN[k][bi]; if (b < .75) { w = bi; const t = K == 'u' ? c[0] + B.w : c[2] + B.l; key = 'w' + bi + '_' + floor(t / 1.7) + (c[1] > 1.35 ? 1 : 0); N = K == 'u' ? [0, 0, Math.sign(C) || 1] : [Math.sign(C) || 1, 0, 0] } else { w = 8; key = 'i' + floor((c[0] + B.w) / 1.6) + floor((c[2] + B.l) / 1.6); N = [0, 1, 0] } }
    let b = bins.get(key); if (!b) bins.set(key, b = {key, w, N, P: []}); b.P.push(p);
  }
  const L = []; for (const b of bins.values()) { const T = partBox(b.P.flatMap(p => p.T)), c = [0, 1, 2].map(a => (T.lo[a] + T.hi[a]) / 2), m = new Mesh(); for (const t of T.T) m.i.push(...t.map(v => m.vt([v[0] - c[0], v[1] - c[1], v[2] - c[2]], [v[3], v[4], v[5]], v[6], v[7], v[8], v[9], v[10], v[11]))); L.push({m, c, h: [0, 1, 2].map(a => (T.hi[a] - T.lo[a]) / 2), N: b.N, w: b.w, key: b.key}); if (++n % 6 == 0) yield } return L;
}
/* where each comes to lie: {p, q}. The heap is highest in the middle; at its edges the panels lean on it */
function ruinPlace(k, v, x) {
  const B = HOUSE[k]; let s = v * 7919 + 13; for (let i = 0; i < x.key.length; i++) s = s * 31 + x.key.charCodeAt(i) | 0; const R = rng(s >>> 0), side = x.w >= 0 && x.w < 4 || x.w == 9, out = side && R() < .62 ? 1 : 0;
  let u = x.c[0] * (.86 + .1 * R()) + (R() - .5) * .9, w = x.c[2] * (.88 + .1 * R()) + (R() - .5) * .9; if (side) { const d = out ? .15 + x.c[1] * .32 : -.5 - x.c[1] * .5; u += x.N[0] * d; w += x.N[2] * d }
  const H = (a, b) => ruinH(k, v, a, b), y = H(u, w), e = .5, g = [(H(u - e, w) - H(u + e, w)) / (2 * e), 1, (H(u, w - e) - H(u, w + e)) / (2 * e)], up = norm([g[0] * 1.1 + (R() - .5) * .95, 1, g[2] * 1.1 + (R() - .5) * .95]), n = x.N[1] < -.1 ? mul(x.N, -1) : x.N, F = R() < .5 && side ? mul(n, -1) : n;
  /* the shortest way over from how it faces to lying flat, and a little turn of its own */
  const ax = cross(F, up), al = len(ax), an = acos(clamp(dot(F, up), -1, 1)), A = al > 1e-4 ? mul(ax, 1 / al) : [1, 0, 0], q1 = [A[0] * sin(an / 2), A[1] * sin(an / 2), A[2] * sin(an / 2), cos(an / 2)], tw = (R() - .5) * (side ? .9 : .6), q2 = [up[0] * sin(tw / 2), up[1] * sin(tw / 2), up[2] * sin(tw / 2), cos(tw / 2)];
  /* thin panels lie on the heap, thick bundles sink into it */
  const f = turnM_(q1), th = [0, 1, 2].reduce((a, j) => a + abs(f[j]) * x.h[j], 0), lay = R(); return {p: [u, max((B.fl || .02) + .05, y * (.35 + .68 * lay)) + min(.12, th * .3), w], q: qMul(q2, q1), up, out, d: (x.w == -1 ? .05 : .2) + .3 * R(), T: x.c[1]};
}
/* the second row of what turns with q: how far each axis of the box stands up */
const turnM_ = q => [2 * (q[0] * q[1] + q[2] * q[3]), 1 - 2 * (q[0] * q[0] + q[2] * q[2]), 2 * (q[1] * q[2] - q[0] * q[3])];
/* it all as one mesh, lying there: a little at a time (every yield is a breath), the last value is the mesh. L: without the pieces, only what stays */
function* ruinBake(k, v, stay, L) {
  const m = new Mesh(); let n = 0; for (const p of stay) { for (const t of p.T) m.i.push(...t.map(a => { for (let q = 0; q < 12; q++) m.v.push(a[q]); return m.n++ })); if (++n % 40 == 0) yield }
  for (const x of L) { const P = x.e || ruinPlace(k, v, x), V = x.m.v, o = m.n; for (let i = 0; i < x.m.n; i++) { const j = i * 12, a = qTurn(P.q, [V[j], V[j + 1], V[j + 2]]), n = qTurn(P.q, [V[j + 3], V[j + 4], V[j + 5]]); m.vt([a[0] + P.p[0], a[1] + P.p[1], a[2] + P.p[2]], n, V[j + 6], V[j + 7], V[j + 8], V[j + 9], V[j + 10], V[j + 11]) } for (const i of x.m.i) m.i.push(i + o); yield }
  const g = m.buildG ? yield* m.buildG() : m.build(); g.nm = 1; return g;
}
/* some of a long job: so many milliseconds of it, or all. The value when it is done */
function ruinWork(g, ms) { const t0 = performance.now(); for (;;) { const s = g.next(); if (s.done) return {v: s.value}; if (performance.now() - t0 > ms) return null } }
/* the heap that all of a kind share: made while it is still far off (until then nothing is drawn there) */
const RUIN_NONE = {n: 0, va: null, t: 0};
function* ruinSharedG(k, v) { const [stay, go] = ruinParts(k); yield; const L = yield* ruinSplit(k, go); return yield* ruinBake(k, v, stay, L) }
function ruinShared(k, v) { const g = RUING.get(k + v); return g && g.m || RUIN_NONE }
function ruinWant(k, v, ms) { const key = k + v; let g = RUING.get(key); if (!g) RUING.set(key, g = {G: ruinSharedG(k, v), m: null}); if (g.m) return 0; const s = ruinWork(g.G, ms); if (s) { g.m = s.v; g.G = null } return s ? 1 : -1 }
function ruinMesh(D) { return D.g || D.rest || (D.st < 3 && D.W.g && D.W.g.m ? D.W.g.m : D.st < 2 ? MS[D.k] : ruinShared(D.k, D.v)) }

/* ---------- a drawn frame, or a step where nothing is drawn (every page) ---------- */
function downsFx(dt) {
  if (HDOWN.of !== PROPS || !(dt > 0)) return; const cam = CAMV.pos || [0, 0, 0]; let own = 0, busy = 0;
  for (let i = HDOWN.L.length - 1; i >= 0; i--) {
    const D = HDOWN.L[i], {r} = D, t = G.t - D.t0, d = hypot(r.x - cam[0], r.z - cam[2]), p = [r.x, r.h + 1.5, r.z];
    if (D.st > 2) {
      if (D.Ls && !D.stay) downGone(D); /* (it was over before it was in pieces) */ if (D.Ls) { if (!D.B_) D.B_ = ruinBake(D.k, D.v, D.stay, D.Ls); const s = ruinWork(D.B_, 3); if (s) { D.g = s.v; downGone(D) } continue }
      /* one or two of their own are kept near the eye, the others share theirs */
      const mine = D.g && d < 95 && ++own < 3; if (!mine && d < 230 && !busy && RUING.get(D.k + D.v)?.m == null) { busy = 1; if (ruinWant(D.k, D.v, 3) > 0) bakeDirty(r.x, r.z) } if (D.g && !mine && ruinShared(D.k, D.v) !== RUIN_NONE) { meshFree(D.g); D.g = null } continue;
    }
    if (d > 260 || G.sim) continue;
    /* taken apart while it still shakes, a little each frame */
    if (!D.Ls && !D.G_) { const [stay, go] = ruinParts(D.k, D.W.g); D.stay = stay; D.G_ = ruinSplit(D.k, go) } if (D.G_) { const s = ruinWork(D.G_, t > HDOWN.warn - .3 ? 1e3 : 3); if (s) { D.Ls = s.v; D.G_ = null; D.bi = 0; for (const x of D.Ls) x.e = ruinPlace(D.k, D.v, x) } }
    else if (D.bi < D.Ls.length) { for (let n = 0; D.bi < D.Ls.length && (n < 5 || t > HDOWN.warn - .1); n++) { const x = D.Ls[D.bi++]; x.g = x.m.build() } if (D.bi == D.Ls.length) D.F_ = ruinBake(D.k, D.v, D.stay, []) } else if (D.F_) { const s = ruinWork(D.F_, t > HDOWN.warn - .1 ? 1e3 : 3); if (s) { D.floor = s.v; D.F_ = null } }
    /* it shakes, and goes over to its weak side: as soon as it is in pieces they lean by themselves (ruinPose) and the floor stays where it is */
    const k = clamp(t / HDOWN.warn), a = .005 * sin(t * 31) * k + .006 * k, n = [sin(D.a), 0, cos(D.a)], q = [n[2] * sin(a / 2), 0, -n[0] * sin(a / 2), cos(a / 2)]; r.wob = D.rest || D.floor ? null : [qMul(qY(r.yaw), q), .012 * sin(t * 43) * k];
    if (t > (D.sn || .1)) { D.sn = t + .16 + random() * .3; sfx(['crackb', 'groanw', 'creakb', 'crunch'][floor(random() * 4)], add(p, [random() * 4 - 2, 1, random() * 4 - 2]), .7 + .6 * k); if (d < 90) downDust(D, 5, .5) }
    if (!D.rest && D.floor) { D.rest = D.floor; D.t1 = t; bakeDirty(r.x, r.z) }
    if (t >= HDOWN.warn + .35 && !D.b1) { D.b1 = 1; sfx('spfall', p, 2); sfx('crackb', p, 1.6); sfx('fall', p, 1.8) } if (t >= HDOWN.drop + .15 && !D.b2) { D.b2 = 1; sfx('spfall', p, 2); sfx('fall', p, 2); sfx('thud', p, 1); if (G.me) { FX.shake = max(FX.shake, 1.2 * exp(-d / 22)); if (G.me.pos && dist2(G.me.pos, p) < 16) rumble(1, 500) } if (d < 110) downDust(D, Q === QUAL.low ? 45 : 90, 1) }
    if (t > HDOWN.drop + .6 && t < HDOWN.T && t > (D.sm || 0)) { D.sm = t + .2; sfx(random() < .5 ? 'crackb' : 'thud', add(p, [random() * 6 - 3, -1, random() * 6 - 3]), .5) }
  }
}
/* everything lies: one mesh from now on */
function downGone(D) { for (const x of D.Ls) meshFree(x.g); if (D.floor) meshFree(D.floor); D.Ls = D.rest = D.floor = D.stay = D.B_ = D.F_ = D.G_ = null; bakeDirty(D.r.x, D.r.z); if (D.W.g) { meshFree(D.W.g.m); D.W.g = null } D.r.wob = null }
/* where a piece is at this moment, in the place's own frame */
function ruinPose(D, x, t) {
  const e = x.e, k_ = min(1, t / HDOWN.warn), up = clamp(x.c[1] / HOUSE[D.k].h, 0, 1.5), sw = up * (.24 * k_ * k_ + .012 * sin(t * 33 + x.c[0]) * k_ * (t < HDOWN.warn ? 1 : 0)), cx = x.c[0] + sin(D.a) * sw, cz = x.c[2] + cos(D.a) * sw, s = t - HDOWN.warn - e.d * (D.k == 'barn' ? 1 : .8), y0 = x.c[1] - sagAt(D.W, x.c[0], x.c[2]) * .8 - .07 * up * k_ * k_, T = sqrt(max(.12, 2 * abs(y0 - e.p[1]) / 7.6)) + (x.w >= 0 ? .35 : .05), f = clamp(s / T), g = f * f, h = f ** 1.4, b = s > T && s < T + .5 ? .07 * abs(sin((s - T) * 11)) * exp(-(s - T) * 6) : 0, o = e.q, a = 2 * acos(clamp(o[3], -1, 1)) * (x.w >= 0 ? f ** 1.8 : f ** 1.5), l = hypot(o[0], o[1], o[2]) || 1, k = sin(a / 2) / l;
  return [[lerp(cx, e.p[0], h), lerp(y0, e.p[1], g) + b, lerp(cz, e.p[2], h)], [o[0] * k, o[1] * k, o[2] * k, cos(a / 2)]];
}
function downBatch(list, keep, o) {
  if (HDOWN.of !== PROPS || !o) return; for (const D of HDOWN.L) if (D.rest && D.Ls && keep({x: D.r.x, z: D.r.z, y0: D.r.h + 2, hl: 9})) { const r = D.r, t = G.t - D.t0, qy = qY(r.yaw); for (const x of D.Ls) { if (!x.g) continue; const [p, q] = ruinPose(D, x, t), [X, Z] = toW(r, p[0], p[2]); list(x.g, () => push(X, r.h + p[1], Z, 1, qMul(qy, q), 1, 1, 1, .4), {...o, nm: 1}) } }
}
{ const f = spanBatch; spanBatch = (list, keep, o, far) => { f(list, keep, o, far); downBatch(list, keep, o) } }
/* clouds of dust, slivers and old hay */
function downDust(D, n, k) {
  const {r} = D, B = HOUSE[D.k], win = SEA.n == WINTER; for (let i = 0; i < n; i++) { const e = random() < .6, u = (random() * 2 - 1) * B.w * 1.1, w = (random() * 2 - 1) * B.l * 1.1, [x, z] = toW(r, e && i & 1 ? Math.sign(u) * B.w : u, e && !(i & 1) ? Math.sign(w) * B.l : w), a = atan2(x - r.x, z - r.z), v = (.6 + random() * 3.2) * k; part({p: [x, r.h + (k < 1 ? 1.5 + random() * 2.5 : .2 + random() * 1.6), z], v: [sin(a) * v, (k < 1 ? -.3 : .5 + random() * 1.3), cos(a) * v], g: .06, life: 2 + random() * 3, s: .7 + random() * 1.1, gr: 1.3, t: 3, c: win ? [.24, .24, .24, .4] : [.036, .033, .028, .46]}) }
  if (MS.sp_s0 && k == 1) for (let i = 0; i < 22; i++) { const u = (random() * 2 - 1) * B.w, w = (random() * 2 - 1) * B.l, [x, z] = toW(r, u, w), a = atan2(x - r.x, z - r.z), s = .06 + random() * .12; bit('sp_s' + (i & 1), [x, r.h + 1 + random() * 2, z], qY(random() * TAU), [s * 1.6, .35, .2 + random() * .4], [sin(a) * random() * 5, 2 + random() * 3, cos(a) * random() * 5], [random() * 12 - 6, random() * 8 - 4, random() * 12 - 6], 40) }
}
