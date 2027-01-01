/* ===== Rock formations and shallow caves (owner messages 197, 456; docs/work/rocks.md) =====
   "Caves shouldn't be elaborate ... they might go back for a few feet, and they need to be big enough for the monsters to get in after you.
   Or if they're small, then the monster should at least be able to grab you and pull you out."
   Six of them: a hollow under a crag that a creature walks into (den), a crack one crawls into and is pulled out of (crack), an arch,
   a pillar with its cap, a cleft one walks through, slabs one walks up from behind and that fall off steep in front.
   One shape is behind each: a grid of distances to the rock (below 0 inside it). The picture is made from it (cragMesh), and walls, tops,
   sight, thrown things and the camera ask it (cragPush, cragTop, cragHit), so it is solid just where it looks solid. The floor is the ground.
   They belong to the land, not to what people built: the same at every amount of places (20g). */
const CRAG = {
  /* blocks: [across, up, along, half width, height, how far its sides lean, the side that lies back (angle), by how much].
     way: the way in or through: points [across, along, half width, height]; ends: which of its ends are open. Mouths look along +w */
  den: {du: 9, dw: 7.5, y1: 8, n: 2, seed: 11, B: [[-3.6, .8, -.8, 4.0, 4.6, .22], [3.5, .8, -1.2, 4.2, 4.2, .3], [0, 2.6, -1.0, 4.3, 3.9, .2], [-.4, 1, -3.6, 4.0, 4.9, .4], [-6.4, 0, 1.6, 1.7, 1.9, .3], [6.5, 0, 1.0, 1.5, 1.5, .4]],
    way: [[0, 5.2, 3.0, 4.7], [0, 2.4, 2.75, 4.5], [.1, -.4, 2.5, 4.2], [.2, -2.0, 1.9, 3.7]], ends: [1, 0], rc: 8.6, level: .8},
  crack: {du: 6.5, dw: 5.6, y1: 5.6, n: 2, seed: 23, B: [[-2.2, .5, -.3, 2.8, 2.9, .25], [2.3, .5, -.5, 2.7, 2.5, .3], [0, 1.6, -.6, 3.0, 2.6, .25], [.6, .4, -2.4, 2.6, 3.2, .4]],
    way: [[0, 3.6, 1.15, 1.42], [0, 1.9, 1.1, 1.38], [0, .2, 1.0, 1.3], [0, -.5, .85, 1.2]], ends: [1, 0], rc: 5.9, level: .45, low: 1},
  arch: {du: 9, dw: 4.6, y1: 9, n: 1, seed: 37, B: [[-5.0, 1, 0, 2.7, 5.4, .2], [5.1, 1, .2, 2.9, 5.0, .25], [-1.8, 5.2, .1, 2.3, 2.2, .1], [1.9, 5.1, .1, 2.4, 2.1, .1], [-6.6, 0, 1.6, 1.8, 2.2, .4], [6.8, 0, -1.6, 1.6, 1.8, .4]],
    way: [[0, 4.6, 3.0, 5.0], [0, 0, 2.8, 5.3], [0, -4.6, 3.0, 5.0]], ends: [1, 1], rc: 8.7, level: 1.6},
  pillar: {du: 6, dw: 6, y1: 10, n: 1, seed: 41, B: [[-.3, .2, .2, 3.1, 2.0, .55], [.3, 2.0, -.2, 1.9, 2.3, .3, 1, .55], [-.25, 4.5, .25, 1.35, 1.7, .05], [.6, 7.0, -.1, 3.7, .95, .15], [-1.0, 7.9, .5, 1.7, .8, .5], [-3.6, 0, 1.6, 1.2, 1.3, .3], [2.9, 0, -2.8, 1.4, 1.2, .4]], rc: 4.9, level: 3},   /* (a table of rock on a stump: wind and frost did it) */
  cleft: {du: 9.5, dw: 9, y1: 8, n: 1, seed: 53, B: [[-4.9, .8, 1.5, 3.9, 5.2, .22], [-4.5, .8, -3.4, 3.7, 4.4, .25], [5.0, .8, -1.6, 4.0, 5.5, .2], [4.5, .6, 3.6, 3.5, 3.9, .3], [-7.2, 0, -.6, 1.8, 2.4, .4], [7.6, 0, 2.2, 1.6, 2.0, .4]],
    way: [[-.2, 8.4, 2.1, 99], [.3, 4, 1.75, 99], [-.25, 0, 1.6, 99], [.3, -4, 1.75, 99], [.2, -8.4, 2.1, 99]], ends: [1, 1], rc: 9.9, level: 2},
  slabs: {du: 10, dw: 9.4, y1: 8, n: 2, seed: 67, B: [[2.2, .2, 0, 6.0, 5.6, .16, PI / 2, 1.55], [0, .1, -4.2, 4.6, 4.1, .18, PI / 2, 1.5], [.4, .1, 4.0, 4.4, 4.6, .18, PI / 2, 1.5], [-5.6, 0, 1.6, 1.9, 1.8, .4], [-5.0, 0, -3.4, 1.5, 1.4, .4]], up: [9.4, 0], rc: 9.6, level: 4.5},
};
const CRS = .36, CRY0 = -3.2;
let CRAGS = [], CRAGM = 1;   /* rare on purpose: nine in the whole land (465). CRAGM: more of them, for the tests */
/* noise that is the same every night and on every page: each shape is made once (n2 and hsh of 00-core go with the night's seed) */
const crh = (x, z, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k + 7 | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
const crn = (x, z) => { const X = floor(x), Z = floor(z), a = x - X, b = z - Z, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return lerp(lerp(crh(X, Z), crh(X + 1, Z), s), lerp(crh(X, Z + 1), crh(X + 1, Z + 1), s), t) * 2 - 1 };
/* where along its way a spot is and how far off its middle: [points passed, distance, half width, height] */
function cragWay(S, u, w) {
  let b = null, bd = 1e9; const W = S.way; if (!W) return null;
  for (let i = 0; i < W.length - 1; i++) { const A = W[i], B = W[i + 1], x = B[0] - A[0], z = B[1] - A[1], t = clamp(((u - A[0]) * x + (w - A[1]) * z) / (x * x + z * z)), d = hypot(u - A[0] - x * t, w - A[1] - z * t); if (d < bd) { bd = d; b = [i + t, d, lerp(A[2], B[2], t), lerp(A[3], B[3], t)] } }
  return b;
}
function cragField(k) {
  const S = CRAG[k]; if (S.g) return S;
  const R = rng(S.seed * 977 + 5), F = [], s = CRS, nu = ceil(2 * S.du / s) + 1, nw = ceil(2 * S.dw / s) + 1, ny = ceil((S.y1 - CRY0) / s) + 1, g = new Float32Array(nu * nw * ny);
  /* great blocks leaning on each other, each the inside of a dozen planes */
  for (const [u, y, w, r, h, lean, side, back] of S.B) {
    const f = [], P = (n, d) => { n = norm(n); f.push(n[0], n[1], n[2], -(u * n[0] + y * n[1] + w * n[2]) - d) };
    P([(R() - .5) * .3, 1, (R() - .5) * .3], h); if (y > 2) P([(R() - .5) * .3, -1, (R() - .5) * .3], h * .55 + .6);
    for (let i = 0, n = 8; i < n; i++) { const a = (i + R() * .6) / n * TAU, e = side != null && cos(a - side) > .3 ? back : lean * (.6 + R() * .8); P([sin(a), e, cos(a)], r * (.9 + R() * .2) * (e > 1 ? .78 : 1)) }
    for (let i = 0; i < 3; i++) { const a = R() * TAU; P([sin(a), .9 + R() * .5, cos(a)], (r + h) * .5 * (1.0 + R() * .25)) }
    F.push(f);
  }
  /* broken stone: every lump of it has a flat face of its own */
  const chips = (z, sd) => (u, y, w) => {
    u /= z; w /= z; y /= z * .7; const a = floor(u), b = floor(y), c = floor(w); let bd = 9, v = 0;
    for (let i = a - 1; i <= a + 1; i++) for (let k = c - 1; k <= c + 1; k++) for (let j = b - 1; j <= b + 1; j++) { const q = i * 7 + j * 131 + sd, r = k * 3 + j, x = i + crh(q, r, 1) - u, e = j + crh(q, r, 2) - y, o = k + crh(q, r, 3) - w, d = x * x + e * e + o * o; if (d < bd) { bd = d; const p = crh(q, r, 4) - .5, m = crh(q, r, 5) - .5, n = crh(q, r, 6) - .5; v = (x * p + e * m + o * n) * 1.1 + (p + n) * .3 } }
    return v;
  }, chA = chips(2.1, S.seed), chB = chips(.95, S.seed + 50), tl = (R() - .5) * .28, tm = (R() - .5) * .28;
  for (let k = 0; k < nw; k++) for (let i = 0; i < nu; i++) {
    const u = i * s - S.du, w = k * s - S.dw, W = cragWay(S, u, w);
    for (let j = 0; j < ny; j++) {
      const y = j * s + CRY0, Y = max(0, y); let o = 1e9;
      for (const f of F) { let m = -1e9; for (let e = 0; e < f.length && m < o; e += 4) { const v = u * f[e] + Y * f[e + 1] + w * f[e + 2] + f[e + 3]; if (v > m) m = v } if (m < o) o = m }
      if (o > 1.9) { g[(j * nw + k) * nu + i] = o; continue }
      /* beds of stone: harder and softer layers, a little tilted, stand out and fall back */
      const q = y + u * tl + w * tm + .35 * crn(u * .3 + 9, w * .3), bd = crn(q * 1.15, S.seed * 3.1) * .30 + crn(q * 2.9, S.seed * 1.7) * .12, n = crn(u * .26 + y * .12 + S.seed, w * .26 - y * .14), cp = chA(u, y, w) * .62 + chB(u, y, w) * .26, gentle = S.up && u > 0 ? .45 : 1;
      o += (bd + n * .45 + cp) * gentle;
      if (W) { const [, d, hw, hh] = W, p = max(0, d) / hw, t = Y / hh, v = (pow(p * p * p + t * t * t, 1 / 3) - 1) * min(hw, hh > 20 ? hw : hh) + (S.low ? .10 : .22) * n + (S.low ? .12 : .26) * cp + .06; o = max(o, -v) }
      g[(j * nw + k) * nu + i] = o;
    }
  }
  /* nothing may hang at the edge of the grid; and the highest rock over each spot, for the quick questions */
  const top = new Float32Array(nu * nw).fill(-9); for (let j = 0; j < ny; j++) for (let k = 0; k < nw; k++) for (let i = 0; i < nu; i++) { const q = (j * nw + k) * nu + i; if (i < 1 || k < 1 || j > ny - 2 || i > nu - 2 || k > nw - 2) g[q] = max(g[q], .05); if (g[q] < 0) top[k * nu + i] = j * s + CRY0 }
  return Object.assign(S, {g, nu, nw, ny, top});
}
/* how far (u, y, w) is from the rock's face: below 0 inside it */
function cragD(S, u, y, w) {
  const a = (u + S.du) / CRS, b = (w + S.dw) / CRS, c = (min(y, S.y1 - .01) - CRY0) / CRS, nu = S.nu; if (a < 0 || b < 0 || a >= nu - 1 || b >= S.nw - 1 || y > S.y1 + 1) return 2;
  const i = floor(a), k = floor(b), j = clamp(floor(c), 0, S.ny - 2), f = a - i, h = b - k, e = clamp(c - j), L_ = S.nw * nu, q = j * L_ + k * nu + i, g = S.g;
  const x0 = lerp(g[q], g[q + 1], f), x1 = lerp(g[q + nu], g[q + nu + 1], f), y0 = lerp(g[q + L_], g[q + L_ + 1], f), y1 = lerp(g[q + L_ + nu], g[q + L_ + nu + 1], f);
  return lerp(lerp(x0, x1, h), lerp(y0, y1, h), e);
}
const cragN = (S, u, y, w, h = .25) => [(cragD(S, u + h, y, w) - cragD(S, u - h, y, w)) / (2 * h), (cragD(S, u, y + h, w) - cragD(S, u, y - h, w)) / (2 * h), (cragD(S, u, y, w + h) - cragD(S, u, y, w - h)) / (2 * h)];
const cragOver = (S, u, w) => { let t = -9; const a = floor((u + S.du) / CRS), b = floor((w + S.dw) / CRS); if (a < 0 || b < 0 || a >= S.nu - 1 || b >= S.nw - 1) return t; for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) t = max(t, S.top[(b + k) * S.nu + a + i]); return t };
/* the top of the rock below somebody's knees; null where there is none (the ground carries them) */
function cragTop(S, u, w, y) {
  const m = cragOver(S, u, w); if (m < -.5) return null;
  let h = min(y + .7, m + CRS + .05), d = cragD(S, u, h, w); if (d < 0) return null;
  for (let q = h - .18; q > -.6; q -= .18) { const e = cragD(S, u, q, w); if (e < 0) return q + .18 * (-e / (d - e)); d = e }
  return null;
}
/* bodies: held off the rock at the hip, the chest and the head (lower than that is a step, or a slope to walk up) */
function cragPush(S, u, w, y, rad) {
  if (abs(u) > S.du || abs(w) > S.dw || cragOver(S, u, w) < -1 && cragOver(S, u + .7, w) < -1 && cragOver(S, u - .7, w) < -1 && cragOver(S, u, w + .7) < -1 && cragOver(S, u, w - .7) < -1) return null;
  const low = lowOf(), k = min(rad, .8), a = min(k < .5 ? .8 : 1.15, low * .8), H = [a, (a + low) / 2, max(a, low - k * .6)]; let ch = 0;
  for (let i = 0; i < 4; i++) {
    let b = null, bd = 1e-3;
    for (const h of H) { const d = cragD(S, u, y + h, w); if (d > k) continue; const n = cragN(S, u, y + h, w), l = hypot(n[0], n[1], n[2]) || 1, f = hypot(n[0], n[2]); if (f < .25 * l) continue; const p = (k - d / l) * (l / f > 1.6 ? .7 : 1); if (p > bd) { bd = p; b = [n[0] / f, n[2] / f] } }
    if (!b) break; const s = min(bd, .8); u += b[0] * s; w += b[1] * s; ch = 1;
  }
  return ch ? [u, w] : null;
}
function cragHit(S, u, w, y, rad, feet) {
  if (abs(u) > S.du + .5 || abs(w) > S.dw + .5 || y > S.y1 || cragD(S, u, y, w) > rad) return false;
  /* (feet: a slope they can walk up is no wall) */
  if (feet != null) { const t = cragTop(S, u, w, feet + .9); if (t != null && t - feet > -1.5 && cragD(S, u, t + 1.4, w) > .4) { const n = cragN(S, u, t, w); if (n[1] > .62 * hypot(n[0], n[1], n[2])) return false } }
  return true;
}
/* ---- the picture: the face of the rock out of the grid, one corner in every cell the face goes through. st 2: for from far off ---- */
function cragMesh(k, st = 1) {
  const S = cragField(k), m = new Mesh(), {nu, nw, ny, g} = S, s = CRS * st, id = new Map(), V = [], NU = floor((nu - 1) / st) + 1, NW = floor((nw - 1) / st) + 1, NY = floor((ny - 1) / st) + 1, at = (i, j, q) => g[(j * st * nw + q * st) * nu + i * st], key = (i, j, q) => (j * NW + q) * NU + i;
  const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], q = new Float32Array(8);
  for (let j = 0; j < NY - 1; j++) for (let z = 0; z < NW - 1; z++) for (let i = 0; i < NU - 1; i++) {
    let c = 0, x = 0, y = 0, o = 0, n0 = 0; for (let n = 0; n < 8; n++) { q[n] = at(i + (n & 1), j + (n >> 1 & 1), z + (n >> 2 & 1)); if (q[n] < 0) n0++ } if (!n0 || n0 == 8) continue;
    for (const [a, b] of ED) if (q[a] < 0 != q[b] < 0) { const t = q[a] / (q[a] - q[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); o += lerp(a >> 2, b >> 2, t); c++ }
    id.set(key(i, j, z), V.length); V.push([(i + x / c) * s - S.du, (j + y / c) * s + CRY0, (z + o / c) * s - S.dw]);
  }
  const N_ = [], nrm = e => N_[e] || (N_[e] = norm(cragN(S, ...V[e], .2))), seen = new Map();
  /* light: how much of the sky it sees, by feeling out from the face in a dozen directions */
  const DR = []; for (let i = 0; i < 14; i++) { const y = .12 + .86 * (i + .5) / 14, a = i * 2.4, r = sqrt(1 - y * y); DR.push([sin(a) * r, y, cos(a) * r]) }
  const AO = [], aoOf = e => { if (AO[e] != null) return AO[e]; const [u, y, w] = V[e], n = nrm(e); let a = 0, t = 0; for (const d of DR) { const c = .35 + .65 * max(0, n[0] * d[0] + n[1] * d[1] + n[2] * d[2]); t += c; let o = 1; for (const r of [.5, 1, 1.7, 2.7, 4.2]) { const x = cragD(S, u + n[0] * .3 + d[0] * r, y + n[1] * .3 + d[1] * r, w + n[2] * .3 + d[2] * r); if (x < 0) { o = 0; break } o = min(o, .35 + x * 1.3 / r) } a += c * clamp(o) } return AO[e] = clamp(pow(a / t, 1.15) * 1.08, .05, 1) * (y < .5 ? lerp(.72, 1, clamp(y / .5)) : 1) };
  const quad = (a, b, c, d, f) => {
    const Q = [id.get(a), id.get(b), id.get(c), id.get(d)]; if (Q.some(e => e == null)) return; if (Q.every(e => V[e][1] < -2.9)) return; if (!f) Q.reverse();
    const n = norm(Q.reduce((p, e) => add(p, nrm(e)), [0, 0, 0])), ax = abs(n[1]) > .66 ? 1 : abs(n[0]) > abs(n[2]) ? 0 : 2, P = V[Q[0]], ms = n[1] > .64 + .2 * crn(P[0] * .5, P[2] * .5) + .3 * crn(P[0] * 1.9 + 5, P[2] * 1.9 + P[1]) && aoOf(Q[0]) > .6, L_ = ms ? L.MOSS : L.ROCK;
    const v = Q.map(e => { const t = e * 8 + ax * 2 + ms; let i = seen.get(t); if (i == null) { const [u, y, w] = V[e], z = ms ? .5 : .24; i = m.vt(V[e], nrm(e), (ax == 0 ? w : u) * z, (ax == 1 ? w : -y) * z, aoOf(e) * (ms ? .72 : .82), 0, L_); seen.set(t, i) } return i });
    m.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
  };
  for (let j = 1; j < NY - 1; j++) for (let z = 1; z < NW - 1; z++) for (let i = 1; i < NU - 1; i++) {
    const a = at(i, j, z) < 0;
    if (a != at(i + 1, j, z) < 0) quad(key(i, j - 1, z - 1), key(i, j, z - 1), key(i, j, z), key(i, j - 1, z), a);
    if (a != at(i, j + 1, z) < 0) quad(key(i - 1, j, z - 1), key(i - 1, j, z), key(i, j, z), key(i, j, z - 1), a);
    if (a != at(i, j, z + 1) < 0) quad(key(i - 1, j - 1, z), key(i, j - 1, z), key(i, j, z), key(i - 1, j, z), a);
  }
  return m;
}
/* made when it first comes into view, not for every page that opens */
const cragDraw = k => MS['p_' + k] || (MS['p_' + k] = cragMesh(k.replace('~', ''), k.endsWith('~') ? 2 : 1).build());
for (const k in CRAG) PT[k] = {crag: 1, mesh: null, r: CRAG[k].rc, clear: CRAG[k].rc, col: [], sk: 'rock', far: 2, cf: (u, w, y, rad) => cragPush(cragField(k), u, w, y, rad), sf: (u, w, y) => cragTop(cragField(k), u, w, y), hf: (u, w, y, rad, feet) => cragHit(cragField(k), u, w, y, rad, feet)};
/* the crack: a ceiling one lies under, as under a table (42d): covered there, and pulled out (88u) */
PT.crack.col = [[0, .9, 1.25, 1.5, 3.0, 0, .3, 1.16]];
/* in the crack at (x, z) */
const crackAt = (x, z) => propsAt(x, z).some(P => { if (!CRAG[P.k]?.low) return false; const [u, w] = pL(P, x, z), q = cragWay(CRAG[P.k], u, w); return q[1] < q[2] + .1 && w < 3.1 });
/* in the hollow or the crack of one (not under an arch): its roof is over p */
function cragIn(p) { for (const P of propsAt(p[0], p[2])) { const S = CRAG[P.k]; if (!S) continue; cragField(P.k); const [u, w] = pL(P, p[0], p[2]), y = p[1] - P.y, m = cragOver(S, u, w); if (m < y + .3) continue; for (let h = y + .3; h < m + .3; h += .3) if (cragD(S, u, h, w) < 0) return P } return null }

