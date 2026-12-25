/* ===== Caves (owner message 197: "a cave now and then") =====
   A crag of rock with a way right through it: in at one mouth, round a bend into a chamber with a hole in its roof, round another
   bend and out. High enough for the creature. One shape is behind everything: CV.g, a grid of distances to the rock (below 0 inside
   it). The picture is made from it (caveMesh), and walls, floors, sight, thrown things and the camera ask it (cavePush, caveTop,
   caveHit), so it is solid just where it looks solid. The floor is the ground itself. Its gentle side can be climbed. */
const CAVEL = [   /* the way through: [across, along, half width, height] in the cave's own frame */
  [-1.6, -15.5, 2.7, 4.6], [-1.2, -12, 2.3, 4.2], [.9, -8, 2.35, 4.3], [2.3, -4.2, 2.7, 4.4], [1.1, 0, 4.1, 5.3], [-1.3, 3.8, 3.0, 4.6], [-2.4, 7.6, 2.4, 4.3], [-1.3, 11.6, 2.4, 4.3], [.6, 15.5, 2.7, 4.5]];
const CAVE = {R: 15.5, hole: [2.1, .9, 1.15], du: 14, dw: 15.2, y0: -2.8, y1: 10.4, s: .4, up: [16.4, -4]};
const CV = {g: null, nu: 0, nw: 0, ny: 0};
/* where along the way through (0 to 1 from mouth to mouth) and how far off it: [t, distance, half width, height] */
function caveAlong(u, w) {
  let b = null, bd = 1e9; const n = CAVEL.length - 1;
  for (let i = 0; i < n; i++) {
    const A = CAVEL[i], B = CAVEL[i + 1], x = B[0] - A[0], z = B[1] - A[1], t = clamp(((u - A[0]) * x + (w - A[1]) * z) / (x * x + z * z)), d = hypot(u - A[0] - x * t, w - A[1] - z * t);
    const hw = lerp(A[2], B[2], t), q = d / hw; if (q < bd) { bd = q; b = [(i + t) / n, d, hw, lerp(A[3], B[3], t)] }
  }
  return b;
}
const caveAt = t => { const n = CAVEL.length - 1, k = clamp(t) * n, i = min(n - 1, floor(k)), f = k - i; return [lerp(CAVEL[i][0], CAVEL[i + 1][0], f), lerp(CAVEL[i][1], CAVEL[i + 1][1], f)] };
/* noise that is the same every night and on every page: the cave is made once (n2 and hsh of 00-core go with the night's seed) */
const cvh = (x, z, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k + 7 | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };
const cvn = (x, z) => { const X = floor(x), Z = floor(z), a = x - X, b = z - Z, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return lerp(lerp(cvh(X, Z), cvh(X + 1, Z), s), lerp(cvh(X, Z + 1), cvh(X + 1, Z + 1), s), t) * 2 - 1 };
/* the rock itself, before it is put into the grid */
function caveField() {
  const S = CAVE, R = rng(4177), C = [], nu = ceil(2 * S.du / S.s) + 1, nw = ceil(2 * S.dw / S.s) + 1, ny = ceil((S.y1 - S.y0) / S.s) + 1, g = new Float32Array(nu * nw * ny);
  /* great blocks leaning on each other: each the inside of a dozen planes. Steep all round, but the side of +u lies back */
  const block = (u, y, w, r, h, lean) => {
    const P = [[norm([(R() - .5) * .4, 1, (R() - .5) * .4]), h]];
    for (let i = 0, n = 8; i < n; i++) { const a = (i + R() * .7) / n * TAU, e = sin(a) > .35 ? lean : .12 + R() * .22; P.push([norm([sin(a), e, cos(a)]), r * (.86 + R() * .24)]) }
    for (let i = 0; i < 4; i++) { const a = R() * TAU; P.push([norm([sin(a), .9 + R() * .4, cos(a)]), r * (.80 + R() * .22)]) }
    C.push([u, y, w, P]);
  };
  block(-1.2, 1.2, -8.3, 5.2, 5.3, .35); block(3.6, 1.0, -5.5, 6.0, 4.9, .95); block(-3.0, 1.2, -1.5, 6.2, 5.6, .3); block(3.2, 1.2, 1.0, 6.6, 6.3, .85); block(-3.4, 1.0, 6.0, 5.8, 5.4, .3);
  block(1.8, 1.0, 7.4, 5.4, 4.6, .9); block(-7.2, .2, 2.0, 3.6, 3.6, .3); block(7.6, 0, 1.6, 4.0, 2.9, 1.1); block(-5.6, .2, -7.4, 3.2, 3.2, .3); block(5.8, 0, 8.2, 2.9, 2.4, .8);
  const crag = (u, y, w) => { const a = cvn(u * .23 + y * .11 + 7, w * .23 - y * .13), b = cvn(u * .55 - y * .47 + 31, w * .55 + y * .4), c = cvn((u + w) * .8 + 3, y * 1.7 + (u - w) * .25); return .55 * a + .30 * b + .20 * c };
  /* broken stone: every lump of it (about a stride wide) has a flat face of its own */
  const chips = s => {
    const N = ceil(30 / s) + 3, M = ceil(32 / s) + 3, K = ceil(14 / s / .8) + 3, T = new Float32Array(N * M * K * 6);
    for (let i = 0, o = 0; i < N; i++) for (let k = 0; k < M; k++) for (let j = 0; j < K; j++) for (let e = 0; e < 6; e++) T[o++] = cvh(i * 7 + j * 131 + e * 1009, k * 3 + j + e * 17, 11) - (e > 2 ? .5 : 0);
    return (u, y, w) => {
      u = (u + 14.5) / s + 1; w = (w + 15.8) / s + 1; y = (y + 3) / s / .8 + 1; const a = floor(u), b = floor(y), c = floor(w); let bd = 9, q = 0, bx = 0, by = 0, bz = 0;
      for (let i = a - 1; i <= a + 1; i++) for (let k = c - 1; k <= c + 1; k++) for (let j = b - 1; j <= b + 1; j++) { const o = ((i * M + k) * K + j) * 6, x = i + T[o] - u, v = j + T[o + 1] - y, z = k + T[o + 2] - w, d = x * x + v * v + z * z; if (d < bd) { bd = d; q = o; bx = x; by = v; bz = z } }
      return (bx * T[q + 3] + by * T[q + 4] + bz * T[q + 5]) * 1.1 + (T[q + 3] + T[q + 5]) * .30;
    };
  }, chA = chips(2.3), chB = chips(1.05);
  const F = C.map(([a, b, c, P]) => { const f = []; for (const [q, r] of P) f.push(q[0], q[1], q[2], -(a * q[0] + b * q[1] + c * q[2]) - r); return f });
  for (let k = 0; k < nw; k++) for (let i = 0; i < nu; i++) { const u = i * S.s - S.du, w = k * S.s - S.dw, [, d, hw, hh] = caveAlong(u, w); for (let j = 0; j < ny; j++) {
    const y = j * S.s + S.y0, Y = max(0, y);
    let o = 1e9; for (const f of F) { let m = -1e9; for (let e = 0; e < f.length && m < o; e += 4) { const v = u * f[e] + Y * f[e + 1] + w * f[e + 2] + f[e + 3]; if (v > m) m = v } if (m < o) o = m }
    /* never thinner than an arm's length over the way through; and cut off steep over the mouths */
    const tun = (d_, h_) => { const p = max(0, d_) / (hw + (h_ - hh)), q = Y / h_; return (pow(p * p * p + q * q * q, 1 / 3) - 1) * hw };
    /* the way up: a slab on its gentle side, and nothing over it */
    const rp = ((u - 12.6) * .65 + y) * .838, rs = abs(w + 4 + .4 * sin(u * .7)), ramp = max(rp, rs - 2.6, 3.5 - u);
    o = min(max(o, -max(-rp, rs - 1.9, 4.2 - u)), ramp); if (d < hw + 4) o = min(o, tun(d, hh + 1.5)); if (o > 2.6) { g[(j * nw + k) * nu + i] = o; continue }   /* (well clear of it) */
    const n = crag(u, y, w), cp = chA(u, y, w) * .8 + (o > -1.6 || d < hw + 1.2 && Y < hh + 1.2 ? chB(u, y, w) * .28 : 0); o = max(o, abs(w + .5 * n) - 12.9 + .16 * Y);
    { const k = ramp < .6 ? .25 : 1; o += k * (n * (.55 + .06 * Y) + cp) }
    /* the way through, its walls rough but never by enough to catch a shoulder; the hole over the chamber */
    const v = tun(d, hh) + .28 * n + .30 * cp + .10, [a, c, r] = S.hole, hol = max(hypot(u - a - .25 * (y - 5) * .3, w - c) - r + .3 * n, 3 - y);
    g[(j * nw + k) * nu + i] = max(o, -min(v, hol));
  } }
  Object.assign(CV, {g, nu, nw, ny});
}
/* how far (u, y, w) is from the rock's face: below 0 inside it */
function caveD(u, y, w) {
  if (!CV.g) caveField();
  const S = CAVE, a = (u + S.du) / S.s, b = (w + S.dw) / S.s, c = (min(y, S.y1 - .01) - S.y0) / S.s; if (a < 0 || b < 0 || a >= CV.nu - 1 || b >= CV.nw - 1 || y > S.y1 + 1) return 2;
  const i = floor(a), k = floor(b), j = max(0, floor(c)), f = a - i, h = b - k, e = clamp(c - j), nu = CV.nu, L_ = CV.nw * nu, q = j * L_ + k * nu + i, g = CV.g;
  const x0 = lerp(g[q], g[q + 1], f), x1 = lerp(g[q + nu], g[q + nu + 1], f), y0 = lerp(g[q + L_], g[q + L_ + 1], f), y1 = lerp(g[q + L_ + nu], g[q + L_ + nu + 1], f);
  return lerp(lerp(x0, x1, h), lerp(y0, y1, h), e);
}
const caveN = (u, y, w) => { const h = .3; return [(caveD(u + h, y, w) - caveD(u - h, y, w)) / (2 * h), (caveD(u, y + h, w) - caveD(u, y - h, w)) / (2 * h), (caveD(u, y, w + h) - caveD(u, y, w - h)) / (2 * h)] };
/* the top of the rock below somebody's knees; null where there is none (the ground carries them) */
function caveTop(u, w, y) {
  if (abs(u) > CAVE.du || abs(w) > CAVE.dw) return null;
  let h = min(y + .7, CAVE.y1 - .1), d = caveD(u, h, w); if (d < 0) return null;
  for (let q = h - .2; q > -.4; q -= .2) { const e = caveD(u, q, w); if (e < 0) { const t = q + .2 * (-e / (d - e)); return t } d = e; }
  return null;
}
/* bodies: held off the rock at the hip, the chest and the head (lower than that is a step, or a slope to walk up) */
function cavePush(u, w, y, rad) {
  if (abs(u) > CAVE.du || abs(w) > CAVE.dw) return null;
  const low = lowOf(), k = min(rad, .8), a = min(k < .5 ? .8 : 1.15, low * .8), H = [a, (a + low) / 2, max(a, low - k * .6)]; let ch = 0;
  for (let i = 0; i < 4; i++) {
    let b = null, bd = 1e-3;
    for (const h of H) { const d = caveD(u, y + h, w); if (d > k) continue; const n = caveN(u, y + h, w), l = hypot(n[0], n[1], n[2]) || 1, f = hypot(n[0], n[2]); if (f < .25 * l) continue; const p = (k - d / l) * (l / f > 1.6 ? .7 : 1); if (p > bd) { bd = p; b = [n[0] / f, n[2] / f] } }
    if (!b) break; const s = min(bd, .8); u += b[0] * s; w += b[1] * s; ch = 1;
  }
  return ch ? [u, w] : null;
}
function caveHit(u, w, y, rad, feet) {
  if (abs(u) > CAVE.du || abs(w) > CAVE.dw || y > CAVE.y1) return false;
  if (caveD(u, y, w) > rad) return false;
  /* (feet: a slope they can walk up is no wall) */
  if (feet != null) { const t = caveTop(u, w, feet + 1.3); if (t != null && t - feet > -1.5 && caveD(u, t + 1.5, w) > .4) { const n = caveN(u, t, w); if (n[1] > .62 * hypot(n[0], n[1], n[2])) return false } }
  return true;
}
let CAVES = [];
const caveNear = (x, z, R_ = CAVE.R) => CAVES.find(P => hypot(P.x - x, P.z - z) < R_);
/* under its roof (0: no; 1: yes), as rain and sky see it */
function caveIn(p, up = 0) {
  const P = caveNear(p[0], p[2]); if (!P) return 0; const [u, w] = pL(P, p[0], p[2]), y = p[1] - P.y; if (abs(u) > CAVE.du || abs(w) > CAVE.dw || y > 6) return 0;
  for (let h = y + .3; h < 9; h += .3) if (caveD(u, h, w) < 0) return 1; return 0;
}
/* what the shaders need to make it dark in there: balls of dark along the way through (31-weather caveDk) */
const CAVED = new Float32Array(24);
function caveDark(cam) {
  CAVED.fill(0); let b = null, bd = 90; for (const P of CAVES) { const d = hypot(P.x - cam[0], P.z - cam[2]); if (d < bd) { bd = d; b = P } } if (!b) return CAVED;
  [[1.0, -6.4, 2.9], [2.0, -3.6, 3.3], [1.0, .2, 5.0], [-1.0, 3.6, 3.7], [-2.2, 7.0, 2.9], [0, 0, 0]].forEach(([u, w, r], i) => { if (!r) return; const [x, z] = pW(b, u, w); CAVED.set([x, b.y + 1.6, z, r], i * 4) });
  return CAVED;
}

