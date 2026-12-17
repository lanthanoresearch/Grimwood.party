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
  /* the scarf: its wraps are part of the body (16-body.js); here only the knot and the flat end hanging on the chest */
  if (scarfOn(A)) { const K = v => [v[0], v[1] - KIT_D[1], (v[2] - KIT_ZF) / KIT_ZS + KIT_ZF - KIT_D[2]];
    c(K([-.03, 1.475, .108]), K([-.034, 1.468, .11]), .016, .015, 2, 7, .012, {s: [1.25, .9, .8]});
    c(K([-.032, 1.46, .113]), K([-.05, 1.33, .148]), .0085, .0085, 2, 7, .006, {s: [3.4, 1, .8]});
    c(K([-.018, 1.455, .111]), K([-.006, 1.36, .14]), .008, .008, 2, 7, .006, {s: [3, 1, .8]}) }
  /* a hoodie's hood, down: a soft roll of cloth behind the neck, and its drawstrings */
  if (A.top == 5 && ht != 3) {
    c([-.07, 1.505, -.075], [.07, 1.505, -.075], .045, .045, 3, 16, .03, {s: [1, .8, 1]}); c([0, 1.47, -.11], [0, 1.53, -.098], .05, .04, 3, 16, .03, {s: [1.3, 1, .7]});
    m([.03, 1.47, .1], [.034, 1.36, .118], .0035, .003, 2, 9, .002);
  }
  /* faces */
  if (fc == 1 || fc == 8) { m([.0, 1.668, -.1], [.028, 1.645, -.118], .013, .008, H, 7, .006); m([.0, 1.668, -.1], [.0, 1.668, -.1], .016, .016, H, 7, .006) }
  if (fc == 2) { c([0, 1.712, .028], [0, 1.645, .034], .083, .062, H, 13, .004, {s: [.93, 1.06, 1.06]}); c([0, 1.69, .103], [0, 1.66, .108], .012, .013, H, 13, .02); m([.0325, 1.7, .125], [.0335, 1.6985, .08], .0155, .0165, H, 12, .003, {sub: 1, s: [1.08, .8, 1]}); c([0, 1.66, -.02], [0, 1.74, -.02], .088, .09, H, 14, .002, {s: [.91, .09, 1.02]}) }
  if (fc == 3) { c([0, 1.705, .03], [0, 1.64, .04], .081, .066, H, 14, .006, {s: [.93, 1, 1.02]}); m([.0335, 1.702, .098], [.0345, 1.7015, .106], .0265, .0265, H, 14, .004); m([.0335, 1.702, .110], [.0335, 1.702, .110], .0215, .0215, H, 12, .001, {s: [1, 1, .32]}); c([0, 1.645, .09], [0, 1.628, .135], .032, .026, H, 14, .014); m([.046, 1.632, .085], [.092, 1.612, .112], .026, .03, H, 14, .01); m([.085, 1.615, .109], [.105, 1.606, .117], .0335, .0335, H, 15, .002); c([0, 1.70, -.02], [0, 1.70, -.02], .0935, .0935, H, 14, .002, {s: [.91, .12, 1.05]}) }
  if (fc == 5 || fc == 6 || fc == 8) { const r = fc == 5 ? .0215 : .0235; m([.0335, 1.6985, .0965], [.0335, 1.6985, .0965], r, r, H, 12, .001, {s: [1, .82, .16]}); m([.0145, 1.7155, .0965], [.053, 1.7155, .093], .0026, .0026, H, 11, .001); m([.056, 1.706, .092], [.083, 1.704, .002], .0026, .0026, H, 11, .001); m([0, 1.704, .101], [.014, 1.706, .099], .0026, .0026, H, 11, .001) }
  if (fc == 7) { m([.0335, 1.701, .082], [.0345, 1.7, .104], .0275, .0265, H, 14, .004); m([.0335, 1.701, .106], [.0335, 1.701, .106], .0225, .0225, H, 12, .001, {s: [1, 1, .3]}); c([0, 1.703, -.018], [0, 1.703, -.018], .0945, .0945, H, 9, .002, {s: [.9, .12, 1.06]}) }
  if (fc == 9) { c([0, 1.735, -.014], [0, 1.63, .004], .108, .094, H, 14, .012, {s: [.95, 1.05, 1.06]}); c([0, 1.60, .0], [0, 1.545, -.005], .085, .07, H, 14, .02); c([.03, 1.83, -.02], [.05, 1.85, -.03], .025, .012, H, 14, .02); m([.034, 1.704, .13], [.034, 1.702, .08], .0135, .0145, H, 12, .002, {sub: 1}); c([0, 1.555, -.006], [0, 1.555, -.006], .0745, .0745, H, 9, .002, {s: [1, .13, 1]}) }
  /* hats */
  const big = fc == 9 ? 1.12 : 1;
  if (ht == 1) { c([0, 1.742, -.010], [0, 1.770, -.022], .099 * big, .088 * big, H, 5, .004, {s: [.9, 1, 1.04]}); c([0, 1.732, -.018], [0, 1.744, -.012], .1045 * big, .1045 * big, H, 5, .006, {s: [.9, .35, 1.04]}) }
  if (ht == 2 || ht == 8) { const back = ht == 8 ? -1 : 1; c([0, 1.748, -.010], [0, 1.766, -.018], .098 * big, .088 * big, H, 5, .004, {s: [.9, 1, 1.04]}); c([0, 1.748, back * .066 - .01], [0, 1.738, back * .142 - .01], .061, .05, H, 5, .01, {s: [1.05, .12, 1]}) }
  if (ht == 4) { c([0, 1.765, -.014], [0, 1.805, -.016], .094 * big, .076 * big, H, 5, .006, {s: [.9, 1, 1.06]}); c([0, 1.752, -.012], [0, 1.752, -.012], .165, .165, H, 5, .012, {s: [.95, .075, 1.06]}); c([0, 1.768, -.014], [0, 1.768, -.014], .0985 * big, .0985 * big, H, 9, .002, {s: [.9, .14, 1.06]}) }
  if (ht == 5) { c([0, 1.748, -.012], [0, 1.768, -.02], .103 * big, .094 * big, H, 5, .006, {s: [.9, 1, 1.04]}); c([-.03, 1.752, .082], [.03, 1.752, .082], .03, .03, H, 6, .01, {s: [1.3, 1, .6]}); m([.083, 1.735, -.004], [.088, 1.635, .006], .03, .026, H, 6, .02, {s: [.55, 1, 1]}); c([0, 1.71, -.095], [0, 1.66, -.095], .045, .04, H, 6, .02) }
  if (ht == 6) { c([0, 1.765, -.012], [0, 1.772, -.014], .107 * big, .104 * big, H, 15, .004, {s: [.9, .92, 1.1]}); c([0, 1.748, .0], [0, 1.748, .0], .122, .122, H, 15, .004, {s: [.9, .07, 1.16]}); c([0, 1.85, -.07], [0, 1.855, .05], .014, .014, H, 15, .01); c([0, 1.79, .098], [0, 1.79, .122], .021, .024, H, 11, .003) }
  if (ht == 7) { c([0, 1.762, -.012], [0, 1.79, -.014], .1 * big, .088 * big, H, 5, .006, {s: [.9, .9, 1.05]}); c([0, 1.755, -.01], [0, 1.72, -.008], .108, .135, H, 5, .006, {s: [.93, .4, 1.04]}) }
  if (ht == 3) { const n = p.length; c([0, 1.72, -.03], [0, 1.70, -.035], .113 * big, .111 * big, H, 16, .004, {shell: 1, s: [.93, 1.06, 1.06]}); c([0, 1.66, -.03], [0, 1.54, -.03], .092, .11, H, 16, .03, {shell: 1}); c([0, 1.69, .115], [0, 1.59, .115], fc == 3 || fc == 9 ? .092 : .078, .074, H, 16, .012, {sub: 1, open: 1, s: [.97, fc == 2 || fc == 9 ? .8 : .66, 1.5]}); const hd = p.splice(n); p.unshift(...hd) }
  return p;
}
const kitCache = new Map(), kitFit = new Map();
const scarfOn = A => (A.sf ?? 1) > 0 && !A.scarfOff;
const kitKey = A => [A.f | 0, A.hat | 0, A.top == 5 ? 1 : 0, scarfOn(A) ? 1 : 0].join();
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