/* ---- where they stand: chosen with the land, before anybody builds (20g landFirst) ---- */
/* how high its foot stands on the ground h: [height, how uneven], or null where its way in cannot be walked */
function cragLay(P, h) {
  const S = CRAG[P.k]; let lo = 1e9, hi = -1e9;
  for (let q = 0; q < 16; q++) for (const r of [.5, 1]) { const b = q / 16 * TAU, y = h(P.x + sin(b) * S.rc * r, P.z + cos(b) * S.rc * r); lo = min(lo, y); hi = max(hi, y) }
  if (!S.way) return hi - lo > S.level ? null : lerp(lo, hi, .35); if (hi - lo > 5) return null;
  let a = 1e9, b = -1e9; for (const [u, w, hw] of S.way) for (const o of [-.6, 0, .6]) { const y = h(...pW(P, u + o * hw, w)); a = min(a, y); b = max(b, y) } return b - a > S.level ? null : S.low ? b - .05 : lerp(a, b, .6);
}
/* (asked before the fields and the places that are added, and before the picture of the paths: of those only what is known by now) */
function landCrags(taken, free) {
  CRAGS = []; const R = rng((SEED * 7907 + 41) >>> 0), ways = [...TRAILS.map(T => [T.pts, 2]), ...(ROAD ? [[ROAD.pts, ROAD.w + 2]] : [])];
  for (const k in CRAG) { const S = CRAG[k]; for (let i = 0, t = 0; i < S.n * CRAGM && t < 260; t++) {
    const a = R() * TAU, d = 70 + sqrt(R()) * (WORLD_R - 170), x = cos(a) * d, z = sin(a) * d, yaw = R() * TAU; if (!free(x, z, S.rc + 2) || CRAGS.some(c => hypot(c.x - x, c.z - z) < 105) || ways.some(([P, w]) => P.length > 1 && polyDist(P, x, z)[0] < S.rc + w)) continue;
    const P = {k, x, z, yaw, c: cos(yaw), s: sin(yaw)}; let bad = 0; for (let q = 0; q < 16 && !bad; q++) { const b = q / 16 * TAU, X = x + sin(b) * S.rc, Z = z + cos(b) * S.rc; if (waterAt(X, Z) != null || rimDist(X, Z) > -30) bad = 1 } if (bad) continue;
    P.y = cragLay(P, hFeat); if (P.y == null) continue;
    CRAGS.push(P); taken.push([x, z, S.rc]); i++;
    for (let q = 0, n = 2 + (R() * 3 | 0); q < n; q++) { const b = R() * TAU, D = S.rc + 1.5 + R() * 5; if (S.way && abs(cos(b)) > .8) continue; const [X, Z] = pW(P, sin(b) * D, cos(b) * D); ROCKC.push({x: X, z: Z, r: 1.6 + R() * 1.6, n: 1 + (R() * 3 | 0), s: .5 + R() * .7, seed: R() * 1e6 | 0}) }
  } }
}
/* with everything else there, on the ground as it is now (20c levels it for places) */
function cragsStand() { CRAGS = CRAGS.filter(c => { const y = cragLay(c, terrainH); if (y == null) return false; c.y = y; addProp(c.k, c.x, c.z, c.yaw, {y}); return true }) }
/* on the face of a cliff inland, where nothing grows and no boulder comes to lie */
const onFace = (x, z) => CLIFFS.some(C => { const d = (hypot(x - C.x, z - C.z) - C.R) * C.up; return d > -5 && d < 6 && abs(wrapA(atan2(z - C.z, x - C.x) - C.a)) < C.hs && hypot(...slopeAt(x, z)) > .95 });
/* ---- ways round them, in and out (50-ai via): the next point, or null when none has to do with it ---- */
function cragVia(e, T) {
  for (const P of CRAGS) {
    const D = hypot(P.x - e.pos[0], P.z - e.pos[2]), S = CRAG[P.k]; if (D > S.rc + 22) continue;
    const RC = S.rc, loc = p => { const [u, w] = pL(P, p[0], p[2]), q = cragWay(S, u, w), y = p[1] - P.y, r = hypot(u, w); return {u, w, y, r, in: !!q && q[1] < q[2] + .3 && r < RC + .5 && y < 2.2 && (S.ends[0] && S.ends[1] || w < S.way[0][1] + .2), top: !(q && q[1] < q[2]) && y > 1.7 && r < RC} };
    const E = loc(e.pos), Q = loc(T), pt = (u, w) => { const [x, z] = pW(P, u, w); return [x, terrainH(x, z), z] }, go_ = p => { if (e.ai) e.ai.wst = G.t; return p };
    const mouths = S.way ? [S.way[0], S.way[S.way.length - 1]].filter((_, i) => S.ends[i]).map(m => [m[0], m[1] + (S.low ? .3 : m[1] < 0 ? -1.6 : 1.6)]) : [];
    /* round it on the ground to (a, b), by the shorter side */
    const round = (a, b) => { const A = atan2(E.u, E.w), B = atan2(a, b), rb = hypot(a, b), d = wrapA(B - A), R_ = RC + (e.mon ? 1 : .4), vis = acos(clamp(R_ / max(R_ + .01, E.r))) + acos(clamp(R_ / max(R_ + .01, rb))); if (abs(d) < max(vis, .2)) return null; const k = A + clamp(d, -.45, .45), r = max(R_ + 1, min(E.r, R_ + 4)); return pt(sin(k) * r, cos(k) * r) };
    if (E.top) { if (S.up && !Q.top && e.ai && !e.mon) return E.u > 6 ? null : go_(pt(...S.up)); continue }
    if (E.in) { if (Q.in) return go_(T); let b = null, bd = 1e9; for (const m of mouths) { const d = hypot(m[0] - E.u, m[1] - E.w) + hypot(m[0] - Q.u, m[1] - Q.w); if (d < bd) { bd = d; b = m } } return go_(pt(...b)) }
    if (Q.in) { let b = null, bd = 1e9; for (const m of mouths) { const d = hypot(m[0] - E.u, m[1] - E.w) * (E.w * m[1] < 0 ? 1.5 : 1) + hypot(m[0] - Q.u, m[1] - Q.w); if (d < bd) { bd = d; b = m } } if (E.w * b[1] > 0 && abs(E.w) > abs(b[1]) - 2.4 && abs(E.u - b[0]) < (S.low ? .5 : 1.1)) return go_(T); return round(...b) || pt(...b) }
    if (Q.top) { if (!S.up) continue; const [a, b] = S.up; return E.u > 6 && abs(E.w - b) < 2.5 ? go_(T) : round(a, b) || pt(a, b) }
    if (E.r < RC + 16) { const x = Q.u - E.u, z = Q.w - E.w, l = x * x + z * z || 1, k = clamp(-(E.u * x + E.w * z) / l); if (k > 0 && k < 1 && hypot(E.u + x * k, E.w + z * k) < RC - .4) { const o = round(Q.u, Q.w); if (o) return o } }
  }
  return null;
}