/* --- its picture: the face of the rock out of the grid (one corner in every cell the face goes through) --- */
function caveMesh() {
  if (!CV.g) caveField();
  const m = new Mesh(), {g, nu, nw, ny} = CV, S = CAVE, id = new Map(), V = [], r = rng(733), at = (i, j, k) => g[(j * nw + k) * nu + i], key = (i, j, k) => (j * nw + k) * nu + i;
  for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nw - 1; k++) for (let i = 0; i < nu - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0, s0 = 0; const q = [];
    for (let n = 0; n < 8; n++) { const v = at(i + (n & 1), j + (n >> 1 & 1), k + (n >> 2 & 1)); q.push(v); if (v < 0) s0++ } if (!s0 || s0 == 8) continue;
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if (q[a] < 0 != q[b] < 0) { const t = q[a] / (q[a] - q[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2 & 1, b >> 2 & 1, t); c++ }
    const u = (i + x / c) * S.s - S.du, h = (j + y / c) * S.s + S.y0, w = (k + z / c) * S.s - S.dw; id.set(key(i, j, k), V.length); V.push([u, h, w]);
  }
  /* four of them round every edge of the grid the face crosses */
  const quad = (a, b, c, d, f) => { const q = [a, b, c, d].map(e => id.get(e)); if (q.some(e => e == null)) return; const P = q.map(e => V[e]); if (P.every(p => p[1] < -2.3)) return; const n = norm(cross(sub(P[2], P[0]), sub(P[3], P[1]))); face(f ? [q[0], q[3], q[2], q[1]] : q, f ? mul(n, -1) : n) };
  const N_ = [], seen = new Map();
  const nrm = e => N_[e] || (N_[e] = norm(caveN(...V[e])));
  /* light: how open it is all round (short steps out from the face), and the dark of the inside */
  const top = new Float32Array(nu * nw).fill(-9); for (let j = 0; j < ny; j++) for (let q = 0; q < nu * nw; q++) if (g[j * nu * nw + q] < 0) top[q] = j * S.s + S.y0;
  const AO = [], aoOf = e => { if (AO[e] != null) return AO[e]; const [u, y, w] = V[e], n = nrm(e); let a = 1; for (const d of [.4, .9, 1.7]) a -= max(0, d - caveD(u + n[0] * d, y + n[1] * d, w + n[2] * d)) / d * .3; const [t, d, hw] = caveAlong(u, w), into = d < hw + 1 && y < 5.6 ? smooth(.06, .24, t) * smooth(.94, .76, t) : 0, un = under(u + n[0] * .3, y + n[1] * .3, w + n[2] * .3) ? 1 : 0; return AO[e] = clamp(a, .22, 1) * (1 - .9 * into * un) };
  const under = (u, y, w) => top[round((w + S.dw) / S.s) * nu + round((u + S.du) / S.s)] > y + .5;
  function face(q, n) {
    const ax = abs(n[1]) > .62 ? 1 : abs(n[0]) > abs(n[2]) ? 0 : 2, P = q.map(e => V[e]);
    const out = !under((P[0][0] + P[2][0]) / 2 + n[0] * .3, (P[0][1] + P[2][1]) / 2 + n[1] * .3, (P[0][2] + P[2][2]) / 2 + n[2] * .3), my = P[0][1], moss = out && n[1] > .55 + .25 * cvn(P[0][0] * .5, P[0][2] * .5) ? L.MOSS : L.ROCK;
    const v = q.map(e => { const k = e * 64 + ax * 16 + (moss == L.MOSS); let i = seen.get(k); if (i == null) { const [u, y, w] = V[e], s = moss == L.MOSS ? .45 : .26; i = m.vt(V[e], nrm(e), (ax == 0 ? w : u) * s, (ax == 1 ? w : -y) * s, aoOf(e) * (moss == L.MOSS ? .8 : 1), 0, moss); seen.set(k, i) } return i });
    m.i.push(v[0], v[1], v[2], v[0], v[2], v[3]);
  }
  for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nw - 1; k++) for (let i = 1; i < nu - 1; i++) {
    const s = at(i, j, k) < 0;
    if (s != at(i + 1, j, k) < 0) quad(key(i, j - 1, k - 1), key(i, j, k - 1), key(i, j, k), key(i, j - 1, k), s);
    if (s != at(i, j + 1, k) < 0) quad(key(i - 1, j, k - 1), key(i - 1, j, k), key(i, j, k), key(i, j, k - 1), s);
    if (s != at(i, j, k + 1) < 0) quad(key(i - 1, j - 1, k), key(i, j - 1, k), key(i, j, k), key(i - 1, j, k), s);
  }
  /* teeth of stone from the roof, roots through the cracks at the mouths and round the hole */
  const roof = (u, w, y = 1.5) => { for (let h = y; h < 8; h += .08) if (caveD(u, h, w) < 0) return h; return null };
  for (let i = 0; i < 60; i++) { const t = .2 + r() * .6, [a, b] = caveAt(t), u = a + (r() - .5) * 4.4, w = b + (r() - .5) * 2, y = roof(u, w); if (y == null || y < 3.5) continue; const l = .25 + r() * r() * .9, q = .05 + l * .10; if (y - l < 3.25) continue; m.tube([[u, y + .15, w], [u + .02, y - l * .4, w], [u, y - l, w]], [q * 1.6, q * .8, .008], 7, L.ROCK, {ur: 1, vs: .5, ao: () => .16}) }
  const root = (u, y, w, l, o) => { const p = [[u, y + .3, w]]; let x = u, z = w; for (let i = 1; i <= 6; i++) { x += (r() - .5) * .22; z += (r() - .5) * .22; p.push([x, y - l * i / 6, z]) } m.tube(p, p.map((_, i) => lerp(.028, .004, i / 6)), 5, L.DEAD, {ur: 1, ao: () => o, sw: .25, swf: q => clamp((y - q[1]) / 2)}) };
  for (let i = 0; i < 90; i++) { const e = r() < .5 ? .1 + r() * .05 : .9 - r() * .05, h = i % 3 == 0, [a, b] = h ? [CAVE.hole[0], CAVE.hole[1]] : caveAt(e), q = r() * TAU, u = a + (h ? sin(q) * (CAVE.hole[2] + .35) : (r() - .5) * 4), w = b + (h ? cos(q) * (CAVE.hole[2] + .35) : (r() - .5) * .8), y = roof(u, w); if (y == null || y < 3.3) continue; root(u, y, w, min(.35 + r() * .9, y - 2.6), h ? .5 : .55) }
  return m;
}
/* made when a night first has one, not for every page that opens */
function caveReady() { if (CAVES.length && !CV.ms) CV.ms = MS.p_cave = caveMesh().build() }
PT.cave = {mesh: null, r: 15.5, clear: 15.5, col: [], cf: cavePush, sf: caveTop, hf: caveHit, sk: 'rock', far: 2, foot: CAVEL.slice(1, -1).map(q => [q[0], q[1]])};

