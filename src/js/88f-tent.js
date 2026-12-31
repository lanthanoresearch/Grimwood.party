/* ===== The tent (owner message 195): cloth on two poles, pegged to the ground =====
   Run into it and it caves in, takes your legs away and comes down over you. The creature walks it flat and rips it.
   Crawl in at the front, which is open, and lie low. One that only caved in can be put up again (hold Use).
   The host says how each tent stands: r.tn = {s: this night, k: 0 up, 1 caved in, 2 trampled flat, d: which way, t: since when};
   the others hear it as a 'tent' event, and a full state carries them (70-net). The cloth itself is reckoned by everyone on their
   own, only near the eye, from the bodies that push it: it is for looking at, what counts is k.
   Its own frame: x across, z along, the open front at +z, y from the ground. */
const TENT = {w: 1.12, l: 1.22, h: 1.5, NU: 16, NV: 12, NE: 5, door: .62};
const tentK = r => r.tn && r.tn.s === (G.setup || 1) ? r.tn.k : 0, tentUp = r => r.t == 'camp' && !tentK(r);
const tentRoof = u => TENT.h - abs(u) / TENT.w * (TENT.h - .04);
function tentSet(r, k, d, u, w) { r.tn = {s: G.setup || 1, k, d: d || [0, 1], u: u || 0, w: w || 0, t: G.t}; if (r.ct) tentHit(r.ct, r.tn) }
function tentDown(r, k, e, u, w) {
  if (tentK(r) >= k) return;
  const v = e && e.vel || [0, 0, 1], l = hypot(v[0], v[2]) || 1, a = toLoc(r, r.x + v[0] / l, r.z + v[2] / l), p = [r.x, r.h + .5, r.z];
  tentSet(r, k, a, u, w); emit('tent', {i: r.i, j: r.j, k, d: a, u, w}); emit('snd', {n: 'cloth', p, v: 1}); emit('snd', {n: 'snap', p, v: .8}); if (k > 1) emit('snd', {n: 'rip', p, v: 1});
}
const tentsPack = () => REGL.filter(r => r.t == 'camp' && tentK(r)).map(r => [r.i, r.j, r.tn.k, r2(r.tn.d[0]), r2(r.tn.d[1])]);
function tentsUnpack(L) { for (const [i, j, k, a, b] of L || []) { const r = reg(i, j); if (r) { tentSet(r, k, [a, b]); r.tn.t = -99; r.ct = null } } }

