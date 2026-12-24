/* ===== Outfits: clothing layers and the scarf, built on the body itself (docs/work/gear.md, docs/work/people.md) =====
   Every layer is fitted by construction, never by eye:
   - jackets, coats, the vest, the poncho and the ghillie suit's base are the body's own surface (the baked MakeHuman
     mesh, 12-human) pushed out along its normals by the cloth's thickness, with the body's own skin weights and its
     own body-shape morphs: they follow every pose, build and sex exactly and never sink into the body;
   - their open edges (cuffs, hems, arm holes, an open front) get a rolled edge so the cloth has thickness;
   - loose hems (poncho, coat, cloak) hang on as a skirt that flares away from the hips;
   - the ghillie suit's shaggy strips and the scarf are built on that surface too (roots on the body, morphs of the
     body point beneath), and their loose ends sway with the wearer's movement (vertex shader, cM.y = how loose).
   Each look's outfit is built twice: a light one from a coarse level of the body (drawn far away, in shadows and
   until the fine one is ready) and a fine one, built a few milliseconds a frame (outfitPump) so nobody's new clothes
   stall a frame. Materials 16-23 (13-charshader): 16 coated nylon, 17 ghillie burlap, 18 hunting camo, 19 wool,
   20 hi-vis, 21 thermal cloak (olive outside, foil inside), 22 knit scarf, 23 scarf fringe. */

const OUTF = {near: new Map(), far: new Map(), jobs: new Map(), F: null, dl: Infinity, pre: 0};
/* building in slices: a builder yields when its slice of the frame is used up (built all at once, dl is Infinity) */
const outLate = () => performance.now() > OUTF.dl;
/* what changes the shape of an outfit (colours do not: they are uniforms) */
const outfitKey = A => [A.ol | 0, A.sc ? 1 : 0, (A.ol | 0) == 2 && !(A.hat | 0) ? 1 : 0].join();
const hasOutfit = A => !!((A.ol | 0) || A.sc);

/* ---------- facts about each vertex of the body, worked out once ---------- */
function humFacts() { if (OUTF.F) return OUTF.F; const g = humFactsG(); let r; while (!(r = g.next()).done); return r.value }
function* humFactsG() {
  if (OUTF.F) return OUTF.F;
  const C = HUM && HUM.cpu; if (!C) return null;
  const nv = HUM.nv, u8 = C.vtx, f32 = new Float32Array(u8.buffer, u8.byteOffset, nv * 11), i8 = new Int8Array(u8.buffer, u8.byteOffset, nv * 44);
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), arm = new Float32Array(nv), hand = new Float32Array(nv), head = new Float32Array(nv),
    neck = new Float32Array(nv), leg = new Float32Array(nv), aT = new Float32Array(nv), fJ = new Float32Array(nv), fP = new Float32Array(nv), fB = new Float32Array(nv), fS = new Float32Array(nv);
  /* where along the arm (0 shoulder, .5 elbow, 1 wrist) */
  const seg = (p, a, b) => { const d = sub(b, a), t = clamp(dot(sub(p, a), d) / dot(d, d)); return [t, len(sub(p, madd(a, d, t)))] };
  for (let i = 0; i < nv; i++) {
    if ((i & 1023) == 0 && outLate()) yield;
    for (let k = 0; k < 3; k++) { P[i * 3 + k] = f32[i * 11 + k]; N[i * 3 + k] = i8[i * 44 + 12 + k] / 127 }
    for (let k = 0; k < 4; k++) {
      const w = u8[i * 44 + 20 + k] / 255, b = u8[i * 44 + 24 + k];
      if (b >= 5 && b <= 10 || b >= 18) arm[i] += w;
      if (b == 7 || b == 10 || b >= 18) hand[i] += w;
      if (b == 4 || b == 17) head[i] += w; if (b == 3) neck[i] += w; if (b >= 11 && b <= 16) leg[i] += w;
    }
    fJ[i] = i8[i * 44 + 28] * HUMF; fP[i] = i8[i * 44 + 29] * HUMF; fB[i] = i8[i * 44 + 30] * HUMF; fS[i] = i8[i * 44 + 31] * HUMF;
    if (arm[i] > .05) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], s = p[0] > 0 ? 'L' : 'R';
      const [t1, d1] = seg(p, HJ['sh' + s], HJ['el' + s]), [t2, d2] = seg(p, HJ['el' + s], HJ['wr' + s]);
      aT[i] = d1 < d2 ? t1 * .5 : .5 + t2 * .5;
    }
  }
  /* the torso and neck as rings: the furthest the body reaches from its axis at each height and angle (no arms,
     no head) — the scarf and collars wrap round this */
  const RY0 = .9, RDY = .005, RNY = 150, RNA = 72, ring = new Float32Array(RNY * RNA), cz = new Float32Array(RNY), cn = new Float32Array(RNY), ridx = new Int32Array(RNY * RNA).fill(-1);
  for (let i = 0; i < nv; i++) { if (arm[i] > .25 || head[i] > .6 && P[i * 3 + 1] > 1.55) continue; const j = round((P[i * 3 + 1] - RY0) / RDY); if (j < 0 || j >= RNY) continue; cz[j] += P[i * 3 + 2]; cn[j]++ }
  for (let j = 0; j < RNY; j++) cz[j] = cn[j] ? cz[j] / cn[j] : 0;
  for (let j = 1; j < RNY; j++) if (!cn[j]) cz[j] = cz[j - 1];
  for (let i = 0; i < nv; i++) {
    if ((i & 1023) == 0 && outLate()) yield;
    if (arm[i] > .25 || head[i] > .6 && P[i * 3 + 1] > 1.55) continue;
    const y = P[i * 3 + 1], j0 = round((y - RY0) / RDY);
    for (let j = j0 - 1; j <= j0 + 1; j++) {
      if (j < 0 || j >= RNY) continue;
      const x = P[i * 3], z = P[i * 3 + 2] - cz[j], a = ((atan2(x, z) / TAU + 1) % 1) * RNA, r = hypot(x, z);
      for (const q of [floor(a), ceil(a) % RNA]) { const o = j * RNA + q; if (r > ring[o]) { ring[o] = r; ridx[o] = i } }
    }
  }
  OUTF.F = {nv, P, N, arm, hand, head, neck, leg, aT, fJ, fP, fB, fS, u8, ring, ridx, cz, RY0, RDY, RNY, RNA};
  return OUTF.F;
}
/* radius of the torso/neck at height y and angle a (0 = front, +x = the person's left), and the body vertex there */
function ringAt(F, y, a) {
  const j = clamp(round((y - F.RY0) / F.RDY), 0, F.RNY - 1), q = ((a / TAU % 1) + 1) % 1 * F.RNA, q0 = floor(q) % F.RNA, q1 = (q0 + 1) % F.RNA, t = q - floor(q);
  let r = lerp(F.ring[j * F.RNA + q0], F.ring[j * F.RNA + q1], t);
  if (!r) r = .06;
  return {r, i: F.ridx[j * F.RNA + (t < .5 ? q0 : q1)], cz: F.cz[j]};
}
/* bands, the scarf and its knot are not cut from the body, so each of their vertices takes its shape changes (sex,
   build) as a blend of the few body vertices nearest it: a narrower, lower-shouldered body carries them along
   instead of leaving them standing in the air. A coarse grid over the neck and shoulders (cached on F). */
function nearOf(F) {
  if (F.near) return F.near;
  const g = new Map(), P = F.P, c = .03;
  for (let i = 0; i < F.nv; i++) {
    const y = P[i * 3 + 1]; if (y < 1.0 || y > 1.7 || F.arm[i] > .25 || F.hand[i] > .05 || F.head[i] > .6 && y > 1.55) continue;
    const k = (floor(P[i * 3] / c) + 64) * 16384 + floor(y / c) * 128 + floor(P[i * 3 + 2] / c) + 64;
    let L = g.get(k); if (!L) g.set(k, L = []); L.push(i);
  }
  return F.near = g;
}
function nearMs(F, p, n = 4) {
  const g = nearOf(F), c = .03, P = F.P, x0 = floor(p[0] / c), y0 = floor(p[1] / c), z0 = floor(p[2] / c), best = [];
  for (let R = 1; R <= 3 && best.length < n; R++) {
    best.length = 0;
    for (let x = x0 - R; x <= x0 + R; x++) for (let y = y0 - R; y <= y0 + R; y++) for (let z = z0 - R; z <= z0 + R; z++) {
      const L = g.get((x + 64) * 16384 + y * 128 + z + 64); if (!L) continue;
      for (const i of L) { const d = (P[i * 3] - p[0]) ** 2 + (P[i * 3 + 1] - p[1]) ** 2 + (P[i * 3 + 2] - p[2]) ** 2; best.push([d, i]) }
    }
  }
  best.sort((a, b) => a[0] - b[0]);
  return best.slice(0, n).map(b => b[1]);
}
/* n vertices from v0 on, one cross-section of a band or a scarf's end, take the shape changes of the body round p all
   alike: taken one by one from their own nearest points a flat band came out ragged on another body */
function blendSec(o, F, v0, n, p) { o.mB = o.mB || new Map(); const L = nearMs(F, p, 14); if (L.length) for (let k = 0; k < n; k++) o.mB.set(v0 + k, L) }
function blendRange(o, F, v0, at) {   // at(p): where on the body a vertex at p rests (default: p itself)
  o.mB = o.mB || new Map();
  for (let v = v0; v < o.mat.length; v++) { const p = [o.p[v * 3], o.p[v * 3 + 1], o.p[v * 3 + 2]], L = nearMs(F, at ? at(p) : p); if (L.length) o.mB.set(v, L) }
}
/* cloth over the chest hangs: below the bust (or a belly) it falls nearly straight instead of tucking back in to
   the body. Per height and angle of the torso rings, how far out hanging cloth stays beyond the body (0 where it
   rests on it), from just under the shoulders down. Cached on F. */
