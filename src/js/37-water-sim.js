/* ===== Water on the GPU: the wave map, the mirrored sky, the world flow map, the environment around the camera
   and the interactive ripple simulation =====
   - WN: 256x256 tileable wave map (normal, height, foam pattern), painted once.
   - WSKY: the night sky rendered into a hemisphere map every few frames (stars, moon, clouds, dusk), mipmapped.
   - WFM: the current over the whole world (2.4 m texels): flow, turbulence, fetch. Built per match.
   - The environment: a camera-following square (toroidal, texel-exact) of depth, current, turbulence, water level,
     wetness, fetch and distance to the waterline, filled from waterSample() as the camera moves. It feeds both the
     ripple simulation (walls, wave speed, advection) and the dense water grid near the camera.
   - The ripple simulation: a damped wave equation on a height field (ping-pong half floats) that follows the camera
     texel by texel, carried by the current, fed by waterDisturb()/waterSplash(). */

const WW = { on: 0, N: 192, dx: .25, I0: null, J0: null, d1: null, d2: null, t1: null, t2: null, patch: null, near: [], rect: [0, 0, 0, 0],
  M: 256, ds: .1875, K0: 0, L0: 0, sA: null, sB: null, fA: null, fB: null, acc: 0, last: -1, srcN: 0, src: new Float32Array(48 * 4),
  sky: null, skyF: null, skyN: 0, skyDk: -1, wn: null, wfm: null, wfmW: 0 };
/* quality: environment / grid resolution, simulation size, what the pass does (refraction copy, SSR, caustics) */
function wqual() {
  return Q === QUAL.low ? { N: 96, dx: .5, M: 128, W: 36, copy: 0, ssr: 0, cau: 0, wq: 0, sky: 256 }
    : Q === QUAL.med ? { N: 160, dx: .3, M: 192, W: 42, copy: 1, ssr: .5, cau: 1, wq: 1, sky: 384 }
    : { N: 192, dx: .25, M: 256, W: 48, copy: 1, ssr: 1, cau: 1, wq: 1, sky: 512 };
}

/* the water's surface in this season (winter's is made with the rest of winter: 30b) */
function waterProgs() { if (SEA.n == WINTER && WIN.P.wf) { PR.wf = WIN.P.wf; PR.wn = WIN.P.wn } else { PR.wf = prog(WVS_FAR, WFS); PR.wn = prog(WVS_NEAR, WFS); if ('wf' in WIN.S.P) { WIN.S.P.wf = PR.wf; WIN.S.P.wn = PR.wn } } }
function waterGLInit() {
  const q = wqual();
  waterProgs(); PR.wsim = prog(FSV, WSIM);
  const sk = skyHemiFS(); PR.wsky = sk ? prog(FSV, sk) : null;
  /* the programs drawn only now and then (under water, spray, waterfalls and their mist) are made here too, while
     the night loads: made on first use, each one stalled the frame of the first dive, splash or waterfall in view
     by tens to hundreds of ms on a phone (they do not depend on the quality, so they are made once) */
  WW.pu = WW.pu || prog(FSV, WUND); WW.psp = WW.psp || prog(WSPV, WSPF);
  WW.pfall = WW.pfall || prog(WFALLV, WFALLF); WW.pmist = WW.pmist || prog(WMISTV, WMISTF);
  /* the wave map */
  const R = rng(4242), K = [];
  for (let i = 0; i < 40; i++) {
    const m = 2 + floor(pow(R(), 1.6) * 22), a = R() * TAU, kx = round(cos(a) * m), ky = round(sin(a) * m), kl = hypot(kx, ky) || 1;
    K.push(kx, ky, .9 / pow(kl, 1.15), R() * TAU);
  }
  WW.wn = tex2(256, 256, gl.RGBA8, { mips: 9, rep: 1 });
  const f = fbo([WW.wn]); gl.viewport(0, 0, 256, 256); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  fsq(prog(FSV, WNGEN), { uK: K }); gl.deleteFramebuffer(f);
  gl.bindTexture(gl.TEXTURE_2D, WW.wn); gl.generateMipmap(gl.TEXTURE_2D);
  if (ANI) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  /* the sky hemisphere */
  WW.skyN = q.sky; WW.sky = tex2(q.sky, q.sky, gl.RGBA16F, { mips: floor(Math.log2(q.sky)) + 1 }); WW.skyF = fbo([WW.sky]); WW.skyDk = -1;
  /* the environment and the simulation */
  WW.N = q.N; WW.dx = q.dx; WW.M = q.M; WW.ds = q.W / q.M; WW.I0 = WW.J0 = null;
  WW.d1 = new Float32Array(q.N * q.N * 4); WW.d2 = new Float32Array(q.N * q.N * 4);
  WW.t1 = tex2(q.N, q.N, gl.RGBA16F, { rep: 1 }); WW.t2 = tex2(q.N, q.N, gl.RGBA32F, { near: 1 });
  WW.col = new Float32Array(q.N * 4);
  WW.sA = tex2(q.M, q.M, gl.RGBA16F); WW.sB = tex2(q.M, q.M, gl.RGBA16F); WW.fA = fbo([WW.sA]); WW.fB = fbo([WW.sB]);
  for (const fb of [WW.fA, WW.fB]) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  WW.q = q; WW.qk = Q; WW.on = 1;
}