/* one now and then: where the ground is level enough for its floor, away from water and buildings */
function caveProps(R, put, free) {
  CAVES = []; const want = R() < .72 ? R() < .3 ? 2 : 1 : 0;
  for (let i = 0, t = 0; i < want && t < 900; t++) {
    const a = R() * TAU, d = 90 + sqrt(R()) * (WORLD_R - 210), x = cos(a) * d, z = sin(a) * d; if (!free(x, z, CAVE.R + 2) || CAVES.some(c => hypot(c.x - x, c.z - z) < 170)) continue;
    const yaw = R() * TAU, P = {x, z, c: cos(yaw), s: sin(yaw)}; let lo = 1e9, hi = -1e9, bad = 0;
    for (const [u, w] of CAVEL) { const [X, Z] = pW(P, u, w), y = terrainH(X, Z); if (waterAt(X, Z) != null) bad = 1; lo = min(lo, y); hi = max(hi, y) } if (bad || hi - lo > .75) continue;
    for (let k = 0; k < 16 && !bad; k++) { const a = k / 16 * TAU, X = x + sin(a) * 13, Z = z + cos(a) * 13; if (abs(terrainH(X, Z) - lo) > 2.2 || waterAt(X, Z) != null || maskAt(X, Z, 2) > .2) bad = 1 } if (bad) continue;
    const p = put('cave', x, z, yaw, {y: lerp(lo, hi, .6)}); CAVES.push(p); i++;
    const loot = (k, u, w, o = {}) => { const [X, Z] = pW(p, u, w); p.loot = (p.loot || []).concat([[k, X, null, Z, o]]) }, q = R();
    /* somebody lived under the hole, and is not there any more */
    { const [X, Z] = pW(p, 2.0, .7); put('fireCold', X, Z, yaw + 1.9) } if (R() < .8) { const [X, Z] = pW(p, -1.6, -1.6); put('crate', X, Z, R() * TAU) } if (R() < .7) { const [X, Z] = pW(p, -2.2, .3); put('bucket', X, Z, R() * TAU) }
    q < .3 ? loot('shotgun', -1.7, 1.4, {ammo: 2}) : q < .6 ? loot('revolver', -1.7, 1.4, {ammo: 6}) : loot(q < .8 ? 'tq' : 'helm', -1.7, 1.4); loot(R() < .5 ? 'axe' : 'bar', 3.6, -1.6); if (R() < .6) loot('flash', -.4, 2.4);
    for (let k = 0; k < 5; k++) { const a = R() * TAU, D = 15.5 + R() * 5; ROCKC.push({x: x + cos(a) * D, z: z + sin(a) * D, r: 2.5 + R() * 2, n: 1 + (R() * 3 | 0), s: .7 + R() * 1.1, seed: R() * 1e6 | 0}) }
  }
}

