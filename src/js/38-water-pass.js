/* ===== The water pass =====
   Render hook (30-render renderScene): after the opaque scene and the sky are resolved into RTs.f and before the
   composite (fog, mist), waterPass() runs:
     1. moves the environment and steps the ripple simulation (37-water-sim), refreshes the mirrored sky
     2. copies the scene colour and depth (medium/high quality, or whenever the camera is under water)
     3. draws the far water (static ribbons and discs with per-vertex current) and the dense grid near the camera
        into RTs.f with depth, so the composite fogs the water like everything else
        (low quality: no copy, the water is alpha blended and its depth colour comes from the bed depth)
     4. under water: one full-screen pass instead (murk, the surface from below, Snell's window)
     5. spray droplets
   buildWater() (called by buildFar once per match) builds the meshes and the world flow map. */

let WATER = null;
const WCAM = { under: 0, L: 0 };
/* how far the render camera is below the water surface (0 when it is above water) */
function waterCamUnder() { return WCAM.under }

function buildWater() {
  if (!WW.on || WW.qk !== Q) waterGLInit();
  if (WATER) { gl.deleteVertexArray(WATER.va); gl.deleteBuffer(WATER.vb); gl.deleteBuffer(WATER.ib); WATER = null }
  waterFlowMap();
  buildFalls();
  WW.wind = WX.wd;/* the night's one wind (31-weather) */
  const v = [], ix = [], parts = [], o = {};
  const vert = (x, z, L) => {
    const w = waterSample(x, z, o, 1);
    v.push(x, L, z, w ? w.vx : 0, w ? w.vz : 0, w ? w.turb : 0, w ? w.d : 0, w ? w.fetch : 0, w ? w.out : 9);
    return v.length / 9 - 1;
  };
  const part = (i0, xs, zs, ys) => {
    let cx = 0, cz = 0, cy = 0; for (let k = 0; k < xs.length; k++) { cx += xs[k]; cz += zs[k]; cy += ys[k] } cx /= xs.length; cz /= xs.length; cy /= xs.length;
    let r = 0; for (let k = 0; k < xs.length; k++) r = max(r, hypot(xs[k] - cx, zs[k] - cz, ys[k] - cy));
    parts.push({ o: i0, n: ix.length - i0, x: cx, y: cy, z: cz, r: r + 2 });
  };
  /* rivers: a ribbon across the channel at every sample, split into pieces that are culled on their own */
  const NC = 12;
  for (const Rv of RIVERS) {
    for (let s0 = 0; s0 < Rv.n - 1; s0 += 24) {
      const s1 = min(Rv.n - 1, s0 + 24), b = v.length / 9, i0 = ix.length, xs = [], zs = [], ys = [];
      for (let i = s0; i <= s1; i++) {
        const nx = -Rv.TZ[i], nz = Rv.TX[i], a = -Rv.WR[i] - 1.6, c = Rv.WL[i] + 1.6;
        for (let k = 0; k <= NC; k++) {
          const t = k / NC, u = lerp(a, c, t * t * (3 - 2 * t) * .5 + t * .5), x = Rv.X[i] + nx * u, z = Rv.Z[i] + nz * u;
          vert(x, z, Rv.L[i]); xs.push(x); zs.push(z); ys.push(Rv.L[i]);
        }
      }
      for (let i = 0; i < s1 - s0; i++) for (let k = 0; k < NC; k++) { const q = b + i * (NC + 1) + k; ix.push(q, q + NC + 1, q + 1, q + 1, q + NC + 1, q + NC + 2) }
      part(i0, xs, zs, ys);
    }
  }
  /* ponds: rings out to past the ragged shore */
  for (const P of PONDS) {
    const b = v.length / 9, i0 = ix.length, S = 48, RN = 7, Rm = P.R * 1.15 + 1.6, xs = [], zs = [], ys = [];
    vert(P.x, P.z, P.L);
    for (let r = 1; r <= RN; r++) for (let s = 0; s < S; s++) { const a = s / S * TAU, rr = Rm * sqrt(r / RN), x = P.x + cos(a) * rr, z = P.z + sin(a) * rr; vert(x, z, P.L); xs.push(x); zs.push(z); ys.push(P.L) }
    for (let s = 0; s < S; s++) ix.push(b, b + 1 + (s + 1) % S, b + 1 + s);
    for (let r = 1; r < RN; r++) for (let s = 0; s < S; s++) { const a = b + 1 + (r - 1) * S, c = a + S; ix.push(a + s, a + (s + 1) % S, c + s, a + (s + 1) % S, c + (s + 1) % S, c + s) }
    part(i0, xs, zs, ys);
  }
  /* creeks */
  for (const C of CREEKS) {
    const P = C.pts, n = C.end == 'rim' ? P.length : P.length - 1, b = v.length / 9, i0 = ix.length, xs = [], zs = [], ys = [];
    for (let i = 0; i < n; i++) {
      const a = P[max(0, i - 1)], c = P[min(P.length - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = hypot(dx, dz) || 1;
      const s = C.segs[min(i, C.segs.length - 1)], w = (i < C.segs.length ? s.wa : s.wb) + 1.3;
      for (let k = 0; k <= 4; k++) { const u = (k / 2 - 1) * w, x = P[i][0] - dz / l * u, z = P[i][1] + dx / l * u; vert(x, z, C.lvs[i]); xs.push(x); zs.push(z); ys.push(C.lvs[i]) }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const q = b + i * 5 + k; ix.push(q, q + 5, q + 1, q + 1, q + 5, q + 6) }
    if (n > 1) part(i0, xs, zs, ys);
  }
  if (!ix.length) return;
  const va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 28);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  WATER = { va, vb, ib, parts };
  /* the near grid: one 16x16 patch, instanced */
  if (!WW.pva) {
    const pv = [], pi = [];
    for (let j = 0; j <= 16; j++) for (let i = 0; i <= 16; i++) pv.push(i, j);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const q = j * 17 + i; pi.push(q, q + 17, q + 1, q + 1, q + 17, q + 18) }
    WW.pva = gl.createVertexArray(); gl.bindVertexArray(WW.pva);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pv), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    WW.pib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, WW.pib); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(4, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(pi), gl.STATIC_DRAW);
    WW.pn = pi.length; gl.bindVertexArray(null);
  }
  /* rock data for the shader: centre, radius, top relative to the water */
  WW.rocks = RROCKS.map(q => [q.x, q.z, (q.k[0] + q.k[2]) * .5 * .95, q.y + q.k[1] * .93 - (q.wl ?? q.y)]);
  SPRAY.length = 0; WDQ.length = 0; WW.last = -1;
}