/* ---- the current over the whole world, built once per match ---- */
function waterFlowMap() {
  const S = 1024, W = MASK_W, px = W / S, d = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { d[i * 4] = 128; d[i * 4 + 1] = 128 }
  const o = {}, seen = new Uint8Array(S * S);
  const fill = (x0, z0, x1, z1) => {
    const i0 = max(0, floor((x0 / W + .5) * S)), i1 = min(S - 1, ceil((x1 / W + .5) * S)), j0 = max(0, floor((z0 / W + .5) * S)), j1 = min(S - 1, ceil((z1 / W + .5) * S));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const id = j * S + i; if (seen[id]) continue; seen[id] = 1;
      const w = waterSample((i + .5) * px - W / 2, (j + .5) * px - W / 2, o, 0);
      if (!w || w.out > 3) continue;
      d[id * 4] = clamp(w.vx / 8 + .5) * 255; d[id * 4 + 1] = clamp(w.vz / 8 + .5) * 255; d[id * 4 + 2] = w.turb * 255; d[id * 4 + 3] = clamp(w.fetch) * 255;
    }
  };
  for (const Rv of RIVERS) for (let i = 0; i < Rv.n - 1; i++) { const m = max(Rv.WL[i], Rv.WR[i]) + 4; fill(min(Rv.X[i], Rv.X[i + 1]) - m, min(Rv.Z[i], Rv.Z[i + 1]) - m, max(Rv.X[i], Rv.X[i + 1]) + m, max(Rv.Z[i], Rv.Z[i + 1]) + m) }
  for (const C of CREEKS) for (const s of C.segs) { const m = max(s.wa, s.wb) + 4; fill(min(s.a[0], s.b[0]) - m, min(s.a[1], s.b[1]) - m, max(s.a[0], s.b[0]) + m, max(s.a[1], s.b[1]) + m) }
  for (const P of PONDS) fill(P.x - P.R * 1.2 - 4, P.z - P.R * 1.2 - 4, P.x + P.R * 1.2 + 4, P.z + P.R * 1.2 + 4);
  if (WW.wfm) gl.deleteTexture(WW.wfm);
  WW.wfm = tex2(S, S, gl.RGBA8); WW.wfmW = W;
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, d);
  WW.I0 = WW.J0 = null;
}

