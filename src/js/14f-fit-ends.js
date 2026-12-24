/* ===== Clothes fit the bodies at the ends of the sliders too (docs/work/gear.md, docs/work/body-build.md) =====
   A garment is made once, on the average man, and drawn on everybody: each of its vertices moves with the body's shapes
   (a woman's, heavy, thin, strong: the morphs of human.bin and 12b-build-shape). Taken from the body points nearest to it
   that was right for close-fitting cloth only. What bridges and hangs lay in the belly, the shoulders and the neck of a
   heavy person, and followed a belly in under itself. So for each of those shapes, at its very end, the body's envelope is
   worked out again (14c envBuild), and loose cloth goes out to it just as it lies on the envelope of the average body: the
   difference is that vertex's shape change (o.mX). In between, the shapes mix, and so do the envelopes. */
/* each shape, as it is at its end: [which morph, its weight there] (12-human uMorph) */
const FIT_ENDS = [[0, 1], [1, SHAPE_END], [2, SHAPE_END], [3, .7]];
const bodyMor = () => { const m = HUM.cpu.mor; return new Int16Array(m.buffer, m.byteOffset, m.length >> 1) };
/* a vertex's shape changes as they are now (15 numbers, tenths of a millimetre) */
function morOf(o, v) {
  const x = o.mX.get(v); if (x) return x;
  const s = bodyMor(), b = (o.mB && o.mB.get(v)) || (o.m[v] >= 0 ? [o.m[v]] : []), m = new Float64Array(15);
  for (const j of b) for (let k = 0; k < 15; k++) m[k] += s[j * 15 + k] / b.length;
  return m;
}
/* the envelopes of the bodies at the ends: 'rest' the trunk without the arms (envRest), 'down' as people stand (envDown),
   'neck' and 'neck2' the neck and the tops of the shoulders at rest and with the arms down (the scarf). Cached on F. A
   coarser level of the body, in slices of 8 mm, is close enough: it is only compared with itself.
   fem: a woman's jacket or coat is cut for her: from the chest it comes in to the waist a little */
const FIT_KIND = {
  rest: {y: [.45, 1.6, .008], hang: .06, fem: .24, sel: F => i => F.arm[i] < .2 && F.hand[i] < .02 && !(F.head[i] > .5 && F.P[i * 3 + 1] > 1.5)},
  down: {y: [.45, 1.6, .008], hang: .1, down: 1, sel: F => i => garUnder(F, i)},
  neck: {y: [1.38, 1.62, .006], hang: 0, sel: F => i => F.arm[i] < .35 && F.hand[i] < .02 && F.P[i * 3 + 1] < 1.585},
};
function* endsOf(F, kind) {
  const C = F.ends = F.ends || {}; if (C[kind]) return C[kind];
  const K = FIT_KIND[kind], [a, n] = HUM.lods[1], tris = HUM.cpu.idx.subarray(a, a + n), s = bodyMor(), sel = K.sel(F), M = [], out = [];
  if (K.down) for (let b = 0; b < BN; b++) M[b] = garBone(b);
  for (const [k, w] of [[0, 0], ...FIT_ENDS]) {
    const P = new Float32Array(F.nv * 3);
    for (let i = 0; i < F.nv; i++) {
      if ((i & 1023) == 0 && outLate()) yield;
      const p = [0, 1, 2].map(c => F.P[i * 3 + c] + s[i * 15 + k * 3 + c] * 1e-4 * w); let q = p;
      if (K.down) { const [ww, bb] = bodyWB(F, i); let t = 0; q = [0, 0, 0]; for (let j = 0; j < 4; j++) { if (!ww[j]) continue; const m = M[bb[j]], x = m ? add(m3v(m[0], p), m[1]) : p; for (let c = 0; c < 3; c++) q[c] += x[c] * ww[j]; t += ww[j] } q = q.map(x => x / (t || 1)) }
      P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2];
    }
    out.push({k, w, E: yield* envBuild(F, P, tris, sel, ...K.y, w && k == 0 && K.fem || K.hang, 96, 1)});
  }
  return C[kind] = {base: out[0].E, ends: out.slice(1)};
}
/* how close point p of the cloth is to the envelope of the average body: no closer than that is it on the others */
const fitGap = (E, p, most) => { const cz = envCz(E, p[1]), dx = p[0], dz = p[2] - cz; return min(most, hypot(dx, dz) - envAt(E, p[1], atan2(dx, dz))) };
/* fits the vertices of vs (made at rest). opt: k(v) how much each lies on the envelope, box: a boxy cut (14b boxOf),
   most: the most room it keeps */