/* ---- spray ---- */
const SPRAY = [];
/* water thrown up: a ring of fine drops, most of them small and slow, a few that go high, in clumps the way a crown breaks
   up; and a breath of mist over it that is gone in half a second */
function sprayBurst(x, y, z, s, vx = 0, vz = 0) {
  const lo = Q === QUAL.low, cap = lo ? 140 : 460, n = min(cap - SPRAY.length, round((lo ? .4 : 1) * (12 + 120 * s))), L = y, r = .05 + .12 * sqrt(s), k = 5 + floor(random() * 4), a0 = random() * TAU;
  for (let i = 0; i < n; i++) {
    const a = a0 + (floor(random() * k) + (random() - .5) * random() * 1.4) / k * TAU, q = random() ** 2, up = (.7 + q * 3.4) * sqrt(s) + .25, out = (.25 + random() * 1.5) * sqrt(s) * (1.1 - .5 * q);
    SPRAY.push({ p: [x + cos(a) * r, y + .01, z + sin(a) * r], v: [cos(a) * out + vx * .4, up, sin(a) * out + vz * .4], s: .0022 + .0065 * random() ** 3 * (.6 + .5 * s), age: 0, life: 1.6, L });
  }
  if (!lo && s > .12 && typeof part == 'function') for (let i = 0; i < 1 + 3 * s; i++) { const a = random() * TAU, c = [0, 1, 2].map(j => (env.amU || [.02, .03, .04])[j] * .5 + .004); part({ p: [x + cos(a) * r, y + .05, z + sin(a) * r], v: [cos(a) * .5 * sqrt(s) + vx * .3, .5 + .9 * random() * sqrt(s), sin(a) * .5 * sqrt(s) + vz * .3], g: 1.8, life: .45 + .3 * random(), s: .07 + .13 * s, gr: .7, t: 3, c: [...c, .3] }) }
}
function sprayStep(dt) {
  for (let i = SPRAY.length - 1; i >= 0; i--) {
    const d = SPRAY[i];
    d.age += dt; d.v[1] -= 9.81 * dt; const k = 1 - .25 * dt; d.v[0] *= k; d.v[2] *= k;
    d.p[0] += d.v[0] * dt; d.p[1] += d.v[1] * dt; d.p[2] += d.v[2] * dt;
    if (d.p[1] < d.L && d.v[1] < 0) { if (d.s > .006 && random() < .5 || random() < .08) waterDisturb(d.p[0], d.p[2], .05 + d.s * 8, .1); SPRAY.splice(i, 1); continue }
    if (d.age > d.life) SPRAY.splice(i, 1);
  }
}
const WSPV = `layout(location=0)in vec2 aP;layout(location=4)in vec4 iP;layout(location=5)in vec4 iV;uniform mat4 uVP;uniform vec3 uCam;out vec2 vU;out vec3 vW;
void main(){vec3 vel=iV.xyz;vec3 f=normalize(uCam-iP.xyz);vec3 ax=vel-f*dot(vel,f);float l=length(ax);ax=l>1e-4?ax/l:vec3(0,1,0);vec3 sd=normalize(cross(ax,f));
 float len=iP.w*1.3+l*.0065;vec3 P=iP.xyz+ax*aP.y*len+sd*aP.x*iP.w;vU=aP;vW=iP.xyz;gl_Position=uVP*vec4(P,1.);}`;
