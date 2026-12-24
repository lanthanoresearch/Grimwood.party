// A small software renderer for people, for tests and pictures without a browser: it skins the game's own meshes with
// the game's own bone matrices exactly as the vertex shader does (13-charshader charVS: shape morphs, cover tuck,
// bones), draws them orthographically into a depth buffer, and says for every pixel which mesh and triangle is seen.
import {deflateSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';

const sm_ = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
/* what a full breath of b metres does to a point (charVS, sum for sum) */
export const breath = (x, y, z, u8, i, b) => { let t = 0; for (let k = 0; k < 4; k++) if (u8[i * 44 + 24 + k] < 5) t += u8[i * 44 + 20 + k] / 255; const w = sm_(1.02, 1.2, y) * sm_(1.46, 1.33, y) * t * b; return [Math.min(.8, Math.max(-.8, x * 5)) * w, .3 * w, (.25 + .75 * sm_(-.03, .09, z)) * w] };
/* positions and normals after morphs, tuck and skinning. m: {u8, mor (or null), n}, B: bone matrices, mw: the shape
   (lib-cloth morphW: {w: the five morphs' weights, z: something is worn on the face, y: uMorph.y, bell: the light on the belly}), cov: per-vertex [tuck, ...] bytes (or null), T: tuck at full cover, metres */
export function skin(m, B, mw, tuck = null, hang = null) {
  const n = m.n, f = new Float32Array(m.u8.buffer, m.u8.byteOffset, n * 11), i8 = new Int8Array(m.u8.buffer, m.u8.byteOffset, n * 44), u8 = m.u8;
  const mo = m.mor ? new Int16Array(m.mor.buffer, m.mor.byteOffset, n * 15) : null, P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  const {w: Wm, z: worn = 0, y: fat = 0, bell = null} = mw, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  for (let i = 0; i < n; i++) {
    let x = f[i * 11], y = f[i * 11 + 1], z = f[i * 11 + 2];
    const fk = worn ? 1 - worn * sm(1.535, 1.56, y) : 1, y0 = y, x0 = x, z0 = z;
    if (mo) for (let k = 0; k < 5; k++) { const w = Wm[k] * (k == 1 || k == 2 ? fk : 1); if (!w) continue; x += mo[i * 15 + k * 3] * 1e-4 * w; y += mo[i * 15 + k * 3 + 1] * 1e-4 * w; z += mo[i * 15 + k * 3 + 2] * 1e-4 * w }
    if (mw.bre) {/* a breath (13-charshader uBr) */
      const [dx, dy, dz] = breath(x0, y0, z0, m.u8, i, mw.bre); x += dx; y += dy; z += dz;
    }
    let nx = i8[i * 44 + 12] / 127, ny = i8[i * 44 + 13] / 127, nz = i8[i * 44 + 14] / 127;
    if (fat > 0 && bell) { const v = (y0 - bell[0]) / bell[1]; ny += fat * bell[2] * v * Math.exp(-v * v) * Math.max(nz, 0) * sm(.215, .05, Math.abs(x0)) * (m.lods ? 1 : u8[i * 44 + 19] / 255); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l }
    if (Wm[0] && mw.fem && !m.near) {/* a woman's chest and waist (12b femTipGLSL; on clothes: 14b obFem) */
      if (!m.lods) { for (const [j, q] of [[0, 32], [1, 33], [2, 34]]) { const d = i8[i * 44 + q] / 64 * Wm[0]; if (j == 0) nx += d; else if (j == 1) ny += d; else nz += d } }
      else if (!u8[i * 44 + 16]) { const F = mw.fem, s = y0 > F.y ? F.up : F.down, v = (y0 - F.y) / s, ax = Math.abs(x0), t = Math.min(1, Math.max(0, (F.x1 - ax) / (F.x1 - F.x0))), b = F.bust * Math.exp(-v * v) * Math.max(nz, 0), wv = (y0 - F.wy) / F.ws; const ax_ = Math.abs(nx); nx += Wm[0] * Math.sign(x0) * b * 6 * t * (1 - t) / (F.x1 - F.x0); ny += Wm[0] * (b * 2 * v / s * t * t * (3 - 2 * t) - 2 * F.waist / F.ws * wv * Math.exp(-wv * wv) * ax_ * (ax < .24 ? 1 : 0)) }
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    }
    if (tuck && tuck[i]) { const t = tuck[i]; x -= nx * t; y -= ny * t; z -= nz * t }
    let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
    for (let k = 0; k < 4; k++) {
      const w = u8[i * 44 + 20 + k] / 255; if (!w) continue; const o = u8[i * 44 + 24 + k] * 16;
      px += w * (B[o] * x + B[o + 4] * y + B[o + 8] * z + B[o + 12]); py += w * (B[o + 1] * x + B[o + 5] * y + B[o + 9] * z + B[o + 13]); pz += w * (B[o + 2] * x + B[o + 6] * y + B[o + 10] * z + B[o + 14]);
      qx += w * (B[o] * nx + B[o + 4] * ny + B[o + 8] * nz); qy += w * (B[o + 1] * nx + B[o + 5] * ny + B[o + 9] * nz); qz += w * (B[o + 2] * nx + B[o + 6] * ny + B[o + 10] * nz);
    }
    const l = Math.hypot(qx, qy, qz) || 1; P[i * 3] = px; P[i * 3 + 1] = py; P[i * 3 + 2] = pz; N[i * 3] = qx / l; N[i * 3 + 1] = qy / l; N[i * 3 + 2] = qz / l;
  }
  if (hang) hang(m, B, mw, P, N);
  return {P, N};
}
/* the vertex shader's hanging cloth (src/js/13b-hang hangGLSL), sum for sum. G: {H: HANG, J: HJ, hand: handEnd of each side} from the game; gr: the
   ground as a plane [slope x, there is any, slope z, height at 0,0]. For skin(.., hang) */
export const hangOf = (G, gr = null) => (m, B, mw, P, N) => {
  const {H, J} = G, n = m.n, i8 = new Int8Array(m.u8.buffer, m.u8.byteOffset, n * 44), u8 = m.u8, len = Math.hypot, hz = p => [p[0], p[1], p[2] + H.hz];
  const tr = (b, p) => { const o = b * 16; return [0, 1, 2].map(k => B[o + k] * p[0] + B[o + 4 + k] * p[1] + B[o + 8 + k] * p[2] + B[o + 12 + k]) };
  const k = len(B[0], B[1], B[2]), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  /* what the build adds (HANG.fat, HANG.thin) */
  const fat = mw.y || 0, Q = fat > 0 ? H.fat : H.thin, by = v => Math.abs(fat) * v;
  const tk = [1, -1].map(s => [tr(0, [s * H.tx, H.ty[0], H.tz + by(Q.z[0])]), tr(2, [s * H.tx, H.ty[1], H.tz + by(Q.z[1])])]), th = [[tr(11, hz(J.hiL)), tr(11, J.knL)], [tr(14, hz(J.hiR)), tr(14, J.knR)]], rr = (r, q) => r.map((v, e) => (v + H.off + by(q[e])) * k), Rk = rr(H.trunk, Q.trunk), Rh = rr(H.thigh, Q.thigh), up = (a, b) => a.map((v, c) => v + (b[c] - v) * H.armTop[0]), am = [[tr(5, up(J.elL, J.shL)), tr(5, J.elL)], [tr(8, up(J.elR, J.shR)), tr(8, J.elR)], [tr(5, J.elL), tr(7, G.hand[0])], [tr(8, J.elR), tr(10, G.hand[1])]], Ra = (H.arm + H.off + by(Q.arm)) * k;
  const wideTk = tk.map((s, i) => s.map((p, e) => p.map((v, c) => v + (v - tk[1 - i][e][c]) * .35)));
  const capsule = (x, a, b, ra, rb) => {
    const h = b.map((v, c) => v - a[c]), s = Math.min(1, Math.max(0, ((x[0] - a[0]) * h[0] + (x[1] - a[1]) * h[1] + (x[2] - a[2]) * h[2]) / Math.max(h[0] * h[0] + h[1] * h[1] + h[2] * h[2], 1e-6)));
    const c = a.map((v, j) => v + h[j] * s), e = x.map((v, j) => v - c[j]), l = len(...e), r = ra + (rb - ra) * s; return l < r ? c.map((v, j) => v + e[j] * r / Math.max(l, 1e-4)) : x;
  };
  const D3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ad = (a, b, t) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t], mid = t => [0, 1, 2].map(c => (tk[0][t][c] + tk[1][t][c]) / 2), Tm = mid(0), Um = mid(1);
  const sleeve = (x, m, a, b, ra, rb) => {
    const h = ad(b, a, -1), hh = Math.max(D3(h, h), 1e-6), cl = (v, a, b) => Math.min(b, Math.max(a, v)), s = cl(D3(ad(x, a, -1), h) / hh, 0, 1), r = ra + (rb - ra) * s, q = ad(a, h, s), k = ad(Um, Tm, -1); let w = ad(ad(Tm, k, cl(D3(ad(q, Tm, -1), k) / D3(k, k), 0, 1)), q, -1); w = ad(w, h, -D3(w, h) / hh); const wl = Math.max(len(...w), 1e-4); w = w.map(v => v / wl);
    const f = ad(x, q, -1), e = ad(f, w, -cl(D3(f, w), 0, Math.min(wl, H.reach[0] * r / .07))); if (D3(e, e) >= r * r) return x; m = ad(m, h, -D3(m, h) / hh); const ml = len(...m) || 1; m = m.map(v => v / ml); let mw = D3(m, w); if (mw > .95) return capsule(x, a, b, ra, rb); if (mw > 0) { m = ad(m, w, -mw); const l = len(...m); m = m.map(v => v / l); mw = 0 }
    const fp = ad(f, w, -D3(f, w)), mp = ad(m, w, -mw), A = D3(mp, mp); let B = D3(fp, mp), d = A < 1e-4 ? -1 : (-B + Math.sqrt(Math.max(0, B * B - A * (D3(fp, fp) - r * r)))) / A; if (d < 0 || D3(f, w) + mw * d < 0) { B = D3(f, m); d = -B + Math.sqrt(Math.max(0, B * B - D3(f, f) + r * r)) }
    return ad(x, m, cl(d, 0, H.reach[1] * r / .07));
  };
  const offLine = (x, a, b) => { const h = b.map((v, c) => v - a[c]), s = Math.min(1, Math.max(0, h.reduce((t, v, c) => t + v * (x[c] - a[c]), 0) / Math.max(h.reduce((t, v) => t + v * v, 0), 1e-6))); return len(...x.map((v, c) => v - a[c] - h[c] * s)) };
  const slab = (x, [a, b], [c, d], [ra, rb]) => {
    const o = a.map((v, j) => (v + c[j]) / 2), h = b.map((v, j) => (v + d[j]) / 2 - o[j]), s = Math.min(1, Math.max(0, h.reduce((t, v, j) => t + v * (x[j] - o[j]), 0) / Math.max(h.reduce((t, v) => t + v * v, 0), 1e-6))), r = ra + (rb - ra) * s;
    return capsule(x, a.map((v, j) => v + (b[j] - v) * s), c.map((v, j) => v + (d[j] - v) * s), r, r);
  };
  const inSlab = (x, [a, b], [c, d], [ra, rb]) => {
    const o = a.map((v, j) => (v + c[j]) / 2), h = b.map((v, j) => (v + d[j]) / 2 - o[j]), dt = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], cl = t => Math.min(1, Math.max(0, t)), s = cl(dt(h, x.map((v, j) => v - o[j])) / Math.max(dt(h, h), 1e-6));
    const p = a.map((v, j) => v + (b[j] - v) * s), w = c.map((v, j) => v + (d[j] - v) * s - p[j]), t = cl(dt(x.map((v, j) => v - p[j]), w) / Math.max(dt(w, w), 1e-6)); const e = x.map((v, j) => v - p[j] - w[j] * t), al = dt(e, h) / Math.max(dt(h, h), 1e-6); return len(...e.map((v, j) => v - h[j] * al)) / (ra + (rb - ra) * s);
  };
  const floor = (x, y, z, e) => gr && gr[1] > .5 ? Math.max(y, x * gr[0] + z * gr[2] + gr[3] + e) : y;
  for (let i = 0; i < n; i++) {
    const q = i * 44, w = Math.abs(i8[q + 31]), ins = i8[q + 31] < 0 ? H.lining : 0; if (!w) continue;
    const h = [0, 1, 2].map(c => (i8[q + 28 + c] + u8[q + 36 + c] / 255) * H.unit), of = [0, 0, 0];
    for (let j = 0; j < 4; j++) { const f = u8[q + 20 + j] / 255; if (!f) continue; const o = u8[q + 24 + j] * 16; for (let c = 0; c < 3; c++) of[c] += f * (B[o + c] * h[0] + B[o + 4 + c] * h[1] + B[o + 8 + c] * h[2]) }
    const L = len(...of); if (L < 1e-4) continue; const d0 = of.map(v => v / L); let x = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; const R = x.map((v, c) => v - of[c]), nn = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];
    if (u8[q + 16] == 17) {
      let d = [0, -1, 0]; const s = Math.min(0, -nn[1] + .12); d = d.map((v, c) => v - nn[c] * s + d0[c] * .3); const l0 = len(...d), b = .55 * (w / 127) ** 2 * (1 - sm(.88, .99, nn[1])); d = d.map((v, c) => v / l0 * (1 - b) - (c == 1 ? b : 0)); const l = len(...d); x = R.map((v, c) => v + d[c] / l * L); x[1] = floor(...x, H.lift * .5);
      P[i * 3] = x[0]; P[i * 3 + 1] = x[1]; P[i * 3 + 2] = x[2]; continue;
    }
    const ll = L / H.steps, cape = H.capes.includes(u8[q + 16]); let dn = d0.map((v, c) => v * H.stiff - (c == 1 ? .999 : 0)); { const e = len(...dn); dn = dn.map(v => v / e) } x = R;
    const isSc = u8[q + 16] == 22 || u8[q + 16] == 23, tK = isSc ? wideTk : tk, q0 = inSlab(isSc ? [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] : R, tK[0], tK[1], Rk), q1 = isSc ? Math.min(1.6, Math.max(.75, q0)) : 1, qt = isSc ? q1 : Math.min(1, Math.max(.85, q0)), qh = isSc ? q1 : Math.min(1, Math.max(.85, inSlab(R, th[0], th[1], Rh))), lay = H.lift - ins + H.heap[0] * (1 - w / 127) + H.heap[1] * (1 + Math.sin(h[0] * H.heap[2] + h[2] * H.heap[3]));
    const ax_ = ad(Um, Tm, -1), om = ad(ad(R, Tm, -1), ax_, -D3(ad(R, Tm, -1), ax_) / D3(ax_, ax_));
    const qA = cape ? [am[0], am[1]].map(([a, b]) => Math.min(1, Math.max(.7, offLine(R, a, b) / (Ra - ins)))) : null;
    for (let it = 0; it < H.steps; it++) {
      const g = Math.min(1, (it + 1) * ll / (k * H.full)), sc = (R, q) => R.map(v => (v - ins) * (q + (q1 - q) * g)), rk = sc(Rk, qt), rh = sc(Rh, qh), o = x; x = x.map((v, c) => v + dn[c] * ll);
      for (let j = 0; j < 2; j++) {
        x = slab(x, tK[0], tK[1], rk); x = slab(x, th[0], th[1], rh); for (const [a, b] of th) x = capsule(x, a, b, ...rh);
        if (cape) am.forEach(([a, b], n) => { const r = (Ra - ins) * (qA[n & 1] + (1 - qA[n & 1]) * g); x = sleeve(x, om, a, b, n < 2 ? r * H.armTop[1] : r, n > 1 ? r + H.hand * k : r) });
        x[1] = floor(...x, lay);
        if (!j) { const e = x.map((v, c) => v - o[c]), r = len(...e) || 1e-6; x = o.map((v, c) => v + e[c] / r * ll) }
      }
    }
    if (u8[q + 16] >= 22 && u8[q + 16] < 24) {
      const [a, b] = [0, 1].map(t => [0, 1, 2].map(c => (tk[0][t][c] + tk[1][t][c]) / 2)), h = b.map((v, c) => v - a[c]), P0 = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], s = Math.min(1, Math.max(0, h.reduce((t, v, c) => t + v * (P0[c] - a[c]), 0) / h.reduce((t, v) => t + v * v, 0)));
      let e = P0.map((v, c) => v - a[c] - h[c] * s); const l = len(...e) || 1; e = e.map(v => v / l); const t = Math.min(0, e.reduce((t, v, c) => t + v * (x[c] - P0[c]), 0)); x = x.map((v, c) => v - e[c] * t); x[1] = floor(...x, lay);
    }
    const e = x.map((v, c) => v - R[c]), l = len(...e) || 1e-6, d1 = e.map(v => v / l), v = [d0[1] * d1[2] - d0[2] * d1[1], d0[2] * d1[0] - d0[0] * d1[2], d0[0] * d1[1] - d0[1] * d1[0]], c = d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2];
    if (c > -.95) { const vn = v[0] * nn[0] + v[1] * nn[1] + v[2] * nn[2], cr = [v[1] * nn[2] - v[2] * nn[1], v[2] * nn[0] - v[0] * nn[2], v[0] * nn[1] - v[1] * nn[0]], r = nn.map((a, j) => a * c + cr[j] + v[j] * vn / (1 + c)), rl = len(...r) || 1; for (let j = 0; j < 3; j++) N[i * 3 + j] = r[j] / rl }
    P[i * 3] = x[0]; P[i * 3 + 1] = x[1]; P[i * 3 + 2] = x[2];
  }
};
/* the ground a lying body is on, for poses captured without it: level with the lowest point of the body */
export function groundUnder(name, P) { if (!/^(dead|down|prone|crawl)/.test(name)) return null; let y = 1e9; for (let i = 1; i < P.length; i += 3) y = Math.min(y, P[i]); return [0, 1, 0, y] }

