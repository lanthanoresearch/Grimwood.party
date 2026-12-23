/* ===== Weather: clouds over the moon =====
   A night is mostly overcast and dark. Now and then the cloud breaks and the moon comes out for a while
   (about 30-120 s), then a cloud bank slides back over it. Everything comes from the match seed and the
   match time (G.t, which every player shares), so every player sees the same sky with no network traffic.

   The cloud layer is one field over the world, drifting with the wind:
   - coverage at a point X of the cloud layer at time t = the night's schedule at time t - dot(X, wind)/speed,
     with a little noise on that time so cloud edges are ragged. A break in the schedule is a hole in the
     clouds that drifts over the land.
   - the moon's light on the ground at P comes through the layer where the ray toward the moon crosses it, so
     cloud shadows sweep across the land at the edges of a break, and the sky shows the same holes and banks.
   The schedule is sampled every 4 s around the current time into a small uniform array (uWx) that the
   lighting (30-render LIT), the sky (31-sky) and the composite read. The same maths runs here on the CPU
   (wxMoonAt) for the global light levels and for tests. */
const WX = {
  force: null,          // tests: 1 clear, 0 overcast, 0..1 in between, 'mid' a cloud edge on the moon, null the schedule
  seed: null, ev: [], thick: .94, kind: 'normal', wd: [1, 0], v: 5.5,
  mv: 1, mvA: 1, vis: 0, on: 0, adapt: 1,
  U: new Float32Array(64), C: [1, 0, 0, 0], M: [0, 0, 700, .94], O: [0, 0, 0, 0],
  near: 0, nearB: 0, nb: 0, nf: 0, lt: [.04, .6], pit: [0, 0, 1, 0], sk: 1,   // light by the camera, and what the eyes make of it (wxApply)
};
const WX_H = 700, WX_STEP = 4, WX_J = 22;   // cloud layer height (m), schedule sample step (s), edge raggedness (s)

/* ---- how dark the night is: the one knob the game setup drives ----
   darkLevel() is 0 Moonlit, 1 Dark (the default), 2 Very dark, 3 Pitch black. It reads the night's own setup option
   G.setup.opt.dark (the setup screen's "How dark the night is" sets it, so every player in a match has the same
   night), or DARK.force for tests. A player's Brightness setting shows nothing more of it (30-render liftOf).
   Per level: cl, how much the cloud deck holds back the moon (times the night's own thickness); op, how far the breaks
   in the cloud open; amb, the sky's glow (what you see by without a light); R, how far an unlit shape still shows,
   overcast and under a clear moon (metres); ad, how far the eyes adjust to the dark; nb, how
   much better things within a few steps of you show (the ground under your feet can always be made out).
   Pitch black (pit) is another thing altogether (owner, message 133: "you can't hardly see 5 feet in front of your guy"):
   without a light the ground at your feet and what you could touch is a shade less black, and beyond that there is
   nothing. The dark is measured from the person there, not from the camera behind them (30-render darkEye), and
   eyes made for the dark (goggles, the creature's sight) reach Rn instead. Every light, and lightning, shows as much as on any other night. The dusk and the dawn are the
   same at every level; only the night changes. The AI's senses read the same light (wxMoonAt, nightLight). */
const DARK = {force: null, names: ['Moonlit', 'Dark', 'Very dark', 'Pitch black']};
const DARK_LV = [
  {cl: .5, op: 1, amb: 1.3, R: [24, 78], ad: 1, nb: .6},
  {cl: 1, op: 1, amb: 1, R: [12, 62], ad: 1, nb: 1.3},
  {cl: 1.03, op: .55, amb: .7, R: [8, 42], ad: 1.08, nb: 1.1},
  {cl: 1.2, op: 0, amb: .42, R: [1.6, 1.6], ad: 1.15, nb: .8, pit: 1, Rn: 13},
];
function darkLevel() {
  if (DARK.force != null) return clamp(DARK.force | 0, 0, 3);
  const o = G.setup && G.setup.opt, v = o && o.dark;
  return v == null || isNaN(+v) ? 1 : clamp(+v | 0, 0, 3);
}
const darkLv = () => DARK_LV[darkLevel()];

