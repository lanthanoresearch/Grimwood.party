/* ===== Wells are deep holes, and a pit stays where one is broken (owner message 444) =====
   The land itself (terrainH) knows nothing of them: it goes on over them as it lies round about, for whatever only wants to know how the land
   runs (trees, sight, the map). Whoever stands, falls or lies asks surf, and that has the hole in it: the bottom is WELL.deep metres
   down, and nobody gets up from there. In the picture the ground is left out over a hole (30-render, PITS) and a shaft hangs in it.
   A well that stands has its wall round it; somebody thrown over that wall goes down. Broken (PROPS.broke, 88g: the same on every page and for
   whoever joins late) it is a ragged pit twice as wide, with no wall. The creatures are too big to fall in: they get over it, or stop at its edge. */
const WELL = {deep: 14, r: .62, pit: 1.28, low: .82, draw: 70};
let HOLES = [], HOLEG = new Map(), holesOf = null, holesN = -1, holesC = new Set();
function holesNow() {
  const B = typeof PROPS.broke == 'object' && PROPS.broke, n = B ? B.size : 0; if (holesOf === PROPS && holesN === n && HOLES.len === PROPS.length) return HOLES;
  if (holesOf !== PROPS) for (const H of HOLES) if (H.m) meshFree(H.m);
  const was = holesOf === PROPS ? HOLES : []; holesOf = PROPS; holesN = n; HOLES = []; HOLEG = new Map(); holesC = new Set();
  for (const P of PROPS) if (P.k == 'well' && !P.off) {
    const o = was.find(h => h.P === P), open = !!(B && B.has(P.id)), y = terrainH(P.x, P.z), H = o && o.open == open ? o : {P, x: P.x, z: P.z, y, top: y, b: y - WELL.deep, open, r: open ? WELL.pit : WELL.r, m: null}; HOLES.push(H);
    for (let i = floor((P.x - 3) / 8); i <= floor((P.x + 3) / 8); i++) for (let j = floor((P.z - 3) / 8); j <= floor((P.z + 3) / 8); j++) { const k = i * 65536 + j, a = HOLEG.get(k); if (a) a.push(H); else HOLEG.set(k, [H]) }
    for (const a of [-2, 2]) for (const b of [-2, 2]) holesC.add(floor((P.x + a) / CH) * 4096 + floor((P.z + b) / CH));
  }
  HOLES.len = PROPS.length; return HOLES;
}
/* the hole within m metres of whose edge (x, z) lies */
function holeNear(x, z, m = 0) { if (PROPS.length) holesNow(); const L = HOLEG.get(floor(x / 8) * 65536 + floor(z / 8)); if (L) for (const H of L) if (hypot(x - H.x, z - H.z) < H.r + m) return H; return null }
/* how wide it is at the height y: a pit gets narrower on the way down */
const holeR = (H, y) => H.open ? lerp(WELL.pit, WELL.low, smooth(.3, 5, H.y - y)) : WELL.r;
/* what is under (x, z) for something at the height y, the land there being h: the bottom, over the hole and for whatever is down in it beside the shaft; else null */
function holeFloor(x, z, y, h) {
  if (!HOLEG.size && !PROPS.length) return null; const H = holeNear(x, z, 1.3); if (!H) return null; const d = hypot(x - H.x, z - H.z);
  return d < H.r || y < h - 1.1 && y > H.b - 3 ? H.b : null;
}
/* how deep under the edge something at p is in a hole (0: not in one) */
function holeDn(p) { const H = holeNear(p[0], p[2], .3); return H && p[1] < H.y - .1 ? H.y - p[1] : 0 }
/* below the edge it stays in the shaft (r: how wide it is itself): true when it is in one */
function holeKeep(p, r) {
  const H = holeNear(p[0], p[2], 1.3); if (!H || p[1] > H.y - .12 || p[1] < H.b - 3) return false; const x = p[0] - H.x, z = p[2] - H.z, d = hypot(x, z); if (d > H.r && p[1] > terrainH(p[0], p[2]) - .15) return false;   // (beside it, on ground that lies lower)
  const m = max(.06, holeR(H, p[1]) - r);
  if (d > m) { p[0] = H.x + x / d * m; p[2] = H.z + z / d * m } return true;
}
/* somebody is out of everybody's reach: over the edge of the world (21c) or down a hole */
const farDown = (p, m) => rimOver(p, m) || (holeDn(p) > 2.3 ? holeDn(p) : 0);