function drapeOf(F) {
  if (F.drape) return F.drape;
  const {ring, cz, RY0, RDY, RNY, RNA} = F, D = new Float32Array(RNY * RNA), top = min(RNY - 1, round((1.38 - RY0) / RDY));
  for (let q = 0; q < RNA; q++) {
    const a = q / RNA * TAU, ca = cos(a);
    let sd = -1e9;
    for (let j = top; j >= 0; j--) {
      const r = ring[j * RNA + q]; if (!r) continue;
      const s = r + cz[j] * ca;   // how far out along this angle, from the body's axis
      sd = max(s, sd - .3 * RDY); D[j * RNA + q] = sd - s;
    }
  }
  return F.drape = D;
}
function drapeAt(F, i) {
  if (F.arm[i] > .3) return 0;
  const y = F.P[i * 3 + 1], j = round((y - F.RY0) / F.RDY); if (j < 0 || j >= F.RNY) return 0;
  const a = atan2(F.P[i * 3], F.P[i * 3 + 2] - F.cz[j]), q = ((round(a / TAU * F.RNA) % F.RNA) + F.RNA) % F.RNA;
  /* the front only (the bust, a belly), fading out well before the sides and the arms */
  return min(.045, drapeOf(F)[j * F.RNA + q]) * smooth(1.1, .6, abs(a));
}
const bodyP = (F, i) => [F.P[i * 3], F.P[i * 3 + 1], F.P[i * 3 + 2]], bodyN = (F, i) => [F.N[i * 3], F.N[i * 3 + 1], F.N[i * 3 + 2]];

/* ---------- a small mesh in the character vertex layout ---------- */
function obNew() { return {p: [], n: [], w: [], b: [], m: [], mat: [], tip: [], vr: [], d: [], ao: [], ix: [], hg: new Map(), br: new Map(), mX: new Map(), bl: new Map(), cv: new Set(), under: new Uint8Array(HUM.nv)} }
/* hg: vertex -> [the way from the point it hangs from to it, at rest (x, y, z), how far down the piece it is (0..1)] (13b-hang) */
/* mX: vertices whose shape changes were fitted to the bodies at the ends of the sliders (fifteen numbers, as in human.bin; 14f fitEnds) */
/* bl: how far the light on a heavy person's belly turns on it (0..1, 1 when not here; 14f bellyLight) */
/* br: vertices of a scarf that are not to be held in front of what is behind them (0..1: how much of that is taken back; charVS `back`) */
/* under: which of the body's vertices lie under the cloth, and what kind of cloth (14d-cover COV_M: 1 close-fitting: the body is cut away there) */
/* cv: the vertices of surfaces that cover the body (their normals face away from it): the fit test (scripts/test-outfit-fit.mjs) checks no skin comes out through them */
/* w, b: four weights (0..255) and bones; ms: the body vertex whose shape morphs it shares (-1 none) */
function obV(o, p, n, w, b, ms, mat, tip = 0, vr = 0, d0 = 0, d1 = 0, ao = 1) {
  o.p.push(p[0], p[1], p[2]); o.n.push(n[0], n[1], n[2]); o.w.push(w[0], w[1], w[2], w[3]); o.b.push(b[0], b[1], b[2], b[3]);
  o.m.push(ms); o.mat.push(mat); o.tip.push(tip); o.vr.push(vr); o.d.push(d0, d1); o.ao.push(ao); return o.mat.length - 1;
}
const bodyWB = (F, i) => { const o = i * 44; return [[F.u8[o + 20], F.u8[o + 21], F.u8[o + 22], F.u8[o + 23]], [F.u8[o + 24], F.u8[o + 25], F.u8[o + 26], F.u8[o + 27]]] };
/* blend weight sets: [[w(0..1), [weights], [bones]], ...] -> the four biggest */
function wbMix(L) {
  const m = new Map();
  for (const [k, w, b] of L) for (let j = 0; j < 4; j++) if (w[j]) m.set(b[j], (m.get(b[j]) || 0) + w[j] * k);
  const s = [...m].sort((a, c) => c[1] - a[1]).slice(0, 4), t = s.reduce((a, x) => a + x[1], 0) || 1;
  const W = [0, 0, 0, 0], B = [0, 0, 0, 0]; s.forEach(([b, w], j) => { W[j] = w / t * 255; B[j] = b });
  return [W, B];
}
const WB1 = b => [[255, 0, 0, 0], [b, 0, 0, 0]];
/* smooth normals for the vertices from v0 on, from their triangles from i0 on */
function obNormals(o, v0, i0) {
  const n = o.mat.length, acc = new Float32Array((n - v0) * 3), P = o.p;
  for (let t = i0; t < o.ix.length; t += 3) {
    const a = o.ix[t], b = o.ix[t + 1], c = o.ix[t + 2];
    const e1 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], e2 = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]], f = cross(e1, e2);
    for (const v of [a, b, c]) if (v >= v0) for (let k = 0; k < 3; k++) acc[(v - v0) * 3 + k] += f[k];
  }
  for (let v = v0; v < n; v++) { const q = norm([acc[(v - v0) * 3], acc[(v - v0) * 3 + 1], acc[(v - v0) * 3 + 2]]); o.n[v * 3] = q[0]; o.n[v * 3 + 1] = q[1]; o.n[v * 3 + 2] = q[2] }
}
/* the vertices as the engine takes them: {n, u8 (HUMV bytes each), mor (their shape changes), ix} */
function obBytes(o) {
  const n = o.mat.length;
  const B = new ArrayBuffer(n * HUMV), f = new Float32Array(B), i8 = new Int8Array(B), u8 = new Uint8Array(B), FW = HUMV / 4;
  const mor = new Uint8Array(n * 30), src = HUM.cpu.mor, m16 = new Int16Array(mor.buffer), s16 = bodyMor();
  for (let i = 0; i < n; i++) {
    const q = i * HUMV;
    for (let k = 0; k < 3; k++) { f[i * FW + k] = o.p[i * 3 + k]; i8[q + 12 + k] = clamp(o.n[i * 3 + k], -1, 1) * 127 }
    i8[q + 15] = clamp(o.ao[i]) * 127; u8[q + 16] = o.mat[i]; u8[q + 17] = clamp(o.tip[i]) * 255; u8[q + 18] = clamp(o.vr[i]) * 255; u8[q + 19] = clamp(o.bl.get(i) ?? 1) * 255;
    let s = 0, top = 0; for (let k = 0; k < 4; k++) { const w = round(o.w[i * 4 + k]); u8[q + 20 + k] = w; s += w; u8[q + 24 + k] = o.b[i * 4 + k]; if (w > u8[q + 20 + top]) top = k }
    u8[q + 20 + top] += 255 - s;   // what rounding left over, to the biggest (a zero would wrap round to 255 and fling the vertex away)
    u8[q + 40] = clamp(o.d[i * 2]) * 255; u8[q + 41] = clamp(o.d[i * 2 + 1]) * 255;
    const hg = o.hg.get(i); if (hg) hangBytes(i8, u8, q, hg);
    if (o.fn) for (let k = 0; k < 3; k++) i8[q + 32 + k] = clamp(round(o.fn[i * 3 + k] * FEM_N), -127, 127);
    if (o.br.has(i)) u8[q + 39] = clamp(o.br.get(i)) * 255;
    const mx = o.mX.get(i), mb = o.mB && o.mB.get(i);
    if (mx) for (let k = 0; k < 15; k++) m16[i * 15 + k] = round(mx[k]);
    else if (mb) { for (let k = 0; k < 15; k++) { let t = 0; for (const j of mb) t += s16[j * 15 + k]; m16[i * 15 + k] = round(t / mb.length) } }   // a blend of several body vertices' shapes (five int16 xyz morphs)
    else if (o.m[i] >= 0) mor.set(src.subarray(o.m[i] * 30, o.m[i] * 30 + 30), i * 30);
  }
  return {n, u8, mor, ix: o.ix};
}
function obPack(o) {
  if (!o.mat.length) return {n: 0};
  const {n, u8, mor} = obBytes(o), big = n > 65535, idx = big ? new Uint32Array(o.ix) : new Uint16Array(o.ix);
  return {va: charVAO(u8, idx, mor), n: o.ix.length, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, nv: n, ...(window.__FIT ? {cpu: {u8, mor, idx, cv: [...o.cv]}} : {})};
}
/* smooth normals for just these vertices, from just these triangles */
function obNormalsOf(o, tri, verts) {
  const P = o.p, n = o.mat.length, acc = new Float32Array(n * 3), on = new Uint8Array(n);
  for (const v of verts) on[v] = 1;
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
    const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
    for (const v of [a, b, c]) if (on[v / 3]) { acc[v] += fx; acc[v + 1] += fy; acc[v + 2] += fz }
  }
  for (const v of verts) { const x = acc[v * 3], y = acc[v * 3 + 1], z = acc[v * 3 + 2], l = Math.hypot(x, y, z) || 1; o.n[v * 3] = x / l; o.n[v * 3 + 1] = y / l; o.n[v * 3 + 2] = z / l }
}

/* how each vertex of a garment turns when a woman wears it (o.fn): the chest under a coat is seen by its light, not only by
   its outline. The light a mesh has comes from its shape on the average man; the difference is worked out here once */
function* obFem(o) {
  const n = o.mat.length, P = o.p, I = o.ix, Q = new Float32Array(n * 3), A = new Float32Array(n * 3), B = new Float32Array(n * 3), s = bodyMor(), D = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    if ((v & 1023) == 0 && outLate()) yield;
    const x = o.mX.get(v), b = x ? null : (o.mB && o.mB.get(v)) || (o.m[v] >= 0 ? [o.m[v]] : []);
    for (let k = 0; k < 3; k++) { let t = 0; if (x) t = x[k]; else if (b.length) { for (const j of b) t += s[j * 15 + k]; t /= b.length } Q[v * 3 + k] = P[v * 3 + k] + t * 1e-4 }
  }
  for (const [X, Y] of [[P, A], [Q, B]]) for (let t = 0; t < I.length; t += 3) {
    if ((t & 6143) == 0 && outLate()) yield;
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], wx = X[c] - X[a], wy = X[c + 1] - X[a + 1], wz = X[c + 2] - X[a + 2];
    const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
    Y[a] += x; Y[a + 1] += y; Y[a + 2] += z; Y[b] += x; Y[b + 1] += y; Y[b + 2] += z; Y[c] += x; Y[c + 1] += y; Y[c + 2] += z;
  }
  for (let v = 0; v < n; v++) {
    const q = v * 3, y = P[q + 1]; if (y < .85 || y > 1.5) continue; if ((v & 1023) == 0 && outLate()) yield;
    const la = hypot(A[q], A[q + 1], A[q + 2]), lb = hypot(B[q], B[q + 1], B[q + 2]); if (la < 1e-12 || lb < 1e-12) continue;
    const k = smooth(.85, .95, y) * smooth(1.5, 1.44, y); for (let j = 0; j < 3; j++) D[q + j] = (B[q + j] / lb - A[q + j] / la) * k;
  }
  o.fn = D;
}

