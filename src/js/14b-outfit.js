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
function obNew() { return {p: [], n: [], w: [], b: [], m: [], mat: [], tip: [], vr: [], d: [], ao: [], ix: []} }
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
function obPack(o) {
  const n = o.mat.length; if (!n) return {n: 0};
  const B = new ArrayBuffer(n * HUMV), f = new Float32Array(B), i8 = new Int8Array(B), u8 = new Uint8Array(B), FW = HUMV / 4;
  const mor = new Uint8Array(n * 30), src = HUM.cpu.mor, m16 = new Int16Array(mor.buffer), s16 = o.mB && o.mB.size ? new Int16Array(src.buffer, src.byteOffset, src.length >> 1) : null;
  for (let i = 0; i < n; i++) {
    const q = i * HUMV;
    for (let k = 0; k < 3; k++) { f[i * FW + k] = o.p[i * 3 + k]; i8[q + 12 + k] = clamp(o.n[i * 3 + k], -1, 1) * 127 }
    i8[q + 15] = clamp(o.ao[i]) * 127; u8[q + 16] = o.mat[i]; u8[q + 17] = clamp(o.tip[i]) * 255; u8[q + 18] = clamp(o.vr[i]) * 255; u8[q + 19] = 255;
    let s = 0; for (let k = 0; k < 4; k++) { const w = round(o.w[i * 4 + k]); u8[q + 20 + k] = w; s += w; u8[q + 24 + k] = o.b[i * 4 + k] }
    u8[q + 20] += 255 - s;
    u8[q + 40] = clamp(o.d[i * 2]) * 255; u8[q + 41] = clamp(o.d[i * 2 + 1]) * 255;
    const mb = o.mB && o.mB.get(i);
    if (mb) { for (let k = 0; k < 15; k++) { let t = 0; for (const j of mb) t += s16[j * 15 + k]; m16[i * 15 + k] = round(t / mb.length) } }   // a blend of several body vertices' shapes (five int16 xyz morphs)
    else if (o.m[i] >= 0) mor.set(src.subarray(o.m[i] * 30, o.m[i] * 30 + 30), i * 30);
  }
  const big = n > 65535, idx = big ? new Uint32Array(o.ix) : new Uint16Array(o.ix);
  return {va: charVAO(u8, idx, mor), n: o.ix.length, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, nv: n};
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

/* ---------- a layer made of the body's own surface ----------
   sel(i): the cloth's thickness over body vertex i (0 = not covered). opt: mat, fold (drape amplitude), hem (a
   skirt: test(i) picks the bottom edge, len, flare), tip(i) (how loose: sways), rim (thickness of open edges) */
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
    return map[i] = obV(o, madd(p, n, T[i]), n, w, b, i, mat, opt.tip ? opt.tip(i) : 0, opt.vr ? opt.vr(i) : 0, 0, 0, F.u8[i * 44 + 15] / 127);
  };
  for (let i = 0; i < nv; i++) { if ((i & 2047) == 0 && outLate()) yield; T[i] = sel(i) }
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
  const lt = o.ix.slice(i0), P = o.p, M = own.length;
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
    const X = new Float32Array(M * 3), Y = new Float32Array(M * 3);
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
        Y[j * 3] = qx; Y[j * 3 + 1] = qy; Y[j * 3 + 2] = qz;
      }
      X.set(Y);
    }
    for (let j = 0; j < M; j++) { const v = map[own[j]]; P[v * 3] = X[j * 3]; P[v * 3 + 1] = X[j * 3 + 1]; P[v * 3 + 2] = X[j * 3 + 2] }
  }
  if (outLate()) yield;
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
  if (outLate()) yield;
  /* open edges: a rolled edge back toward the skin, or (on a hem) a hanging skirt */
  const hem = opt.hem, cols = new Map(), sk = [];
  const col = i => {
    let c = cols.get(i); if (c) return c;
    const R = hem.rows || 4, p = [o.p[map[i] * 3], o.p[map[i] * 3 + 1], o.p[map[i] * 3 + 2]], n = bodyN(F, i), h = norm([n[0], 0, n[2]]), [w, b] = bodyWB(F, i);
    c = [map[i]];
    for (let j = 1; j <= R; j++) {
      const f = j / R, L = hem.len * f, q = add(p, [h[0] * hem.flare * L, -L, h[2] * hem.flare * L]);
      /* a gentle wave round the hem so it does not read as a stiff ring */
      const wv = (n3(p[0] * 14, j * .3, p[2] * 14) - .5) * .02 * f;
      c.push(obV(o, madd(q, h, wv), norm([h[0], hem.flare * .7, h[2]]), w, b, i, mat, min(1, (opt.tip ? opt.tip(i) : 0) + f * (hem.loose ?? .5)), 0, 0, f));
    }
    cols.set(i, c); return c;
  };
  const rim = (i, depth) => {
    if (inn[i] >= 0) return inn[i];
    /* back toward the skin from the (smoothed) edge itself, so the roll follows the clean line */
    const m = map[i], p = [o.p[m * 3], o.p[m * 3 + 1], o.p[m * 3 + 2]], n = bodyN(F, i), [w, b] = bodyWB(F, i);
    const r = inn[i] = obV(o, madd(p, n, -T[i] * (1 - depth)), n, w, b, i, mat, 0, 0, 0, 0, .55);
    if (o.mB && o.mB.has(m)) o.mB.set(r, o.mB.get(m));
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

/* ---------- a band round the neck (collars, the scarf's wraps) ----------
   yAt(a): height of the band's middle at angle a; hh: half height; th: thickness; off: gap off the body;
   from/to: the angles it covers (a full ring when omitted); bump(a): extra puff; nb: neck share of the skinning */
function neckBand(o, F, s) {
  const S = s.seg || 64, C = 10, v0 = o.mat.length, i0 = o.ix.length, a0 = s.from ?? -PI, a1 = s.to ?? PI, full = s.from == null;
  const rows = [];
  for (let k = 0; k <= S; k++) {
    if (full && k == S) { rows.push(rows[0]); break }
    const a = lerp(a0, a1, k / S), y = s.yAt(a), ek = full ? 1 : smooth(0, .16, min(k / S, 1 - k / S)), hh = s.hh * (1 + (s.puff ? s.puff(a) : 0)) * lerp(.3, 1, ek), th = s.th * (1 + (s.puff ? s.puff(a) * .8 : 0)) * lerp(.35, 1, ek);   /* an open band (a collar) rolls down at its ends instead of stopping square */
    /* the widest the body reaches over the band's height */
    let r = 0, bi = -1, cz = 0;
    for (const yy of [y - hh, y - hh * .5, y, y + hh * .5, y + hh]) { const q = ringAt(F, yy, a); if (q.r > r) { r = q.r; bi = q.i } cz += q.cz / 5 }
    const rc = r + s.off + th, u = [sin(a), 0, cos(a)];
    const nb = s.nb ? s.nb(y) : clamp((y - 1.43) / .12), [W, B] = wbMix([[nb, [255, 0, 0, 0], [3, 0, 0, 0]], [1 - nb, [255, 0, 0, 0], [2, 0, 0, 0]]]);
    const row = [];
    for (let c = 0; c < C; c++) {
      /* a rounded, slightly flattened cross-section: the band lies against the neck */
      const t = c / C * TAU, cu = cos(t), cv = sin(t), sx = pow(abs(cu), .7) * Math.sign(cu), sy = pow(abs(cv), .7) * Math.sign(cv);
      const p = [u[0] * (rc + sx * th), y + sy * hh, cz + u[2] * (rc + sx * th)];
      row.push(obV(o, p, [u[0] * cu, cv, u[2] * cu], W, B, bi, s.mat, 0, s.vr ?? .5, c / C, k / S, cu < -.2 ? .6 : 1));
    }
    rows.push(row);
  }
  for (let k = 0; k < rows.length - 1; k++) for (let c = 0; c < C; c++) { const a = rows[k][c], b = rows[k][(c + 1) % C], d = rows[k + 1][c], e = rows[k + 1][(c + 1) % C]; o.ix.push(a, e, b, a, d, e) }
  /* open ends: closed with a fan */
  if (!full) for (const R of [rows[0], rows[rows.length - 1]]) { for (let c = 1; c < C - 1; c++) o.ix.push(R[0], R[c], R[c + 1]) }
  obNormals(o, v0, i0);
  /* a collar or a rolled hood moves with the body right under it */
  blendRange(o, F, v0, p => { const j = clamp(round((p[1] - F.RY0) / F.RDY), 0, F.RNY - 1), x = p[0], z = p[2] - F.cz[j], l = hypot(x, z) || 1, k = max(0, l - s.off - s.th * 2) / l; return [x * k, p[1], F.cz[j] + z * k] });
  return v0;
}

/* ---------- the scarf ----------
   Two wraps of thick knit round the neck, lower and wider in front, a knot to one side, and two flat ends hanging
   over the chest with a fringe, built on the actual neck and chest of the body (owner msg 84: "look like a real
   scarf"; the old one was a single tube hanging down the chest and read as something else) */
/* a soft tube along a centre line: pts [{p, u (outward), ra (thickness), rb (height), w, b, ms, tip}], closed or with capped ends */
function tubeMesh(o, pts, mat, closed, vr = .5) {
  const C = 10, v0 = o.mat.length, i0 = o.ix.length, rows = [], n = pts.length;
  for (let k = 0; k < n; k++) {
    const q = pts[k], a = pts[closed ? (k - 1 + n) % n : max(0, k - 1)].p, c = pts[closed ? (k + 1) % n : min(n - 1, k + 1)].p, T = norm(sub(c, a));
    const U = norm(sub(q.u, mul(T, dot(q.u, T)))), V = cross(T, U), row = [];
    for (let j = 0; j < C; j++) {
      const t = j / C * TAU, cu = cos(t), cv = sin(t);
      row.push(obV(o, add(q.p, add(mul(U, cu * q.ra), mul(V, cv * q.rb))), add(mul(U, cu), mul(V, cv)), q.w, q.b, q.ms, mat, q.tip || 0, vr, j / C, k / (n - 1 || 1), cu < -.3 ? .55 : 1));
    }
    rows.push(row);
  }
  const R = closed ? n : n - 1;
  for (let k = 0; k < R; k++) { const A = rows[k], B = rows[(k + 1) % n]; for (let j = 0; j < C; j++) { const a = A[j], b = A[(j + 1) % C], c = B[j], d = B[(j + 1) % C]; o.ix.push(a, b, d, a, d, c) } }
  if (!closed) for (const [Rw, f] of [[rows[0], 1], [rows[n - 1], 0]]) for (let j = 1; j < C - 1; j++) f ? o.ix.push(Rw[0], Rw[j + 1], Rw[j]) : o.ix.push(Rw[0], Rw[j], Rw[j + 1]);
  obNormals(o, v0, i0);
}
/* The scarf: two soft wraps of chunky knit resting on the neck and the tops of the shoulders, a knot low on the
   left of the throat, and two flat ends hanging over the chest, one over the other, with a fringe; all built on this
   body's neck and chest (owner msg 84: "look like a real scarf"; the old one was a tube hanging down the middle) */
function scarfMesh(o, F, out) {   // out: how far it sits over whatever is worn under it
  const sv0 = o.mat.length;
  const wrap = (yf, yb, ra, rb, ph, k0) => {
    const pts = [];
    for (let k = 0; k < 56; k++) {
      const a = k / 56 * TAU - PI, y = lerp(yf, yb, (1 - cos(a)) * .5), q = ringAt(F, y, a), bn = q.i >= 0 ? bodyN(F, q.i) : [sin(a), 0, cos(a)];
      /* it rests on the body: outward is the body's own normal there, a little flattened toward level */
      const u = norm([bn[0], bn[1] * .5, bn[2]]), bunch = 1 + .08 * sin(a * 3 + ph) + .05 * sin(a * 7 + ph * 2);
      const r = ra * (1 + .1 * sin(a * 5 + ph)), c = [sin(a) * (q.r + r * .92 + out), y, q.cz + cos(a) * (q.r + r * .92 + out)];
      const nb = clamp((y - 1.45) / .08) * .85, [W, B] = wbMix([[nb, [255, 0, 0, 0], [3, 0, 0, 0]], [1 - nb, [255, 0, 0, 0], [2, 0, 0, 0]]]);
      pts.push({p: c, u, ra: r, rb: rb * bunch, w: W, b: B, ms: q.i});
    }
    tubeMesh(o, pts, 22, true);
  };
  wrap(1.468, 1.492, .0175, .023, 0);
  wrap(1.503, 1.528, .016, .021, 2);
  /* the knot: a fat loop round the two ends, low on the left of the throat */
  const ka = .38, kq = ringAt(F, 1.462, ka), kr = kq.r + .03 + out, kc = [sin(ka) * kr, 1.452, kq.cz + cos(ka) * kr], [kW, kB] = wbMix([[.3, [255, 0, 0, 0], [3, 0, 0, 0]], [.7, [255, 0, 0, 0], [2, 0, 0, 0]]]);
  {
    const pts = [];
    /* a soft lump, taller than wide, leaning a little with the ends */
    const prof = [.008, .019, .025, .026, .022, .012];
    for (let k = 0; k < prof.length; k++) { const f = k / (prof.length - 1); pts.push({p: add(kc, [-.004 * f, .026 - f * .05, .004 * sin(f * PI)]), u: [sin(ka), 0, cos(ka)], ra: prof[k] * .85, rb: prof[k], w: kW, b: kB, ms: kq.i}) }
    tubeMesh(o, pts, 22, false);
  }
  /* the hanging ends: flat, soft-edged, following the chest down; the shorter one lies over the longer */
  const chestAt = (x, y) => { const a = atan2(x, .12), q = ringAt(F, y, a); return {z: q.cz + sqrt(max(0, q.r * q.r - x * x)), i: q.i} };
  for (const [x0, x1, L, w0, lay] of [[kc[0] - .012, kc[0] - .03, .31, .066, 0], [kc[0] + .006, kc[0] + .018, .25, .062, 1]]) {
    const S = 12, v0 = o.mat.length, i0 = o.ix.length, secs = [], th = .0065;
    let last = null;
    /* how it hangs: the body rings are coarse rows, so the chest profile is stepped. Cloth hanging from the knot can
       only curve back in slowly, so it lies over the bulges and bridges the hollows; then soften it twice */
    const X = [], C = [], Z = [];
    for (let s = 0; s <= S; s++) { const f = s / S, y = kc[1] - .012 - f * L, x = lerp(x0, x1, f) + .005 * sin(f * 5 + lay * 2), c = chestAt(x, y); X.push(x); C.push(c); Z.push(c.z + .015 + out + lay * .011 + .004 * f) }
    const lo = Z.slice(), dy = L / S;
    Z[0] = max(Z[0], kc[2] - .012);
    for (let s = 1; s <= S; s++) Z[s] = max(Z[s], Z[s - 1] - .3 * dy);
    for (let n = 0; n < 2; n++) for (let s = 1; s < S; s++) Z[s] = max(lo[s], (Z[s - 1] + 2 * Z[s] + Z[s + 1]) / 4);
    for (let s = 0; s <= S; s++) {
      const f = s / S, y = kc[1] - .012 - f * L, x = X[s];
      const c = C[s], z = Z[s], w = w0 * (.7 + .3 * smooth(0, .3, f)), [W, B] = WB1(2), tip = smooth(.3, 1, f) * .5;
      const sec = [];
      for (let k = 0; k < 10; k++) {
        const t = k / 10 * TAU, cx = cos(t), cy = sin(t), px = x + cx * w * .5, pz = z + cy * th * (1 - .4 * cx * cx) + .003 * sin(px * 80 + f * 9);
        sec.push(obV(o, [px, y, pz], norm([cx * .25, 0, cy]), W, B, c.i, 22, tip, .5, k / 10, f));
      }
      secs.push(sec); last = {x, y, z, w, i: c.i};
    }
    for (let s = 0; s < S; s++) for (let k = 0; k < 10; k++) { const a = secs[s][k], b = secs[s][(k + 1) % 10], c = secs[s + 1][k], d = secs[s + 1][(k + 1) % 10]; o.ix.push(a, b, d, a, d, c) }
    const E0 = secs[0], E = secs[S]; for (let k = 1; k < 9; k++) { o.ix.push(E[0], E[k + 1], E[k]); o.ix.push(E0[0], E0[k], E0[k + 1]) }
    obNormals(o, v0, i0);
    /* fringe: a short comb of strands (cut in the shader from the across/along coordinates) */
    const [W, B] = WB1(2), {x, y, z, w, i} = last;
    const a = obV(o, [x - w * .48, y + .002, z], [0, 0, 1], W, B, i, 23, .5, .5, 0, 0), b = obV(o, [x + w * .48, y + .002, z], [0, 0, 1], W, B, i, 23, .5, .5, 1, 0);
    const c = obV(o, [x + w * .5, y - .034, z + .006], [0, 0, 1], W, B, i, 23, .8, .5, 1, 1), d = obV(o, [x - w * .5, y - .034, z + .006], [0, 0, 1], W, B, i, 23, .8, .5, 0, 1);
    o.ix.push(a, b, c, a, c, d);
  }
  /* the wraps, knot and ends move with the body right under them */
  blendRange(o, F, sv0, p => { const y = p[1], q = ringAt(F, y, atan2(p[0], p[2] - F.cz[clamp(round((y - F.RY0) / F.RDY), 0, F.RNY - 1)])), a = atan2(p[0], p[2] - q.cz); return [sin(a) * q.r * .9, y, q.cz + cos(a) * q.r * .9] });
}

/* ---------- ghillie strips: burlap and jute hanging from the suit ---------- */
function* ghillieStrips(o, F, tris, ok, count, seed) {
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
    let dn = sub([0, -1, 0], mul(n, -n[1])); dn = len(dn) < .2 ? norm(cross(n, [1, 0, 0])) : norm(dn);
    const tw = (r() - .5) * 1.2, side = norm(cross(dn, n)), dir = norm(add(add(dn, mul(n, .45 + r() * .4)), mul(side, tw * .4)));
    const L = (.07 + r() * .13) * (n[2] < -.2 || P[1] > 1.3 ? 1.25 : 1) * (P[1] > 1.62 ? .85 : 1), w = .016 + r() * .03, vr = r();
    const root = madd(P, n, .009), seg = 3, L_ = [], R_ = [];
    for (let k = 0; k <= seg; k++) {
      const f = k / seg, c = add(madd(root, dir, L * f), mul(n, .012 * f * f)), ww = w * (1 - .45 * f) * .5, sd = norm(add(side, mul(n, .3 * sin(tw + f * 2))));
      L_.push(obV(o, madd(c, sd, -ww), n, W, B, main, 17, f * .9, vr, 0, f)); R_.push(obV(o, madd(c, sd, ww), n, W, B, main, 17, f * .9, vr, 1, f));
    }
    for (let k = 0; k < seg; k++) o.ix.push(L_[k], R_[k], R_[k + 1], L_[k], R_[k + 1], L_[k + 1]);
  }
}