function* fitEnds(o, F, kind, vs, opt) {
  const X = yield* endsOf(F, kind), of = E => opt.box ? boxOf(F, E) : E; let n = 0;
  for (const v of vs) {
    if ((++n & 127) == 0 && outLate()) yield;
    const k = opt.k ? opt.k(v) : 1; if (!(k > 0)) continue;
    const p = [o.p[v * 3], o.p[v * 3 + 1], o.p[v * 3 + 2]], m = Float64Array.from(morOf(o, v)), gap = fitGap(of(X.base), p, opt.most);
    for (const e of X.ends) {
      const q = p.map((x, c) => x + m[e.k * 3 + c] * 1e-4 * e.w), r = envPush(of(e.E), q, gap, k);
      for (let c = 0; c < 3; c++) m[e.k * 3 + c] += (r[c] - q[c]) / e.w * 1e4;
    }
    o.mX.set(v, m);
  }
}
/* Loose cloth is even: no dent or point as small as a coin comes through from the body it was made on, where that has small
   triangles close together (the middle of a chest, a navel). For each vertex of vs that k says so of: the cloth round it
   within a few centimetres, weighed by how much cloth each stands for */
function* evenList(o, tri, vs, k) {
  const R = .034, P = o.p, A = new Float32Array(o.mat.length), g = new Map(), key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, at = c => floor(c / R), out = [];
  for (let t = 0; t < tri.length; t += 3) { const [a, b, c] = [tri[t] * 3, tri[t + 1] * 3, tri[t + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], w = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], s = len(cross(u, w)); A[tri[t]] += s; A[tri[t + 1]] += s; A[tri[t + 2]] += s }
  if (outLate()) yield;
  for (const v of vs) { const q = key(at(P[v * 3]), at(P[v * 3 + 1]), at(P[v * 3 + 2])); let L = g.get(q); if (!L) g.set(q, L = []); L.push(v) }
  let n = 0;
  for (const v of vs) {
    if ((++n & 63) == 0 && outLate()) yield;
    const f = k(v); if (!(f > 0)) continue; const x = at(P[v * 3]), y = at(P[v * 3 + 1]), z = at(P[v * 3 + 2]), L = []; let s = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of g.get(key(x + a, y + b, z + c)) || []) {
      const d = hypot(P[j * 3] - P[v * 3], P[j * 3 + 1] - P[v * 3 + 1], P[j * 3 + 2] - P[v * 3 + 2]); if (d >= R || o.n[j * 3] * o.n[v * 3] + o.n[j * 3 + 1] * o.n[v * 3 + 1] + o.n[j * 3 + 2] * o.n[v * 3 + 2] < .3) continue;
      const w = A[j] * (1 - d / R) ** 2; L.push(j, w); s += w; }
    if (s > 0) out.push({v, f, L, s});
  }
  return out;
}
/* n numbers per vertex, in a flat list or a map (o.p, o.n, o.mX), evened out */
function evenOut(E, X, n) {
  const map = X instanceof Map, Y = E.map(({v, f, L, s}) => {
    const own = map ? X.get(v) : X.slice(v * n, v * n + n), r = new Float64Array(n); if (!own) return null;
    for (let i = 0; i < L.length; i += 2) { const j = L[i], m = map ? X.get(j) || own : X, b = map ? 0 : j * n; for (let k = 0; k < n; k++) r[k] += m[b + k] * L[i + 1] / s }
    for (let k = 0; k < n; k++) r[k] = lerp(own[k], r[k], f); return r;
  });
  E.forEach(({v}, i) => { if (!Y[i]) return; if (map) X.set(v, Y[i]); else for (let k = 0; k < n; k++) X[v * n + k] = Y[i][k] });
}
/* how far the light on a belly (13-charshader) turns on the cloth over it: as much as the cloth itself does (0: it hangs
   straight down from there, 1: it lies on it all round). tri, vs: the cloth's triangles and vertices, made and fitted */
function* bellyLight(o, tri, vs) {
  const P0 = o.p, P = P0.slice(), N0 = o.n, h = {p: P, n: N0.slice(), mat: o.mat}, c = {p: P0, n: N0.slice(), mat: o.mat};
  for (const v of vs) { const m = morOf(o, v); for (let k = 0; k < 3; k++) P[v * 3 + k] += m[3 + k] * 1e-4 * SHAPE_END }
  if (outLate()) yield; obNormalsOf(h, tri, vs); if (outLate()) yield; obNormalsOf(c, tri, vs);
  for (const v of vs) {
    const f = (P0[v * 3 + 1] - BELLY.y) / BELLY.s, t = SHAPE_END * BELLY_TIP * f * exp(-f * f) * max(c.n[v * 3 + 2], 0) * smooth(.215, .05, abs(P0[v * 3]));
    if (abs(t) > .02) o.bl.set(v, clamp((h.n[v * 3 + 1] / max(.2, h.n[v * 3 + 2]) - c.n[v * 3 + 1] / max(.2, c.n[v * 3 + 2])) * max(c.n[v * 3 + 2], 0) / t));
  }
}
