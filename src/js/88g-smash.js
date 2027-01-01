/* ===== Things the creature breaks (owner messages 196, 197) =====
   Furniture, fences, benches, outhouses, a hunting stand, a lamppost: what it swings at, falls on, runs through or leans on
   comes apart into its own boards and legs, the long ones snapped across. The host says what broke ('brk': which thing, which
   way, how hard), and a full state carries the list; how the pieces fall is reckoned by everyone on their own, only near the
   eye. A broken thing is taken out of the lists (PGRID, PCH), so from then on it stops nobody, hides nobody and is not drawn. */
/* k: [how much it takes (a swipe is 1, both fists 3, running through 3, leaning 1), what of (w wood, m metal, s stone, h straw), how much it slows a body that goes through it] */
const BREAKS = {
  chair: [.4, 'w', .05], rocker: [.7, 'w', .08], bucket: [.3, 'w', 0], crate: [.8, 'w', .06], table: [1.4, 'w', .2], shelf: [1.2, 'w', .15], cupboard: [1.8, 'w', .25], daybed: [1.8, 'w', .22], bed: [2, 'm', .25], stove: [4, 'm', .4],
  bench: [1.4, 'w', .15], picnic: [2, 'w', .25], fence: [.9, 'w', .08], fenceB: [.6, 'w', .06], sign: [.8, 'w', .05], scare: [.4, 'h', .03], cross: [.5, 'w', .03], grave: [1.6, 's', .12], hay: [1, 'h', .15], woodpile: [2, 'w', .3],
  outhouse: [2.4, 'w', .3], stand: [2.8, 'w', .3], wagon: [4, 'w', .5], lamppost: [2.8, 'm', .3], lampdead: [2.8, 'm', .3], well: [4, 's', .5]
};
const CUTS = {lamppost: 3, lampdead: 3, cross: 2, sign: 3, scare: 4, fence: 5, fenceB: 4, chair: 6, rocker: 6, stove: 3, bucket: 6, crate: 7};   /* how often it snaps, where 14 is too much */
const SHELL = ['cupboard', 'stove', 'crate'];   /* hollow: a torn piece is a wall with an inside, not a block */
let HEAPS = [], heapsOf = null;
/* what broke this night: id -> [direction, how hard]; the props are made anew every night, so a new list is a new night */
function smashList() { if (heapsOf !== PROPS) { for (const H of HEAPS) heapFree(H); HEAPS = []; heapsOf = PROPS; PROPS.broke = new Map() } return PROPS.broke }
const smashPack = () => [...smashList()].map(([i, [a, b, v]]) => [i, r2(a), r2(b), r2(v)]);
function smashUnpack(L) { for (const [i, a, b, v] of L || []) smashDo(PROPS[i], a, b, v, 1) }
/* it is gone from the world, and lies there in pieces */
function smashDo(P, dx, dz, v, old) {
  const B = smashList(); if (!P || B.has(P.id)) return false;
  B.set(P.id, [dx, dz, v]); const out = a => { const i = a ? a.indexOf(P) : -1; if (i >= 0) a.splice(i, 1) };
  for (const a of PGRID.values()) out(a); out(PCH.get(floor(P.x / CH) * 4096 + floor(P.z / CH))); out(PLIGHTS);
  /* (taken whole, 88k: nothing is left behind, only its shadow has to go) */ if (v < 0) (PROPS.bare || (PROPS.bare = [])).push(P); else HEAPS.push({P, dx, dz, v, old, t: 0, b: null, m: null}); return true;
}
/* the host: a blow of so much on it, from the way (dx, dz) */
function smashHurt(P, pow, dx, dz, v, m) {
  const K = BREAKS[P.k]; if (!K || smashList().has(P.id)) return false;
  P.dm = (P.dm || 0) + pow; const at = [P.x, P.y + min(1, PT[P.k].r * .5), P.z];
  if (P.dm < K[0]) { emit('snd', {n: K[1] == 'm' ? 'clang' : K[1] == 'w' ? 'crackb' : 'thud', p: at, v: .5}); return false }
  const l = hypot(dx, dz) || 1; dx /= l; dz /= l; if (!smashDo(P, dx, dz, v)) return false;
  emit('brk', {i: P.id, d: [r2(dx), r2(dz)], v: r2(v)});
  emit('snd', {n: K[1] == 'm' ? 'clang' : K[1] == 's' ? 'crunch' : K[1] == 'h' ? 'rustle' : 'crackb', p: at, v: 1}); if (K[1] != 'h' && PT[P.k].r > .7) emit('snd', {n: 'crunch', p: at, v: .8});
  smashSpill(P, dx, dz, m); return true;
}
/* what lay on it is thrown off, who sat or stood on it goes down with it */
function smashSpill(P, dx, dz, m) {
  const R = PT[P.k].r + .15, over = p => { const [u, w] = pL(P, p[0], p[2]); return p[1] > P.y + .15 && p[1] < P.y + 5 && PT[P.k].col.some(c => Array.isArray(c) ? abs(u - c[0]) < c[2] + .12 && abs(w - c[1]) < c[3] + .12 : hypot(u - c.c[0], w - c.c[1]) < c.r + .12) };
  for (const it of G.items) if (!it.fly && !it.stuck && it.p && hypot(it.p[0] - P.x, it.p[2] - P.z) < R && over(it.p)) { it.v = [dx * (1 + random() * 2) + random() - .5, 1.4 + random() * 1.6, dz * (1 + random() * 2) + random() - .5]; it.w = 6; it.thr = 0; launchItem(it, m ? m.id : 0) }
  for (const e of G.ents) if (!e.mon && e.state == 'ok' && hypot(e.pos[0] - P.x, e.pos[2] - P.z) < R + .3 && over([e.pos[0], e.pos[1] + .2, e.pos[2]])) { e.vel[0] += dx * 2; e.vel[2] += dz * 2; fall(e, 'trip') }
}
/* how far a point is from what it is made of, in its own frame (0: inside its boxes); tops: up to so high over it still counts */
function smashGap(P, x, y, z, up = .4) {
  const [u, w] = pL(P, x, z), Y = propY(P, u, w); let d = 9;
  for (const c of PT[P.k].col) { const top = Array.isArray(c) ? c[4] : c.top; if (y > Y + top + up || y < Y - 2.5) continue; d = min(d, Array.isArray(c) ? hypot(max(0, abs(u - c[0]) - c[2]), max(0, abs(w - c[1]) - c[3])) : max(0, hypot(u - c.c[0], w - c.c[1]) - c.r)) }
  return d;
}
/* the point of what it is made of that is nearest to p, in the world (at breast height): what a wall can stand in front of */
function smashNear(P, p) {
  const [u, w] = pL(P, p[0], p[2]); let d = 1e9, b = [0, 0];
  for (const c of PT[P.k].col) { let a; if (Array.isArray(c)) a = [clamp(u, c[0] - c[2], c[0] + c[2]), clamp(w, c[1] - c[3], c[1] + c[3])]; else { const x = u - c.c[0], z = w - c.c[1], l = hypot(x, z) || 1, r = min(l, c.r); a = [c.c[0] + x / l * r, c.c[1] + z / l * r] } const q = hypot(a[0] - u, a[1] - w); if (q < d) { d = q; b = a } }
  const [x, z] = pW(P, b[0], b[1]); return [x, p[1] + 1.2, z];
}
/* everything within r of a point, struck once; never through a wall */
function smashAt(m, C, r, pow, dx, dz, v) {
  if (!G.host) return 0; let n = (fitHurt(m, C[0], C[2], r * .8, pow, dx, dz, v) ? 1 : 0) + carBlow(m, C, r, pow, dx, dz, v); const seen = new Set(), eye = add(m.pos, [0, 1.6, 0]);
  for (const P of [...propsAt(C[0], C[2]), ...propsAt(m.pos[0], m.pos[2])]) { if (seen.has(P) || !BREAKS[P.k]) continue; seen.add(P); if (smashGap(P, C[0], C[1], C[2], 1.2) > r || wallCut(eye, [P.x, P.y + 1, P.z])) continue; if (smashHurt(P, pow, dx, dz, v, m)) n++ }
  return n;
}
/* the host, once a step: the creature's body against what stands in its way, and boulders through the air */
function smashHost(dt) {
  if (!G.host || !PROPS.length) return; smashList(); carHost(dt);   /* 88i */
  for (const m of G.ents) {
    if (!m.mon || !monShown(m)/* (as a person it breaks nothing by walking: 53e) */ || !alive(m) || m.state == 'tree' || isShrike(m) && wingOf(m).air) continue; const v = hypot(m.vel[0], m.vel[2]), I = m.wv ? hypot(m.wv[0], m.wv[1]) : v; if (v < .15 && I < .5) { m.dfT = 0; continue }
    const rv = m.smP ? hypot(m.pos[0] - m.smP[0], m.pos[2] - m.smP[1]) / dt : v;   /* (how fast it really gets on) */ m.smP = [m.pos[0], m.pos[2]];
    doorForce(m, dt); const hx = v > .6 ? m.vel[0] / v : sin(m.yaw), hz = v > .6 ? m.vel[2] / v : cos(m.yaw), x = m.pos[0] + hx * (.25 + v * .1), z = m.pos[2] + hz * (.25 + v * .1);
    if (!(G.t < m.ftT) && fitHurt(m, x, z, .92, v > 6 ? 3 : v > 3.4 ? 1.5 : .5, hx, hz, 1.5 + v * .6)) { m.vel[0] *= .85; m.vel[2] *= .85 } if (!(G.t < m.ftT)) m.ftT = G.t + .25;   /* a table that is part of the building (88h) */
    const L = propsAt(m.pos[0], m.pos[2]); if (!L.length) continue;
    for (const P of [...L]) { const K = BREAKS[P.k]; if (!K) continue; const top = m.ground ? 1.2 : .3, g = smashGap(P, x, m.pos[1], z, top); /* only what the body really meets (owner message 222: furniture broke while it was still outside): at a run, what it is up against in the next twentieth of a second, and never through a wall */
      if (g > .92 || v > 3.4 && smashGap(P, m.pos[0] + hx * v * .05, m.pos[1], m.pos[2] + hz * v * .05, top) > .78 || wallCut([m.pos[0], m.pos[1] + 1.2, m.pos[2]], smashNear(P, m.pos))) { if (P.lean) P.lean = max(0, P.lean - dt * .5); continue }
      /* at a run it goes through; at a walk what is light gives way, and against the rest it leans until it does */
      let pow = v > 6 ? 3 : v > 3.4 ? 1.5 : v > .8 && g < .5 ? .5 : 0; if (!pow || pow < K[0] - (P.dm || 0)) { /* leaning is pushing and getting nowhere, not walking past */ if (v <= 3.4 && !(I > 1 && rv < I * .5 && smashGap(P, m.pos[0], m.pos[1], m.pos[2], top) < .87)) { P.lean = max(0, (P.lean || 0) - dt * .5); continue } P.lean = (P.lean || 0) + dt * (G.t - (m.smT ?? -9) < .3 ? 0 : 1); if (v > 3.4 ? P.lean > .06 : P.lean > .5) { P.lean = 0; pow = max(pow, 1) } else continue }
      m.smT = G.t; if (smashHurt(P, pow, hx, hz, 1.5 + v * .6, m)) { P.lean = 0; const k = 1 - K[2]; m.vel[0] *= k; m.vel[2] *= k; if (m.wv) { m.wv[0] *= k; m.wv[1] *= k } } }
  }
  for (const it of G.items) if (it.fly && it.v && it.thr && (it.k == 'boulder' || it.thr == 2)) for (const P of [...propsAt(it.p[0], it.p[2])]) { if (it.lastP === P.id || !BREAKS[P.k] || smashGap(P, it.p[0] + it.v[0] * dt, it.p[1], it.p[2] + it.v[2] * dt, .3) > (bigCarry(it.k) ? .5 : .15)) continue; it.lastP = P.id; const big = bigCarry(it.k), s = hypot(...it.v); if (s < 5) continue; smashHurt(P, big ? 4 : 1, it.v[0], it.v[2], big ? s * .35 : s * .15, src_(it)); const k = big ? .8 : .4; it.v[0] *= k; it.v[2] *= k }
}
{ const f = fxHook; fxHook = e => { if (e.type == 'brk' && !G.host) smashDo(PROPS[e.i], e.d[0], e.d[1], e.v); return f(e) } }

