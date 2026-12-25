/* ===== The snow on the ground (winter only: 19-season) =====
   How deep it lies at a place, in metres: deep in the open, thin under trees, trodden down on the trails, none under a
   roof, in the water or on a steep face; banked up against walls, rocks, logs and the lee side of trunks by the wind that
   blew before the night began. It is worked out from the world and the seed alone, so it is the same on every page.
   terrainH is untouched: the snow is drawn on top of it (terrainMesh lifts its vertices by this much, so feet sink in),
   and snowAt tells the game how hard it is to walk there. */
const SNOW = {d: .15, wd: [1, 0], k: [1, 0, 0, 0], cells: new Map(), C: 8};
/* a new world: the wind that laid the drifts is tonight's own (31-weather wxInit draws the same numbers) */
function snowInit(code) {
  SNOW.cells.clear(); SNQ.clear(); trkReset(); const r = rng(codeSeed(String(code) + 'clouds')); r(); r(); const a = r() * TAU; SNOW.wd = [cos(a), sin(a)];
}
/* what shapes the snow in and around one 8 m square of the world. [kind, x, z, ...]: 0 a tree [r, how far its crown
   reaches squared, how much it catches]; 1 something round [r, height]; 2 a box [half sizes, cos, sin, height, roofed];
   3 a log [end x, end z, r] */
function snowCell(x, z) {
  const C = SNOW.C, i = floor(x / C), j = floor(z / C), k = i * 65536 + j; let L = SNOW.cells.get(k); if (L) return L;
  if (SNOW.cells.size > 6000) SNOW.cells.clear();
  L = []; const mx = (i + .5) * C, mz = (j + .5) * C, near = (X, Z, r) => abs(X - mx) < C / 2 + r && abs(Z - mz) < C / 2 + r;
  for (let b = floor((mz - 14) / CH); b <= floor((mz + 14) / CH); b++) for (let a = floor((mx - 14) / CH); a <= floor((mx + 14) / CH); a++) {
    const c = chunk(a, b);
    for (const t of c.trees) { const T = TREES[t.sp]; if (near(t.x, t.z, 6)) L.push([0, t.x, t.z, t.r, t.H * t.H * .014 + 1, T.dead ? .12 : T.f ? .25 : .7]) }
    for (const r of c.rocks) { const R = max(r.k[0], r.k[2]) * .9; if (R > .3 && near(r.x, r.z, R + 2)) L.push([1, r.x, r.z, R, max(.1, r.y + r.k[1] - terrainH(r.x, r.z))]) }
    for (const l of c.logs) if (near(l.x, l.z, l.l / 2 + 1.5)) L.push([3, l.a[0], l.a[2], l.b[0], l.b[2], l.r]);
    for (const p of c.props) if (p.k != 'fire') for (const q of PT[p.k].col || []) {
      if (Array.isArray(q)) { const [px, pz] = pW(p, q[0], q[1]); if (near(px, pz, max(q[2], q[3]) + 2.5)) L.push([2, px, pz, q[2], q[3], p.c, p.s, q[4], q[4] > 2 ? 1 : 0]) }
      else { const [px, pz] = pW(p, q.c[0], q.c[1]); if (near(px, pz, q.r + 1.5)) L.push([1, px, pz, q.r, min(q.top, 1)]) }
    }
  }
  const s = structAt(mx, mz) || structAt(mx - 5, mz - 5) || structAt(mx + 5, mz + 5) || structAt(mx - 5, mz + 5) || structAt(mx + 5, mz - 5);
  if (s) { const H = HOUSE[s.t], c = cos(s.yaw), n = sin(s.yaw);
    if (H) L.push([2, s.x, s.z, H.w, H.l, c, n, H.h, 1]);
    else if (s.t == 'wreck') L.push([2, s.x, s.z, CAR.w, CAR.l, c, n, 1.2, 0]);
    else if (s.t == 'camp') { L.push([2, s.x, s.z, 1.05, 1.2, c, n, 1.3, 1]); const [fx, fz] = toW(s, 3.4, 0); L.push([4, fx, fz, 1.5]) } }
  SNOW.cells.set(k, L); return L;
}
/* ny: how level the ground is there (the y of its normal) */
function snowCore(x, z, ny) {
  const wx = SNOW.wd[0], wz = SNOW.wd[1], L = snowCell(x, z);
  let wet = maskAt(x, z, 1); if (wet > .1) { /* right down to the water, where the ice begins */ const o = waterSample(x, z, WAo, 0); wet = o ? 1 - smooth(-.25, .35, o.out) : 0 }
  const tr = maskAt(x, z, 0), rd = maskAt(x, z, 2); if (wet > .99) return 0;
  let d = SNOW.d * (.92 + .42 * n2(x / 7.3, z / 7.3) + .5 * n2(x / 29 + 9, z / 29)), sh = 0, dr = 0, cut = 1;
  for (const o of L) {
    const dx = x - o[1], dz = z - o[2];
    if (o[0] == 2) {
      const u = abs(dx * o[5] - dz * o[6]), w = abs(dx * o[6] + dz * o[5]), a = u - o[3], b = w - o[4];
      if (a < 0 && b < 0) { if (o[8]) cut = 0; continue }
      const t = hypot(max(a, 0), max(b, 0)); if (t > 2.6) continue;
      const q = hypot(dx, dz) + 1e-4, lee = (dx * wx + dz * wz) / q;
      if (o[8] && t < .14) cut = min(cut, t / .14);
      dr = max(dr, min(.34, o[7] * .3) * (.42 + .58 * abs(lee)) * exp(-t * 1.5) * (.8 + .4 * n2(x / 1.7, z / 1.7)));
    } else if (o[0] == 3) {
      const X = o[3] - o[1], Z = o[4] - o[2], t = clamp((dx * X + dz * Z) / (X * X + Z * Z)), q = max(0, hypot(dx - X * t, dz - Z * t) - o[5]); if (q < 1.6) dr = max(dr, min(.2, o[5] * .9) * exp(-q * 2.2));
    } else {
      const q = hypot(dx, dz) + 1e-4, lee = max(0, (dx * wx + dz * wz) / q);
      if (o[0] == 4) { cut = min(cut, smooth(o[3] * .5, o[3], q)); continue }   // melted round a fire
      if (o[0] == 0) { sh += o[5] * exp(-q * q / o[4]); const t = max(0, q - o[3]); if (t < 1.8) dr = max(dr, (.05 + .15 * lee) * min(1, o[3] / .3) * exp(-t * 2)) }
      else { const t = max(0, q - o[3]); if (t < 2.4) dr = max(dr, min(.28, o[4] * .4) * (.3 + .7 * lee) * exp(-t * 1.6)) }
    }
  }
  sh = min(1, sh);
  d = (d * (1 - .55 * sh) + dr * (1 - .3 * sh)) * (1 - .72 * smooth(.15, .6, tr)) * (1 - .62 * smooth(.2, .7, rd)) * (1 - wet) * smooth(.6, .84, ny) * cut;
  if (abs(x) + abs(z) > WORLD_R - 60) d *= .25 + .75 * smooth(-1, -7, rimDist(x, z));   // the last steps before the drop are swept thin
  return d < .004 ? 0 : d;
}
/* how deep the snow lies on the ground at a place (0 in summer) */
function snowAt(x, z) {
  if (SEA.n != WINTER || !MASK) return 0;
  const h = .7, nx = (terrainH(x - h, z) - terrainH(x + h, z)) / (2 * h), nz = (terrainH(x, z - h) - terrainH(x, z + h)) / (2 * h);
  return snowCore(x, z, 1 / sqrt(1 + nx * nx + nz * nz));
}
/* the seed a rock is drawn with: one standing in water carries its waterline in it (64 + metres over its middle), so the
   shader leaves what is under water bare */