/* ---------- a whole outfit ---------- */
function* outfitGen(A, fine) {
  const F = OUTF.F || (yield* humFactsG()); if (!F) return {n: 0};
  const L = HUM.lods[fine ? 0 : 2], tris = HUM.cpu.idx.subarray(L[0], L[0] + L[1]), o = obNew(), ol = A.ol | 0;
  const torso = i => F.hand[i] < .05 && F.head[i] < .5;
  const sleeve = (i, to) => F.arm[i] < .5 || F.aT[i] < to;
  const jac = i => F.fJ[i] > -.004 || F.neck[i] > .5 && F.P[i * 3 + 1] < 1.5;
  const y = i => F.P[i * 3 + 1], nz = i => F.N[i * 3 + 2];
  const bottom = (yy) => i => y(i) < yy && F.arm[i] < .3;
  const col = (mat, hh, back, off, th) => neckBand(o, F, {yAt: a => lerp(1.455, 1.47 + back, (1 - cos(a)) * .5), hh, th: th || .006, off, mat, from: .55, to: TAU - .55, puff: a => .06 * sin(a * 5), nb: yy => clamp((yy - 1.44) / .1) * .8, seg: 48});
  const cuff = i => F.arm[i] > .5 ? .5 + .5 * F.aT[i] : 0;   // vr: where along the sleeve (the shader's cuffs)
  if (ol == 1) {/* rain poncho: loose and longer lower down, wide sleeves to the forearm, a skirt over the hips, a rolled hood at the back */
    yield* bodyLayer(o, F, tris, i => jac(i) && torso(i) && sleeve(i, .8) ? .014 + .03 * smooth(1.42, .9, y(i)) + .02 * F.arm[i] * F.aT[i] + drapeAt(F, i) * 1.3 : 0,
      {mat: 24, smooth: 14, lo: .7, fold: .008, rim: .12, vr: cuff, hem: {test: bottom(.96), len: .2, flare: .5, rows: 4, loose: .45}, tip: i => .15 * smooth(1.1, .9, y(i))});
    yield;
    /* a bound neckline all round, so the cut edge never shows ragged */
    neckBand(o, F, {yAt: a => 1.465 + .02 * (1 - cos(a)) * .5, hh: .03, th: .018, off: .016, mat: 24, from: PI - .9, to: PI + .9, puff: a => .2 * sin(a * 6), seg: 32});
  } else if (ol == 2) {/* ghillie suit: a close netting layer over the clothes (and a hood without a hat), then the shaggy strips */
    const crown = i => !(A.hat | 0) && F.head[i] > .5 && y(i) > 1.64 && (nz(i) < .2 || y(i) > 1.73) && F.fS[i] > -.02;
    const cov = i => (F.fJ[i] > -.006 || F.fP[i] > -.006 || F.neck[i] > .5) && F.hand[i] < .1 && F.head[i] < .3 && F.fB[i] < .004;
    yield* bodyLayer(o, F, tris, i => cov(i) ? .008 : crown(i) ? .014 : 0, {mat: 17, smooth: 4, rim: .3});
    yield* ghillieStrips(o, F, tris, i => cov(i) || crown(i), fine ? 1500 : 420, 9137);
  } else if (ol == 3 || ol == 4 || ol == 5) {/* hunting jacket, rain shell, wool coat */
    const t = ol == 5 ? .014 : ol == 3 ? .011 : .009, mat = ol == 3 ? 18 : ol == 4 ? 16 : 19;
    yield* bodyLayer(o, F, tris, i => jac(i) && torso(i) && sleeve(i, .95) ? t + .005 * smooth(1.2, .95, y(i)) + .004 * F.arm[i] + drapeAt(F, i) * (ol == 5 ? 1 : .8) : 0,
      {mat, smooth: ol == 5 ? 8 : 6, fold: ol == 4 ? .004 : .0025, rim: .25, vr: cuff, hem: {test: bottom(.92), len: ol == 5 ? .2 : .045, flare: ol == 5 ? .2 : .15, rows: ol == 5 ? 4 : 1, loose: ol == 5 ? .35 : .1}});
    yield;
    col(mat, ol == 5 ? .036 : .024, ol == 5 ? .045 : .02, t + .003, ol == 5 ? .008 : .006);
    if (ol == 4) neckBand(o, F, {yAt: a => 1.47 + .025 * (1 - cos(a)) * .5, hh: .03, th: .014, off: t + .012, mat: 16, from: PI - .85, to: PI + .85, puff: a => .18 * sin(a * 5), seg: 32});
  } else if (ol == 6) {/* thermal cloak: over the shoulders, back and upper arms, open in front, long at the back */
    const front = i => nz(i) > .35 && y(i) < 1.4 && F.arm[i] < .3 && abs(F.P[i * 3]) < .14;
    yield* bodyLayer(o, F, tris, i => jac(i) && torso(i) && sleeve(i, .6) && !front(i) ? .022 + .02 * smooth(1.4, .95, y(i)) : 0,
      {mat: 21, smooth: 10, lo: .7, fold: .01, rim: .1, hem: {test: i => y(i) < .97 && F.arm[i] < .3, len: .3, flare: .3, rows: 4, loose: .5}, tip: i => .1 * smooth(1.2, .95, y(i))});
    yield;
    col(21, .04, .05, .03, .01);
  } else if (ol == 7) {/* hi-vis vest: the torso only, arm holes and a V neck */
    yield* bodyLayer(o, F, tris, i => jac(i) && F.arm[i] < .1 && torso(i) && y(i) > .9 && y(i) < 1.47 && !(nz(i) > .3 && y(i) > 1.3 + abs(F.P[i * 3]) * 1.3) ? .007 : 0, {mat: 20, smooth: 4, rim: .35});
  }
  yield;
  if (A.sc) scarfMesh(o, F, [0, .035, .03, .03, .026, .04, .04, .016][ol] || 0);
  yield;
  return obPack(o);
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
  if (C.size > 40) { const [f] = C.keys(); if (f != k) { const o = C.get(f); o.va && gl.deleteVertexArray(o.va); C.delete(f) } }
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
function outfitReset() { for (const C of [OUTF.near, OUTF.far]) { for (const m of C.values()) m.va && gl.deleteVertexArray(m.va); C.clear() } OUTF.jobs.clear(); OUTF.pre = 0 }