/* --- people and the creature --- */
/* after a step (moveBody, everyone's own prediction too): the walls keep out who walks; in by the front only crawling, and there is no standing up in there */
function tentMove(e) {
  if (e.mon || e.state != 'ok' && e.state != 'crawl') { e.inT = null; return }
  const r = structAt(e.pos[0], e.pos[2]); if (!r || !tentUp(r)) { e.inT = null; return }
  const [u, w] = toLoc(r, e.pos[0], e.pos[2]), y = e.pos[1] - r.h, W = TENT.w, L = TENT.l, m = .24; let U = u, V = w;
  if (y > 1.2 || y < -.6) return;
  const low = e.state == 'crawl' || e.prone, door = abs(u) < TENT.door;
  if (e.inT === r) {
    U = clamp(u, -W + .34, W - .34); if (w < -L + .3) V = -L + .3; if (w > L - .3 && !door) V = L - .3;
    if (w > L + .3) { e.inT = null; return }
  } else if (abs(u) < W + m && abs(w) < L + m) {
    if (door && low && w > L - .5) { if (w < L - .05) e.inT = r; return }
    const px = W + m - abs(u), pz = L + m - abs(w); if (px < pz) U = Math.sign(u || 1) * (W + m); else V = Math.sign(w) * (L + m);
  }
  if (U == u && V == w) return;
  const [x, z] = toW(r, U, V), nx = x - e.pos[0], nz = z - e.pos[2], l = hypot(nx, nz) || 1, vn = -(e.vel[0] * nx + e.vel[2] * nz) / l;
  if (vn > 0 && !(G.host && vn > 2.5)) { e.vel[0] += nx / l * vn; e.vel[2] += nz / l * vn }
  if (!(G.host && vn > 2.5)) { e.pos[0] = x; e.pos[2] = z }
}
/* the host, once a step: who runs, falls, is thrown or walks as a giant into it */
function tentsHost(dt) {
  if (!G.host) return;
  for (const e0 of G.ents) {
    const e = skinNow(e0); if (e.state == 'held' || e.state == 'pinned') continue;
    const r = structAt(e.pos[0], e.pos[2]); if (!r || r.t != 'camp') continue;
    const k = tentK(r); if (k > 1) continue;
    const [u, w] = toLoc(r, e.pos[0], e.pos[2]), y = e.pos[1] - r.h, a = abs(u), b = abs(w), v = hypot(e.vel[0], e.vel[2]); if (y > 1.35) continue;
    if (e.mon) {
      if (!alive(e) || a > TENT.w + .5 || b > TENT.l + .5 || !e.ground && y > .9) continue;
      if (a < TENT.w * .75 && b < TENT.l * .85) tentDown(r, 2, e, u, w); else if (!k) tentDown(r, 1, e, u, w);
      continue;
    }
    if (a > TENT.w + .3 || b > TENT.l + .3) continue;
    if (!k && e.inT !== r) {
      if (e.state == 'ok' && (v > 2.7 && !(e.prone && abs(u) < TENT.door && w > TENT.l - .5) || !e.ground && y > .25)) { tentDown(r, 1, e, u, w); e.tnT = G.t + 1.6; if (!(e.ai && random() < .25) && random() < .95) { e.vel[0] *= .55; e.vel[2] *= .55; fall(e, 'trip') } else { e.stum = 1; e.vel[0] *= .5; e.vel[2] *= .5 } }
      else if (e.state != 'ok' && e.state != 'crawl' && (e.flyT > 0 || v > 3) && a < TENT.w && b < TENT.l) tentDown(r, 1, e, u, w);
    } else if (k == 1 && e.state == 'ok' && v > 3.4 && a < TENT.w && b < TENT.l && !(e.tnT > G.t)) { /* across the heap: the cloth catches a foot now and then */ e.tnT = G.t + 1.5; if (random() < (e.ai ? .15 : .45)) { emit('snd', {n: 'cloth', p: e.pos, v: .8}); fall(e, 'trip') } }
  }
  for (const it of G.items) if (it.fly && it.k == 'boulder') { const r = structAt(it.p[0], it.p[2]); if (r && r.t == 'camp' && tentK(r) < 2) { const [u, w] = toLoc(r, it.p[0], it.p[2]); if (abs(u) < TENT.w && abs(w) < TENT.l && it.p[1] - r.h < tentRoof(u) + .3) tentDown(r, 2, {vel: it.v || [0, 0, 1]}, u, w) } }
}
/* putting a caved-in one up again */
function pitchFor(e) {
  const r = structNear(e.pos[0], e.pos[2], 5); if (!r || r.t != 'camp' || tentK(r) != 1 || e.mon || e.state != 'ok') return null;
  const [u, w] = toLoc(r, e.pos[0], e.pos[2]); if (abs(u) > TENT.w + 1 || abs(w) > TENT.l + 1 || abs(u) < TENT.w - .2 && abs(w) < TENT.l - .2) return null;
  return {a: 'pitch', r, t: 4.5, s: 'Hold to put the tent up', p: [r.x, r.h + .4, r.z]};
}
function pitch(e, x) { if (tentK(x.r) != 1) return; tentSet(x.r, 0); emit('tent', {i: x.r.i, j: x.r.j, k: 0}); emit('snd', {n: 'cloth', p: x.p, v: 1}) }
{ const f = fxHook; fxHook = e => { if (e.type == 'tent' && !G.host) { const r = reg(e.i, e.j); if (r) tentSet(r, e.k, e.d, e.u, e.w) } return f(e) } }