/* the next step of a way that begins or ends in a cave, or has one standing in it: in by the nearer mouth, along the bends, out, or
   round the crag; null when no cave has to do with it (siloVia's rules) */
function caveVia(e, T) {
  for (const P of CAVES) {
    const D = hypot(P.x - e.pos[0], P.z - e.pos[2]); if (D > 70 || D > 24 && hypot(P.x - T[0], P.z - T[2]) > 60) continue;
    const L_ = 31, RC = 14.8, at = p => { const [u, w] = pL(P, p[0], p[2]), [t, d, hw, hh] = caveAlong(u, w), y = p[1] - P.y; return {u, w, y, t, d, r: hypot(u, w), in: d < hw + .4 && abs(w) < 13.4 && y < min(2.6, hh - 1), top: false} };
    const E = at(e.pos), Q = at(T); E.top = !E.in && E.y > 1.6 && E.r < 13.5; Q.top = !Q.in && Q.y > 1.6 && Q.r < 13.5;
    const pt = (u, w, y) => { const [x, z] = pW(P, u, w); return [x, y == null ? terrainH(x, z) : P.y + y, z] }, go_ = p => { if (e.ai) e.ai.wst = G.t; return p } /* straight there, nothing to steer round */, on = t => go_(pt(...caveAt(t)));
    if (E.top) {                                                 /* up on it: along the slab, and round the hole in the roof */
      const [a, b, c] = CAVE.hole, F = CAVE.up, to = (x, z) => {
        const p = x - E.u, q = z - E.w, l = hypot(p, q) || 1, k = clamp(((a - E.u) * p + (b - E.w) * q) / l / l), du = E.u + p * k - a, dw = E.w + q * k - b;
        if (k <= 0 || hypot(du, dw) > c + 1.1) return go_(pt(x, z, E.y)); const s = du * q - dw * p > 0 ? 1 : -1; return go_(pt(a + q / l * s * (c + 1.7), b - p / l * s * (c + 1.7), E.y)) };
      if (Q.top) return to(Q.u, Q.w);
      return E.u > 3.4 && abs(E.w - F[1]) < 1.7 ? to(F[0], F[1]) : to(4.2, F[1]);
    }
    if (E.in) {
      if (Q.in) { const k = Q.t - E.t; return abs(k) < .11 ? null : on(E.t + clamp(k, -.10, .10)) }
      const o = m => { const [a, b] = caveAt(m); return abs(E.t - m) * L_ + hypot(a - Q.u, b - Q.w) }; let m = o(0) < o(1) ? 0 : 1;
      if (e.ai) { if (e.ai.cvT > G.t - 1.5 && e.ai.cvM != null) m = e.ai.cvM; e.ai.cvM = m; e.ai.cvT = G.t }   /* (no changing its mind in the middle) */
      return on(E.t + (m ? .10 : -.10));
    }
    /* round it on the ground, to (a, b), by the shorter side */
    const round = (a, b) => {
      const A = atan2(E.u, E.w), B = atan2(a, b), rb = hypot(a, b), d = wrapA(B - A), vis = acos(clamp(RC / max(RC + .01, E.r))) + acos(clamp(RC / max(RC + .01, rb)));
      if (abs(d) < max(vis, .16)) return null; const k = A + clamp(d, -.42, .42), r = max(RC + 1.4, min(E.r, RC + 4)); return pt(sin(k) * r, cos(k) * r);
    };
    if (Q.in) {
      const o = m => { const [a, b] = caveAt(m); return abs(Q.t - m) * L_ + hypot(a - E.u, b - E.w) * (E.w * b < 0 ? 1.4 : 1) }, m = o(0) < o(1) ? 0 : 1, [a, b] = caveAt(m);
      if (E.w * b > 0 && abs(E.w) > 11 && E.d < 2.2) return on(m ? .88 : .12);
      return round(a, b * 1.06) || pt(a, b * 1.06);
    }
    if (Q.top) { const [a, b] = CAVE.up; return E.u > 8 && E.r < 19 && abs(E.w - b) < 1.5 ? go_(T) : round(a, b) || pt(a, b) }
    /* it only stands in the way */
    if (E.r < 34) { const x = Q.u - E.u, z = Q.w - E.w, l2 = x * x + z * z || 1, k = clamp(-(E.u * x + E.w * z) / l2); if (k > 0 && k < 1 && hypot(E.u + x * k, E.w + z * k) < RC - .6) { const o = round(Q.u, Q.w); if (o) return o } }
  }
  return null;
}