/* a camera looking along D (unit) at C, orthographic, px pixels per metre, w x h pixels */
export function camera(D, C, w, h, px) {
  const l = Math.hypot(D[0], D[2]), R = l > 1e-4 ? [-D[2] / l, 0, D[0] / l] : [1, 0, 0];
  const U = [R[1] * D[2] - R[2] * D[1], R[2] * D[0] - R[0] * D[2], R[0] * D[1] - R[1] * D[0]];
  return {D, C, R, U, w, h, px};
}
/* a frame: nearest depth, which mesh, which triangle, and its winding (1: seen from its front) */
export const frame = (w, h) => ({w, h, z: new Float32Array(w * h).fill(1e9), id: new Int8Array(w * h).fill(-1), tri: new Int32Array(w * h), fr: new Int8Array(w * h), u: new Float32Array(w * h), v: new Float32Array(w * h)});
/* draws triangles idx[from..to) of P into F as mesh number id. bias: per-vertex extra depth (metres; the shader's
   depth bias) or null. keep(front): draw this side? each(pixel, depth, front, triangle): called for every covered pixel
   instead of the depth test, for tests that need all layers */
export function draw(F, cam, P, idx, id, {bias = null, keep = null, each = null} = {}) {
  const n = P.length / 3, S = new Float32Array(n * 3), {D, C, R, U, w, h, px} = cam;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3] - C[0], y = P[i * 3 + 1] - C[1], z = P[i * 3 + 2] - C[2];
    S[i * 3] = w / 2 + (x * R[0] + y * R[1] + z * R[2]) * px; S[i * 3 + 1] = h / 2 - (x * U[0] + y * U[1] + z * U[2]) * px; S[i * 3 + 2] = x * D[0] + y * D[1] + z * D[2] + (bias ? bias[i] : 0);
  }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ax = S[a], ay = S[a + 1], bx = S[b], by = S[b + 1], cx = S[c], cy = S[c + 1];
    const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (ar > -1e-9 && ar < 1e-9) continue;
    const front = ar < 0; if (keep && !keep(front, t)) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((cx - bx) * (y - by) - (cy - by) * (x - bx)) / ar, v = ((ax - cx) * (y - cy) - (ay - cy) * (x - cx)) / ar, s = 1 - u - v;
      if (u < 0 || v < 0 || s < 0) continue;
      const z = u * S[a + 2] + v * S[b + 2] + s * S[c + 2], q = y * w + x;
      if (each) { each(q, z, front, t); continue }
      if (z < F.z[q]) { F.z[q] = z; F.id[q] = id; F.tri[q] = t; F.fr[q] = front ? 1 : 0; F.u[q] = u; F.v[q] = v }
    }
  }
}
/* a PNG from an RGB byte array */
export function png(path, w, h, rgb) {
  const crcT = png.T || (png.T = Int32Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? -306674912 ^ (n >>> 1) : n >>> 1; return n }));
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  const raw = Buffer.alloc(h * (w * 3 + 1)); for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