/* --- the cloth --- */
/* one sheet over the ridge, a back wall and two front flaps drawn aside. The sheet has two seams that can rip. */
function tentCloth() {
  const {w: W, l: L, h: H, NU, NV, NE} = TENT, P = [], C = [], T = [], pin = new Set(), stitch = [], UV = [];
  const pt = (x, y, z, u, v) => { P.push([x, y, z]); UV.push([u, v]); return P.length - 1 };
  const link = (a, b, k = 1) => C.push([a, b, dist(P[a], P[b]), k]);
  const quad = (a, b, c, d) => T.push([a, b, c], [b, d, c]);
  const xs = i => (i / NU * 2 - 1) * W, seams = [3, NU - 4], cols = []; for (let i = 0; i <= NU; i++) { cols.push(i); if (seams.includes(i)) cols.push(i) }
  const roof = [], sag = v => .045 * sin(v * PI);
  for (let j = 0; j <= NV; j++) { const v = j / NV, z = lerp(-L, L, v), row = cols.map((i, c) => { const x = xs(i), q = 1 - abs(x) / W; return pt(x, .04 + q * (H - .04) - sag(v) * sin(q * PI * .5) - .03 * sin(q * PI) * sin(v * PI), z, i / NU * 2.6, v * 1.9) }); roof.push(row) }
  const n = cols.length;
  for (let j = 0; j <= NV; j++) for (let c = 0; c < n; c++) {
    const seam = c && cols[c] == cols[c - 1];
    if (c) { if (seam) { stitch.push(C.length); C.push([roof[j][c - 1], roof[j][c], 0, 1]) } else { link(roof[j][c - 1], roof[j][c]); if (j) { quad(roof[j - 1][c - 1], roof[j - 1][c], roof[j][c - 1], roof[j][c]); link(roof[j - 1][c - 1], roof[j][c], .35); link(roof[j - 1][c], roof[j][c - 1], .35) } } }
    if (j) link(roof[j - 1][c], roof[j][c]); if (j > 1) link(roof[j - 2][c], roof[j][c], .12); if (c > 1 && !seam && cols[c - 1] != cols[c - 2]) link(roof[j][c - 2], roof[j][c], .12);
  }
  for (let j = 0; j <= NV; j += 3) { pin.add(roof[j][0]); pin.add(roof[j][n - 1]) }
  /* the ends: from the edge of the roof straight down to the ground; the front in two halves, drawn aside at the bottom */
  for (const e of [-1, 1]) for (const half of e < 0 ? [0] : [-1, 1]) {
    const edge = roof[e < 0 ? 0 : NV], idx = cols.map((_, c) => c).filter(c => !(c && cols[c] == cols[c - 1])).filter(c => !half || (half < 0 ? cols[c] <= NU / 2 : cols[c] >= NU / 2)); let up = idx.map(c => edge[c]);
    for (let j = 1; j <= NE; j++) { const t = j / NE, row = idx.map(c => { const [x, y] = P[edge[c]], q = 1 - abs(x) / W; return pt(half ? x + half * .74 * t * q : x, .03 + (y - .03) * (1 - t), e * L + e * (half ? .05 * sin(t * 3) * q : .02 * t), x * 1.2, y * (1 - t) * 1.2) });
      for (let i = 0; i < row.length; i++) { link(up[i], row[i]); if (i) { link(row[i - 1], row[i]); quad(up[i - 1], up[i], row[i - 1], row[i]); link(up[i - 1], row[i], .35); link(up[i], row[i - 1], .35) } }
      if (j == NE) for (const i of half ? [half < 0 ? row.length - 2 : 1, half < 0 ? 0 : row.length - 1] : [0, row.length >> 1, row.length - 1]) pin.add(row[i]); up = row }
  }
  const mid = cols.indexOf(NU / 2);
  return {P, C: C.filter(c => c[2] > 1e-5 || c[3] == 1), T, UV, pin: [...pin], stitch: C.filter((c, i) => stitch.includes(i)), top: [roof[0][mid], roof[NV][mid]], n: P.length};
}
let TENTC = null;
function tentNew(r) {
  const K = TENTC || (TENTC = tentCloth()), t = {r, p: new Float32Array(K.n * 3), o: new Float32Array(K.n * 3), w: new Float32Array(K.n).fill(1), torn: 0, k: 0, acc: 0, awake: 1, rise: 0};
  K.P.forEach((q, i) => { for (let a = 0; a < 3; a++) t.p[i * 3 + a] = t.o[i * 3 + a] = q[a] }); for (const i of [...K.pin, ...K.top]) t.w[i] = 0;
  if (r.tn && tentK(r)) { tentHit(t, r.tn); for (let i = 0; i < 150; i++) tentStep(t, 1 / 60, []) } else for (let i = 0; i < 40; i++) tentStep(t, 1 / 60, []);
  t.awake = 0; t.dirty = 1; return t;
}
function tentHit(t, s) {
  const K = TENTC; t.awake = 5; t.dirty = 1;
  if (!s.k) { t.rise = 1; t.k = 0; t.torn = 0; for (const i of K.pin) t.w[i] = 0; for (const i of K.top) t.w[i] = 0; return }
  t.k = s.k; t.rise = 0;
  K.top.forEach((i, n) => { t.w[i] = 1; const v = [s.d[0] * 1.6, -.4, s.d[1] * 1.6 + (n ? -1.5 : 1.5)]; for (let a = 0; a < 3; a++) t.o[i * 3 + a] = t.p[i * 3 + a] - v[a] / 120 });
  /* the pegs on the side it was hit from come out of the ground, and those that hold its two ends */
  if (s.k == 1) for (const i of K.pin) { const [x, , z] = K.P[i]; if (x * (s.u || -s.d[0] || 1) > .2 || abs(x) < .9 && abs(z) > TENT.l - .1) t.w[i] = 1 }
  if (s.k > 1) { t.torn = 1; K.pin.forEach((i, n) => { if (n % 4) t.w[i] = 1 }); for (let i = 0; i < K.n; i++) if (t.w[i]) { const q = exp(-(((t.p[i * 3] - s.u) ** 2 + (t.p[i * 3 + 2] - s.w) ** 2) * 1.4)); t.o[i * 3] -= s.d[0] * q * 2.4 / 120; t.o[i * 3 + 2] -= s.d[1] * q * 2.4 / 120 } }
}
/* one step of the cloth. B: what pushes it, balls [x, y, z, radius, 1 for a trunk standing up] in its own frame */
function tentStep(t, dt, B) {
  const K = TENTC, {p, o, w} = t, N = K.n, sub_ = 2, h = dt / sub_, g = 9 * h * h, wind = tentUp(t.r) ? .5 * sin(G.t * 1.3 + t.r.i) * h * h : 0;
  for (let s = 0; s < sub_; s++) {
    for (let i = 0; i < N; i++) { const j = i * 3; if (!w[i]) { if (t.rise || p[j + 1] != K.P[i][1]) { for (let a = 0; a < 3; a++) { p[j + a] += clamp(K.P[i][a] - p[j + a], -h * 2.6, h * 2.6); o[j + a] = p[j + a] } } continue }
      const gr = p[j + 1] < .09 && t.k ? .72 : .985; for (let a = 0; a < 3; a++) { let v = clamp((p[j + a] - o[j + a]) * gr, -.09, .09); o[j + a] = p[j + a]; p[j + a] += v } p[j + 1] -= t.k && p[j + 1] > .35 && K.top.includes(i) ? g * 3.5 : g; p[j] += wind * (1 + sin(p[j + 2] * 3 + G.t * 4)) }
    for (let q = 0; q < 7; q++) {
      for (const c of K.C) { if (t.torn && c[2] == 0) continue; const a = c[0] * 3, b = c[1] * 3, wa = w[c[0]], wb = w[c[1]], W = wa + wb; if (!W) continue; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = sqrt(x * x + y * y + z * z) || 1e-6; if (d < c[2] && c[3] == 1 && c[2] > 0 && t.k) continue; const f = (d - c[2]) / d * c[3] / W; p[a] += x * f * wa; p[a + 1] += y * f * wa; p[a + 2] += z * f * wa; p[b] -= x * f * wb; p[b + 1] -= y * f * wb; p[b + 2] -= z * f * wb }
      /* the poles: as long as they are, their feet where they stood */
      if (t.k) K.top.forEach((i, n) => { const j = i * 3, z0 = n ? TENT.l : -TENT.l, x = p[j], y = p[j + 1], z = p[j + 2] - z0, d = sqrt(x * x + y * y + z * z) || 1e-6, f = TENT.h / d; p[j] = x * f; p[j + 1] = max(.05, y * f); p[j + 2] = z0 + z * f });
      if (q % 3 == 0 || q == 6) for (let i = 0; i < N; i++) { if (!w[i]) continue; const j = i * 3;
        for (const b of B) { let x = p[j] - b[0], y = p[j + 1] - b[1], z = p[j + 2] - b[2]; if (b[4]) { if (y > .1 || y < -1.8) continue; y = 0 } const d = x * x + y * y + z * z, R = b[3] + .02; if (d < R * R) { const l = sqrt(d) || 1e-5, f = (R - l) / l; p[j] += x * f; p[j + 1] += y * f; p[j + 2] += z * f } }
        const y0 = .03 + .022 * ((i * 7 % 5) / 5); if (p[j + 1] < y0) p[j + 1] = y0; if (t.k > 1 && p[j + 1] > .16) p[j + 1] -= (p[j + 1] - .16) * .05 }
    }
  }
  if (t.rise) t.rise = max(0, t.rise - dt * .8);
}
/* the bodies near it, as balls in its frame */
function tentBalls(r) {
  const B = [], put = (q, R, up) => { if (!q) return; const [u, w] = toLoc(r, q[0], q[2]); if (abs(u) < 2.4 && abs(w) < 2.6) B.push([u, q[1] - r.h, w, R, up]) };
  for (const e0 of G.ents) { const e = skinNow(e0); if (hypot(e.pos[0] - r.x, e.pos[2] - r.z) > (e.mon ? 5 : 3.4)) continue; const P = e.rig && e.rig.w; if (!P || !P.pel) continue; const k = e.mon ? 2.3 : 1;
    if (!e.mon && tentK(r) && e.state == 'ok' && !e.crouch) { put([P.pel[0], P.hea ? P.hea[1] : P.pel[1] + .7, P.pel[2]], .27, 1); continue }
    for (const [n, R] of [['hea', .14], ['che', .21], ['pel', .2], ['knL', .1], ['knR', .1], ['anL', .1], ['anR', .1], ['wrL', .08], ['wrR', .08], ['elL', .08], ['elR', .08]]) put(P[n], R * k) }
  return B;
}
/* once a drawn frame: the tents near the eye move while something pushes them, and a little in the wind when you stand by them */
function tentsFrame(cam, dt) {
  for (const r of REGL) { if (r.t != 'camp') continue; const d = hypot(r.x - cam[0], r.z - cam[2]);
    if (d > 80) { if (r.ct && d > 110) { tentFree(r.ct); r.ct = null } continue }
    const t = r.ct || (r.ct = tentNew(r)); if (r.tn && !tentK(r) && t.k) { tentFree(t); r.ct = null; continue }
    const B = d < 70 ? tentBalls(r) : []; if (B.length) t.awake = max(t.awake, 1.2); if (d < 13 && !t.k && Q !== QUAL.low) t.awake = max(t.awake, .1);
    if (t.awake > 0) { t.awake -= dt; t.acc = min(t.acc + dt, .05); while (t.acc >= 1 / 60) { t.acc -= 1 / 60; tentStep(t, 1 / 60, B); t.dirty = 1 } }
    if (t.dirty) { t.dirty = 0; tentDraw(t) } }
}
const tentFree = t => { if (t.m) { gl.deleteVertexArray(t.m.va); gl.deleteBuffer(t.vb); gl.deleteBuffer(t.ib); t.m = null } };
/* the drawn tent: both faces of the cloth, the poles, ropes and pegs */
function tentDraw(t) {
  const K = TENTC, N = K.n, p = t.p, nr = new Float32Array(N * 3);
  for (const [a, b, c] of K.T) { const A = a * 3, B = b * 3, C = c * 3, x1 = p[B] - p[A], y1 = p[B + 1] - p[A + 1], z1 = p[B + 2] - p[A + 2], x2 = p[C] - p[A], y2 = p[C + 1] - p[A + 1], z2 = p[C + 2] - p[A + 2], X = y1 * z2 - z1 * y2, Y = z1 * x2 - x1 * z2, Z = x1 * y2 - y1 * x2; for (const i of [A, B, C]) { nr[i] += X; nr[i + 1] += Y; nr[i + 2] += Z } }
  if (!t.torn) for (const c of K.stitch) { const a = c[0] * 3, b = c[1] * 3; for (let i = 0; i < 3; i++) nr[a + i] = nr[b + i] = nr[a + i] + nr[b + i] }
  const m = new Mesh(); for (const s of [1, -1]) for (let i = 0; i < N; i++) { const j = i * 3, l = -s / (hypot(nr[j], nr[j + 1], nr[j + 2]) || 1), n = [nr[j] * l, nr[j + 1] * l, nr[j + 2] * l]; m.vt([p[j] + n[0] * .004, p[j + 1] + n[1] * .004, p[j + 2] + n[2] * .004], n, K.UV[i][0], K.UV[i][1], s > 0 || n[1] > .5 ? 1 : .62, 0, 28, 1) }
  for (const [a, b, c] of K.T) m.i.push(a, b, c, a + N, c + N, b + N);
  K.top.forEach((i, n) => { const s = n ? 1 : -1, A = [0, 0, s * TENT.l], j = i * 3, B = [p[j], p[j + 1] + .03, p[j + 2]], G_ = [0, .05, s * (TENT.l + 1.15)], slack = clamp((TENT.h - B[1]) / .3); m.tube([A, B], [.017, .015], 6, L.OAK, {ur: 1, cap: L.OAK});
    if (!(t.k > 1 && n)) { m.tube([B, mix3(B, G_, .5).map((v, a) => a == 1 ? max(.03, v - .04 - slack * .8) : v), G_], [.005, .005, .005], 4, 23); m.tube([[0, -.05, G_[2] - s * .03], [0, .1, G_[2] + s * .03]], [.009, .009], 5, 20) } });
  for (const i of K.pin) { const [x, , z] = K.P[i], out = abs(x) > .5 ? Math.sign(x) : 0, e = abs(z) > TENT.l - .02 ? Math.sign(z) : 0; if (t.w[i]) continue; m.tube([[x + out * .02, -.05, z + e * .02], [x + out * .06, .075, z + e * .06]], [.008, .008], 5, 20, {cap: 20}) }
  tentUpload(t, m);
}
function tentUpload(t, m) {
  const n = m.n, buf = new ArrayBuffer(n * 28), f = new Float32Array(buf), b = new Int8Array(buf), ub = new Uint8Array(buf), v = m.v;
  for (let i = 0; i < n; i++) { const o = i * 12, q = i * 7; f[q] = v[o]; f[q + 1] = v[o + 1]; f[q + 2] = v[o + 2]; for (let k = 0; k < 3; k++) b[i * 28 + 12 + k] = v[o + 3 + k] * 127; f[q + 4] = v[o + 6]; f[q + 5] = v[o + 7]; ub[i * 28 + 24] = clamp(v[o + 8]) * 255; ub[i * 28 + 25] = clamp(v[o + 9]) * 255; ub[i * 28 + 26] = v[o + 10]; ub[i * 28 + 27] = v[o + 11] * 255 }
  if (!t.m) { t.vb = gl.createBuffer(); t.ib = gl.createBuffer(); const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, t.vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 28, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 28, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 28, 24); for (let k = 4; k < 7; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k, 1) } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t.ib); t.m = {va, t: gl.UNSIGNED_SHORT, r: 3, ymin: 0, ymax: 1.6} }
  gl.bindVertexArray(t.m.va); gl.bindBuffer(gl.ARRAY_BUFFER, t.vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, t.ib); if (t.in != m.i.length) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.i), gl.DYNAMIC_DRAW); else gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, new Uint16Array(m.i)); t.in = t.m.n = m.i.length; gl.bindVertexArray(null);
}
