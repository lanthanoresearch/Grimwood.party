/* ===== What the Pale One's echoes leave behind (87c-echo; owner message 378) =====
   A map of the ground round it, seen from above, in cells of 1.25 m: how much ink lies in each and how long it stays. A noise lays
   ink where its wave has passed (inkLay) and up to where it reached (h; g: the ground itself), whoever moves keeps the ground round them inked (inkHold), and so does what never stops
   sounding: fires, water, a hissing flare (EINK.b). All of it runs together in the one map and dries slowly and evenly, the louder the longer, so
   nothing ever goes out at once, however many noises there are and whatever becomes of their waves. The composite pass looks each dot up in it once.
   The map stands still in the world and wraps round: walking on only clears the rows that come in at the far edge. */
const EINK = {N: 160, C: 1.25, a: null, s: null, h: null, b: null, bh: null, g: null, px: null, lut: null, ix: 1e9, iz: 1e9, at: -9, tx: null, max: 3.2, y0: -30, yk: 160};
const inkAt = (x, z) => { const N = EINK.N, i = floor(x / EINK.C), j = floor(z / EINK.C); return ((j % N + N) % N) * N + (i % N + N) % N };
function inkClear() { if (EINK.a) { EINK.a.fill(0); EINK.b.fill(0) } EINK.ix = EINK.iz = 1e9; EINK.at = -9 }
/* the map's middle goes to (x, z) */
function inkMove(x, z) {
  const N = EINK.N, n2 = N * N;
  if (!EINK.a) {
    for (const k of ['a', 's', 'h', 'b', 'bh', 'g']) EINK[k] = new Float32Array(n2); EINK.px = new Uint8Array(n2 * 2);
    EINK.lut = new Uint8Array(2050).map((_, i) => round(255 * (1 - exp(-1.9 * EINK.max * i / 2048))));
  }
  const i = floor(x / EINK.C), j = floor(z / EINK.C), di = i - EINK.ix, dj = j - EINK.iz; if (!di && !dj) return;
  if (abs(di) >= N || abs(dj) >= N) { EINK.a.fill(0); EINK.b.fill(0); EINK.g.fill(NaN) }
  else {
    const w = q => (q % N + N) % N, H = N / 2, off = (c, r) => { const q = r * N + c; EINK.a[q] = EINK.b[q] = 0; EINK.g[q] = NaN };
    for (let k = 0; k < abs(di); k++) { const c = w(di > 0 ? i + H - 1 - k : i - H + k); for (let r = 0; r < N; r++) off(c, r) }
    for (let k = 0; k < abs(dj); k++) { const r = w(dj > 0 ? j + H - 1 - k : j - H + k); for (let c = 0; c < N; c++) off(c, r) }
  }
  EINK.ix = i; EINK.iz = j;
}
/* every cell within R of (x, z), and no nearer than lo, that is on the map: f(cell, distance). How high the ground lies there is asked once a cell, the first time */
function inkDisc(x, z, R, f, lo = 0) {
  const {N, C, g, h} = EINK, H = N / 2, R2 = R * R, L2 = lo > 0 ? lo * lo : -1;
  const i0 = max(EINK.ix - H, floor((x - R) / C)), i1 = min(EINK.ix + H - 1, floor((x + R) / C)), j0 = max(EINK.iz - H, floor((z - R) / C)), j1 = min(EINK.iz + H - 1, floor((z + R) / C));
  for (let j = j0; j <= j1; j++) {
    const dz = (j + .5) * C - z, w = R2 - dz * dz; if (w <= 0) continue; const row = ((j % N + N) % N) * N, q = sqrt(w), a = max(i0, floor((x - q) / C)), b = min(i1, floor((x + q) / C));
    for (let i = a; i <= b; i++) { const dx = (i + .5) * C - x, d2 = dx * dx + dz * dz; if (!(d2 < R2 && d2 > L2)) continue; const q = row + (i % N + N) % N; if (g[q] !== g[q]) h[q] = g[q] = terrainH((i + .5) * C, (j + .5) * C); f(q, sqrt(d2)) }
  }
}
/* how much of what reaches up to top over cell q gets to the ground there: nothing from the foot of a cliff to the woods on it */
const inkUp = (q, top) => { const u = clamp((top - EINK.g[q] + 2.5) / 4.5); return u * u * (3 - 2 * u) };
/* a wave of strength I that goes out to R went from r0 to r1 metres: s seconds what it lays takes to dry */
function inkLay(p, r0, r1, R, I, s) {
  const {a, max: M} = EINK, w = 1.6 + R * .02, F = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  inkDisc(p[0], p[2], min(R, r1), (q, d) => {
    const far = 1 - d / R, top = p[1] + sqrt(max(0, R * R - d * d)), g = I * .8 * far * sqrt(far) * (F((r1 - d) / w) - F((r0 - d) / w)) * inkUp(q, top); if (!(g > 0)) return;
    inkMix(q, g, s, top);
    if (a[q] > M) a[q] = M;
  }, r0 - w);
}
/* (as high up as the ink reaches it stays until it has dried: a small noise under a tree must not wipe out its crown) */
function inkMix(q, g, s, top) { const {a, s: S_, h} = EINK, k = g / (a[q] + g); S_[q] += (s - S_[q]) * k; if (top > h[q] || a[q] < .04) h[q] += (top - h[q]) * k; a[q] += g }
/* the ground round something that goes on sounding is kept at I, softly come up to; no more than that however long it lasts */
function inkHold(p, R, I, s, dt) {
  if (!(dt > 0)) return;
  const {a} = EINK, k = 1 - exp(-6 * dt);
  inkDisc(p[0], p[2], R, (q, d) => { const top = p[1] + 1 + sqrt(max(0, R * R - d * d)), o = I * smooth(R, R * .25, d) * inkUp(q, top) - a[q]; if (o > 0) inkMix(q, o * k + 1e-6, s, top) });
}
/* the same for what stands still (told anew every half second, echoStill) */
function inkBase(p, R, I) { const {b, bh} = EINK; inkDisc(p[0], p[2], R, (q, d) => { const top = p[1] + 2 + sqrt(max(0, R * R - d * d)), t = I * smooth(R, R * .2, d) * inkUp(q, top); if (t > b[q]) { b[q] = t; bh[q] = top } }) }
/* it dries, and goes to the picture */
function inkDry(dt) {
  const {a, s, h, b, bh, px, lut, y0} = EINK, n = a.length, k = 2048 / EINK.max, up = 1 - exp(-3 * dt), e = .02 * dt, yk = 255 / EINK.yk;
  for (let q = 0, o = 0; q < n; q++, o += 2) {
    let v = a[q]; const t = b[q];
    if (v > 0) { v -= v * min(.5, dt / s[q]) + e; if (v < 0) v = 0 }
    if (t > v && up > 0) { const g = (t - v) * up, w = g / (v + g); s[q] += (2 - s[q]) * w; if (bh[q] > h[q] || v < .04) h[q] += (bh[q] - h[q]) * w; v += g }
    a[q] = v; px[o] = lut[v * k | 0]; const y = (h[q] - y0) * yk; px[o + 1] = y < 0 ? 0 : y > 255 ? 255 : y;
  }
}
function inkTex() {
  gl.activeTexture(gl.TEXTURE0 + 7); if (!EINK.tx) EINK.tx = tex2(EINK.N, EINK.N, gl.RG8, {rep: 1}); gl.bindTexture(gl.TEXTURE_2D, EINK.tx);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, EINK.N, EINK.N, gl.RG, gl.UNSIGNED_BYTE, EINK.px); return T(EINK.tx, 7);
}
