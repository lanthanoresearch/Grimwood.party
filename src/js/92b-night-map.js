/* ===== The map of the night (docs/work/end-of-night.md) =====
   The stretch of woods a night was played in, from above: the land itself (hills in relief, forest, clearings and
   fields, rivers and ponds), the places in it (barns, cabins, lamps, camps, wrecks) and the way each person and each
   monster went. The results open on it (92e-end-screen puts the marks on it).
   The host records the paths (trailStep, a point every few seconds) and packs them into the night's result
   (trailPack), so everyone who sees the results gets the same map. The land is not sent: it is drawn again from the
   night's seed (whoever shows the results has that world loaded). */

/* ---- recording (host) ---- */
const TRAIL_DT = 3;
function trailStep(dt) {
  if (G.phase != 'play' || G.winner) return;
  G.trT = (G.trT ?? 0) - dt;
  if (G.trT > 0) return;
  G.trT = TRAIL_DT;
  for (const e of G.ents) {
    if (e.out) continue;
    const p = [round(e.pos[0]), round(e.pos[2])];
    if (!e.p0) e.p0 = p;
    const dead = !alive(e) || e.kst;
    if (dead) { if (!e.dp) e.dp = p; continue }
    /* e.trail, not e.tr: e.tr is the trunk radius of the tree a creature is climbing (40-sim latch), and it is sent */
    const T = e.trail || (e.trail = []), l = T[T.length - 1];
    if (!l || hypot(l[0] - p[0], l[1] - p[1]) > 2.5) T.push(p);
  }
}
/* a path in at most 100 points, flattened: small enough to keep in the history and to send */
function trailPack(e, ok) {
  const T = [...(e.trail || [])], p = [round(e.pos[0]), round(e.pos[2])];
  if (!ok && e.dp) T.push(e.dp); else T.push(p);
  const n = T.length, k = max(1, n / 100), out = [];
  for (let i = 0; i < n; i += k) { const q = T[floor(i)]; out.push(q[0], q[1]) }
  const L = T[n - 1]; if (out[out.length - 2] != L[0] || out[out.length - 1] != L[1]) out.push(L[0], L[1]);
  return {p0: e.p0 || T[0], dp: ok ? (e.out ? p : 0) : e.dp || p, tr: out};
}

/* ---- where it is on the screen ---- */
const NMAP = {R: null, land: null, V: null, job: 0, wc: null, done: 0};
/* A place on the map that is no place (a body the physics lost, a hole in what came over the network) or that lies far
   outside the world once made the land kilometres wide, and drawing it stopped the page for minutes: no button of the
   results answered (owner message 216). So whatever comes in is looked at once, here, before anything uses it */