/* the night's schedule from its seed: when the moon breaks through and for how long */
function wxInit(seed, len) {
  len = min(len || 900, WX_MAX);/* endless modes go round the same two hours */
  const r = rng(codeSeed(String(seed) + 'clouds'));
  const R = (a, b) => a + (b - a) * r();
  const k = r();
  /* some nights are darker, a rare one mostly clear; most are mostly overcast with a few breaks */
  WX.kind = wxChoice() == 1 || k < .12 ? 'clear' : k < .4 ? 'dark' : 'normal';
  const P = {clear: [70, 160, 40, 100, .9], dark: [25, 60, 170, 320, .965], normal: [30, 110, 95, 230, .94]}[WX.kind];
  WX.thick = P[4] + R(-.015, .015);
  const a = R(0, TAU); WX.wd = [cos(a), sin(a)]; WX.v = R(4.5, 7.5);
  const ev = []; let t = R(25, WX.kind == 'clear' ? 50 : 110);
  while (t < (len || 900) + 300) {
    const d = R(P[0], P[1]), ramp = R(7, 15);
    ev.push({a: t, b: t + d, r: ramp, k: R(.8, 1)});
    /* a long spell sometimes has a small cloud drifting across the moon in the middle of it */
    if (d > 70 && r() < .55) ev.push({a: t + d * R(.35, .55), b: 0, r: R(6, 10), k: R(.4, .75), dip: R(8, 18)});
    t += d + R(P[2], P[3]);
  }
  WX.ev = ev; WX.seed = seed;
}
/* how much of the moon's light a full cloud deck holds back tonight, at this darkness level */
const wxThick = () => min(1, WX.thick * darkLv().cl);
/* cloud cover over the moon at schedule time tau: 1 = overcast, 0 = clear */
function wxCov(tau) {
  const f = WX.force;
  if (f === 1) return .02; if (f === 0) return 1;
  if (typeof f == 'number') return clamp(1 - f);       /* tests: any amount of clear sky in between */
  if (f === 'mid') return smooth(-10, 10, tau - (G.t || 0) - (WX.mid || 0));  /* a cloud edge right on the moon where you are */
  if (tau < 0) return 1;
  if (WXN.per && tau > WXN.per) tau %= WXN.per;
  const op = darkLv().op; if (!op) return 1;/* pitch black: the moon never comes out */
  let open = 0, dip = 0;
  for (const e of WX.ev) {
    if (e.dip) { dip = max(dip, e.k * smooth(e.a - e.dip * .5 - e.r, e.a - e.dip * .5, tau) * (1 - smooth(e.a + e.dip * .5, e.a + e.dip * .5 + e.r, tau))); continue }
    if (tau < e.a - e.r || tau > e.b + e.r) continue;
    open = max(open, e.k * smooth(e.a - e.r * .5, e.a + e.r * .5, tau) * (1 - smooth(e.b - e.r * .5, e.b + e.r * .5, tau)));
  }
  open *= 1 - wxCh(5, tau);/* rain and fog come out of a closed sky (31b) */
  return clamp(1 - open * op + dip * open * op);
}
/* integer-hashed value noise: the same bits here and in the shaders */
function wxHash(x, z) {
  let h = (Math.imul(x | 0, 1597334677) ^ Math.imul(z | 0, 3812015801)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822519) >>> 0; h ^= h >>> 13;
  return (h & 0xffff) / 65535;
}
function wxNoise(x, z) {
  const ix = floor(x), iz = floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), w = fz * fz * (3 - 2 * fz);
  return lerp(lerp(wxHash(ix, iz), wxHash(ix + 1, iz), u), lerp(wxHash(ix, iz + 1), wxHash(ix + 1, iz + 1), u), w);
}
/* schedule time offset at a point of the cloud layer (relative to now), with ragged edges */
function wxOff(X, Z, t) {
  const ox = X - WX.wd[0] * WX.v * t, oz = Z - WX.wd[1] * WX.v * t;   /* the pattern drifts with the wind */
  const j = wxNoise(ox / 170, oz / 170) * .65 + wxNoise(ox / 74 + 7.1, oz / 74 + 3.7) * .35;
  return -(X * WX.wd[0] + Z * WX.wd[1]) / WX.v + (j - .5) * WX_J;
}
/* how much of the moon's light reaches ground point p at match time t (0..1) */
function wxMoonAt(p, t = G.t) {
  if (WX.seed == null && WX.force == null) return 1;
  const m = env.moonD, s = (WX_H - p[1]) / max(.2, m[1]), X = p[0] + m[0] * s, Z = p[2] + m[2] * s;
  return 1 - wxCov(t + wxOff(X, Z, t)) * wxThick();
}
/* tonight's schedule, worked out when a night begins (or its settings change). wxAt asks too, so a host that draws
   nothing (its window is hidden) still plays the same weather as everyone else */