/* A garment's light, far mesh is made on a coarse level of the body, whose triangles are a hand wide. Taken whole or not at
   all they left a vest without its straps and with a hem like torn teeth, and notches in a jacket: the shirt showed in all of
   them from some way off (owner message 168). So every coarse triangle that reaches into the garment is taken, and each of
   its corners outside goes to the nearest point of the edge the fine garment has. T: thickness per body vertex (0: not
   covered); the corners stay vertices of the body, with its bones and shapes */
function snapEdge(F, tris, T) {
  const {at, to} = covEdges(F), P = F.P, N = F.N, E = [], go = new Map(), out = [];
  for (let i = 0; i < F.nv; i++) if (T[i] > 0) for (let q = at[i]; q < at[i + 1]; q++) if (!(T[to[q]] > 0)) { E.push(i); break }
  const edge = i => {
    let b = go.get(i); if (b != null) return b; let w = 1e9; b = -1;
    for (const j of E) { const d = ((P[j * 3] - P[i * 3]) ** 2 + (P[j * 3 + 1] - P[i * 3 + 1]) ** 2 + (P[j * 3 + 2] - P[i * 3 + 2]) ** 2) * (3 - 2 * (N[j * 3] * N[i * 3] + N[j * 3 + 1] * N[i * 3 + 1] + N[j * 3 + 2] * N[i * 3 + 2])); if (d < w) { w = d; b = j } }
    go.set(i, b); return b;
  };
  /* is the cloth there, by the body point nearest? (a triangle right across a neckline or an arm hole is not taken) */
  const g = garGrid(F, P, i => F.head[i] < .6 || P[i * 3 + 1] < 1.55, .03), there = (a, b, c) => { const L = garNear(g, [0, 1, 2].map(k => (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3), 1)[0]; return !!L && T[L[1]] > 0 };
  for (let t = 0; t < tris.length; t += 3) {
    let a = tris[t], b = tris[t + 1], c = tris[t + 2]; const n = (T[a] > 0) + (T[b] > 0) + (T[c] > 0); if (!n) continue;
    if (n < 3) { if (!(T[a] > 0)) a = edge(a); if (!(T[b] > 0)) b = edge(b); if (!(T[c] > 0)) c = edge(c); if (a < 0 || b < 0 || c < 0 || a == b || b == c || a == c || !there(a, b, c)) continue }
    out.push(a, b, c);
  }
  return out;
}

/* ---------- a layer made of the body's own surface ----------
   sel(i): the cloth's thickness over body vertex i (0 = not covered). opt: mat, fold (drape amplitude), hem (a
   skirt: test(i) picks the bottom edge, len, flare), open (hangs loose all round: 14d-cover),  tip(i) (how loose: sways), rim (thickness of open edges) */
function* bodyLayer(o, F, tris, sel, opt) {
  const nv = F.nv, map = new Int32Array(nv).fill(-1), inn = new Int32Array(nv).fill(-1), T = new Float32Array(nv), v0 = o.mat.length;
  const fold = opt.fold || 0, mat = opt.mat, FP = F.P, FN = F.N;
  /* drape: soft vertical folds that deepen lower down, from smooth noise */
  const D = p => fold * ((n3(p[0] * 9 + 3, p[1] * 2.2, p[2] * 9) - .5) * 1.4 + (n3(p[0] * 21, p[1] * 5 + 7, p[2] * 21) - .5) * .6) * (.35 + smooth(1.42, .95, p[1]));
  const own = [];
  const outer = i => {
    if (map[i] >= 0) return map[i];
    const p = bodyP(F, i), n = bodyN(F, i), [w, b] = bodyWB(F, i);
    own.push(i);
    map[i] = obV(o, madd(p, n, T[i]), n, w, b, i, mat, opt.tip ? opt.tip(i) : 0, opt.vr ? opt.vr(i) : 0, 0, 0, F.u8[i * 44 + 15] / 127); o.cv.add(map[i]); return map[i];
  };
  for (let i = 0; i < nv; i++) { if ((i & 2047) == 0 && outLate()) yield; T[i] = sel(i) }
  if (opt.far) { tris = snapEdge(F, tris, T); if (outLate()) yield }
  /* what it covers: the body it is made on, and what its hanging hem hangs over */
  const hm = opt.hem; let y0 = 9; if (hm) for (let i = 0; i < nv; i++) if (T[i] > 0 && hm.test(i)) y0 = min(y0, FP[i * 3 + 1]);
  for (let i = 0; i < nv; i++) {
    if (T[i] > 0) o.under[i] = max(o.under[i], opt.kind && opt.kind(i) || (opt.open || hm && FP[i * 3 + 1] < y0 + .5 ? 3 : 1));
    else if (hm && FP[i * 3 + 1] < y0 + .02 && FP[i * 3 + 1] > y0 - hm.len && F.arm[i] < .1 && F.hand[i] < .02) {
      o.under[i] = 3;
    }
  }
  /* edges used by one triangle only are the cloth's open edges */
  const E = new Map(), i0 = o.ix.length;
  for (let t = 0; t < tris.length; t += 3) {
    if ((t & 1023) == 0 && outLate()) yield;
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    if (!(T[a] > 0 && T[b] > 0 && T[c] > 0)) continue;
    o.ix.push(outer(a), outer(b), outer(c));
    for (let k = 0; k < 3; k++) {
      const u = k == 0 ? a : k == 1 ? b : c, v = k == 0 ? b : k == 1 ? c : a, w = k == 0 ? c : k == 1 ? a : b;
      const key = u < v ? u * nv + v : v * nv + u, e = E.get(key); if (e) e.n++; else E.set(key, {u, v, w, n: 1});
    }
  }
  const lt = o.ix.slice(i0), P = o.p, M = own.length; let even = null;
  for (const e of E.values()) if (e.n == 1) { o.cv.delete(map[e.u]); o.cv.delete(map[e.v]) }   // open edges do not cover
  /* cloth does not follow every dip of the body: smooth the layer (it bridges the hollows of the chest, the small of
     the back, the armpits), never letting it sink below most of its thickness. Flat arrays, no garbage. */
  if (opt.smooth && M) {
    const loc = new Int32Array(o.mat.length).fill(-1); for (let j = 0; j < M; j++) loc[map[own[j]]] = j;
    const deg = new Int32Array(M + 1);
    for (let t = 0; t < lt.length; t++) deg[loc[lt[t]] + 1] += 2;
    for (let j = 0; j < M; j++) deg[j + 1] += deg[j];
    const adj = new Int32Array(deg[M]), fill = deg.slice(0, M);
    for (let t = 0; t < lt.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = loc[lt[t + k]], b = loc[lt[t + (k + 1) % 3]], c = loc[lt[t + (k + 2) % 3]];
      adj[fill[a]++] = b; adj[fill[a]++] = c;
    }
    const bnd = new Uint8Array(M); for (const e of E.values()) if (e.n == 1) { bnd[loc[map[e.u]]] = 1; bnd[loc[map[e.v]]] = 1 }
    /* the open edge's own neighbours along it: an edge cut along body triangles zigzags, so it is smoothed along
       itself (a clean neckline, cuff or hem), not pulled in toward the cloth */
    const bn = new Int32Array(M * 2).fill(-1);
    for (const e of E.values()) if (e.n == 1) {
      const a = loc[map[e.u]], b = loc[map[e.v]];
      if (bn[a * 2] < 0) bn[a * 2] = b; else bn[a * 2 + 1] = b;
      if (bn[b * 2] < 0) bn[b * 2] = a; else bn[b * 2 + 1] = a;
    }
    /* the open edge also takes its shape changes (sex, build) from a stretch of the edge around it, so a body shape
       that moves neighbouring vertices differently cannot put the zigzag back */
    o.mB = o.mB || new Map();
    for (let j = 0; j < M; j++) {
      if (!bnd[j] || bn[j * 2] < 0) continue;
      const L = [own[j]];
      for (const s0 of [bn[j * 2], bn[j * 2 + 1]]) { let pv = j, c = s0; for (let st = 0; st < 3 && c >= 0 && c != j; st++) { L.push(own[c]); const nx = bn[c * 2] == pv ? bn[c * 2 + 1] : bn[c * 2]; pv = c; c = nx } }
      o.mB.set(map[own[j]], L);
    }
    const X = new Float32Array(M * 3), Y = new Float32Array(M * 3), EK = opt.env ? new Float32Array(M) : null;
    if (EK) for (let j = 0; j < M; j++) EK[j] = opt.envK(own[j]);
    for (let j = 0; j < M; j++) { const v = map[own[j]]; X[j * 3] = P[v * 3]; X[j * 3 + 1] = P[v * 3 + 1]; X[j * 3 + 2] = P[v * 3 + 2] }
    /* a loose layer keeps its distance from a smoothed body, so small bumps of the body under it never show through */
    let SB = null;
    if (opt.lo) {
      SB = new Float32Array(M * 3), Y.fill(0);
      for (let j = 0; j < M; j++) { const i = own[j]; SB[j * 3] = FP[i * 3]; SB[j * 3 + 1] = FP[i * 3 + 1]; SB[j * 3 + 2] = FP[i * 3 + 2] }
      for (let it = 0; it < 10; it++) {
        for (let j = 0; j < M; j++) {
          const s0 = deg[j], s1 = deg[j + 1], k = 1 / max(1, s1 - s0); let x = 0, y = 0, z = 0;
          for (let q = s0; q < s1; q++) { const r = adj[q] * 3; x += SB[r]; y += SB[r + 1]; z += SB[r + 2] }
          if (s1 == s0) { x = SB[j * 3]; y = SB[j * 3 + 1]; z = SB[j * 3 + 2] } else { x *= k; y *= k; z *= k }
          Y[j * 3] = SB[j * 3] + (x - SB[j * 3]) * .6; Y[j * 3 + 1] = SB[j * 3 + 1] + (y - SB[j * 3 + 1]) * .6; Y[j * 3 + 2] = SB[j * 3 + 2] + (z - SB[j * 3 + 2]) * .6;
        }
        SB.set(Y);
      }
    }
    for (let it = 0; it < opt.smooth; it++) {
      if (outLate()) yield;
      for (let j = 0; j < M; j++) {
        const s0 = deg[j], s1 = deg[j + 1], cnt = s1 - s0;
        if (!cnt) { Y[j * 3] = X[j * 3]; Y[j * 3 + 1] = X[j * 3 + 1]; Y[j * 3 + 2] = X[j * 3 + 2]; continue }
        let x = 0, y = 0, z = 0, k = 1 / cnt, l = .6;
        const e0 = bn[j * 2], e1 = bn[j * 2 + 1];
        if (bnd[j] && e0 >= 0 && e1 >= 0) { x = X[e0 * 3] + X[e1 * 3]; y = X[e0 * 3 + 1] + X[e1 * 3 + 1]; z = X[e0 * 3 + 2] + X[e1 * 3 + 2]; k = .5; l = .5 }
        else { for (let q = s0; q < s1; q++) { const r = adj[q] * 3; x += X[r]; y += X[r + 1]; z += X[r + 2] } if (bnd[j]) l = .25 }
        let qx = X[j * 3] + (x * k - X[j * 3]) * l, qy = X[j * 3 + 1] + (y * k - X[j * 3 + 1]) * l, qz = X[j * 3 + 2] + (z * k - X[j * 3 + 2]) * l;
        const i = own[j], nx = FN[i * 3], ny = FN[i * 3 + 1], nz = FN[i * 3 + 2];
        /* never sinking below most of its thickness (a loose layer: measured from the smoothed body, and never closer than 4 mm to the real one) */
        const B_ = SB || FP, o_ = SB ? j * 3 : i * 3, lo = T[i] * (opt.lo || .75);
        let d = (qx - B_[o_]) * nx + (qy - B_[o_ + 1]) * ny + (qz - B_[o_ + 2]) * nz;
        if (d < lo) { qx += nx * (lo - d); qy += ny * (lo - d); qz += nz * (lo - d) }
        if (SB) { d = (qx - FP[i * 3]) * nx + (qy - FP[i * 3 + 1]) * ny + (qz - FP[i * 3 + 2]) * nz; if (d < .004) { qx += nx * (.004 - d); qy += ny * (.004 - d); qz += nz * (.004 - d) } }
        /* loose cloth rests on the body's envelope (14c): it bridges the hollows instead of showing the anatomy */
        if (EK && EK[j] > 0) { const q = envPush(opt.env, [qx, qy, qz], T[i] * (opt.envT ?? 1), EK[j]); qx = q[0]; qz = q[2] }
        Y[j * 3] = qx; Y[j * 3 + 1] = qy; Y[j * 3 + 2] = qz;
      }
      X.set(Y);
    }
    /* a hem is cut level: the edge of the body's triangles went up and down by a finger's width */
    if (opt.hem && opt.hem.y) for (let j = 0; j < M; j++) if (bnd[j] && opt.hem.test(own[j])) { X[j * 3 + 1] = opt.hem.y; if (EK) { const q = envPush(opt.env, [X[j * 3], X[j * 3 + 1], X[j * 3 + 2]], T[own[j]] * (opt.envT ?? 1), 1); X[j * 3] = q[0]; X[j * 3 + 2] = q[2] } }
    for (let j = 0; j < M; j++) { const v = map[own[j]]; P[v * 3] = X[j * 3]; P[v * 3 + 1] = X[j * 3 + 1]; P[v * 3 + 2] = X[j * 3 + 2] }
    /* cloth that now hangs well off the body point it was made from (bridging the seat, the small of the back) moves
       with the body right under where it hangs: its weights and shape changes come from the nearest few body points */
    if (EK) {
      const GR = F.grR || (F.grR = garGrid(F, F.P, i => F.hand[i] < .05 && !(F.head[i] > .5 && F.P[i * 3 + 1] > 1.55)));
      for (let j = 0; j < M; j++) {
        if (!EK[j]) continue;
        const i = own[j], v = map[i], q = [X[j * 3], X[j * 3 + 1], X[j * 3 + 2]], d = len(sub(q, madd(bodyP(F, i), bodyN(F, i), T[i]))), k = smooth(.004, .02, d);
        if (k <= 0) continue;
        const L = garNear(GR, q, 5), mix = [[1 - k, ...bodyWB(F, i)]];
        let tw = 0; for (const [dd] of L) tw += 1 / (dd + 1e-5) ** 2;
        for (const [dd, b] of L) mix.push([k / (dd + 1e-5) ** 2 / tw, ...bodyWB(F, b)]);
        const [W, B] = wbMix(mix.map(([f, w, b]) => [f, w.map(x => x / 255), b]));
        for (let t = 0; t < 4; t++) { o.w[v * 4 + t] = W[t]; o.b[v * 4 + t] = B[t] }
        if (k > .5) o.mB.set(v, L.map(x => x[1]));
      }
      /* over the seat a coat is one piece of cloth: a leg swung back takes all of it along, not its own half */
      for (let j = 0; j < M; j++) {
        if ((j & 255) == 0 && outLate()) yield;
        const v = map[own[j]], k = EK[j] * smooth(1.08, .98, X[j * 3 + 1]) * smooth(.05, -.05, X[j * 3 + 2]); if (k <= 0) continue;
        /* the bones and the shape changes of all the seat under it, from hip to hip: on a rounder body or in a crouch the
           cloth goes out as a whole, not less in the middle, where the body itself does */
        const L = []; for (const dx of [-.07, -.035, 0, .035, .07]) for (const [, b] of garNear(GR, [X[j * 3] + dx, X[j * 3 + 1], X[j * 3 + 2]], 3)) L.push(b);
        const W0 = [0, 1, 2, 3].map(t => o.w[v * 4 + t] / 255), B0 = [0, 1, 2, 3].map(t => o.b[v * 4 + t]), mix = [[1 - k, W0, B0]];
        for (const b of L) { const [w, bb] = bodyWB(F, b); mix.push([k / L.length, w.map(x => x / 255), bb]) }
        if (k > .2) o.mB.set(v, L);
        const [w, b] = wbMix(mix), l = w.reduce((a, x, t) => a + (b[t] == 11 ? x : 0), 0), r = w.reduce((a, x, t) => a + (b[t] == 14 ? x : 0), 0);
        let W = w, B = b; if (l + r > 0) {/* and a leg swung back takes all of it along, not its own half */
          const m = (l + r) / 2, o2 = [0, 1, 2, 3].filter(t => b[t] != 11 && b[t] != 14 && w[t] > 0).slice(0, 2); W = [lerp(l, m, .75 * k), lerp(r, m, .75 * k), ...o2.map(t => w[t])]; B = [11, 14, ...o2.map(t => b[t])] }
        const s = W.reduce((a, x) => a + x, 0) / 255; for (let t = 0; t < 4; t++) { o.w[v * 4 + t] = (W[t] || 0) / s; o.b[v * 4 + t] = B[t] || 0 }
      }
      if (outLate()) yield;
      /* and so it does on a heavy or a thin body: out as far as that body's own envelope, and hanging from it */
      even = yield* evenList(o, lt, own.map(i => map[i]), v => bnd[loc[v]] ? 0 : EK[loc[v]]); evenOut(even, P, 3);
      yield* fitEnds(o, F, 'rest', own.map(i => map[i]), {E: opt.env, box: opt.box, k: v => EK[loc[v]], most: .03});
      evenOut(even, o.mX, 15); yield* bellyLight(o, lt, own.map(i => map[i]));
      { const B = new Map([...o.bl].map(([v, x]) => [v, [x]])); evenOut(even, B, 1); for (const [v, x] of B) o.bl.set(v, x[0]) }
    }
  }
  if (outLate()) yield;
  if (opt.smooth || fold) obNormalsOf(o, lt, own.map(i => map[i]));
  if (outLate()) yield;
  if (fold) {
    let c_ = 0;
    for (const i of own) {
      if ((++c_ & 511) == 0 && outLate()) yield; const v = map[i], d0 = D(bodyP(F, i)) + fold * .5; for (let k = 0; k < 3; k++) P[v * 3 + k] += o.n[v * 3 + k] * d0 }
    if (outLate()) yield;
    obNormalsOf(o, lt, own.map(i => map[i]));
  }
  if (even) { evenOut(even, o.n, 3); for (const e of even) { const v = e.v * 3, l = hypot(o.n[v], o.n[v + 1], o.n[v + 2]) || 1; for (let k = 0; k < 3; k++) o.n[v + k] /= l } }
  if (outLate()) yield;
  /* open edges: a rolled edge back toward the skin, or (on a hem) a hanging skirt */
  const hem = opt.hem, cols = new Map(), sk = [];
  const col = i => {
    let c = cols.get(i); if (c) return c;
    const R = hem.rows || 4, p = [o.p[map[i] * 3], o.p[map[i] * 3 + 1], o.p[map[i] * 3 + 2]], n = bodyN(F, i), h = norm([n[0], 0, n[2]]), m = map[i] * 4, w = [0, 1, 2, 3].map(k => o.w[m + k]), b = [0, 1, 2, 3].map(k => o.b[m + k]);
    c = [map[i]];
    const E = opt.env, a0 = E ? atan2(p[0], p[2] - envCz(E, p[1])) : 0;
    let rp = E ? hypot(p[0], p[2] - envCz(E, p[1])) : 0;
    for (let j = 1; j <= R; j++) {
      const f = j / R, L = hem.len * f;
      let q = add(p, [h[0] * hem.flare * L, -L, h[2] * hem.flare * L]);
      /* a gentle wave round the hem so it does not read as a stiff ring */
      const wv = (n3(p[0] * 14, j * .3, p[2] * 14) - .5) * .02 * f;
      q = madd(q, h, wv);
      if (E) {/* it hangs over the hips, buttocks and thighs (the envelope, 14c), and never tucks back in going down */
        const cz = envCz(E, q[1]), r = max(rp, envAt(E, q[1], a0) + (hem.ease ?? .012)), r0 = hypot(q[0], q[2] - cz);
        if (r0 < r) q = [sin(a0) * r, q[1], cz + cos(a0) * r];
        rp = max(r, r0);
      }
      { const mb = o.mB && o.mB.get(map[i]), mx = o.mX.get(map[i]); if (mb) o.mB.set(o.mat.length, mb); if (mx) o.mX.set(o.mat.length, mx) }   // the shape changes of the edge it is sewn to, all the way down
      /* it goes with the edge it is sewn to, and falls from there over the thighs, as one piece of cloth (13b-hang) */
      if (hem.len > .04) o.hg.set(o.mat.length, [...sub(q, p), f]);   // (a vest's turned-up edge is too short to hang: a raised thigh flicked it out)
      o.bl.set(o.mat.length, 0);
      c.push(obV(o, q, norm([h[0], hem.flare * .7, h[2]]), w, b, i, mat, min(1, (opt.tip ? opt.tip(i) : 0) + f * (hem.loose ?? .5)), 0, 0, f)); if (j < R) o.cv.add(c[c.length - 1]);
    }
    cols.set(i, c); return c;
  };
  const rim = (i, depth) => {
    if (inn[i] >= 0) return inn[i];
    /* back toward the skin from the (smoothed) edge itself, so the roll follows the clean line */
    const m = map[i], p = [o.p[m * 3], o.p[m * 3 + 1], o.p[m * 3 + 2]], n = bodyN(F, i), [w, b] = bodyWB(F, i);
    const r = inn[i] = obV(o, madd(p, n, -T[i] * (1 - depth)), n, w, b, i, mat, 0, 0, 0, 0, .55);
    if (o.mB && o.mB.has(m)) o.mB.set(r, o.mB.get(m)); if (o.mX.has(m)) o.mX.set(r, o.mX.get(m));
    return r;
  };
  let c_ = 0;
  for (const e of E.values()) {
    if ((++c_ & 2047) == 0 && outLate()) yield;
    if (e.n != 1) continue;
    const {u, v, w} = e;
    if (hem && hem.test(u) && hem.test(v)) {
      const A = col(u), B = col(v);
      for (let j = 0; j < A.length - 1; j++) sk.push(B[j], A[j], A[j + 1], B[j], A[j + 1], B[j + 1]);   // across the edge from its triangle: the other way round
      continue;
    }
    if (opt.rim === false) continue;
    const a = map[u], b = map[v], c = rim(v, opt.rim ?? .2), d = rim(u, opt.rim ?? .2);
    /* the rolled edge faces away from the cloth it closes */
    const pm = mix3(bodyP(F, u), bodyP(F, v), .5), out = sub(pm, bodyP(F, w)), q = norm(out);
    for (const x of [c, d]) { const nn = norm(add(mul(q, .8), [o.n[x * 3] * .4, o.n[x * 3 + 1] * .4, o.n[x * 3 + 2] * .4])); o.n[x * 3] = nn[0]; o.n[x * 3 + 1] = nn[1]; o.n[x * 3 + 2] = nn[2] }
    o.ix.push(b, a, d, b, d, c);
  }
  /* the skirt gets its own smooth normals; the cloth above keeps the body's */
  if (outLate()) yield;
  if (sk.length) { obNormalsOf(o, sk, [...cols.values()].flatMap(c => c.slice(1))); for (const v of sk) o.ix.push(v) }
  void i0;
  return v0;
}

/* ---------- layers that move together ----------
   Something lying on a garment (a scarf, a bound neckline, a hood on the back) takes its bone weights and its shape
   changes from the cloth right under it. With weights of its own the two part as the back bends, and one comes up
   through the other. secs: [first vertex, how many, a point of the piece]: a cross-section moves as one, so it keeps
   its shape. band: they lie side by side round a neck: one body's shape changes run smoothly along it.
   top: the garment's covering vertices. Out of reach of the cloth (the scarf's upper roll) it keeps its own. */
function* rideOn(o, secs, top, band) {
  const P = o.p, K = 6, Ms = [];
  for (const [v0, n, p] of secs) {
    if (outLate()) yield;
    const L = [];   // the nearest K, nearest first
    for (const v of top) {
      const dy = P[v * 3 + 1] - p[1]; if (dy > .1 || dy < -.1) continue;
      const d = (P[v * 3] - p[0]) ** 2 + dy * dy + (P[v * 3 + 2] - p[2]) ** 2; if (d > .01 || L.length == K && d >= L[K - 1][0]) continue;
      let k = L.length < K ? L.length : K - 1; while (k > 0 && L[k - 1][0] > d) { L[k] = L[k - 1]; k-- } L[k] = [d, v];
    }
    if (!L.length) continue;
    const k = smooth(.09, .05, sqrt(L[0][0])); if (!k) continue;
    let t = 0; for (const x of L) t += x[2] = 1 / (x[0] + 1e-4);
    const [W, B] = wbMix([[1 - k, o.w.slice(v0 * 4, v0 * 4 + 4), o.b.slice(v0 * 4, v0 * 4 + 4)], ...L.map(([, v, w]) => [k * w / t, o.w.slice(v * 4, v * 4 + 4), o.b.slice(v * 4, v * 4 + 4)])]);
    /* its shape changes: the cloth's, fading into its own the further off it is, the same for all of the cross-section */
    const M = new Float64Array(15), M0 = morOf(o, v0); for (const [, v, w] of L) { const m = morOf(o, v); for (let q = 0; q < 15; q++) M[q] += m[q] * w / t }
    const kk = smooth(.3, .7, k); for (let q = 0; q < 15; q++) M[q] = lerp(M0[q], M[q], kk);
    for (let i = v0; i < v0 + n; i++) { for (let j = 0; j < 4; j++) { o.w[i * 4 + j] = W[j]; o.b[i * 4 + j] = B[j] } if (kk > 0 || band) o.mX.set(i, M) } Ms.push([v0, n, M]);
  }
  if (band) for (let it = 0; it < 6; it++) { const Q = Ms.map(([, , M], i) => { const a = Ms[max(0, i - 1)][2], b = Ms[min(Ms.length - 1, i + 1)][2]; return M.map((x, k) => (a[k] + 2 * x + b[k]) / 4) }); Q.forEach((q, i) => { Ms[i][2] = q; for (let v = Ms[i][0]; v < Ms[i][0] + Ms[i][1]; v++) o.mX.set(v, q) }) }
}

/* ---------- a band round the neck (collars, the scarf's wraps) ----------
   yAt(a): height of the band's middle at angle a; hh: half height; th: thickness; off: gap off the body;
   E: the envelope it lies on (yAt: neckTop, 14c), or ring(a): the edge it is sewn round; from/to: the angles it covers (a full ring when omitted); bump(a): extra puff; nb: neck share of the skinning */
function neckBand(o, F, s) {
  const S = s.seg || 64, C = 10, v0 = o.mat.length, i0 = o.ix.length, a0 = s.from ?? -PI, a1 = s.to ?? PI, full = s.from == null;
  const rows = [];
  for (let k = 0; k <= S; k++) {
    if (full && k == S) { rows.push(rows[0]); break }
    const a = lerp(a0, a1, k / S), y = s.yAt(a), ek = full ? 1 : smooth(0, .16, min(k / S, 1 - k / S)), hh = s.hh * (1 + (s.puff ? s.puff(a) : 0)) * lerp(.3, 1, ek), th = s.th * (1 + (s.puff ? s.puff(a) * .8 : 0)) * lerp(.35, 1, ek);   /* an open band (a collar) rolls down at its ends instead of stopping square */
    /* the widest the body reaches over the band's height */
    let r = envAt(s.E, y, a), bi = -1, cz = envCz(s.E, y);
    const rc = r + s.off + th, u = [sin(a), 0, cos(a)];
    const nb = s.nb ? s.nb(y) : clamp((y - 1.43) / .12), [W, B] = wbMix([[nb, [255, 0, 0, 0], [3, 0, 0, 0]], [1 - nb, [255, 0, 0, 0], [2, 0, 0, 0]]]);
    const row = [], q0 = s.ring && s.ring(a);
    for (let c = 0; c < C; c++) {
      /* a rounded, slightly flattened cross-section: the band lies against the neck */
      const t = c / C * TAU, cu = cos(t), cv = sin(t), sx = pow(abs(cu), .7) * Math.sign(cu), sy = pow(abs(cv), .7) * Math.sign(cv);
      const p = q0 ? [q0[0] + u[0] * sx * th, q0[1] + sy * hh, q0[2] + u[2] * sx * th] : [u[0] * (rc + sx * th), y + sy * hh, cz + u[2] * (rc + sx * th)];
      row.push(obV(o, p, [u[0] * cu, cv, u[2] * cu], W, B, bi, s.mat, 0, s.vr ?? .5, c / C, k / S, cu < -.2 ? .6 : 1));
    }
    rows.push(row);
  }
  for (let k = 0; k < rows.length - 1; k++) for (let c = 0; c < C; c++) { const a = rows[k][c], b = rows[k][(c + 1) % C], d = rows[k + 1][c], e = rows[k + 1][(c + 1) % C]; o.ix.push(a, e, b, a, d, e) }
  /* open ends: closed with a fan */
  if (!full) for (const R of [rows[0], rows[rows.length - 1]]) { for (let c = 1; c < C - 1; c++) o.ix.push(R[0], R[c], R[c + 1]) }
  obNormals(o, v0, i0);
  /* a collar or a rolled hood moves with the body right under it: each cross-section as one piece, so it stays round */
  for (let k = 0; k <= S; k++) { const a = lerp(a0, a1, k / S), y = s.yAt(a); if (!full || k < S) blendSec(o, F, rows[k][0], C, [sin(a) * envAt(s.E, y, a), y, envCz(s.E, y) + cos(a) * envAt(s.E, y, a)]) }
  return rows.slice(0, full ? S : S + 1).map(r => { const q = r[C >> 1] * 3; return [r[0], C, [o.p[q], o.p[q + 1], o.p[q + 2]]] });   // its cross-sections, for rideOn
}

/* the upper edge of a closed tent (14c), as a neckBand's ring: a point on it for each angle */
function ringOf(o, T) {
  const n = T.C, P = Array.from({length: n}, (_, c) => { const v = T.out[T.at(c, 0)] * 3; return [o.p[v], o.p[v + 1], o.p[v + 2]] });
  for (let it = 0; it < 4; it++) { const Q = P.map((p, c) => p.map((x, k) => (P[(c + n - 1) % n][k] + 2 * x + P[(c + 1) % n][k]) / 4)); Q.forEach((q, c) => P[c] = q) }
  return a => { const f = ((a / TAU % 1) + 1) % 1 * n, c = floor(f) % n; return mix3(P[c], P[(c + 1) % n], f - floor(f)) };
}

/* ---------- the scarf ----------
   Two wraps of thick knit round the neck, lower and wider in front, a knot to one side, and two flat ends hanging
   over the chest with a fringe, built on the actual neck and chest of the body (owner msg 84: "look like a real
   scarf"; the old one was a single tube hanging down the chest and read as something else) */
/* The scarf (rebuilt for owner msgs 83/84: "make sure the scarf actually looks like a scarf"): a long, wide knit
   scarf wound twice round the neck, covering it from the collar to under the jaw, one end
   hanging down the left of the chest and the other thrown back, hanging down the back; both ends wide and flat,
   fringed. Nothing hangs down the middle of the chest. Built on this body's neck and chest (its envelope, 14c), over
   whatever is worn: out(y) is how far the clothes under it stand off the body at height y. */
function* scarfMesh(o, F, E, out) {
  /* it covers the neck all round, from the collar to under the jaw */
  for (let i = 0; i < F.nv; i++) if (F.arm[i] < .15 && F.hand[i] < .02) { const p = bodyP(F, i), b = (1 - cos(atan2(p[0], p[2]))) * .5; if (p[1] > lerp(1.462, 1.485, b) && p[1] < lerp(1.53, 1.555, b) && hypot(p[0], p[2]) < .1) o.under[i] = 4 }
  const EN = F.envN, secs_ = [];   // secs_: [first vertex, how many, the body point under them]
  /* the body's outline, per height, with the arms out and hanging, and the clothes on it */
  const wide = (y, a) => max(envAt(EN, y, a), envAt(F.envN2, y, a)) + out(y), SEG = 72, ROWS = 18, front = a => (1 + cos(a)) * .5;
  /* The part round the neck is one piece of knit from the collarbones to under the jaw, lying on the neck all the way:
     never a tube standing off it. The turns of the scarf are the folds in it: a deep crease running round between the
     two of them, crossing over at one side, and softer ones in each. It is skinned as the neck under it is, so it bends
     and squeezes with the neck in any pose. */
  const nk = new Float32Array(SEG), lo = new Float32Array(SEG), hi = new Float32Array(SEG), T = new Float32Array(SEG);
  for (let k = 0; k < SEG; k++) {
    const a = k / SEG * TAU - PI; let r = 0; for (let y = 1.53; y < 1.56; y += .01) r = max(r, envAt(EN, y, a)); nk[k] = r;
    /* down to where the shoulders (or the chest, and what is worn on them) come out as wide as the scarf */
    let y = 1.54; const y0 = lerp(1.484, 1.452, front(a)); while (y > y0 && wide(y, a) < r + .034 + .014 * abs(sin(a))) y -= .002; lo[k] = y; hi[k] = lerp(1.592, 1.552, front(a));
  }
  for (const A of [nk, lo]) for (let n = 0; n < 5; n++) { for (let k = 0; k < SEG; k++) T[k] = (A[(k + SEG - 1) % SEG] + 2 * A[k] + A[(k + 1) % SEG]) / 4; A.set(T) }
  const v0_ = o.mat.length, i0_ = o.ix.length;
  for (let k = 0; k < SEG; k++) {
    const a = k / SEG * TAU - PI, da = (((a - .5 + PI) % TAU + TAU) % TAU) - PI, bun = exp(-da * da / .1), cr = .52 + .2 * sin(a - .9);
    for (let r = 0; r < ROWS; r++) {
      /* s: from the lower edge, tucked in against the shoulders, over the outside, to the upper edge against the neck */
      const s = r / (ROWS - 1), y = lerp(lo[k], hi[k], smooth(0, 1, s) * .5 + s * .5), e = pow(sin(PI * clamp(s, .0, 1)), .45);
      const u = s < cr ? s / cr : (s - cr) / (1 - cr), roll = pow(max(0, sin(PI * clamp(u))), .6), low = s < cr ? 1 : 0;
      const th = e * (.007 + roll * (low ? .019 + .012 * bun + .004 * front(a) : .015) + .0022 * sin(s * 21 + a * 2 + 1.5 * sin(a * 3)) + .003 * (n3(a * 3.1, s * 5, 1.7) - .5));
      const y_ = y - (low ? .006 : .003) * roll, yE = min(y_, 1.555)/* (higher up the nape there is no more neck to read: the edge there ran in through the head and came out at a woman's chin) */, base = max(envAt(EN, yE, a), lerp(nk[k], envAt(EN, yE, a), smooth(.3, .9, s))), rr = min(base, nk[k] + .02) + min(out(y_), .02) * (1 - smooth(.2, .6, s)) + .003 + th, cz = envCz(EN, yE);
      const v = obV(o, [sin(a) * rr, y_, cz + cos(a) * rr], [sin(a), 0, cos(a)], [255, 0, 0, 0], [3, 0, 0, 0], -1, 22, 0, .5, s * 1.3, a / TAU + .5, .62 + .38 * roll);
      if (r > 2 && r < ROWS - 2) o.cv.add(v);
    }
  }
  const at = (k, r) => v0_ + (k % SEG) * ROWS + r;
  for (let k = 0; k < SEG; k++) for (let r = 0; r < ROWS - 1; r++) { const A = at(k, r), B = at(k + 1, r), C = at(k, r + 1), D = at(k + 1, r + 1); o.ix.push(A, B, D, A, D, C) }
  obNormals(o, v0_, i0_);
  /* skinned like the skin under it, a patch at a time; of the head it takes only a part, so a turned face slides in it.
     Both the bones and the shape changes are evened out round the neck: taken point by point from under the jaw, where a
     finger's width lies between the throat and the chin, single points of the upper edge came up through the skin */
  const near = [], WD = [];
  for (let k = 0; k < SEG; k++) for (let r = 0; r < ROWS; r++) {
    const v = at(k, r), a = k / SEG * TAU - PI, y = o.p[v * 3 + 1], q = [sin(a) * nk[k], y, envCz(EN, min(y, 1.555)) + cos(a) * nk[k]], L = nearMs(F, q, 14), D = new Float32Array(5); near.push(L); WD.push(D);   // D: chest, neck, head, back, the rest (to the chest)
    for (const i of L) { const [w, b] = bodyWB(F, i); for (let j = 0; j < 4; j++) if (w[j]) D[b[j] == 3 ? 1 : b[j] == 4 || b[j] == 17 ? 2 : b[j] == 1 ? 3 : b[j] == 2 ? 0 : 4] += w[j] / 255 / L.length }
    D[0] += D[4]; D[4] = 0; const h = D[2] * .55; D[2] -= h; D[1] += h;
    if (!L.length) D[1] = 1;
  }
  for (let k = 0; k < SEG; k++) for (let r = 0; r < ROWS; r++) {
    const v = at(k, r), D = [0, 0, 0, 0], L = []; let t = 0;
    for (let dk = -4; dk <= 4; dk++) for (let dr = -2; dr <= 2; dr++) { const rr = r + dr; if (rr < 0 || rr >= ROWS) continue; const q = ((k + dk + SEG) % SEG) * ROWS + rr, w = (5 - abs(dk)) * (3 - abs(dr)); t += w; for (let j = 0; j < 4; j++) D[j] += WD[q][j] * w; if (!dr && !(dk % 2)) L.push(...near[q]) }
    const s = D[0] + D[1] + D[2] + D[3] || 1; [2, 3, 4, 1].forEach((b, j) => { o.w[v * 4 + j] = D[j] / s * 255; o.b[v * 4 + j] = b });
    if (L.length) (o.mB = o.mB || new Map()).set(v, L);
    /* its upper edge lies in the hollow under the jaw: held in front of the clothes, not of the throat */
    o.br.set(v, smooth(.7, .95, r / (ROWS - 1)) * smooth(.3, .6, front(k / SEG * TAU - PI)));
  }
  /* round a thicker or a thinner neck it lies just as close */
  { const vs = []; for (let v = v0_; v < o.mat.length; v++) vs.push(v); yield* fitEnds(o, F, 'neck', vs, {most: .03}); }
  const at_ = a => lo[round((a + PI) / TAU * SEG) % SEG];
  /* the ends: wide flat knit lying on the chest or the back, hanging from under the lower roll */
  const end = (a0, a1, y0, L, w, lay) => {
    const S = 16, v0 = o.mat.length, i0 = o.ix.length, th = .012, dy = L / S, secs = [];
    let rp = 0, last = null; const top_ = [];   // top_: where it hangs from
    for (let s = 0; s <= S; s++) {
      const f = s / S, y = y0 - f * L, a = lerp(a0, a1, f) + .025 * sin(f * 4.2 + lay), cz = envCz(E, y);
      /* it lies on whatever it hangs over, never tucking back in faster than knit hangs */
      let r = max(envAt(E, y, a), envAt(F.envS, y, a)) + out(y) + th * .6 + .003 + .008 * lay; r = s ? max(r, rp - .12 * dy) : r; rp = r;
      const n = [sin(a), 0, cos(a)], t0 = [cos(a), 0, -sin(a)], tw = .22 * sin(f * 3.1 + lay * 2), t = norm(add(mul(t0, cos(tw)), mul(n, sin(tw) * .4)));
      const c = [n[0] * r, y, cz + n[2] * r], ww = w * (.78 + .22 * smooth(0, .35, f)), nb = y > 1.4 ? .2 : 0;
      const [W, B] = wbMix([[1 - nb - (y < 1.2 ? .25 : 0), [255, 0, 0, 0], [2, 0, 0, 0]], [nb, [255, 0, 0, 0], [3, 0, 0, 0]], [y < 1.2 ? .25 : 0, [255, 0, 0, 0], [1, 0, 0, 0]]]);
      const tip = smooth(.25, 1, f) * .55, sec = [];
      for (let k = 0; k < 12; k++) {
        const g = k / 12 * TAU, cx = cos(g), cy = sin(g), soft = 1 - .35 * cx * cx;
        const px = add(c, add(mul(t, cx * ww * .5), mul(n, cy * th * .5 * soft + .002 * sin(cx * 9 + f * 13))));
        if (s) o.hg.set(o.mat.length, [...sub(px, top_[k]), f]); else top_.push(px);
        sec.push(obV(o, px, norm(add(mul(t, cx * .3), mul(n, cy))), W, B, -1, 22, tip, .5, k / 12, f * L * 2.5)); if (cy > .5) o.cv.add(sec[sec.length - 1]);
      }
      { const rb = envAt(E, y, a); secs_.push([sec[0], 12, [n[0] * rb, y, cz + n[2] * rb]]) }
      secs.push(sec); last = {c, t, n, ww, W, B, tip};
    }
    for (let s = 0; s < S; s++) for (let k = 0; k < 12; k++) { const a = secs[s][k], b = secs[s][(k + 1) % 12], c = secs[s + 1][k], d = secs[s + 1][(k + 1) % 12]; o.ix.push(a, b, d, a, d, c) }
    const E0 = secs[0], E1 = secs[S]; for (let k = 1; k < 11; k++) { o.ix.push(E1[0], E1[k + 1], E1[k]); o.ix.push(E0[0], E0[k], E0[k + 1]) }
    obNormals(o, v0, i0);
    /* fringe: a short comb of strands (cut in the shader from the across/along coordinates), on both faces */
    const {c, t, n, ww, W, B, tip} = last, hang = (x, d) => o.hg.set(o.mat.length, [...sub(madd(madd(c, t, x * ww * .5), [0, -1, 0], d), top_[x < 0 ? 6 : 0]), 1]); secs_.push([o.mat.length, 8, secs_[secs_.length - 1][2]]);
    for (const sd of [1, -1]) {
      const q = (x, d) => add(add(c, mul(t, x * ww * .5)), add(mul(n, sd * .004), [0, -d, 0])), nn = mul(n, sd);
      hang(-.96, 0); const a = obV(o, q(-.96, 0), nn, W, B, -1, 23, tip, .5, 0, 0); hang(.96, 0); const b = obV(o, q(.96, 0), nn, W, B, -1, 23, tip, .5, 1, 0);
      hang(1, .036); const cc = obV(o, q(1, .036), nn, W, B, -1, 23, min(1, tip + .2), .5, 1, 1); hang(-1, .036); const d = obV(o, q(-1, .036), nn, W, B, -1, 23, min(1, tip + .2), .5, 0, 1);
      triFace(o, a, b, cc, nn); triFace(o, a, cc, d, nn);
    }
  };
  end(.5, .44, at_(.5) + .012, .37, .088, 0);             // the front end, down the left of the chest
  end(PI + .5, PI + .42, at_(.5 - PI) + .012, .3, .082, 1);     // the back end, thrown over: down the back, right of the spine
  /* the rolls and ends move with the body right under them (its shape changes too), a cross-section at a time */
  for (const [v, n, p] of secs_) blendSec(o, F, v, n, p);
  return secs_.map(([v, n]) => { const c = [0, 0, 0]; for (let i = v; i < v + n; i++) for (let k = 0; k < 3; k++) c[k] += o.p[i * 3 + k] / n; return [v, n, c] });
}

/* ---------- ghillie strips: burlap and jute hanging from the suit ---------- */
function* ghillieStrips(o, F, tris, ok, count, seed, clear) {   // clear(p): no strip may start or hang here (a scarf lies there)
  const r = rng(seed), area = [], tl = [];
  let tot = 0;
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    if (!(ok(a) && ok(b) && ok(c))) continue;
    const A = len(cross(sub(bodyP(F, b), bodyP(F, a)), sub(bodyP(F, c), bodyP(F, a)))) * .5;
    tot += A; area.push(tot); tl.push(t);
  }
  if (!tot) return;
  for (let s = 0; s < count; s++) {
    if ((s & 63) == 0) yield;
    /* a random point on the covered body, weighted by area */
    const x = r() * tot; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (area[m] < x) lo = m + 1; else hi = m }
    const t = tl[lo], vi = [tris[t], tris[t + 1], tris[t + 2]];
    let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v }
    const bw = [1 - u - v, u, v], P = [0, 0, 0], N = [0, 0, 0];
    for (let k = 0; k < 3; k++) { const p = bodyP(F, vi[k]), n = bodyN(F, vi[k]); for (let j = 0; j < 3; j++) { P[j] += p[j] * bw[k]; N[j] += n[j] * bw[k] } }
    const n = norm(N), main = vi[bw.indexOf(max(...bw))], [W, B] = bodyWB(F, main);
    /* hang: down the surface, leaning out a little, longer on the back and shoulders */
    let dn = sub([0, -1, 0], mul(n, -n[1]));
    /* on surfaces that face up (the crown of the hood, the tops of the shoulders) strips fall over the edge and down,
       never standing up */
    if (n[1] > .35 || len(dn) < .2) { const hz = norm([P[0], 0, P[2] - (P[1] > 1.55 ? .04 : 0)]); dn = norm(add(mul(hz, .55), [0, -1, 0])) } else dn = norm(dn);
    const tw = (r() - .5) * 1.2, side = norm(cross(dn, n)), dir = norm(add(add(dn, mul(n, .12 + r() * .3)), mul(side, tw * .4)));
    const L = (.07 + r() * .13) * (n[2] < -.2 || P[1] > 1.3 ? 1.25 : 1) * (P[1] > 1.62 ? .85 : 1), w = .016 + r() * .03, vr = r();
    if (clear && [0, .2, .4, .6, .8, 1].some(f => [-w, 0, w].some(e => clear(madd(madd(P, dir, L * f), side, e))))) continue;
    const root = madd(P, n, .009), seg = 3, L_ = [], R_ = [];
    for (let k = 0; k <= seg; k++) {
      const f = k / seg, c = add(madd(root, dir, L * f), mul(n, .012 * f * f)), ww = w * (1 - .45 * f) * .5, sd = norm(add(side, mul(n, .3 * sin(tw + f * 2))));
      if (k) for (const s_ of [-1, 1]) o.hg.set(o.mat.length + (s_ > 0 ? 1 : 0), [...sub(madd(c, sd, ww * s_), root), f]);
      L_.push(obV(o, madd(c, sd, -ww), n, W, B, main, 17, f * .9, vr, 0, f)); R_.push(obV(o, madd(c, sd, ww), n, W, B, main, 17, f * .9, vr, 1, f));
    }
    for (let k = 0; k < seg; k++) o.ix.push(L_[k], R_[k], R_[k + 1], L_[k], R_[k + 1], L_[k + 1]);
  }
}

