/* Kit: everything a person wears on the head and neck that is not part of the body mesh
   (hats, hood, hockey and gas masks, glasses, goggles, sack, scarf, a hoodie's hood), plus the
   distance-field mesher that turns these parts (and the monster) into skinned meshes.
   Kit is sculpted once for the base head, then follows every head shape: each kit vertex moves with
   the nearest points of the shaped head (kitFor), so hats and masks fit every face exactly. */

/* distance-field parts -> a skinned mesh in the character vertex layout (HUMV) */
function sdfMesh(pr, res, warp) {
  const [v, ix] = nets(pr, res), n = v.length, B = new ArrayBuffer(n * KITV), f = new Float32Array(B), i8 = new Int8Array(B), u8 = new Uint8Array(B);
  const op = pr.find(q => q.open), add_ = pr.filter(q => !q.sub), w = new Float32Array(BN), FW = KITV / 4;
  for (let i = 0; i < n; i++) {
    const p = v[i], N = sdN(pr, p); let best = 9, mat = 0; w.fill(9);
    for (const q of add_) { let d = sdPrim(q, p[0], p[1], p[2]); if (q.shell) d = sdPrim(op, p[0], p[1], p[2]) < .004 ? 9 : abs(d); if (d < best) { best = d; mat = q.mat } if (d < w[q.bone]) w[q.bone] = d }
    for (const q of pr) if (q.sub && q.mat == 12 && sdPrim(q, p[0], p[1], p[2]) < .004) mat = 12;
    const s = []; for (let k = 0; k < BN; k++) if (w[k] < 9) s.push([exp(-(w[k] - best) / .016), k]); s.sort((a, b) => b[0] - a[0]); let t = 0; for (let k = 0; k < 4; k++) t += s[k] ? s[k][0] : 0;
    /* cloth folds on fabric parts */
    if (mat == 1 || mat == 7) { const F = (x, y, z) => .0035 * (n3(x * 7 + 3, y * 13 + z * 5, z * 9) * .6 + n3(x * 15, y * 26 + x * 9, z * 17 + 5) * .4); const d0 = F(...p), e = .004, G_ = [F(p[0] + e, p[1], p[2]) - d0, F(p[0], p[1] + e, p[2]) - d0, F(p[0], p[1], p[2] + e) - d0]; const gn = dot(G_, N); const M_ = norm([0, 1, 2].map(k => N[k] - (G_[k] - gn * N[k]) / e * .9)); for (let k = 0; k < 3; k++) { p[k] += N[k] * d0; N[k] = M_[k] } }
    const ao = clamp(.35 + .65 * sdAll(pr, p[0] + N[0] * .045, p[1] + N[1] * .045, p[2] + N[2] * .045) / .045);
    if (warp) warp(p, N);
    f[i * FW] = p[0]; f[i * FW + 1] = p[1]; f[i * FW + 2] = p[2]; const o = i * KITV;
    for (let k = 0; k < 3; k++) i8[o + 12 + k] = N[k] * 127; i8[o + 15] = ao * 127; u8[o + 16] = mat; u8[o + 19] = 255;
    let sum = 0; for (let k = 0; k < 4; k++) { const q = s[k] ? round(s[k][0] / t * 255) : 0; u8[o + 20 + k] = q; sum += q; u8[o + 24 + k] = s[k] ? s[k][1] : 0 } u8[o + 20] += 255 - sum;
  }
  const big = n > 65535, idx = big ? new Uint32Array(ix) : new Uint16Array(ix);
  return {va: charVAO(u8, idx), n: ix.length, t: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, bytes: u8, idx, nv: n};
}

/* The old sculpted head was built around a head joint 2.65 cm lower and 5 cm further back; these parts
   were shaped for it. Moving them onto the real head keeps their fit. */
const KIT_D = [0, -.0265, .0497], KIT_ZF = .146, KIT_ZS = .94;
const kitMap = v => [v[0] + KIT_D[0], v[1] + KIT_D[1], KIT_ZF + (v[2] + KIT_D[2] - KIT_ZF) * KIT_ZS];
/* the real skull is narrower and flatter on top than the old one: squeeze what sits above the neck */
function kitWarp(p, N) {
  const q = kitMap(p), e = HUMLAND ? HUMLAND.eyeY : 1.672, h = smooth(HUMNECK, HUMNECK + .1, q[1]), sx = 1 - .07 * h;
  let sy = 1; if (q[1] > e) { sy = .9; q[1] = e + (q[1] - e) * sy }
  q[0] *= sx; p[0] = q[0]; p[1] = q[1]; p[2] = q[2];
  const n = norm([N[0] / sx, N[1] / sy, N[2] / KIT_ZS]); N[0] = n[0]; N[1] = n[1]; N[2] = n[2];
}