const WSPF = `in vec2 vU;in vec3 vW;out vec4 o;uniform vec3 uCam,uAmU,uSunC,uSunD;uniform int uNL;uniform vec4 uLP[8];uniform vec3 uLC[8];
void main(){float r=length(vU);if(r>1.)discard;vec3 L=uAmU*.9+uSunC*.4;for(int i=0;i<uNL;i++){vec3 d=uLP[i].xyz-vW;float d2=dot(d,d);L+=uLC[i]/(d2+1.5)*.3;}
 float a=smoothstep(1.,.2,r)*.6;o=vec4(L*a*vec3(.85,.9,.95),a*.4);}`;

/* ---- the underwater view ---- */
const WUND = `in vec2 v;out vec4 o;uniform sampler2D uSC,uSD,uSky,uSim;uniform mat4 uIVP;uniform vec3 uCam,uAmU,uSunC,uSunD;uniform float uL,uTime,uSkM;uniform vec4 uSP;uniform int uNL;uniform vec4 uLP[8];uniform vec3 uLC[8];
vec3 skyR(vec3 r){r.y=max(r.y,0.);return textureLod(uSky,r.xz/(1.+r.y)*.5+.5,1.).rgb;}
void main(){vec2 wob=vec2(sin(v.y*31.+uTime*1.9)+sin(v.y*13.-uTime*1.3),cos(v.x*27.+uTime*1.6))*.0025;vec2 uv=v+wob;float d=texture(uSD,uv).r;
 vec4 a=uIVP*vec4(uv*2.-1.,d*2.-1.,1.);vec3 P=a.xyz/a.w,r=P-uCam;float ts=d>=1.?1e4:length(r);r=normalize(r);
 vec3 Li=uAmU*1.4+uSunC*max(uSunD.y,0.)*.5;for(int i=0;i<uNL;i++){vec3 q=uLP[i].xyz-uCam;Li+=uLC[i]/(dot(q,q)+2.)*.3;}
 vec3 murk=vec3(.07,.13,.11)*Li*(.55+.45*smoothstep(-3.,0.,uCam.y-uL))*uSkM*uSkM;/* black water stays black however far the eyes have opened for the clouded night (31-weather WX.sk) */
 float tw=r.y>1e-4?(uL-uCam.y)/r.y:1e9;vec3 col;float path;
 if(tw<ts){vec3 H=uCam+r*tw;vec2 u=(H.xz-uSP.xy)/uSP.z;vec2 g=vec2(0);if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){float e=uSP.w/uSP.z;g=vec2(texture(uSim,u+vec2(e,0)).r-texture(uSim,u-vec2(e,0)).r,texture(uSim,u+vec2(0,e)).r-texture(uSim,u-vec2(0,e)).r)/(2.*uSP.w);}
  g+=vec2(sin(H.x*3.1+uTime*1.7),cos(H.z*2.7-uTime*1.4))*.03;vec3 N=normalize(vec3(-g.x,1.,-g.y));vec3 t=refract(r,-N,1.333);
  col=dot(t,t)>.01?skyR(t)*.75+murk*.3:murk*.6;path=tw;}
 else{col=texture(uSC,uv).rgb;path=ts;}
 vec3 T=exp(-vec3(.5,.24,.19)*path*1.15);col=col*T+murk*(1.-T);o=vec4(col,1.);}`;

