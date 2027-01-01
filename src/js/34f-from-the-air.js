/* ===== The land from the air (owner message 461) =====
   On the ground the night closes in a few dozen metres off, and no trees are drawn past Q.R. Whoever is high up (the Shrike, the helicopter, a camera that
   flies) looks down on all of it: the darkness gives way with the height, the haze is a layer on the ground (30-render CMF, uUp), and every tree of the world
   stands where it stands (the same treeAt), as a small picture. They are looked up a little each frame, the nearest first, only once somebody is in the air.
   k: 0 on the ground .. 1 from some 70 m up */
const FLND = {k: 0, seed: null, n: 0, b: null, q: null, o: 0, t: 0};
function farLand(cam) {
  const up = G.phase == 'menu' ? 0 : cam[1] - max(terrainH(cam[0], cam[2]), 0), F = FLND; F.k = smooth(22, 75, cam[1] - terrainH(cam[0], cam[2])) * smooth(.5, .97, env.dk);
  const key = SEED + '/' + (MAPK.td || 0) + '/' + SEA.n; if (F.seed !== key) { F.seed = key; F.q = null; F.n = F.o = 0 }
  if (F.k <= 0 || up <= 0 && !F.q) return;
  if (!F.q) { /* blocks of trees, the nearest to where you are first */
    F.q = []; const B = 16, w = ceil(WORLD_R / (TS * B)) + 1; for (let j = -w; j < w; j++) for (let i = -w; i < w; i++) { const x = (i + .5) * B * TS, z = (j + .5) * B * TS; if (rimDist(x, z) < B * TS) F.q.push([hypot(x - cam[0], z - cam[2]), i * B, j * B, B]) }
    F.q.sort((a, b) => b[0] - a[0]); F.a = new Float32Array(1 << 17); F.n = F.o = 0;
  }
  const t0 = performance.now(), lim = window.__T ? 1e9 : Q === QUAL.low ? 1.6 : 2.5;
  while (F.q.length && performance.now() - t0 < lim) {
    const [, i0, j0, B] = F.q.pop(); for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) { const t = treeAt(i, j); if (!t || treeGone(t)) continue; const o = F.n * 12; if (o + 12 > F.a.length) { const n = new Float32Array(F.a.length * 2); n.set(F.a); F.a = n } F.a[o] = t.x; F.a[o + 1] = t.y - .1; F.a[o + 2] = t.z; F.a[o + 3] = t.s; F.a[o + 4] = t.sp; F.a[o + 5] = frac(t.a); F.a[o + 6] = 1; F.n++ }
  }
}
/* drawn after the near ones (30-render): those within Q.R are left to them */
function farWoods() {
  const F = FLND; if (F.k <= 0 || !F.n) return;
  if (F.o < F.n) { if (!F.b) F.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, F.b); gl.bufferData(gl.ARRAY_BUFFER, F.a.subarray(0, F.n * 12), gl.STATIC_DRAW); F.o = F.n }
  const s = instB; instB = F.b; setU(PR.im, {uFarT: Q.R - 6, uUp: F.k}); drawI(MS.quad, 0, F.n); instB = s;
}