/* the computer's creature: somebody up on a thing too high to reach (a hunting stand, an outhouse's roof): it brings the thing down.
   It stalks first, as it does with everybody; then it charges the legs. */
function perchHunt(m, A, I, h, face, set) {
  if (!m.ground || m.tool || !/strike|prowl/.test(A.mode)) return false;
  const P = propsAt(h.pos[0], h.pos[2]).find(P => BREAKS[P.k] && h.pos[1] - P.y > 1.9 && smashGap(P, h.pos[0], h.pos[1], h.pos[2], .6) < .3); if (!P) { A.pch = null; return false }
  if (!A.pch || A.pch.i != P.id) A.pch = {i: P.id, t: G.t + 8 + r01() * 14}; if (A.mode != 'strike' && G.t < A.pch.t) return false;
  if (A.mode != 'strike') set('strike', {pl: G.t}); const T = [P.x, P.y, P.z], d = dist2(T, m.pos); I.jumpHeld = 0; go(m, I, T, true, .2); if (d < 2.6 && !m.anim && !(m.cd > 0)) I.atk = 1; face(T, 1.4); return true;
}

/* ---------- a thing taken apart: once for each kind ---------- */
const PIECES = new Map();
/* triangles with the box they fill */
function partBox(T) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of T) for (const v of t) for (let a = 0; a < 3; a++) { if (v[a] < lo[a]) lo[a] = v[a]; if (v[a] > hi[a]) hi[a] = v[a] } return {T, lo, hi, d: hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])} }
/* the parts of a mesh that hang together (ix: with where each stands in the mesh's own list) */
function meshParts(M, ix) {
  const V = M.v, N = M.n, up = Int32Array.from({length: N}, (_, i) => i), find = i => { while (up[i] != i) i = up[i] = up[up[i]]; return i }, at = new Map();
  for (let i = 0; i < N; i++) { const k = (round(V[i * 12] * 400) + 32768) * 65536 * 32 + (round(V[i * 12 + 1] * 400) + 8192) * 65536 + round(V[i * 12 + 2] * 400) + 32768, j = at.get(k); if (j == null) at.set(k, i); else up[find(i)] = find(j) }
  for (let i = 0; i < M.i.length; i += 3) { const a = find(M.i[i]); up[find(M.i[i + 1])] = a; up[find(M.i[i + 2])] = find(a) }
  const by = new Map(), vs = []; for (let i = 0; i < N; i++) vs.push(V.slice(i * 12, i * 12 + 12));
  for (let i = 0; i < M.i.length; i += 3) { const k = find(M.i[i]); let a = by.get(k); if (!a) by.set(k, a = {T: [], ix: []}); a.T.push([vs[M.i[i]], vs[M.i[i + 1]], vs[M.i[i + 2]]]); if (ix) a.ix.push(M.i[i], M.i[i + 1], M.i[i + 2]) }
  return [...by.values()].map(a => { const p = partBox(a.T); if (ix) p.ix = a.ix; return p });
}
const partIn = v => { const q = [...v]; for (let k = 0; k < 3; k++) q[k] -= v[3 + k] * .013; return q };
/* one part torn across at c0 along an axis: [the far side, the near side], or the part itself where it does not reach */
function tear(p, a, c0, R, o = {}) {
  const b = (a + 1) % 3, c = (a + 2) % 3, j1 = 20 + R() * 40, j2 = 20 + R() * 40, amp = min(.07, (p.hi[a] - p.lo[a]) * .1), s = v => v[a] - c0 - amp * (sin(v[b] * j1) + sin(v[c] * j2 + 1)), out = [[], []], seg = [];
  for (const t of p.T) { const d = t.map(s); if (d.every(x => x >= 0)) { out[0].push(t); continue } if (d.every(x => x < 0)) { out[1].push(t); continue }
    const A = [], B = [], X = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; (d[i] >= 0 ? A : B).push(t[i]); if (d[i] >= 0 != d[j] >= 0) { const q = d[i] / (d[i] - d[j]), m = t[i].map((x, k) => lerp(x, t[j][k], q)); m[10] = t[i][10]; A.push(m); B.push(m); X.push(m) } }
    for (const [L, q] of [[A, out[0]], [B, out[1]]]) for (let i = 1; i < L.length - 1; i++) { const T = [L[0], L[i], L[i + 1]]; T.edge = t.edge; q.push(T) } if (X.length == 2 && !t.edge) seg.push(X) }
  if (!out[0].length || !out[1].length) return [p];
  /* hollow: the thickness of the torn edge (the inside comes last) */
  if (o.shell) { for (const sd of [0, 1]) for (const [x, y] of seg) { const n = [0, 0, 0]; n[a] = sd ? 1 : -1; const V4 = [x, y, partIn(y), partIn(x)].map(v => [v[0], v[1], v[2], ...n, v[b] * 2, v[c] * 2, 1, 0, o.cap, 0]); for (const T of [[V4[0], V4[1], V4[2]], [V4[0], V4[2], V4[3]]]) { const g = cross(sub(T[1], T[0]), sub(T[2], T[0])); const Q = g[a] * n[a] > 0 ? T : [T[0], T[2], T[1]]; Q.edge = 1; out[sd].push(Q) } } return [partBox(out[0]), partBox(out[1])] }
  /* the torn ends: pale wood, or what it is made of */
  const m = [0, 0, 0]; for (const x of seg) for (const v of x) for (let k = 0; k < 3; k++) m[k] += v[k] / seg.length / 2;
  for (const sd of [0, 1]) for (const [x, y] of seg) { const n = [0, 0, 0]; n[a] = sd ? 1 : -1; const e = [...m]; e[a] += (sd ? 1 : -1) * amp * .8; const T = [x, y, e].map(v => [v[0], v[1], v[2], ...n, v[b] * 2, v[c] * 2, 1, 0, o.cap ?? x[10], 0]), g = cross(sub(T[1], T[0]), sub(T[2], T[0])); out[sd].push(g[a] * n[a] > 0 ? T : [T[0], T[2], T[1]]) }
  return [partBox(out[0]), partBox(out[1])];
}
const smashParts = (M, seed, cuts = 14, o = {}) => snapParts(meshParts(M), rng(seed), cuts, o);
/* no more than so many of them, the long ones snapped across; each about its own middle */
function snapParts(P, R, cuts, o) {
  if (!P.length) return []; const top = o.top || 24, join = (a, b) => partBox(a.T.concat(b.T)), gap = (a, b) => hypot(...[0, 1, 2].map(k => max(0, a.lo[k] - b.hi[k], b.lo[k] - a.hi[k])));
  /* nails, knobs and slivers go with what they sit on */
  const fold = ok => { for (;;) { let s = -1; P.forEach((p, i) => { if (s < 0 || p.d < P[s].d) s = i }); if (P.length < 2 || !ok(P[s])) return; const [p] = P.splice(s, 1); let b = 0, bd = 1e9; P.forEach((q, i) => { const d = gap(p, q) * 2 + hypot(...[0, 1, 2].map(k => max(p.hi[k], q.hi[k]) - min(p.lo[k], q.lo[k]))) - q.d * .8; if (d < bd) { bd = d; b = i } }); P[b] = join(P[b], p) } };
  fold(p => p.d < .16 || P.length > top);
  const long = p => [0, 1, 2].reduce((b, a) => p.hi[a] - p.lo[a] > p.hi[b] - p.lo[b] ? a : b, 0);
  for (let g = 0; g < cuts; g++) { P.sort((a, b) => b.d - a.d); const i = P.findIndex(p => p.d > (P.length < 5 ? .35 : P.length < 12 ? .8 : 1.7) && !p.no); if (i < 0) break; const p = P[i], a = long(p), f = .3 + R() * .4, q = tear(p, a, lerp(p.lo[a], p.hi[a], f), R, o); if (q.length < 2) p.no = 1; else P.splice(i, 1, ...q) }
  fold(p => p.d < .1 || P.length > max(22, top));
  if (o.shell) for (const p of P) p.T = p.T.concat(p.T.filter(t => !t.edge).map(t => [t[0], t[2], t[1]].map(v => { const q = partIn(v); q[3] = -v[3]; q[4] = -v[4]; q[5] = -v[5]; q[8] = .55; if (o.cap != 20) q[10] = o.cap; return q })));
  return P.map(p => { const c = [0, 1, 2].map(a => (p.lo[a] + p.hi[a]) / 2), m = new Mesh(); for (const t of p.T) { const i = t.map(v => m.vt([v[0] - c[0], v[1] - c[1], v[2] - c[2]], [v[3], v[4], v[5]], v[6], v[7], v[8], v[9], v[10], v[11])); m.i.push(...i) } return {m, c, h: [0, 1, 2].map(a => max(.012, (p.hi[a] - p.lo[a]) / 2))} });
}
function piecesOf(k) { let p = PIECES.get(k); if (!p) { p = smashParts(GEARC.get(k) || PT[k].mesh(), k.length * 977 + k.charCodeAt(0), CUTS[k], {shell: SHELL.includes(k), cap: k == 'crate' ? 31 : {w: 29, m: 20}[BREAKS[k][1]]}); for (const x of p) x.g = x.m.build(); PIECES.set(k, p) } return p }