const NM_FAR = 1300, nmNum = v => typeof v == 'number' && v > -1e7 && v < 1e7, nmPt = p => Array.isArray(p) && nmNum(p[0]) && nmNum(p[1]) ? [clamp(p[0], -NM_FAR, NM_FAR), clamp(p[1], -NM_FAR, NM_FAR)] : 0;
function nmClean(R) {
  if (!Array.isArray(R.P)) R.P = []; if (!Array.isArray(R.M)) R.M = []; R.P = R.P.filter(p => p && typeof p == 'object').slice(0, 40); R.M = R.M.filter(p => p && typeof p == 'object').slice(0, 8);
  for (const e of [...R.P, ...R.M]) {
    e.p0 = nmPt(e.p0); e.dp = nmPt(e.dp); const t = Array.isArray(e.tr) ? e.tr : [], o = [];
    for (let i = 0; i + 1 < t.length && o.length < 400; i += 2) { const q = nmPt([t[i], t[i + 1]]); if (q) o.push(q[0], q[1]) }
    e.tr = o.length ? o : 0;
  }
  return R;
}
/* people's colours: bright and far apart, none near the monsters' red */
const NM_COL = ['#f1dfae', '#7fc6ea', '#9fdc8c', '#f3a6c8', '#8fe0d0', '#e7c46a', '#ffb98a', '#d0e86a', '#c9b6ff', '#7fe0a0', '#ffd0a0', '#b8e0ff', '#e9e9e9', '#d9a0e8', '#a8c79a', '#f0c0b0'];
const nmMonCol = i => ['#e3261c', '#ff8a3c', '#d6508a'][i % 3];
/* the stretch of woods the night was played in: every path, start and death, with room round them */
function nmBox(R) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
  const take = (x, z) => { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); n++ };
  for (const e of [...R.P, ...R.M]) { if (e.p0) take(e.p0[0], e.p0[1]); if (e.dp) take(e.dp[0], e.dp[1]); const t = e.tr || []; for (let i = 0; i < t.length; i += 2) take(t[i], t[i + 1]) }
  if (!n || !isFinite(x0 + x1 + z0 + z1)) return {cx: 0, cz: 0, hw: 260, hh: 260, none: 1};
  return {cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hw: (x1 - x0) / 2 + 26, hh: (z1 - z0) / 2 + 26};
}
const NM_OVER = .14;   // the picture reaches this much past every edge of the screen: the camera leaves it sideways as it dives
/* F: the part of the screen that is free for the map (CSS px); the land goes on under everything else */
function nmView(R, F, W, H) {
  F = {x: F.x, y: F.y, w: max(60, F.w), h: max(60, F.h)};   // (a window too small for any map still gets one)
  const b = nmBox(nmClean(R)), k = min(F.w / 2 / b.hw, F.h / 2 / b.hh, min(F.w, F.h) / 180);   // (never closer than 180 m across)
  const wx = b.cx - (F.x + F.w / 2 - W / 2) / k, wz = b.cz - (F.y + F.h / 2 - H / 2) / k;   // the point under the middle of the screen
  return {W, H, F, k, wx, wz, X: x => (x - wx) * k + W / 2, Y: z => (z - wz) * k + H / 2, x0: wx - W * (.5 + NM_OVER) / k, z0: wz - H * (.5 + NM_OVER) / k, w: W * (1 + 2 * NM_OVER) / k, h: H * (1 + 2 * NM_OVER) / k};
}

/* ---- the land as a picture ----
   The woods as they really are from above, so the drawing and the woods under it are the same place when the camera comes
   down (92e): the ground is the ground shader's own (litter, moss, clearings, trails, the road, river beds: 30-render TFS
   with uFlat), lit by the hills it lies on; the water has its true shore; every tree is a picture of its own model from
   straight above (nmCrowns), turned as it stands. Made a few milliseconds at a time, so the sunrise stays smooth. */
const NM_SUN = [.62, .58, .53];   // the light on hills and crowns: low from the south-east, as in the morning they open on
/* linear light to a picture's 0..255 */
const nmTone = v => { const x = v * 3.1; return 255 * pow(clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14)), .4545) };
const NM_TONE = Uint8ClampedArray.from({length: 1025}, (_, i) => nmTone((i / 1024) ** 2)), nmPx = v => NM_TONE[v >= 1 ? 1024 : v <= 0 ? 0 : sqrt(v) * 1024 | 0];
/* the ground of the stretch V as w x h pixels of colour (square roots of it), row 0 at V.z0. It comes back when the graphics
   card has it (f), nobody waits for it */