/* a boxy cut: the envelope let straight down from the chest and the shoulder blades, not coming in at the waist */
function boxOf(F, E) {
  if (E.box) return E.box;
  const R = Float32Array.from(E.R), NA = E.NA, top = min(E.NY - 2, round((1.33 - E.y0) / E.dy));
  for (let j = top; j >= 0; j--) for (let q = 0; q < NA; q++) { const a = q / NA * TAU, lean = (E.cz[j + 1] - E.cz[j]) * cos(a); R[j * NA + q] = max(R[j * NA + q], R[(j + 1) * NA + q] + lean - .02 * E.dy) }
  /* and up from the hips it comes in slowly too: a hem at the widest of the hips, on cloth that followed the waist, stood out like a lip */
  for (let j = max(1, round((.915 - E.y0) / E.dy)); j <= top; j++) for (let q = 0; q < NA; q++) { const lean = (E.cz[j - 1] - E.cz[j]) * cos(q / NA * TAU); R[j * NA + q] = max(R[j * NA + q], R[(j - 1) * NA + q] + lean - .22 * E.dy) }
  return E.box = {...E, R};
}

/* ---------- a whole outfit ---------- */
function* outfitGen(A, fine) {
  const F = OUTF.F || (yield* humFactsG()); if (!F) return {n: 0};
  const ol = A.ol | 0, L = HUM.lods[fine ? 0 : ol == 7 ? 1 : 2]/* (a vest's straps are narrower than the coarse level's triangles) */, tris = HUM.cpu.idx.subarray(L[0], L[0] + L[1]), o = obNew(), far = !fine;
  const torso = i => F.hand[i] < .05 && F.head[i] < .5;
  const sleeve = (i, to) => F.arm[i] < .5 || F.aT[i] < to;
  /* the jacket painted on the body, and all of the neck's foot (its own open collar left holes at the collarbones) */
  /* (under a scarf the nape is the scarf's: the jacket's edge came out above it) */
  const nape = i => A.sc && F.P[i * 3 + 1] > 1.515 && F.P[i * 3 + 2] < -.015 && abs(F.P[i * 3]) < .075;
  const jac = i => !nape(i) && (F.fJ[i] > -.004 || F.P[i * 3 + 1] > 1.36 && F.P[i * 3 + 1] < (hypot(F.P[i * 3], F.P[i * 3 + 2] - .01) > .08 ? 1.56 : 1.5));
  const y = i => F.P[i * 3 + 1], nz = i => F.N[i * 3 + 2];
  const bottom = (yy) => i => y(i) < yy && F.arm[i] < .3;
  /* (with a scarf on there is no collar or bound neckline: the scarf lies there, and in a bent neck they came up through it) */
  const col = (mat, hh, back, off, th) => neckBand(o, F, {E: ER, yAt: a => lerp(topC(a), min(topC(a), 1.5) + back * .6, (1 - cos(a)) * .5), hh, th: th || .006, off, mat, from: .55, to: TAU - .55, puff: a => .06 * sin(a * 5), nb: yy => clamp((yy - 1.44) / .1) * .8, seg: 48});
  const cuff = i => F.arm[i] > .5 ? .5 + .5 * F.aT[i] : 0;   // vr: where along the sleeve (the shader's cuffs)
  const ER = yield* envRest(F);
  /* where the neck comes out of what is worn: the height the body is that wide at, all round (over the tops of the shoulders) */
  const topC = neckTop(ER, .078);
  /* how much a coat's vertex rests on the envelope: all of the body, fading out over the shoulders and into the sleeves */
  const coatK = i => (1 - smooth(.04, .3, F.arm[i])) * smooth(1.48, 1.38, y(i));
  /* the hips and the seat, from the cut up (the shirt's own region stops at the waist) */
  const seat = cut => i => y(i) > cut && F.arm[i] < .08 && F.hand[i] < .02 && F.head[i] < .3;
  if (ol == 1) {/* rain poncho: one piece of cloth over the head, falling over the shoulders and arms (no sleeves), longer
      front and back than at the sides; a bound neckline and a hood lying on the back */
    const top = neckTop(yield* envDown(F), .09), ease = f => .013 + .04 * f;
    const T = yield* tentMesh(o, F, {mat: 24, NA: fine ? 72 : 36, NR: fine ? 40 : 18, top, neck: .09, hem: a => .83 + .33 * pow(abs(sin(a)), 1.6), ease, fold: .016, th: .005, loose: .45, wsmooth: 1});
    yield;
    const cl = [...o.cv];
    if (!A.sc) yield* rideOn(o, neckBand(o, F, {E: T.E, yAt: a => top(a), ring: ringOf(o, T), hh: .013, th: .011, off: .004, mat: 24, puff: a => .06 * sin(a * 6), seg: 40}), cl, 1);
    yield* rideOn(o, hoodBack(o, F, T.E, y => ease(clamp((1.47 - y) / .67)) + .01, 24), cl);
  } else if (ol == 2) {/* ghillie suit: a close netting layer over the clothes (and a hood without a hat), then the shaggy strips */
    /* without a hat, a hood over the whole head and the ears, open only round the face */
    /* (by place and not only by which way it faces, or bits of hood lined the nostrils and the corners of the eyes) */
    const face = i => y(i) > 1.54 && y(i) < 1.745 && abs(F.P[i * 3]) < .066 && (nz(i) > .2 || F.P[i * 3 + 2] > .03);
    const crown = i => !(A.hat | 0) && (F.head[i] > .5 || F.neck[i] > .3) && y(i) > 1.5 && !face(i) && F.hand[i] < .1;
    const cov = i => (jac(i) || (A.hat | 0) && y(i) > 1.4 && y(i) < 1.535 || F.fJ[i] > -.006 || F.fP[i] > -.006 || F.neck[i] > .5) && F.hand[i] < (F.fJ[i] > -.004 ? .6 : .1) && (F.head[i] < .3 || y(i) < 1.535) && F.fB[i] < .004;
    yield* bodyLayer(o, F, tris, i => cov(i) ? .008 : crown(i) ? .014 : 0, {mat: 17, smooth: 4, rim: .3, far});
    yield* ghillieStrips(o, F, tris, i => cov(i) || crown(i), fine ? 1500 : 420, 9137,
      !A.sc ? null : p => { const a = atan2(p[0], p[2]); return p[1] > 1.41 && p[1] < 1.64 && hypot(p[0], p[2]) < .23 || p[1] > 1.06 && p[1] < 1.5 && (abs(a - .46) < .33 || abs(a + PI - .46) < .33) });
  } else if (ol == 3 || ol == 4 || ol == 5) {/* hunting jacket, rain shell, wool coat: sleeves, the body hanging off the envelope, down over the seat */
    const t = ol == 5 ? .015 : ol == 3 ? .012 : .013, mat = ol == 3 ? 18 : ol == 4 ? 16 : 19, cut = ol == 5 ? .9 : .925;
    yield* bodyLayer(o, F, tris, i => (jac(i) && y(i) > cut - .01 || seat(cut)(i)) && F.hand[i] < .6 && F.head[i] < .5 ? t + .003 * F.arm[i] : 0,
      {mat, far, smooth: ol == 5 ? 8 : 6, fold: ol == 4 ? .004 : .0025, rim: .25, vr: cuff, env: ER, envK: coatK,
        hem: {test: bottom(cut + .06), y: cut, len: ol == 5 ? .27 : ol == 3 ? .075 : .065, flare: ol == 5 ? .1 : .04, rows: ol == 5 ? 6 : 2, loose: ol == 5 ? .3 : .08, ease: t + .002}});
    yield;
    if (!A.sc) col(mat, ol == 5 ? .036 : .024, ol == 5 ? .045 : .02, t + .003, ol == 5 ? .008 : .006);
    if (ol == 4 && !A.sc) neckBand(o, F, {E: ER, yAt: a => min(topC(a), 1.5) - .005, hh: .03, th: .014, off: t + .012, mat: 16, from: PI - .85, to: PI + .85, puff: a => .18 * sin(a * 5), seg: 32});
  } else if (ol == 6) {/* thermal cloak: a cape over the shoulders and arms, open down the front, long at the back */
    const T = yield* tentMesh(o, F, {mat: 21, NA: fine ? 72 : 36, NR: fine ? 40 : 18, top: neckTop(yield* envDown(F), .085), neck: .085, hem: a => .60 + .2 * (1 + cos(a)) / 2,
      ease: f => .014 + .03 * f, op: yy => .2 + .45 * smooth(1.42, .75, yy), fold: .02, th: .006, loose: .5});
    void T; yield;
    const cl = [...o.cv]; if (!A.sc) yield* rideOn(o, col(21, .04, .05, .03, .01), cl, 1);
  } else if (ol == 7) {/* hi-vis vest: straps over the shoulders, deep arm holes, a V neck, hanging loose off the chest */
    const zz = i => F.P[i * 3 + 2], ax = i => abs(F.P[i * 3]), vneck = i => zz(i) > .0 ? y(i) > 1.335 + ax(i) * 2 : y(i) > 1.455 && ax(i) < .075;
    yield* bodyLayer(o, F, tris, i => (F.arm[i] < .26 || y(i) > 1.28 && ax(i) < .165 && F.arm[i] < .8) && F.hand[i] < .01 && F.head[i] < .3 && F.neck[i] < .5 && y(i) > .945 && !vneck(i) ? .01 : 0,
      {mat: 20, far, smooth: 8, rim: .4, open: 1, kind: i => y(i) > 1.4 ? 5 : 6, env: boxOf(F, ER), box: 1, envK: i => smooth(1.46, 1.36, y(i)) * (1 - smooth(.12, .26, F.arm[i])) * smooth(.175, .15, ax(i) - (y(i) < 1.28 ? 9 : 0)), envT: 1.3,
        hem: {test: bottom(1.0), y: .95, len: .03, flare: .02, rows: 1, loose: .06, ease: .015}});
  }
  yield;
  if (A.sc) {
    /* the neck and the underside of the jaw, for the scarf's rolls */
    /* the neck and shoulder tops as they are at rest and with the arms down (the trapezius rises as they come down) */
    /* (set together once all three are built: another outfit may be building on F at the same time) */
    if (!F.envS) {
      const L0 = HUM.lods[0], T = HUM.cpu.idx.subarray(L0[0], L0[0] + L0[1]), sel = i => F.arm[i] < .35 && F.hand[i] < .02 && F.P[i * 3 + 1] < 1.585;
      const a = yield* envBuild(F, F.P, T, sel, 1.38, 1.62, .003, 0), b = yield* envBuild(F, armsDown(F), T, sel, 1.38, 1.62, .003, 0);
      const c = yield* envBuild(F, armsDown(F), T, i => F.arm[i] < .2 && F.hand[i] < .02 && !(F.head[i] > .5 && F.P[i * 3 + 1] > 1.5), .45, 1.6, .004, .2);
      if (!F.envS) { F.envN = a; F.envN2 = b; F.envS = c }
    }
    /* what the scarf lies over: how far the outer layer stands off the body at each height */
    const ov = [y => 0, y => .026 + .03 * clamp((1.47 - y) / .67), y => .018, y => .016, y => .017, y => .019, y => .03 + .03 * clamp((1.47 - y) / .87), y => .012][ol] || (y => 0);
    const cl = [...o.cv], secs = yield* scarfMesh(o, F, ER, ov); yield* rideOn(o, secs, cl);
  }
  yield;
  yield* obFem(o);
  const cov = yield* coverGen(F, o.under, fine), r = obPack(o); r.cov = cov; return r;
}
/* the outfit to draw: the fine one near the camera once built (asked for here), else the light one */
function outfitFor(A, near) {
  if (!hasOutfit(A) || !HUM || !HUM.cpu) return null;
  const k = outfitKey(A), sync = KITQ.now || window.__T && !window.__KITLAZY;
  const build = (C, fine) => { OUTF.dl = Infinity; const g = outfitGen(A, fine); let r; while (!(r = g.next()).done); outfitPut(C, k, r.value); return r.value };
  if (near) {
    const m = OUTF.near.get(k);
    if (m) return m;
    if (sync) return build(OUTF.near, 1);
    if (!OUTF.jobs.has(k + 'n')) OUTF.jobs.set(k + 'n', {A: {...A}, k, fine: 1});
  }
  const f = OUTF.far.get(k);
  if (f) return f;
  if (sync) return build(OUTF.far, 0);
  /* not built yet: built over the next frames (the coarse one first); until then the body is drawn without it */
  if (!OUTF.jobs.has(k + 'f')) OUTF.jobs.set(k + 'f', {A: {...A}, k, fine: 0, first: 1});
  return null;
}
function outfitPut(C, k, m) {
  C.set(k, m);
  /* its buffers go with it (12-human delVAO: the GPU memory leak fixed for the kits) */
  if (C.size > 40) { const [f] = C.keys(); if (f != k) { const o = C.get(f); delVAO(o.va); o.gone = 1; C.delete(f) } }
}
/* builds asked-for outfits for up to ms milliseconds a frame (from kitPump): coarse ones first, then fine ones; with
   nothing asked for, it builds the others ahead in spare time (so a change of clothes or someone joining finds theirs
   ready): every layer with and without the scarf, a slice at a time */