function kitPrims(A) {
  const {p, c, m} = prims(), H = 4, fc = A.f | 0, ht = A.hat | 0;
  /* the scarf and the hockey mask are fitted to each body: 16w-wear.js */
  /* a hoodie's hood, down: a soft roll of cloth behind the neck, and its drawstrings */
  if (A.top == 5 && ht != 3 && !ponchoOn(A) && !ghillieOn(A)) {
    c([-.07, 1.505, -.075], [.07, 1.505, -.075], .045, .045, 3, 16, .03, {s: [1, .8, 1]}); c([0, 1.47, -.11], [0, 1.53, -.098], .05, .04, 3, 16, .03, {s: [1.3, 1, .7]});
    m([.03, 1.47, .1], [.034, 1.36, .118], .0035, .003, 2, 9, .002);
  }
  /* faces */
  /* glasses and sunglasses are fitted to each face: 16w-wear.js */
  /* hats, the gas mask, goggles, sack and balaclava are fitted to each head: 16x-headwear.js */
  /* the hood (hat 3) is fitted to each head: 16w-wear.js */
  return p;
}
const kitCache = new Map(), kitFit = new Map();
const scarfOn = A => (A.sf ?? 1) > 0 && !A.scarfOff;
const kitKey = A => [0, 0, A.top == 5 && !ponchoOn(A) && !ghillieOn(A) ? 1 : 0].join();
function kitOf(A) {
  const k = kitKey(A);
  let m = kitCache.get(k);
  if (!m) {
    const pr = kitPrims(A);
    m = pr.some(q => !q.sub) ? sdfMesh(pr, Q === QUAL.high ? .0042 : Q === QUAL.med ? .0050 : .0062, kitWarp) : {n: 0};
    m.key = k; kitCache.set(k, m);
    if (kitCache.size > 24) { const [f] = kitCache.keys(); if (f != k) { const o = kitCache.get(f); o.va && gl.deleteVertexArray(o.va); kitCache.delete(f) } }
  }
  return m;
}
/* for each kit vertex: the nearest head (and neck and chest) vertices of the base body, and how much each counts */
function kitAnchors(m) {
  if (m.anc) return m.anc;
  const {nv, pos0, headW, st} = BODY, C = .02, grid = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
  for (let i = 0; i < nv; i++) {
    if (st[i * BODY_ST + 8] != 0 || headW[i] < .3 && !(pos0[i * 3 + 1] > 1.25 && BODY.armW[i] < .3)) continue;
    const k = key(floor(pos0[i * 3] / C), floor(pos0[i * 3 + 1] / C), floor(pos0[i * 3 + 2] / C));
    let g = grid.get(k); if (!g) grid.set(k, g = []); g.push(i);
  }
  const n = m.nv, idx = new Int32Array(n * 4).fill(-1), w = new Float32Array(n * 4), f = new Float32Array(m.bytes.buffer), FW = KITV / 4;
  for (let i = 0; i < n; i++) {
    const x = f[i * FW], y = f[i * FW + 1], z = f[i * FW + 2], cx = floor(x / C), cy = floor(y / C), cz = floor(z / C), best = [];
    for (let r = 1; r <= 4 && best.length < 4; r++) {
      best.length = 0;
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) {
        const g = grid.get(key(cx + a, cy + b, cz + c)); if (!g) continue;
        for (const j of g) { const d = (pos0[j * 3] - x) ** 2 + (pos0[j * 3 + 1] - y) ** 2 + (pos0[j * 3 + 2] - z) ** 2; best.push([d, j]) }
      }
    }
    best.sort((a, b) => a[0] - b[0]);
    let t = 0; for (let k = 0; k < 4 && k < best.length; k++) { const q = 1 / (best[k][0] + 1e-6); idx[i * 4 + k] = best[k][1]; w[i * 4 + k] = q; t += q }
    for (let k = 0; k < 4; k++) w[i * 4 + k] /= t || 1;
  }
  return m.anc = {idx, w};
}
/* the kit fitted to one body's head (cached per kit and head shape) */
function kitFor(A, B) {
  const m = kitOf(A); if (!m.n) return m;
  if (!B || B === BODY.base && shapeKey(A) != shapeKey(BODY.base.A)) return m;
  const key = m.key + '|' + shapeKey(A);
  let r = kitFit.get(key); if (r) return r;
  const {idx, w} = kitAnchors(m), D = B.disp, n = m.nv, out = new Uint8Array(m.bytes), f = new Float32Array(out.buffer), FW = KITV / 4;
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const j = idx[i * 4 + k]; if (j < 0) continue; const q = w[i * 4 + k];
    f[i * FW] += D[j * 3] * q; f[i * FW + 1] += D[j * 3 + 1] * q; f[i * FW + 2] += D[j * 3 + 2] * q;
  }
  r = {va: charVAO(out, m.idx), n: m.n, t: m.t};
  kitFit.set(key, r);
  if (kitFit.size > 48) { const [k0] = kitFit.keys(); const o = kitFit.get(k0); gl.deleteVertexArray(o.va); kitFit.delete(k0) }
  return r;
}