function nmGround(V, w, h, f, on) {
  const M = NMAP.quad || (NMAP.quad = (() => { const va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return {va, vb} })());
  const x0 = V.x0, z0 = V.z0, x1 = x0 + V.w, z1 = z0 + V.h, t = tex2(w, h, gl.RGBA8), F = fbo([t]), P = PR.te;
  gl.bindFramebuffer(gl.FRAMEBUFFER, F); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(P.p);
  const VP = new Float32Array(16); VP[0] = 2 / V.w; VP[9] = 2 / V.h; VP[12] = -1 - 2 * x0 / V.w; VP[13] = -1 - 2 * z0 / V.h; VP[15] = 1;
  const cx = x0 + V.w / 2, cz = z0 + V.h / 2, op = new Float32Array(48), O = REGL.filter(r => RT[r.t].clr > 30 && abs(r.x - cx) < V.w / 2 + 70 && abs(r.z - cz) < V.h / 2 + 70).sort((a, b) => hypot(a.x - cx, a.z - cz) - hypot(b.x - cx, b.z - cz)).slice(0, 12); O.forEach((r, i) => op.set([r.x, r.z, RT[r.t].clr, 1], i * 4));
  const RU = {}; rimUniforms(RU, [cx, 300, cz]);   // (bare stone along the world's edge)
  setU(P, {...RU, ...fieldU()/* (without its place on the card the whole ground was refused, and the map black) */, uVP: VP, uFlat: 1, uFar: 0, uCam: [cx, 300, cz], uA: T(TA, 0, gl.TEXTURE_2D_ARRAY), uN: T(TN, 1, gl.TEXTURE_2D_ARRAY), uNo: T(TNoise, 2), uShT: T(SH.sun, 3), uToT: T(SH.tor, 4), uSB: T(sbUniforms(false).uSB.x, 7), uMk: T(MASKTEX, 8), uMW: MASK_W, uBl: new Float32Array(32), uPth: op, uNL: 0});
  gl.bindVertexArray(M.va); gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, 0, z0, x1, 0, z0, x0, 0, z1, x0, 0, z1, x1, 0, z0, x1, 0, z1]), gl.STREAM_DRAW);
  gl.vertexAttrib3f(1, 0, 1, 0); gl.vertexAttrib4f(3, 1, 1, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 6); setU(P, {uFlat: 0}); gl.bindVertexArray(null);
  const B = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, B); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const S = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  const end = () => { gl.deleteSync(S); gl.deleteBuffer(B); gl.deleteFramebuffer(F); gl.deleteTexture(t) };
  const t0 = performance.now(), see = () => { if (!on()) return end(); const s = gl.clientWaitSync(S, 0, 0); if (s == gl.TIMEOUT_EXPIRED) { if (performance.now() - t0 < 2500) return setTimeout(see, 16); end(); f(null); return }   // (it never comes: the land without its colours)
    const px = new Uint8Array(w * h * 4); if (!gl.isContextLost()) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, B); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null) } end(); f(px) };
  setTimeout(see, 4);
}
/* one kind of tree from straight above, lit, in four sizes: {R: half its width in metres, c: [128, 64, 32, 16 px]}. Made once */
function nmCrown(sp) {
  const L = NMAP.cr || (NMAP.cr = []); if (L[sp]) return L[sp];
  const n = 128, m = MS.tree[sp][1], R = m.r * 1.03, a = tex2(n, n, gl.RGBA8), b = tex2(n, n, gl.RGBA8), d = tex2(n, n, gl.DEPTH_COMPONENT24, {near: 1}), F = fbo([a, b], d), P = PR.stB;
  gl.bindFramebuffer(gl.FRAMEBUFFER, F); gl.viewport(0, 0, n, n); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P.p);
  const T_ = m.ymax + 4, VP = new Float32Array(16); VP[0] = 1 / R; VP[9] = 1 / R; VP[6] = -2 / (T_ + 6); VP[14] = 1 - 12 / (T_ + 6); VP[15] = 1;   // (x right, z down the picture, the top of the tree in front)
  iN = 0; push(0, 0, 0, 1, [0, 0, 0, 1], 1, 1, 1, .3); gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferData(gl.ARRAY_BUFFER, iA.subarray(0, IF), gl.DYNAMIC_DRAW);
  setU(P, {uVP: VP, uTime: 0, uFR: 0, uTreeS: 0, uBend: 0, uMoss: .6, uA: T(TA, 0, gl.TEXTURE_2D_ARRAY), uN: T(TN, 1, gl.TEXTURE_2D_ARRAY), uNo: T(TNoise, 2), uFl: 1}); drawI(m, 0, 1);
  const A = new Uint8Array(n * n * 4), B = new Uint8Array(n * n * 4); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, A); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, B);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(F); for (const t of [a, b, d]) gl.deleteTexture(t);
  const c0 = document.createElement('canvas'); c0.width = c0.height = n; const x0 = c0.getContext('2d'), I = x0.createImageData(n, n), D = I.data, e = TREES[sp].dead;
  for (let i = 0; i < n * n; i++) {
    const o = i * 4; if (A[o + 3] < 100) continue;
    const q = norm([B[o] - 127, B[o + 1] - 127, B[o + 2] - 127]), r = hypot(i % n - n / 2, (i / n | 0) - n / 2) / n * 2, s = max(0, q[0] * NM_SUN[0] + abs(q[1]) * NM_SUN[1] + q[2] * NM_SUN[2]), k = e ? .5 : 1.15 - .45 * r;   // (the skirts of a tree lie in its own shade)
    for (let j = 0; j < 3; j++) D[o + j] = nmPx((A[o + j] / 255) ** 2 * k * ((e ? .5 : .62) + [1.15, .95, .7][j] * s)); D[o + 3] = 255;
  }
  x0.putImageData(I, 0, 0); const c = [c0];
  for (let w = n / 2; w >= 16; w /= 2) { const q = document.createElement('canvas'); q.width = q.height = w; const g = q.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c[c.length - 1], 0, 0, w, w); c.push(q) }
  return L[sp] = {R, c};
}
function nmLand(V, long, sw, sh, done, own) {   // own: a second picture beside the map (92e's close-ups), stopped by own.off
  const job = own ? 0 : ++NMAP.job, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c };
  const cv = mk(sw, sh), c = cv.getContext('2d'), s = max(V.w, V.h) / long, nx = ceil(V.w / s) + 1, nz = ceil(V.h / s) + 1, H = new Float32Array((nx + 1) * (nz + 1)), k = sw / V.w;
  const wc = G.worldCode, ms = () => G.phase == 'rise' ? RISE && RISE.hold ? 14 : 3 : own ? 6 : NMAP.land ? 5 : 9, on = () => (own ? !own.off : job == NMAP.job) && G.worldCode == wc;   // (stops if another night's woods are loaded meanwhile)
  /* between two slices the page gets its turn, and while there are fingers on it the drawing waits (92e endTurn) */
  const later = f => setTimeout(() => { if (!on()) return; if (endTurn()) f(); else later(f) }, 12);
  let j = 0;
  const run = (n, row, next) => { const f = () => { const t = performance.now(), m = ms(); try { while (j < n && performance.now() - t < m) row(j++) } catch (x) { oops('night map', x); j = n }   /* (a part that fails is left out, the rest is still drawn) */ endSpent(performance.now() - t); if (j < n) later(f); else { j = 0; next() } }; later(f) };
  const height = j => { for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = terrainH(V.x0 + i * s, V.z0 + j * s) };
  /* the slope at every point of the heights, so that the light on the hills runs smoothly from one to the next */
  const GX = new Float32Array(H.length), GZ = new Float32Array(H.length);
  const slope = j => { const w = nx + 1, a = max(0, j - 1), b = min(nz, j + 1); for (let i = 0; i <= nx; i++) { const l = max(0, i - 1), r = min(nx, i + 1); GX[j * w + i] = (H[j * w + r] - H[j * w + l]) / (s * (r - l)); GZ[j * w + i] = (H[b * w + i] - H[a * w + i]) / (s * (b - a)) } };
  /* the ground, a row at a time: its colour, the light on the slope, the water */
  const P2 = max(own ? 1.7 : 1.35, sw / 1100, sqrt(sw * sh / 3e5)), lw = ceil(sw / P2), lh = ceil(sh / P2), lay = mk(lw, lh), lc = lay.getContext('2d'), li = lc.createImageData(lw, lh), l4 = li.data, L_ = NM_SUN; let A = null, me = null;
  /* the whole map is calmer than the ground itself (its patches of moss and litter would drown the paths and the marks) and its
     hills a little steeper; close up it is the ground as it is */
  const own_ = own ? .9 : .4, dim = own ? .8 : .66, hill = own ? 1 : 1.2;
  let rim = 0;   // (how far to the world's edge: far from it a look every few pixels is enough)
  const ground = y => {
    const wz = V.z0 + (y + .5) * P2 / k, fz = (wz - V.z0) / s, jz = min(nz - 1, fz | 0), tz = fz - jz;
    for (let x = 0; x < lw; x++) {
      const wx = V.x0 + (x + .5) * P2 / k; if (!(x & 15) || rim > -20 - 16 * P2 / k) rim = rimDist(wx, wz);
      const o = (y * lw + x) * 4, fx = (wx - V.x0) / s, ix = min(nx - 1, fx | 0), tx = fx - ix, a = jz * (nx + 1) + ix, b_ = a + nx + 1;
      const gx = lerp(lerp(GX[a], GX[a + 1], tx), lerp(GX[b_], GX[b_ + 1], tx), tz) * hill, gz = lerp(lerp(GZ[a], GZ[a + 1], tx), lerp(GZ[b_], GZ[b_ + 1], tx), tz) * hill, l = 1 / sqrt(1 + gx * gx + gz * gz), sun = max(0, lerp((-gx * L_[0] + L_[1] - gz * L_[2]) * l, .5, smooth(-14, -3, rim))), rock = smooth(.55, 1.05, hypot(gx, gz) / hill) * (1 - smooth(-14, -3, rim)), q_ = own ? own_ : lerp(own_, 1, max(maskAt(wx, wz, 0), maskAt(wx, wz, 2)));
      let r = lerp(me[0], (A[o] / 255) ** 2, q_) * dim, g = lerp(me[1], (A[o + 1] / 255) ** 2, q_) * dim, b = lerp(me[2], (A[o + 2] / 255) ** 2, q_) * dim;
      if (rock > 0) { r = lerp(r, .05, rock); g = lerp(g, .048, rock); b = lerp(b, .043, rock) }
      r *= .55 + 1.25 * sun; g *= .57 + 1.02 * sun; b *= .62 + .74 * sun;
      /* the water: from its true depth here, so the shore is a soft line and not steps */
      if (nmWetAt(wx, wz)) { const w = waterAt(wx, wz); if (w != null) { const d = w - terrainH(wx, wz), q = smooth(-.08, .22, d), p = clamp(d / 1.9); r = lerp(r, lerp(.036, .012, p), q); g = lerp(g, lerp(.058, .027, p), q); b = lerp(b, lerp(.062, .036, p), q) } }
      if (rim > -9) { const e = smooth(-9, -1, rim); r = lerp(r, .06, e); g = lerp(g, .056, e); b = lerp(b, .05, e); const q = 1 - smooth(-1, 30, rim) * .93; r *= q; g *= q; b *= q * 1.06 }   // beyond the cliff rim: down into the dark
      l4[o] = nmPx(r); l4[o + 1] = nmPx(g); l4[o + 2] = nmPx(b); l4[o + 3] = 255;
    }
  };
  /* trees, row by row of the world's tree grid (treeAt is the world's own): their long shadow, then the crown, the tall ones over the small */
  const i0 = floor(V.x0 / TS) - 2, i1 = floor((V.x0 + V.w) / TS) + 2, j0 = floor(V.z0 / TS) - 2, j1 = floor((V.z0 + V.h) / TS) + 2;
  /* a night all over the woods is hundreds of thousands of trees, a few pixels each: then some of
     them, picked by chance, are drawn larger for the rest, the more of them the bigger the night: no step from one night
     to the next, and never more work than a middling night */
  const keep = min(1, 24000 / ((i1 - i0 + 1) * (j1 - j0 + 1))), big = lerp(1, sqrt(1 / keep), .62);
  let L = [];
  const crowns = () => {
    if (!L.length) return; const p = new Path2D();
    for (const q of L) { const T = TREES[q.sp], R = (T.dead ? .5 : (T.w || 2.6) * .8) * q.s * k * big, x = (q.x - V.x0) * k, y = (q.z - V.z0) * k, l = q.H * .34 * k; for (let i = 0; i < 3; i++) { const u = i / 2, r = R * (1 - .3 * u), X = x - .76 * l * u, Y = y - .65 * l * u; p.moveTo(X + r, Y); p.arc(X, Y, r, 0, TAU) } }
    c.fillStyle = 'rgba(4,8,10,.36)'; c.fill(p);
    for (const q of L) {
      const C = nmCrown(q.sp), R = C.R * q.s * k * big, u = R * 2, S = C.c[u > 56 ? 0 : u > 28 ? 1 : u > 13 ? 2 : 3], x = (q.x - V.x0) * k, y = (q.z - V.z0) * k;
      if (u < 7) { c.setTransform(1, 0, 0, 1, x, y); c.drawImage(S, -R, -R, u, u); continue }
      const a = cos(q.a), b = sin(q.a); c.setTransform(a, -b, b, a, x, y); c.drawImage(S, -R, -R, u, u);
    }
    c.setTransform(1, 0, 0, 1, 0, 0); L = [];
  };
  const trees = j => { for (let i = i0; i <= i1; i++) { if (keep < 1 && hsh(i, j0 + j, 78) > keep) continue; const q = treeAt(i, j0 + j); if (q) L.push(q) } if (j % 3 == 2) crowns() };
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  later(() => nmGround(V, lw, lh, px => { if (!on()) return; A = px || new Uint8Array(lw * lh * 4).map((_, i) => [62, 68, 50, 255][i & 3]); px = A; me = [0, 1, 2].map(i => { let v = 0, n = 0; for (let j = i; j < px.length; j += 388) { v += (px[j] / 255) ** 2; n++ } return v / n }); run(nz + 1, height, () => run(nz + 1, slope, () => run(lh, ground, () => { lc.putImageData(li, 0, 0); c.drawImage(lay, 0, 0, lw * P2, lh * P2); c.imageSmoothingQuality = 'low'; run(MS.tree.length, nmCrown, () => run(j1 - j0 + 1, trees, () => { crowns(); done(cv) })) }))) }, on));
}
/* can there be water at this point? (the world mask's wet ground: a look into an array, for a million points) */
const nmWetAt = (x, z) => maskAt(x, z, 1) > .02 || maskAt(x + 3, z, 1) > .02 || maskAt(x, z + 3, 1) > .02;