function wxKeep() {
  const s = G.setup, sd = s && (s.seed ?? s.mid);
  if (!s) return; const c = wxChoice();
  if (WX.seed === sd && WXN.T && WXN.kS === sd && WXN.kC === c && WXN.kL === G.len) return;
  WXN.kS = sd; WXN.kC = c; WXN.kL = G.len; wxInit(sd, G.len); wxNight(sd, G.len, c);
}
/* once a frame: the schedule window for the shaders, and the light levels where the camera is */
function wxTick(cam, on, dt = 0) {
  wxKeep();
  const t = G.t || 0, m = env.moonD;
  WX.on = on ? 1 : 0; wxDrawTick(cam, dt, on);
  /* the schedule window is centred on where the camera's moonlight crosses the cloud layer */
  { const h = (WX_H - cam[1]) / m[1]; WX.mid = -((cam[0] + m[0] * h) * WX.wd[0] + (cam[2] + m[2] * h) * WX.wd[1]) / WX.v }
  for (let i = 0; i < 64; i++) WX.U[i] = wxCov(t + WX.mid + (i - 32) * WX_STEP);
  /* uniforms: wind direction, samples per metre of drift, on; moon offset per metre of height, layer height,
     thickness; the drift of the pattern so far (it only feeds the noise) and the window's centre in samples */
  WX.C = [WX.wd[0], WX.wd[1], 1 / (WX.v * WX_STEP), WX.on && (Q.ms ? 1 : 2)];/* 2: low quality, plain cloud edges (no noise per pixel) */
  WX.M = [m[0] / m[1], m[2] / m[1], WX_H, wxThick()];
  const dr = WX.v * t;
  WX.O = [WX.wd[0] * dr, WX.wd[1] * dr, WX.mid / WX_STEP, 0];
  WX.mv = on ? wxMoonAt(cam, t) : 1;
  /* the broad light of the sky follows the cloud over a wider patch than the moon's disc */
  let a = 0; for (let k = 0; k < 6; k++) { const q = k / 6 * TAU; a += wxMoonAt([cam[0] + cos(q) * 90, cam[1], cam[2] + sin(q) * 90], t) }
  WX.mvA = on ? (a / 6 + WX.mv) / 2 : 1;
  return WX;
}
/* uniforms for programs that use wxGLSL() */
const wxU = () => ({uWx: WX.U, uWc: WX.C, uWm: WX.M, uWo: WX.O, uSkM: WX.sk, ...wxWetU()});

/* GLSL: the cloud field (a function so it can be read before this file has run) */
function wxGLSL() {
  return `
uniform vec4 uWx[16],uWc,uWm,uWo;
float wxHs(int x,int z){uint h=(uint(x)*1597334677u)^(uint(z)*3812015801u);h=(h^(h>>16u))*2246822519u;h^=h>>13u;return float(h&65535u)/65535.;}
float wxN(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*(3.-2.*f);int x=int(i.x),z=int(i.y);return mix(mix(wxHs(x,z),wxHs(x+1,z),u.x),mix(wxHs(x,z+1),wxHs(x+1,z+1),u.x),u.y);}
float wxS(float f){f=clamp(f,0.,62.999);int i=int(f);int j=i+1;return mix(uWx[i>>2][i&3],uWx[j>>2][j&3],f-float(i));}
/* cloud cover at a point of the cloud layer (world xz): 0 clear .. 1 overcast */
float wxCovAt(vec2 X){vec2 o=X-uWo.xy;float j=uWc.w>1.5?.5:wxN(o/170.)*.65+wxN(o/74.+vec2(7.1,3.7))*.35;return wxS(32.-dot(X,uWc.xy)*uWc.z+(j-.5)*5.5/* WX_J/WX_STEP: read before the constants exist */-uWo.z);}
/* the moon's light reaching P through the clouds: 1 = all of it */
float wxMoon(vec3 P){if(uWc.w<.5)return 1.;vec2 X=P.xz+uWm.xy*(uWm.z-P.y);return 1.-wxCovAt(X)*uWm.w;}
${wxWetGLSL()}`;
}