/* ---- the environment around the camera ---- */
const WEo = {};
/* fill one texel of the environment for world texel (I,J) */
function wenvTexel(I, J) {
  const N = WW.N, k = ((((J % N) + N) % N) * N + (((I % N) + N) % N)) * 4, x = (I + .5) * WW.dx, z = (J + .5) * WW.dx;
  const w = waterSample(x, z, WEo, 0), a = WW.d1, b = WW.d2;
  if (!w) { a[k] = -1; a[k + 1] = a[k + 2] = a[k + 3] = 0; b[k] = -1000; b[k + 1] = 0; b[k + 2] = 0; b[k + 3] = 9; return }
  let dep = -1;
  if (w.out < 2.5) { waterSample(x, z, WEo, 1); dep = WEo.d }
  a[k] = dep; a[k + 1] = w.vx; a[k + 2] = w.vz; a[k + 3] = w.turb;
  b[k] = w.L; b[k + 1] = w.out < 2 ? 1 : 0; b[k + 2] = w.fetch; b[k + 3] = w.out;
}
/* is there any water near the camera at all? (skip the whole environment when not) */
function wenvNear(cx, cz, r) {
  for (let x = cx - r; x <= cx + r; x += WG) for (let z = cz - r; z <= cz + r; z += WG) if (WGRID.has(wgk(x, z))) return true;
  return false;
}
function wenvUpdate(cam) {
  const N = WW.N, dx = WW.dx, I0 = floor(cam[0] / dx) - N / 2, J0 = floor(cam[2] / dx) - N / 2;
  if (!wenvNear(cam[0], cam[2], N * dx * .5 + 8)) { WW.I0 = null; WW.near.length = 0; return false }
  let cols = [], rows = [];
  if (WW.I0 == null || abs(I0 - WW.I0) >= N || abs(J0 - WW.J0) >= N) { for (let j = J0; j < J0 + N; j++) rows.push(j) }
  else {
    if (I0 > WW.I0) for (let i = WW.I0 + N; i < I0 + N; i++) cols.push(i); else for (let i = I0; i < WW.I0; i++) cols.push(i);
    if (J0 > WW.J0) for (let j = WW.J0 + N; j < J0 + N; j++) rows.push(j); else for (let j = J0; j < WW.J0; j++) rows.push(j);
  }
  if (!cols.length && !rows.length) return true;
  WW.I0 = I0; WW.J0 = J0;
  const up = (row, j0, i, j, w, h) => {
    gl.bindTexture(gl.TEXTURE_2D, WW.t1); gl.texSubImage2D(gl.TEXTURE_2D, 0, i, j, w, h, gl.RGBA, gl.FLOAT, row ? WW.d1.subarray(j * N * 4, (j + h) * N * 4) : WW.c1);
    gl.bindTexture(gl.TEXTURE_2D, WW.t2); gl.texSubImage2D(gl.TEXTURE_2D, 0, i, j, w, h, gl.RGBA, gl.FLOAT, row ? WW.d2.subarray(j * N * 4, (j + h) * N * 4) : WW.c2);
  };
  for (const J of rows) { for (let I = I0; I < I0 + N; I++) wenvTexel(I, J); const j = ((J % N) + N) % N; up(1, 0, 0, j, N, 1) }
  if (!WW.c1) { WW.c1 = new Float32Array(N * 4); WW.c2 = new Float32Array(N * 4) }
  for (const I of cols) {
    for (let J = J0; J < J0 + N; J++) wenvTexel(I, J);
    const i = ((I % N) + N) % N;
    for (let j = 0; j < N; j++) for (let c = 0; c < 4; c++) { WW.c1[j * 4 + c] = WW.d1[(j * N + i) * 4 + c]; WW.c2[j * 4 + c] = WW.d2[(j * N + i) * 4 + c] }
    up(0, 0, i, 0, 1, N);
  }
  /* which 16x16 patches of the grid touch water; the rect they cover hides the coarse far mesh */
  const P0 = ceil(I0 / 16), P1 = floor((I0 + N - 1) / 16) - 1, Q0 = ceil(J0 / 16), Q1 = floor((J0 + N - 1) / 16) - 1;
  WW.near.length = 0;
  for (let pj = Q0; pj <= Q1; pj++) for (let pi = P0; pi <= P1; pi++) {
    let wet = 0;
    for (let j = pj * 16; j <= pj * 16 + 16 && !wet; j += 1) for (let i = pi * 16; i <= pi * 16 + 16; i += 1) { const k = ((((j % N) + N) % N) * N + (((i % N) + N) % N)) * 4; if (WW.d2[k + 1] > .5) { wet = 1; break } }
    if (wet) WW.near.push(pi * 16, pj * 16);
  }
  WW.rect = [(P0 * 16 + .5) * dx, (Q0 * 16 + .5) * dx, ((P1 + 1) * 16 + .5) * dx, ((Q1 + 1) * 16 + .5) * dx];
  return true;
}