/* ---- the pass ---- */
function waterPass(S, R, LU, VP, cam, fr) {
  /* the water's sound (38c-water-audio), heard from the listener (60-audio) or the camera */
  if (typeof waterAudioTick == 'function') waterAudioTick(typeof AU != 'undefined' && AU.ear || cam);
  if (!WW.on || !WATER) return;
  const t = S.time, dt = WW.lt == null ? 0 : clamp(t - WW.lt, 0, .1); WW.lt = t;
  const wc = waterInfo(cam[0], cam[2]);
  WCAM.under = wc && cam[1] < wc.L - .03 ? wc.L - cam[1] : 0; WCAM.L = wc ? wc.L : 0;
  const vis = WATER.parts.filter(p => hypot(p.x - cam[0], p.z - cam[2]) < Q.R + 300 + p.r && inFr(fr, p.x, p.y, p.z, p.r));
  const envOn = wenvUpdate(cam);
  if (envOn) wsimStep(cam, t); else WDQ.length = 0;
  sprayStep(dt);
  if (!vis.length && !envOn && !SPRAY.length && !FALLS) return;
  wskyUpdate(t);
  const q = WW.q, under = WCAM.under > 0 && envOn, copy = q.copy || under;
  if (copy) {
    if (!WW.cf || WW.cw != R.w || WW.ch != R.h) {
      if (WW.cf) { gl.deleteTexture(WW.cc); gl.deleteTexture(WW.cd); gl.deleteFramebuffer(WW.cf) }
      WW.cc = tex2(R.w, R.h, gl.RGBA16F); WW.cd = tex2(R.w, R.h, gl.DEPTH_COMPONENT24, { near: 1 }); WW.cf = fbo([WW.cc], WW.cd); WW.cw = R.w; WW.ch = R.h;
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, WW.cf);
    gl.blitFramebuffer(0, 0, R.w, R.h, 0, 0, R.w, R.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); gl.viewport(0, 0, R.w, R.h);
  const IVP = M4.inv(VP), M = WW.M, ds = WW.ds;
  const U = { uSky: T(WW.sky, 9), uRimL: T(rimLineTex(), 15), uSC: T(copy ? WW.cc : WW.sky, 10), uSD: T(copy ? WW.cd : WW.sky, 11), uSim: T(WW.sA, 12), uWN: T(WW.wn, 13), uWF: T(WW.wfm, 14),
    uE1: T(WW.t1, 5), uE2: T(WW.t2, 6), uNo: T(TNoise, 2), uWFp: [WW.wfmW, 1 / WW.wfmW, 0, 0], uSP: [WW.K0 * ds, WW.L0 * ds, M * ds, ds], uWind: WX.wd, uWs: .1 + WXN.uW[2] * 2.2, uWQ: q.wq,
    uIVP: IVP, uRes: [R.w, R.h], uNF: [CAMN, CAMF], uHasC: copy ? 1 : 0, uSSR: q.ssr, uSSRn: q.ssr > .75 ? 32 : 24, uCau: q.cau, uEN: WW.N, uEdx: WW.dx,
    uWR: envOn && WW.near.length && WW.dbg != 1 ? WW.rect : [1e9, 1e9, -1e9, -1e9], uMD: env.moonD, uDk: env.dk, uDawn: env.morn || 0, uDbg: WW.dbg || 0 };
  if (under) {
    gl.disable(gl.DEPTH_TEST);
    fsq(WW.pu || (WW.pu = prog(FSV, WUND)), { ...U, uCam: cam, uAmU: env.amU, uSunC: LU.uMoC, uSunD: LU.uSunD, uL: WCAM.L, uTime: t, uSkM: WX.sk, uNL: LU.uNL, uLP: LU.uLP, uLC: LU.uLC });
  } else {
    /* the rocks nearest the camera shape the flow around them */
    /* (phones shade only the 8 nearest: the loop runs for every water pixel; arrays kept between frames) */
    const rk = WW.rocks || [], near = WW.rkn || (WW.rkn = []), RK = WW.rkb || (WW.rkb = new Float32Array(96)), nmax = Q === QUAL.low ? 8 : 24;
    near.length = 0;
    for (let i = 0; i < rk.length; i++) { const r = rk[i], d = hypot(r[0] - cam[0], r[1] - cam[2]); if (d < 70) near.push(floor(d * 16) * 65536 + i) }
    near.sort((a, b) => a - b);
    const nk = min(nmax, near.length);
    for (let i = 0; i < nk; i++) RK.set(rk[near[i] % 65536], i * 4);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    if (!copy) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false) }
    const icU = SEA.n ? iceU(cam) : null;
    const draw = (P, near_) => { gl.useProgram(P.p); setU(P, LU); setU(P, U); if (SEA.n) setU(P, icU); setU(P, { uRk: RK, uWRk: nk, uNear: near_, uSD: T(copy ? WW.cd : WW.sky, 11), uSunD: LU.uSunD, uVP: VP, uClr: env.amW ? .82 : 0, uAmU: env.amW || env.amU/* clearer water: the morning after (92e) */ }) };
    /* (WW.dbg, for test scripts: 1 = far mesh only, 2 = near grid only) */
    if (vis.length && WW.dbg != 2) {
      draw(PR.wf, 0); gl.bindVertexArray(WATER.va);
      for (const p of vis) { gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_INT, p.o * 4); ST.dc++ }
    }
    if (envOn && WW.near.length && WW.dbg != 1) {
      draw(PR.wn, 1); gl.bindVertexArray(WW.pva);
      gl.bindBuffer(gl.ARRAY_BUFFER, WW.pib); if (!WW.nea || WW.nea.length < WW.near.length) WW.nea = new Float32Array(max(256, WW.near.length * 2)); WW.nea.set(WW.near); gl.bufferData(gl.ARRAY_BUFFER, WW.nea.subarray(0, WW.near.length), gl.DYNAMIC_DRAW);
      gl.drawElementsInstanced(gl.TRIANGLES, WW.pn, gl.UNSIGNED_SHORT, 0, WW.near.length / 2); ST.dc++; ST.tri += WW.pn / 3 * WW.near.length / 2;
    }
    /* waterfalls over the rim (38b-falls) */
    fallsPass(VP, LU, cam, fr);
  }
  /* spray */
  if (SPRAY.length) {
    if (!WW.spva) {
      WW.spva = gl.createVertexArray(); gl.bindVertexArray(WW.spva);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      WW.spb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, WW.spb);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(4, 1);
      gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(5, 1);
      WW.psp = WW.psp || prog(WSPV, WSPF);
    }
    /* one buffer kept between frames (a new one each frame left the collector behind on slow machines) */
    if (!WW.spa || WW.spa.length < SPRAY.length * 8) WW.spa = new Float32Array(max(512, SPRAY.length * 8 * 2));
    const a = WW.spa.subarray(0, SPRAY.length * 8);
    SPRAY.forEach((d, i) => { const o = i * 8; a[o] = d.p[0]; a[o + 1] = d.p[1]; a[o + 2] = d.p[2]; a[o + 3] = d.s * smooth(d.life, d.life * .6, d.age); a[o + 4] = d.v[0]; a[o + 5] = d.v[1]; a[o + 6] = d.v[2]; a[o + 7] = 0 });
    gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(WW.psp.p); setU(WW.psp, { uVP: VP, uCam: cam, uAmU: env.amU, uSunC: LU.uMoC, uSunD: LU.uSunD, uNL: LU.uNL, uLP: LU.uLP, uLC: LU.uLC });
    gl.bindVertexArray(WW.spva); gl.bindBuffer(gl.ARRAY_BUFFER, WW.spb); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, SPRAY.length); ST.dc++;
  }
  gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
}