/* the places: houses at their true size, lamps and camps with their light, wrecks (P: world to picture, k: its px per metre, u: the size of a symbol) */
function nmPlaces(c, P, k, u) {
  for (const r of REGL) {
    if (!r.S) continue; const [x, y] = P(r.x, r.z); if (x < -30 || y < -30 || x > c.canvas.width + 30 || y > c.canvas.height + 30) continue;
    const lit = r.t == 'lamp' || r.t == 'camp' && campLit(r);
    if (lit) { const g = c.createRadialGradient(x, y, 0, x, y, 20 * u); g.addColorStop(0, 'rgba(255,190,110,.5)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 20 * u, 0, TAU); c.fill() }
    c.save(); c.translate(x, y); c.rotate(-r.yaw); c.fillStyle = lit ? '#f0b866' : '#cfc6ae'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 1.6 * u;
    /* houses at their true size (never too small to see) */
    const B = HOUSE[r.t]; if (B) { const q = max(k, 5 * u / B.w), w = B.w * q, l = B.l * q; c.fillStyle = r.t == 'barn' ? '#8d7460' : '#9c8d78'; c.beginPath(); c.rect(-w, -l, 2 * w, 2 * l); c.stroke(); c.fill(); c.beginPath(); c.moveTo(0, -l); c.lineTo(0, l); c.stroke() }
    else if (r.t == 'wreck') { c.beginPath(); c.rect(-3 * u, -6 * u, 6 * u, 12 * u); c.stroke(); c.fill() }
    else { c.beginPath(); c.arc(0, 0, 3.4 * u, 0, TAU); c.stroke(); c.fill() }
    c.restore();
  }
}
/* ---- everything on top of the land ----
   cv covers the view and NM_OVER round it; hi: the one picked (-1 none); Q: the marks (92e), for the lines to their places */
function nmDraw(cv, V, R, hi, Q) {
  const c = cv.getContext('2d'), S = cv.width / (V.W * (1 + 2 * NM_OVER)), k = V.k * S, u = S * clamp(min(V.W, V.H) / 620, .72, 1.25), P = (x, z) => [(x - V.x0) * k, (z - V.z0) * k];
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  if (NMAP.land) { const o = NMAP.lv || V; if (o !== V) { c.fillStyle = '#20281c'; c.fillRect(0, 0, cv.width, cv.height) } c.drawImage(NMAP.land, (o.x0 - V.x0) * k, (o.z0 - V.z0) * k, o.w * k, o.h * k) } else { c.fillStyle = '#20281c'; c.fillRect(0, 0, cv.width, cv.height) }
  nmPlaces(c, P, k, u);
  /* the way everyone went: the monsters' dashed, under the people's */
  c.lineJoin = c.lineCap = 'round';
  const all = [...R.P.map((e, i) => ({e, i, mon: 0, col: NM_COL[i % NM_COL.length]})), ...R.M.map((e, i) => ({e, i: R.P.length + i, mon: 1, col: nmMonCol(i)}))];
  const line = t => { c.beginPath(); for (let i = 0; i < t.length; i += 2) { const [x, y] = P(t[i], t[i + 1]); i ? c.lineTo(x, y) : c.moveTo(x, y) } c.stroke() };
  const way = (q, a, w) => { if (!q.e.tr || q.e.tr.length < 4) return; c.setLineDash(q.mon ? [7 * u, 6 * u] : []); c.globalAlpha = a * .8; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = (w + 1.8) * u; line(q.e.tr); c.globalAlpha = a; c.strokeStyle = q.col; c.lineWidth = w * u; line(q.e.tr) };
  const quiet = hi >= 0 ? .16 : all.length > 8 ? .38 : .6;
  for (const pass of [1, 0]) for (const q of all) if (q.mon == pass && q.i != hi) way(q, quiet, q.mon ? 1.9 : 1.5);
  const one = all.find(q => q.i == hi); if (one) { way(one, 1, one.mon ? 3 : 2.6); if (one.e.p0) { const [x, y] = P(...one.e.p0); c.globalAlpha = 1; c.setLineDash([]); c.fillStyle = one.col; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, 4 * u, 0, TAU); c.stroke(); c.fill() } }
  c.setLineDash([]);
  /* a mark that had to make room for others: a line to where it belongs */
  for (const q of Q || []) {
    if (hypot(q.mx - q.sx, q.my - q.sy) < 9) continue;
    const o = NM_OVER, x = (q.sx + V.W * o) * S, y = (q.sy + V.H * o) * S, X = (q.mx + V.W * o) * S, Y = (q.my + V.H * o) * S;
    c.globalAlpha = hi >= 0 && q.i != hi ? .35 : .95;
    c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 3.4 * S; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); c.strokeStyle = q.col; c.lineWidth = 1.5 * S; c.stroke();
    c.fillStyle = q.col; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 1.5 * S; c.beginPath(); c.arc(x, y, 3 * S, 0, TAU); c.stroke(); c.fill();
  }
  c.globalAlpha = 1;
}
/* marks that would lie on each other move apart until each can be hit with a thumb (d px between them), as near to
   their true place as that allows, inside F */
