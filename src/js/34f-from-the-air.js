/* ===== The night from high up (owner messages 461, 487, 493, 496) =====
   What you see from the air is what the night's own light shows you, never more than it. Under a clear moon the woods below lie there moonlit, as they do for
   whoever stands in them, and go dim with their distance; under clouds they are black from a few metres up. Climbing nothing below ever gets brighter: how far
   you see grows with the height at most as fast as the height itself, up to what the moon allows, and past that it is all night. Low down by the horizon the sky
   goes with the land, and the land goes before its end comes (30-render CMF upLit), so there is no line and no edge anywhere. Fires and lamps show.
   k: 0 near the ground .. 1 from some 70 m up. Past the edge of the land it counts from the edge: whoever falls there falls through the colours.
   far: what the distance at which the dark closes in is changed by (on WX.fd2, so 1 is "as on the ground", less is farther) */
const FLND = {k: 0, mo: 0, far: 1, R: 0, seed: null, n: 0, b: null, q: null, o: 0};
function farLand(cam) {
  const F = FLND, g = rimDist(cam[0], cam[2]) > -6 ? rimH(cam[0], cam[2]) : terrainH(cam[0], cam[2]), h = cam[1] - g;
  F.k = /^(menu|res|rise)$/.test(G.phase) ? 0 : smooth(18, 70, h) * smooth(.5, .97, env.dk);
  /* by the moon: WX.vis is how far an unlit shape shows tonight, clouds, fog and the darkness chosen and all */
  const on = F.k > 0 && WX.fd2 > 0, R = on ? 1 / sqrt(WX.fd2) : 0, mo = on ? smooth(26, 62, WX.vis) : 0;
  F.mo = mo; F.R = on ? max(R, min(R * lerp(1, 3.4, mo), 250, h * 2.6)) : 0; F.far = on ? (R / F.R) ** 2 : 1;
  farTrees(cam, F.R > 105);
}
/* Trees are drawn up to Q.R. Seeing farther than that, every tree of the world stands where it stands (the same treeAt), as a small picture: looked up a
   little each frame, the nearest first, and only when somebody is up there under the moon */
function farTrees(cam, on) {
  const F = FLND, key = SEED + '/' + (MAPK.td || 0) + '/' + SEA.n; F.on = on; if (F.seed !== key) { F.seed = key; F.q = null; F.n = F.o = 0 }
  if (!on) return;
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
  const F = FLND; if (!F.on || F.k <= 0 || !F.n) return;
  if (F.o < F.n) { if (!F.b) F.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, F.b); gl.bufferData(gl.ARRAY_BUFFER, F.a.subarray(0, F.n * 12), gl.STATIC_DRAW); F.o = F.n }
  const s = instB; instB = F.b; setU(PR.im, {uFarT: Q.R - 6, uUp: F.k}); drawI(MS.quad, 0, F.n); instB = s;
}
