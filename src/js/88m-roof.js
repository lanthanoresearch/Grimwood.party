/* A roof that caves in (owner message 222: only when the creature stands on it). On top of a barn, a cabin or the farmhouse it is too
   heavy: the boards creak, then that part of the roof comes down with it, at once if it landed there from a leap. What is open stands
   in the list of broken walls (88h) as number 200 and up: +1 the side with u > 0, +2 the lower half of a barn's slope. */
const ROOF_BAY = {cabin: [[.12, 2.45]], house: [[.4, 3.2]], barn: [[.15, 2.55], [2.05, 4.3]]}, ROOF_HW = 1.2;
const roofLine = (B, u) => B.top - (B.top - B.h) * min(1, abs(u) / B.w);
function roofOpen(r, u, w) { const W = wallOf(r); return !!(W && W.rf && W.rf.some(q => u > q[0] && u < q[1] && w > q[2] && w < q[3])) }
function roofRect(t, n, t0, t1) { const s = n & 1 ? 1 : -1, b = ROOF_BAY[t][n - 200 >> 1]; return s > 0 ? [b[0], b[1], t0, t1] : [-b[1], -b[0], t0, t1] }
/* everybody: open from now on */
function roofDo(r, n, t0, t1, dx, dz, v, old) {
  /* (a place that is coming down gets no more holes: in the list they would stand after its fall, and whoever joins later has no such roof any more) */
  { const W0 = wallOf(r); if (!ROOF_BAY[r.t] || !ROOF_BAY[r.t][n - 200 >> 1] || W0 && W0.fall) return false }
  smashList(); const M = wallsOf(), key = wallKey(r); let W = M.get(key); if (!W) M.set(key, W = {r, holes: [], dm: {}, g: null}); if (W.holes.some(h => h.n == n && t0 < h.t1 && t1 > h.t0 && abs(t0 - h.t0) < .3)) return false;
  const q = roofRect(r.t, n, t0, t1), hole = {n, t0, t1, d: [dx, dz], v, lv: []}; (W.rf = W.rf || []).push(q); W.holes.push(hole); wallHeap(W, hole, (q[0] + q[1]) / 2, (t0 + t1) / 2, roofLine(HOUSE[r.t], (q[0] + q[1]) / 2), old); return true;
}
/* the picture: everything above the walls inside that piece of roof comes out, boards torn where its edge meets them */
function roofTear(W, hole) {
  const t = W.r.t, B = HOUSE[t], [U0, U1, Z0, Z1] = roofRect(t, hole.n, hole.t0, hole.t1), D = wallModel(t), R = rng(hole.n * 61 + round((hole.t0 + 40) * 100)), g = W.g || (W.g = {dead: new Uint8Array(D.P.length), X: [], m: null}), mids = [];
  const cut = (I, O, a, lo, hi) => { if (I.lo[a] < lo - .1) { const q = tear(I, a, lo + (R() - .5) * .3, R); if (q.length > 1) { O.push(q[1]); I = q[0] } } if (I.hi[a] > hi + .1) { const q = tear(I, a, hi + (R() - .5) * .3, R); if (q.length > 1) { O.push(q[0]); I = q[1] } } return I };
  const back = T => partBox(T.concat(T.map(t => t.map(v => { const w = v.slice(); w[3] = -w[3]; w[4] = -w[4]; w[5] = -w[5]; return w }).reverse())));
  /* one flat sheet: cut along the edges, what is inside comes down in strips */
  const sheet = p => {
    const T = [], N = 3, S = Array.from({length: N}, () => []), put = (L, V) => { for (let i = 1; i < V.length - 1; i++) L.push([V[0], V[i], V[i + 1]]) };
    for (const t of p.T) { put(T, triSide(t, v => U0 - v[0])); let V = triSide(t, v => v[0] - U0); put(T, triSide(V, v => v[0] - U1)); V = triSide(V, v => U1 - v[0]); put(T, triSide(V, v => Z0 - v[2])); V = triSide(V, v => v[2] - Z0); put(T, triSide(V, v => v[2] - Z1)); V = triSide(V, v => Z1 - v[2]); if (V.length > 2) for (let i = 0; i < N; i++) put(S[i], triSide(triSide(V, v => v[2] - lerp(Z0, Z1, i / N)), v => lerp(Z0, Z1, (i + 1) / N) - v[2])) }
    return {in: S.filter(L => L.length).map(back), out: T.length ? [partBox(T)] : []};
  };
  const work = p => {
    const cy = (p.lo[1] + p.hi[1]) / 2, du = p.hi[0] - p.lo[0], dw = p.hi[2] - p.lo[2], dy = p.hi[1] - p.lo[1]; if (cy < B.h - .35 || p.hi[0] < U0 + .06 || p.lo[0] > U1 - .06 || p.hi[2] < Z0 + .06 || p.lo[2] > Z1 - .06) return null;
    if (dy > 1.5 && du < 1 && dw < 1) return null;   /* the chimney */ if (abs((p.lo[2] + p.hi[2]) / 2) > B.l - .12 && dw < .4) return null;   /* the gable */ if (du < .3 && abs((p.lo[0] + p.hi[0]) / 2) < .12) return null;   /* the ridge */
    if (du > .5 && dw > .7) return sheet(p); const O = []; let I = cut(p, O, 0, U0, U1); I = cut(I, O, 2, Z0, Z1); return {in: [I], out: O};
  };
  const X = []; for (const p of g.X) { const q = work(p); if (!q) X.push(p); else { mids.push(...q.in); X.push(...q.out) } }
  D.P.forEach((p, i) => { if (g.dead[i]) return; const q = work(p); if (q) { g.dead[i] = 1; mids.push(...q.in); X.push(...q.out) } }); g.X = X; return mids;
}
/* the host: who stands on it, and for how long */
function roofHost(dt) {
  if (!G.host || G.phase != 'play') return; for (const m of G.ents) {
    if (!m.mon || !monShown(m) || !alive(m)) continue; { const q = m.rfIn; if (q) { if (G.t > q.t || m.ground && G.t > q.t - .5) m.rfIn = null; else { const k = 1 - exp(-6 * dt); m.pos[0] += (q.x - m.pos[0]) * k; m.pos[2] += (q.z - m.pos[2]) * k } } } const r = m.state == 'tree' ? null : structAt(m.pos[0], m.pos[2]), B = r && ROOF_BAY[r.t] && HOUSE[r.t]; if (!B) { m.rfT = 0; m.rfV = 0; continue }
    const [u, w] = toLoc(r, m.pos[0], m.pos[2]), y = m.pos[1] - r.h; if (!m.ground) { m.rfV = min(m.rfV || 0, m.vel[1]); continue } if (abs(y - roofLine(B, u) - .08 + roofSag(r, u, w)) > .4 || abs(u) > B.w + .1 || abs(w) > B.l + .1 || roofOpen(r, u, w)) { m.rfT = 0; m.rfV = 0; continue }
    const hard = (m.rfV || 0) < -5.5; m.rfV = 0; m.rfT = (m.rfT || 0) + dt; const at = [m.pos[0], m.pos[1], m.pos[2]]; if (!(m.rfS > G.t)) { m.rfS = G.t + .55; emit('snd', {n: 'crackb', p: at, v: .8}) } if (!hard && m.rfT < 1.25) continue; m.rfT = 0; roofBreak(r, u, w, m);
  }
}
function roofBreak(r, u, w, m) {
  const B = HOUSE[r.t], bays = ROOF_BAY[r.t], a = abs(u), b = bays.length > 1 && a > (bays[0][1] + bays[1][0]) / 2 ? 1 : 0, n = 200 + (u > 0 ? 1 : 0) + b * 2, c = clamp(w, -B.l + .35 + ROOF_HW, B.l - .35 - ROOF_HW), t0 = r2(c - ROOF_HW), t1 = r2(c + ROOF_HW), an = random() * TAU, d = [r2(sin(an)), r2(cos(an))];
  if (!wallDo(r, n, t0, t1, d[0], d[1], .7)) return false; const q = roofRect(r.t, n, t0, t1), [X, Z] = toW(r, (q[0] + q[1]) / 2, c), at = [X, r.h + roofLine(B, (q[0] + q[1]) / 2), Z];
  emit('wal', {r: [r.i, r.j], n, t: [t0, t1], d, v: .7}); for (const s of ['crackb', 'crunch', 'crackb', 'thud']) emit('snd', {n: s, p: at, v: 1});
  const over = p => { const [x, z] = toLoc(r, p[0], p[2]); return x > q[0] - .2 && x < q[1] + .2 && z > t0 - .2 && z < t1 + .2 };
  /* it stood at the eaves or on the ridge: it goes in with the boards */
  if (m) { const [x, z] = toLoc(r, m.pos[0], m.pos[2]), k = min(.85, (q[1] - q[0]) / 2), [nx, nz] = toW(r, clamp(x, q[0] + k, q[1] - k), clamp(z, t0 + .85, t1 - .85)); m.vel[0] = m.vel[2] = 0; m.wv = [0, 0]; m.rfIn = {x: nx, z: nz, t: G.t + .7} }
  for (const it of G.items) if (!it.fly && !it.stuck && it.p && it.p[1] > r.h + B.h - .3 && over(it.p)) { it.v = [0, .3, 0]; it.w = 3; it.thr = 0; launchItem(it, m && m.id) }
  /* the boards come down on who is underneath */
  for (const e of G.ents) if (!e.mon && alive(e) && e.state == 'ok' && e.pos[1] < r.h + B.h - .5 && e.pos[1] > r.h - 1 && over(e.pos)) { e.life -= 9; e.hurtT = G.t; e.lastHow = 'fell'; if (e.life <= 0) killH(e, 'fell', 1); else { fall(e, 'trip'); emit('snd', {n: 'hurt', p: e.pos, id: e.id}) } }
  return true;
}
{ const f = smashHost; smashHost = dt => { f(dt); roofHost(dt) } }