/* ---- the ripple simulation ---- */
function wsimStep(cam, time) {
  const M = WW.M, ds = WW.ds, K0 = floor(cam[0] / ds) - M / 2, L0 = floor(cam[2] / ds) - M / 2;
  if (WW.last < 0 || time - WW.last > .5 || time < WW.last) { WW.last = time; WW.acc = 0; WW.K0 = K0; WW.L0 = L0 }
  WW.acc += time - WW.last; WW.last = time;
  const dt = 1 / 60; let n = 0;
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, M, M);
  ambientRings(cam, time);
  while (WW.acc >= dt && n < 3) {
    WW.acc -= dt; n++;
    /* the sources queued since the last step: blows once, in the first step of a frame; bodies in every one of them */
    let ns = 0;
    for (let i = 0; i < WDQ.length && ns < 48; i += 4) if (n == 1 || WDQ[i + 3] < 0) { WW.src.set([WDQ[i], WDQ[i + 1], WDQ[i + 2], WDQ[i + 3]], ns * 4); ns++ }
    gl.bindFramebuffer(gl.FRAMEBUFFER, WW.fB);
    const pk = WW.K0, pl = WW.L0; WW.K0 = K0; WW.L0 = L0;
    fsq(PR.wsim, { uS: T(WW.sA, 9), uE: T(WW.t1, 10), uO: [K0, L0], uPO: [pk, pl], uM: M, uDs: ds, uEW: WW.N * WW.dx, uDt: dt, uT: time, uSrc: WW.src, uNS: ns });
    { const t = WW.sA; WW.sA = WW.sB; WW.sB = t; const f = WW.fA; WW.fA = WW.fB; WW.fB = f }
  }
  if (WW.acc > dt * 3) WW.acc = 0;
  /* (a frame too short for a step: its blows wait for the next, its bodies are told again then) */
  if (n) WDQ.length = 0; else for (let i = WDQ.length - 4; i >= 0; i -= 4) if (WDQ[i + 3] < 0) WDQ.splice(i, 4);
}
/* life on calm water at night: now and then a fish rises or an insect lands */
function ambientRings(cam, time) {
  if (random() > .02) return;
  const a = random() * TAU, r = 3 + random() * 20, x = cam[0] + cos(a) * r, z = cam[2] + sin(a) * r, w = waterInfo(x, z);
  if (w && w.spd < .3 && w.d > .4) waterDisturb(x, z, .25 + random() * .5, .12 + random() * .15);
}
/* the mirrored sky: refreshed every few frames, or at once when the light changes */
function wskyUpdate(time) {
  if (!PR.wsky) return;
  WW.skyT = (WW.skyT || 0) + 1;
  if (abs(env.dk - WW.skyDk) < .002 && WW.skyT < 24) return;
  WW.skyT = 0; WW.skyDk = env.dk;
  gl.bindFramebuffer(gl.FRAMEBUFFER, WW.skyF); gl.viewport(0, 0, WW.skyN, WW.skyN); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  fsq(PR.wsky, { uIV: M4.inv(M4.persp(1, 1, 1, 10)), uSD: env.sunD, uMD: env.moonD, uDk: env.dk, uSunR: env.sunR, uTime: time, uNo: T(TNoise, 2), uDawn: env.morn || 0, uCam: CAMV.pos, ...wxU(), uWxDim: WX.dim || 0 });
  gl.bindTexture(gl.TEXTURE_2D, WW.sky); gl.generateMipmap(gl.TEXTURE_2D);
}