function snowRock(r) { if (r._wl == null) { const w = waterAt(r.x, r.z); r._wl = w == null ? frac(r.x) : 64 + clamp(w - r.y, -9, 9) } return r._wl }
/* a thing lying on snow lies on top of it (its place in the game is the ground's): the same thing, that much higher */
function snowItem(it) {
  if (it.fly || !it.p) return it; if (it.snx !== it.p[0] || it.snz !== it.p[2]) { it.snx = it.p[0]; it.snz = it.p[2]; it.sn = snowAt(it.snx, it.snz) }
  if (!it.sn || it.p[1] - terrainH(it.snx, it.snz) > .35) return it;
  const o = Object.create(it); o.p = [it.p[0], it.p[1] + it.sn * .85, it.p[2]]; return o;
}
/* for terrainMesh: the depth at every point of its height grid (W x W, step st), and the heights lifted by it */
function snowGrid(ox, oz, st, W, H) {
  const D = new Float32Array(W * W), i2 = 1 / (2 * st);
  for (let j = 1; j < W - 1; j++) for (let i = 1; i < W - 1; i++) {
    const q = j * W + i, nx = (H[q - 1] - H[q + 1]) * i2, nz = (H[q - W] - H[q + W]) * i2;
    D[q] = snowCore(ox + (i - 2) * st, oz + (j - 2) * st, 1 / sqrt(1 + nx * nx + nz * nz));
  }
  for (let q = 0; q < W * W; q++) H[q] += D[q];
  return D;
}