/* ---------- the pieces fall ---------- */
const qTurn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a] };
const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
function heapStart(H) {
  const {P, dx, dz} = H, R = rng(P.id * 7919 + 13), v = min(H.v, 7);
  H.b = (H.pc || piecesOf(P.k)).map(k => {
    const t = H.Q && qTurn(H.Q, k.c), [x, z] = t ? [P.x + t[0], P.z + t[2]] : pW(P, k.c[0], k.c[2]), vol = 8 * (k.h[0] + .02) * (k.h[1] + .02) * (k.h[2] + .02), l = 1 / (1 + vol * 14), o = [x - (H.o || [P.x])[0], z - (H.o ? H.o[2] : P.z)], s = (.45 + R() * .75) * v * (.45 + .55 * l), hi = clamp(k.c[1] / 1.4, .25, 1);
    const w = [R() - .5, R() - .5, R() - .5].map(a => a * (3 + v * 1.3) * (.4 + .6 * l)); w[0] += dz * v * .5 * hi; w[2] -= dx * v * .5 * hi;
    if (H.car == 4) /* a silo's roof goes in and down, not out over the wall (88p) */ return {k, p: [x, propY(P, k.c[0], k.c[2]) + k.c[1], z], q: [...P.q], v: [(P.x - x) * (.25 + R() * .3) + (R() - .5) * .5, -.4 - R() * 1.6, (P.z - z) * (.25 + R() * .3) + (R() - .5) * .5], w: w.map(a => a * .6), r: 0, t: 0};
    return {k, p: [x, (t ? P.y + t[1] : propY(P, k.c[0], k.c[2]) + k.c[1]), z], q: [...P.q], v: [dx * s + o[0] * (.6 + R()) + (R() - .5) * 1.2, (.5 + R() * 1.6) * (.5 + .5 * l) + .12 * v, dz * s + o[1] * (.6 + R()) + (R() - .5) * 1.2], w, r: 0, t: 0};
  });
}
/* one small step of a piece: a box that meets the ground with its corners */
function pieceStep(b, dt) {
  const h = b.k.h, p = b.p, v = b.v, w = b.w; b.t += dt; v[1] -= 9.8 * dt;
  if (b.t - (b.gt ?? -1) > .05 || hypot(v[0], v[2]) > 2) { b.gt = b.t; const g = surf(p[0], p[2], p[1] + .3), y = terrainH(p[0], p[2]); b.g = g; if (g - y > .06) { b.gx = b.gz = 0 } else { b.gx = (terrainH(p[0] + .3, p[2]) - y) / .3; b.gz = (terrainH(p[0], p[2] + .3) - y) / .3 } b.go = [p[0], p[2]] }
  const nl = 1 / hypot(b.gx, 1, b.gz), n = [-b.gx * nl, nl, -b.gz * nl], I = [1 / ((h[1] * h[1] + h[2] * h[2]) / 3 + .004), 1 / ((h[0] * h[0] + h[2] * h[2]) / 3 + .004), 1 / ((h[0] * h[0] + h[1] * h[1]) / 3 + .004)], qi = [-b.q[0], -b.q[1], -b.q[2], b.q[3]];
  const inv = a => { const l = qTurn(qi, a); return qTurn(b.q, [l[0] * I[0], l[1] * I[1], l[2] * I[2]]) }; let deep = 0, con = 0;
  for (let i = 0; i < 8; i++) {
    const r = qTurn(b.q, [i & 1 ? h[0] : -h[0], i & 2 ? h[1] : -h[1], i & 4 ? h[2] : -h[2]]), pen = b.g + b.gx * (p[0] + r[0] - b.go[0]) + b.gz * (p[2] + r[2] - b.go[1]) + .004 - p[1] - r[1]; if (pen <= 0) continue;
    con++; deep = max(deep, pen); const c = cross(w, r), u = [v[0] + c[0], v[1] + c[1], v[2] + c[2]], vn = dot(u, n); if (vn >= 0) continue;
    const push_ = (d, vd, lim) => { const rn = cross(r, d), K = 1 + dot(cross(inv(rn), r), d); let j = -vd / K; if (lim != null) j = clamp(j, -lim, lim); const dw = inv(cross(r, mul(d, j))); for (let a = 0; a < 3; a++) { v[a] += d[a] * j; w[a] += dw[a] } return j };
    if (vn < -1.6 && !(b.kn > 1) && b.k.h[0] + b.k.h[1] + b.k.h[2] > .3 && !b.quiet) { b.kn = (b.kn || 0) + 1; sfx('thud', p, min(.45, -vn / 14)) }
    const j = push_(n, vn * (vn < -1 ? 1.22 : 1), null), t = madd(u, n, -vn), tl = len(t); if (tl > .01) push_(mul(t, 1 / tl), tl, .6 * abs(j) + .02);
  }
  if (deep) p[1] += min(deep, .12) * .6;
  const s = hypot(v[0], v[2]); if (s > .6 && !b.quiet) { const c = collide([p[0] + v[0] * dt, p[1], p[2] + v[2] * dt], max(.05, min(h[0], h[1], h[2]) + .03)), ex = c[0] - p[0] - v[0] * dt, ez = c[2] - p[2] - v[2] * dt, e = hypot(ex, ez); if (e > .002) { const nx = ex / e, nz = ez / e, k = v[0] * nx + v[2] * nz; if (k < 0) { v[0] -= nx * k * 1.25; v[2] -= nz * k * 1.25 } p[0] += ex; p[2] += ez } }
  const wl = hypot(...w); if (wl > 16) for (let a = 0; a < 3; a++) w[a] *= 16 / wl;
  if (con) { const f = exp(-(2.2 + max(0, b.t - 1.2) * 4) * dt); for (let a = 0; a < 3; a++) { w[a] *= f; v[a] *= a == 1 ? 1 : f } }
  for (let a = 0; a < 3; a++) p[a] += v[a] * dt; b.q = qSpin(b.q, w, dt);
  if (con && hypot(...v) < .22 && wl < .7) { b.r += dt; if (b.r > .3) b.done = 1 } else b.r = 0; if (b.t > 7) b.done = 1;
}
/* when all of it lies still it becomes one thing to draw */
function heapRest(H) {
  const m = new Mesh(), P = H.P; for (const b of H.b) { const V = b.k.m.v, o = m.n; for (let i = 0; i < b.k.m.n; i++) { const j = i * 12, a = qTurn(b.q, [V[j], V[j + 1], V[j + 2]]), n = qTurn(b.q, [V[j + 3], V[j + 4], V[j + 5]]); m.vt([a[0] + b.p[0] - P.x, a[1] + b.p[1] - P.y, a[2] + b.p[2] - P.z], n, V[j + 6], V[j + 7], V[j + 8], V[j + 9], V[j + 10], V[j + 11]) } for (const i of b.k.m.i) m.i.push(i + o) }
  H.m = m.build(); if (H.pc) for (const x of H.pc) meshFree(x.g); H.pc = null; H.b = null; bakeDirty(P.x, P.z);
}
const meshFree = g => { if (!g || !g.va || typeof gl == 'undefined' || !gl) return; gl.bindVertexArray(g.va); const v = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING), i = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING); gl.bindVertexArray(null); gl.deleteVertexArray(g.va); gl.deleteBuffer(v); gl.deleteBuffer(i) };
const heapFree = H => { meshFree(H.m); H.m = null; if (H.pc) for (const x of H.pc) meshFree(x.g); if (H.W && H.W.g) { meshFree(H.W.g.m); H.W.g = null } };
/* once a drawn frame (85) */
function smashFrame(cam, dt) {
  smashList(); let late = 0;
  /* the kinds that stand about are taken apart ahead of time, one a frame, while nobody is near one */
  if (G.warm) { for (const k of new Set(REGL.map(r => r.t))) if (WALL_TOUGH[k]) wallModel(k); for (const D of downsOf()) if (D.st > 2) ruinWant(D.k, D.v, 1e4); for (const k in VEH) vehParts(k); return }   /* (behind the loading screen) */
  if (PROPS.bare) { for (const P of PROPS.bare) bakeDirty(P.x, P.z); PROPS.bare = null }
  if (!(dt > 0)) return; if (!PROPS.kinds) PROPS.kinds = [...new Set(PROPS.map(p => p.k))].filter(k => BREAKS[k] && !PIECES.has(k)); else if (PROPS.kinds.length && random() < .2) piecesOf(PROPS.kinds.pop());
  for (const H of HEAPS) {
    if (H.m || H.nil) continue; const P = H.P, d = hypot(P.x - cam[0], P.z - cam[2]);
    if (!H.b && H.W) { if (d > (H.old ? 170 : 400) || H.old && late) continue; H.pc = H.mk ? H.mk(H) : wallPieces(H); if (!H.pc) { if (H.mk) H.nil = 1; continue } }
    if (!H.b) { if (!H.old && d < 140) { heapStart(H); H.mk ? carPuff(H) : H.W ? wallPuff(H.o, [H.dx, H.dz], 1.6) : heapDust(H); bakeDirty(P.x, P.z) } else { H.old = 1; if (!H.W && (d > 150 || late)) continue; late = 1; heapStart(H); for (const b of H.b) { b.quiet = 1; for (let i = 0; i < 300 && !b.done; i++) pieceStep(b, 1 / 60) } heapRest(H); continue } }
    H.t = min(H.t + dt, .06); while (H.t >= 1 / 90) { H.t -= 1 / 90; for (const b of H.b) if (!b.done) pieceStep(b, 1 / 90) }
    if (H.b.every(b => b.done)) heapRest(H);
  }
}
/* dust and slivers where it burst */
function heapDust(H) {
  const {P, dx, dz} = H, K = BREAKS[P.k], T = PT[P.k], h = min(1.6, T.r), hay = K[1] == 'h', n = hay ? 34 : round(8 + T.r * 8);
  for (let i = 0; i < n; i++) { const a = random() * TAU, r = random() * T.r * .7; part({p: [P.x + sin(a) * r, P.y + .2 + random() * h, P.z + cos(a) * r], v: [dx * 1.5 + (random() - .5) * 2, random() * 1.4, dz * 1.5 + (random() - .5) * 2], g: hay ? .9 : .25, life: 1 + random() * 1.4, s: .16 + random() * .3, gr: .8, t: 3, c: hay ? [.06, .05, .025, .4] : DUST}) }
  if (K[1] == 'w' && MS.sp_s0) for (let i = 0; i < 7; i++) { const a = random() * TAU, s = .05 + random() * .12; bit('sp_s' + (i & 1), [P.x + sin(a) * T.r * .4, P.y + .3 + random() * h, P.z + cos(a) * T.r * .4], qY(random() * TAU), [s * 1.6, .35, .12 + random() * .14], [dx * H.v * .5 + (random() - .5) * 4, 1.5 + random() * 2.5, dz * H.v * .5 + (random() - .5) * 4], [random() * 16 - 8, random() * 8 - 4, random() * 16 - 8], 26) }
}
/* into the frame's batches (34-world-render) and the still shadows (32-bake) */
function heapBatch(list, keep, o) {
  const by = new Map();
  for (const H of HEAPS) { if (!keep(H.P)) continue; if (!H.m && !H.b) { if (!H.W) list(propMesh(H.P.mk || H.P.k), () => push(H.P.x, H.P.y, H.P.z, 1, H.P.q, 1, 1, 1, .4), o); continue }   /* (in the frame it breaks it still stands) */
    if (H.m) list(H.m, () => push(H.P.x, H.P.y, H.P.z, 1, [0, 0, 0, 1], 1, 1, 1, .4), o); else if (H.b) for (const b of H.b) { let a = by.get(b.k); if (!a) by.set(b.k, a = []); a.push(b) } }
  for (const [k, a] of by) list(k.g, () => { for (const b of a) push(b.p[0], b.p[1], b.p[2], 1, b.q, 1, 1, 1, .4) }, o);
}