/* how bright the lights right around the camera are (last frame's): bright light near you stops your eyes adjusting */
function wxLightNear(LC, cam) {
  let s = 0, b = 0; const in_ = wxUnder(cam) ? 4 : 1;/* in a room the lit walls fill the view: the eyes close much further */
  for (const l of LC) { if (l.f) continue; const own = l.tor && G.me && G.me.lp && dist(l.p, G.me.lp) < .3, d = max(dist(l.p, cam), own ? 3.5 : 0)/* you hold your own torch out of your eyes */, q = (l.c[0] + l.c[1] + l.c[2]) / (1 + d * d); if (l.d) b += q; else s += q }
  WX.nearB = b;/* flashlights: a beam lights what it points at, it does not shine into the eyes of who holds it */
  WX.near = s * in_;
}
/* how much eyes used to the dark brighten the picture, overcast and under a clear moon: enough that the ground, trunks
   and bushes round your feet can always be made out, whatever the weather (scripts/shots-weather.mjs walk) */
let WX_AD = [6, 2.5];
/* once a frame after setEnv: the night's light levels follow the clouds where you are */
function wxApply(cam, dt, post) {
  const eyes = post ? max(clamp(post.sense || 0), post.nv || 0) : 0;/* eyes made for the dark: goggles, the creature's sight */
  const ph = G.phase, night = (ph == 'play' || ph == 'over' || ph == 'cut') && env.lightD === env.moonD && !window.DAY;
  wxTick(cam, night, dt);
  const W = wxAt();
  const k = night ? smooth(.6, 1, env.dk) : 0;
  WX.k = k;
  /* the view went somewhere else at once (watching another one, coming back): the eyes are set for the new place right
     away. For the first frame, before its lights are known, as if by a light */
  const cut = WX.cam && dist(cam, WX.cam) > 8 ? 2 : max(0, (WX.cut || 0) - 1); WX.cut = cut; WX.cam = [...cam];
  if (post && post.dead) env.ex *= 1 + 1.1 * post.dead * (cut == 2 ? 0 : 1 - smooth(.3, 3, WX.near || 0));
  if (!k) { WX.pR = 0; WX.pit = [0, 0, 1, 0]; WX.dim = WX.fd2 = WX.fd2n = WX.fk = WX.gf = WX.gc = WX.nb = WX.nf = 0; WX.adapt = WX.sk = 1; WX.vis = 0; return }
  const a = WX.mvA, m = lerp(1, a, k), lv = darkLv(), ak = lerp(1, lv.amb, k);
  /* sky light and the haze fall with the cloud; the moon's own light is shaded per pixel (LIT: wxMoon) */
  /* overcast, the sky still glows a little: enough to make out the ground and someone a few metres off (owner,
     message 71: "your little bubble"), never pitch black */
  /* under thick trees the moonlight comes down softly, thrown about by the leaves: more of it than in the open's shade */
  const open = clamp(((WXD.oc ?? 1) - .22) / .78), amb = lerp(1.4, lerp(1.75, 1, open), m) * ak;
  env.amU = env.amU.map(v => v * amb); env.amD = env.amD.map(v => v * amb);
  env.fogC = env.fogC.map(v => v * lerp(.3, .8, m) * ak);
  WX.dim = 1 - (1 - (1 - m) * .62) * min(1, ak);/* the sky darkens with the cloud, and more on the darker settings */
  /* how far the dark lets things show without a light of their own: under a clear moon the forest dissolves past
     about 60 m; overcast, past about a dozen metres there is only black (measured: scripts/measure-dark.mjs) */
  let R = (lv.pit && post && post.cr ? 4.5/* the creature's own eyes, its night sight off (53-sense PIT_MON) */ : lerp(lv.R[0], lv.R[1], m)) * (1 - .4 * W.f);
  /* pitch black closes in when the sunset is over: the opening itself is lit as on a very dark night */
  if (lv.pit) R = WX.pR = ph == 'cut' ? 8 : window.__T && WX.settle ? R : damp(WX.pR || 8, R, .9, dt || 0);
  WX.vis = R;
  /* no glow in the air or the sky either, or the trees would stand out against it; but not for eyes made for the dark */
  const air = lv.pit ? lerp(1, lerp(.2, 1, eyes), clamp((8 - R) / 6)) : 1;
  env.fogC = env.fogC.map(v => v * air); WX.dim = 1 - (1 - WX.dim) * air;
  let skK = lerp(1, .05, clamp((1 - air) / .8));
  WX.fd2 = k / (R * R);
  { const n = max(R, (lv.Rn || 0) * (1 - .4 * W.f)); WX.fd2n = k / (n * n) }/* what eyes made for the dark make of it */
  WX.fk = k * lerp(.72, .5, m);
  env.fd *= lerp(1, lerp(1.35, .9, m), k);
  /* ground fog lies in the hollows and over water (a thin layer of its own, 30-render uGf) and thickens the air a
     little; rain hangs as a haze. Fog is paler than the dark: it holds what light there is */
  WX.gf = k * (.062 * smooth(0, .6, W.f) + .010 * W.r); WX.gc = smooth(.25, 1, W.f); env.fd *= 1 + k * (.55 * W.f + .45 * W.r);/* the banks: 31d */
  env.fogC = env.fogC.map(v => v * (1 + k * .9 * W.f));
  /* lightning, far off: the whole wood stands there for a blink (30-render lit() lights it from the moon's side, so the
     shadows are the moon's) */
  if (W.fl > .002) { const f = wxFl() * k, U = [.030, .038, .055]; env.amU = env.amU.map((v, i) => v + f * U[i]); env.amD = env.amD.map((v, i) => v + f * U[i] * .3); env.fogC = env.fogC.map((v, i) => v + f * U[i] * .45); WX.dim *= 1 - .7 * f; WX.fd2 *= 1 - (lv.pit ? .997 : .85) * f; WX.fd2n *= 1 - .85 * f; skK = lerp(skK, 1, f) }
  /* the eyes adjust: slowly brighter (about 20 s) away from bright light, quickly back near a fire or torch */
  /* (with a torch or a lamp right by you the eyes stay set for its light, whatever the clouds do: the bubble it lights
     is what you see, and the dark past it stays dark) */
  /* (it is the shade you stand in that counts: under thick trees the moon above the leaves does not close your eyes to it) */
  const fl = smooth(.3, 3, WX.near || 0), bm = smooth(.3, 3, WX.nearB || 0), dark = lerp(WX_AD[0], WX_AD[1], m * lerp(.3, 1, open)) * lv.ad;
  const tgt = lerp(1, lerp(lerp(dark, min(dark, 2.9), bm), lerp(1.9, 1.3, smooth(6, 20, WX.near || 0)), fl), k), T_ = window.__T && WX.settle;
  WX.adapt = T_ ? tgt : cut == 2 ? min(WX.adapt || 1, 1.9) : cut ? tgt : damp(WX.adapt || 1, tgt, tgt < WX.adapt ? 1.6 : .11, dt || 0);/* tests: settled eyes */
  /* the dark ground round you and the shapes past it, next to what the light in your hand falls on: the eye sees both, so
     they are lifted by what the eyes gave up for the light (30-render composite: dim things only). Without a light it
     is a little help for what is within a few steps */
  const lit = max(fl, bm), up = dark / max(1, WX.adapt);
  WX.nb = k * clamp((1 + lv.nb * .5) * up * lerp(lerp(1, 1.25, bm), .8, fl) - 1 + lv.nb * (.5 + W.wet/* soaked ground is darker ground: you still have to see where you walk */) * (1 - lit), 0, 9);
  WX.nf = k * clamp(up * .55 - 1, 0, 3) * lit;
  /* what counts as lit by a lamp or a beam, and so shows from far: less under clouds than under the moon */
  WX.lt[0] = lerp(.006, .04, m); WX.lt[1] = lerp(.09, .6, m);
  /* pitch black: with next to no sky, anything a shade brighter than the dark has a light on it (by a light your eyes are
     set for it: there even dark cloth is). That fades with distance as on a very dark night, a little sooner, never later:
     a light does not show more in a darker night (30-render uPit) */
  if (lv.pit) {
    const v = DARK_LV[2].R, r = lerp(v[0], v[1], m) * lerp(.9, 1.1, bm)/* a beam reaches as far as it does there */ * (1 - .4 * W.f);
    WX.pit = [WX.fd2 && k / (r * r) * (1 - .85 * min(1, W.fl > .002 ? wxFl() * k : 0)), lerp(.003, .00008, lit), lerp(.016, .001, lit), 2000 * smooth(8, 3, R)];
  } else WX.pit = [0, 0, 1, 0];
  /* the sky keeps to itself: when clouds shut the moon off it goes darker, however far the eyes open for the ground */
  WX.sk = lerp(1, WX_AD[1] * lerp(.9, 1, m) * lerp(1, .75, lit) / WX.adapt, k) * skK;
  /* without contact shadows (a graphics option) nothing is shaded where things meet: the picture goes down by as much, or
     switching them off would be a way to see more at night */
  env.ex *= WX.adapt * (Q.ao ? 1 : lerp(1, .87, k));
}