function nmFan(Q, d, F) {
  Q.forEach((q, i) => { const a = i * 2.4; q.mx = q.sx + cos(a) * .5; q.my = q.sy + sin(a) * .5 });
  for (let n = 0; n < 160; n++) {
    let mv = 0;
    for (let i = 0; i < Q.length; i++) for (let j = 0; j < i; j++) {
      const a = Q[i], b = Q[j]; let x = a.mx - b.mx, y = a.my - b.my, l = hypot(x, y); if (l >= d) continue;
      if (l < .01) { x = cos(i * 2.4); y = sin(i * 2.4); l = 1 } const s = (d - min(l, d)) * .5 / l + .001; a.mx += x * s; a.my += y * s; b.mx -= x * s; b.my -= y * s; mv = 1;
    }
    for (const q of Q) { if (n < 110) { q.mx += (q.sx - q.mx) * .03; q.my += (q.sy - q.my) * .03 } q.mx = clamp(q.mx, F.x + d * .5, F.x + F.w - d * .5); q.my = clamp(q.my, F.y + d * .5, F.y + F.h - d * .5) }
    if (!mv && n > 110) break;
  }
  /* alone where it is: exactly there */
  for (const q of Q) if (hypot(q.mx - q.sx, q.my - q.sy) < 1.5) { q.mx = q.sx; q.my = q.sy }
}