const OUT_ALL = [0, 1, 2, 3, 4, 5, 6, 7].flatMap(ol => [0, 1].flatMap(sc => ol == 2 ? [{ol, sc, hat: 0}, {ol, sc, hat: 1}] : ol || sc ? [{ol, sc, hat: 1}] : []));
function outfitPump(ms) {
  if (!HUM || !HUM.cpu) return;
  const t0 = performance.now(); OUTF.dl = t0 + ms;
  if (!OUTF.jobs.size && OUTF.pre < OUT_ALL.length * 2) {
    const i = OUTF.pre++, A = OUT_ALL[i >> 1], fine = i & 1, k = outfitKey(A);
    if (!(fine ? OUTF.near : OUTF.far).has(k)) OUTF.jobs.set(k + (fine ? 'n' : 'f'), {A, k, fine});
  }
  const order = [...OUTF.jobs].sort((a, b) => (b[1].first | 0) - (a[1].first | 0));
  for (const [jk, j] of order) {
    const C = j.fine ? OUTF.near : OUTF.far;
    if (C.has(j.k)) { OUTF.jobs.delete(jk); continue }
    if (!j.g) j.g = outfitGen(j.A, j.fine);
    let r;
    do r = j.g.next(); while (!r.done && !outLate());
    if (r.done) { outfitPut(C, j.k, r.value); OUTF.jobs.delete(jk) }
    if (outLate()) break;
  }
  OUTF.dl = Infinity;
}
function outfitReset() { for (const C of [OUTF.near, OUTF.far]) { for (const m of C.values()) { delVAO(m.va); m.gone = 1 } C.clear() } OUTF.jobs.clear(); OUTF.pre = 0 }