/* ---- the same light on the CPU, for the AI's senses (docs/work/ai.md, owner message 71) ----
   nightLight(p): how lit the world point p is, in "moons": 1 is a clear moon on open ground, an overcast night about
   .1 (less under trees), a step from a torch 3-4, a lit clearing round a campfire 1-3. It is the moon through this
   night's clouds (wxMoonAt), the trees overhead, the sky's own glow, and every torch, flashlight, lamp and fire near
   p that has a clear line to it (the same colours and fall-off as the renderer's lights).
   seeDist(L): how far off a person standing in light L can be made out by someone with no light of their own, in
   metres (from scripts/measure-dark.mjs; a person's own light is visible much farther, that is the AI's to add). */
const NL = {t: -1, L: []};
/* every light in the world, rebuilt at most four times a second */
function nightLights() {
  if (abs(T0 - NL.t) < .25 && NL.L.length) return NL.L;
  NL.t = T0; const L = NL.L = [];
  const held = e => e.lp && dist(e.lp, e.pos) < 2.5 ? e.lp : add(e.pos, [0, 1.3, 0]);
  for (const e of G.ents) {
    if (e.state == 'dead') continue;
    const t = e.mon ? e.tool : e.lt;
    if (!t || !t.lit) continue;
    if (t.k == 'torch') L.push({p: held(e), I: 26, r: 29});
    else if (t.k == 'flash') L.push({p: held(e), I: 60, r: 62, d: e.ld || dirOf(e.look ?? e.yaw ?? 0)});
  }
  for (const it of G.items) if (it.k == 'torch' && it.lit) L.push({p: add(it.p, [0, .3, 0]), I: 22, r: 29});
  for (const r of REGL) {
    if (r.t == 'lamp') L.push({p: fireP(r), I: 55, r: 42});
    else if (r.t == 'camp' && campLit(r)) L.push({p: add(fireP(r), [0, .5, 0]), I: 33, r: 32});
  }
  for (const p of PLIGHTS) {
    if (p.fire) { L.push({p: [p.x, p.y + .62, p.z], I: 26, r: 28}); continue }
    const T = PT[p.k]; if (!T || !T.light) continue;
    const [x, z] = pW(p, T.light[0], T.light[2]); L.push({p: [x, p.y + T.light[1], z], I: 49, r: 34});
  }
  return L;
}
/* how much of the open sky a point under the trees still gets (1 in the open, about .25 in a thick wood) */
function canopyAt(x, z) {
  let c = 0; const cx = floor(x / CH), cz = floor(z / CH);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const k = chunk(cx + i, cz + j); if (!k) continue;
    for (const t of k.trees) { const d = hypot(t.x - x, t.z - z); if (d < 6) c += (TREES[t.sp] && TREES[t.sp].dead ? .12 : .5) * (1 - d / 6) }
  }
  return clamp(1 - c, .22, 1);
}
/* the renderer's fall-off (30-render LFALL) */
const lightFall = (d2, r, beam) => (1 - d2 / (r * r)) ** 2 / (beam ? 6 + .22 * d2 : 3.2 + .38 * d2);
function nightLight(p, skipOwn) {
  const night = G.phase == 'play' || G.phase == 'over';
  if (!night) return 4;
  const q = clamp(G.t / G.len), dawn = smooth(.955, 1, q);
  const open = canopyAt(p[0], p[2]), sky = WX.seed == null && WX.force == null ? 1 : wxMoonAt(p);
  /* the moon through the clouds and the leaves, plus the sky's glow (which falls with the cloud too) */
  let L = (sky * open + (.07 + .05 * sky) * (darkLv().pit ? .04 : 1) + wxAt().fl * (.5 + .5 * open) * darkLv().amb) * (1 + 6 * dawn);
  for (const l of nightLights()) {
    if (skipOwn && dist(l.p, skipOwn) < 1.5) continue;
    const v = sub(p, l.p), d2 = dot(v, v); if (d2 > l.r * l.r) continue;
    let a = l.I * lightFall(d2, l.r, l.d) / .25;
    if (l.d) a *= dot(norm(v), l.d) > .83 ? 1 : .03;
    if (a > .03 && rayTree(l.p, add(p, [0, .5, 0]))) a *= .08;
    L += a;
  }
  return L;
}
/* calibrated against scripts/measure-dark.mjs: the distance a standing person lit by L can be made out */
function seeDist(L) { return clamp(SEE_K * sqrt(max(0, L)), 2, 120) }
let SEE_K = 44;