/* part of collide (20-world): in the shaft its wall; a creature is pushed back from a pit's edge, softly, and passes over it in a leap */
function holeCollide(p, rad) {
  /* (who plays a creature may put a foot in as they like: owner message 448; lying across it, it still slides off) */
  if (rad >= .6 && G.ents && G.ents.some(e => e.pos === p && !e.ai && e.state == 'ok')) return false;
  if (rad < .6) return holeKeep(p, min(rad, .3)); const H = holeNear(p[0], p[2], .25); if (!H || !H.open || p[1] > H.y + .9 || p[1] < H.y - 2) return false;
  const x = p[0] - H.x, z = p[2] - H.z, d = hypot(x, z) || .01, q = min(.03, H.r + .25 - d); p[0] += x / d * q; p[2] += z / d * q; return false;
}

/* ---------- what it looks like ---------- */
/* the shaft, from its edge down into the dark. A pit's edge is torn earth that lies as the land there lies; further down what is left of the
   round stone wall sticks out of it */
function holeMesh(H) {
  const m = new Mesh(), N = 26, P = H.P, pit = H.open, h = (a, n) => hsh(round(a * 4) + P.id * 7, n, 411) - .5, rows = [], dk = y => clamp(exp(-max(0, y - .1) * .42), .015, 1);
  /* one ring: r wide, y(x, z) high; flat: the picture lies on it from above, else round the wall */
  const ring = (r, rag, n, y, ao, l, flat, v) => rows.push(Object.assign([...Array(N + 1)].map((_, i) => { const a = i / N * TAU, q = r + rag * h(i % N, n), x = cos(a) * q, z = sin(a) * q; return [x, y(x, z, i % N), z, ao * (pit ? 1 + .5 * h(i % N, n + 40) : 1), l, flat ? x / 1.5 : a * r / .9, flat ? z / 1.5 : v] }), {flat}));
  const land = (x, z) => terrainH(H.x + x, H.z + z) - P.y, off = H.y - P.y;
  if (pit) {
    for (const [r, up, ao, l] of [[2.0, -.12, .7, L.LITTER], [1.66, .03, .62, L.LITTER], [1.66, .03, .62, L.GRAVEL], [1.38, .07, .5, L.GRAVEL], [1.26, -.03, .42, L.GRAVEL]]) ring(r, .22, r * 10 | 0, (x, z, i) => land(x, z) + up + (up > 0 ? .09 * h(i, 3 + r * 9 | 0) : 0), ao, l, 1);
    for (const y of [.03, .3, .75, 1.3]) ring(holeR(H, H.y - y) - .01, .2, 20 + y * 10 | 0, (x, z, i) => land(x, z) - y - .12 * h(i, 60 + y * 9 | 0), .5 * dk(y), L.DIRT, 0, y * .6);
    ring(1.0, .16, 34, () => off - 1.75, .22, L.DIRT, 0, 1.05);
    for (const [r, y] of [[.98, 1.62], [.84, 1.66], [.82, 3], [.82, 5], [.82, 8], [.82, WELL.deep]]) ring(r, .03, 36, (x, z, i) => off - y - (y < 2 ? .34 * h(i >> 1, 70) : 0), .8 * dk(y), L.STONE, 0, y * .5);
  } else for (const y of [-.1, .8, 1.7, 3, 5, 8, WELL.deep]) ring(WELL.r + .05, .012, y * 10 | 0, () => off - y, dk(y), L.STONE, 0, y * .5);
  rows.forEach((R, j) => R.forEach((v, i) => { const u = rows[max(0, j - 1)][i], d = rows[min(rows.length - 1, j + 1)][i], l = R[i ? i - 1 : N - 1], r = R[i < N ? i + 1 : 1], t = [r[0] - l[0], r[1] - l[1], r[2] - l[2]], s = [d[0] - u[0], d[1] - u[1], d[2] - u[2]]; let n = norm(cross(s, t)); if (R.flat ? n[1] < 0 : n[0] * v[0] + n[2] * v[2] > 0) n = mul(n, -1); m.vt([v[0], v[1], v[2]], n, v[5], v[6], v[3], 0, v[4]) }));
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; m.i.push(a, b, a + 1, a + 1, b, b + 1) }
  /* the water at the bottom, black */
  const c = m.vt([0, H.b - P.y + .05, 0], [0, 1, 0], .5, .5, .02, 0, 22); for (let i = 0; i <= N; i++) { const a = i / N * TAU; m.vt([cos(a), H.b - P.y + .05, sin(a)], [0, 1, 0], .5, .5, .02, 0, 22) } for (let i = 0; i < N; i++) m.i.push(c, c + 1 + i, c + 2 + i);
  /* stones of its wall, half in the earth of the edge */
  if (pit) for (let i = 0; i < 13; i++) {
    const a = (i + .9 * h(i, 50)) / 13 * TAU, r = 1.5 + .34 * (h(i, 51) + .5), s = .07 + .10 * (h(i, 52) + .5), x = cos(a) * r, z = sin(a) * r, y = land(x, z) + s * .3, yw = h(i, 53) * 6, U = norm([cos(yw), h(i, 54) * .5, sin(yw)]), B = norm(cross([0, 1, 0], U)), C_ = norm(cross(U, B));
    const V = [...Array(8)].map((_, c) => { const q = n => 1 + .5 * h(i * 8 + c, 80 + n); return add(mul(U, (c & 1 ? 1 : -1) * s * 1.3 * q(0)), add(mul(B, (c & 2 ? 1 : -1) * s * q(1)), mul(C_, (c & 4 ? 1 : -1) * s * .72 * q(2)))) });
    for (const F of [[0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6], [4, 6, 7, 5], [0, 1, 3, 2]]) {
      let n = norm(cross(sub(V[F[1]], V[F[0]]), sub(V[F[2]], V[F[0]]))); if (dot(n, add(V[F[0]], V[F[2]])) < 0) n = mul(n, -1); const e = m.n, D = norm(cross(n, [.3, .9, .2])), G_ = cross(n, D);
      for (const c of F) m.vt(add([x, y, z], V[c]), norm(madd(n, V[c], 1.5)), dot(V[c], D) * 1.4 + i * .3, dot(V[c], G_) * 1.4, .8, 0, L.ROCK); m.i.push(e, e + 1, e + 2, e, e + 2, e + 3);
    }
  }
  return m.build();
}
/* into the frame's batches (34-world-render) */
function holeBatch(list, cam, fr) { for (const H of holesNow()) if (hypot(H.x - cam[0], H.z - cam[2]) < WELL.draw && inFr(fr, H.x, H.y - 1, H.z, 4)) { H.m = H.m || holeMesh(H); list(H.m, () => push(H.P.x, H.P.y, H.P.z, 1, [0, 0, 0, 1], 1, 1, 1, .4), {}) } }
/* where the ground is left out: the four nearest, [x, z, radius, 0] each (30-render uPit) */
const HOLEU = new Float32Array(16);
function holeU(cam) { const L = holesNow().map(H => [hypot(H.x - cam[0], H.z - cam[2]), H]).sort((a, b) => a[0] - b[0]); HOLEU.fill(0); for (let i = 0; i < 4 && i < L.length; i++) { const [d, H] = L[i]; if (d < WELL.draw + 4) { HOLEU[i * 4] = H.x; HOLEU[i * 4 + 1] = H.z; HOLEU[i * 4 + 2] = H.open ? WELL.pit : .78 } } return HOLEU }
const holeChunk = c => holesC.has(c.cx * 4096 + c.cz);
/* somebody falling or lying down there: seen from over the edge, looking down after them */
function holeCam(e, dt) {
  const H = holeNear(e.pos[0], e.pos[2], .5), C = CAMV, top = H.open ? H.y : H.P.y + .8, y = IN.yaw, g = [H.x - sin(y) * (H.r + .35), top + 1.75, H.z - cos(y) * (H.r + .35)], a = [H.x, max(e.pos[1] + .3, H.y - 9), H.z];
  const o = C.hcId === e.id && T0 - (C.hcT ?? -9) < .3 && C.hcP ? C.hcP.map((v, i) => damp(v, g[i], 5, dt)) : C.pos && dist(C.pos, g) < 7 ? [...C.pos] : g; C.hcP = o; C.hcId = e.id; C.hcT = T0; C.y = null; C.bp = null; C.dst = 0; return [o, norm(sub(a, o))];
}
