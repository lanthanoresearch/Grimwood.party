/* ===== The Pale One's own sight: sound made visible (39b-monsters, docs/work/monsters.md; owner messages 113, 168, 342, 345) =====
   With it off the Pale One sees the night as the Beast does without its heat. With it on there is no light and no dark, only
   white: soft, like fog or blank paper. Every noise sends a wave out into it, and what the wave washes over is drawn there
   as if in charcoal (ground, trunks, rocks, houses), the near darker than the far, and then sinks back into the white.
   Whoever moves or makes themselves heard stands in it as a dark ember-red figure, the only thing with a colour, as strong
   as they stir (stirOf, 53e-stir). Whoever keeps still and quiet is not there at all: no figure, no gap, no shadow. So are
   the dead, and things lying about. It clicks with its tongue every few seconds (53b paleClicks), and that shows it the wood
   for a moment; a click at will does so further and stronger, and with the sight off the white comes up for that one wave and goes again (ECHO.pk). A noise off to the side darkens that edge of the screen.

   How: while it is on, nobody and nothing loose is in the scene the picture is made from (echoHides, 85), so there is
   nothing to hide. The composite pass (30-render CMF asks for the two pieces of GLSL below) draws the paper and the
   waves from the depth buffer: each wave is a sphere in the world, and what it has passed is inked for as long as its
   wake lasts. The bodies are drawn into a picture of their own (echoBodies) and laid on top, fading as they come to rest.
   It is the same on every night and at every Brightness: the white is a fixed tone, well under the screen's own (ECHO_W),
   and comes up over most of a second; Less motion (S.calm) makes it dimmer still. */
const ECHO = {r: [], amb: 0, fire: 0, k: 0, pk: -1, U: new Float32Array(64), I: new Float32Array(64), W: new Float32Array(32), A: new Float32Array(24), wake: new Map(), wild: new WeakMap()};
const ECHO_MAX = 16, ECHO_EDGE = 6, ECHO_W = [.87, .70];   // the white, as the screen shows it (of 1): usual, with Less motion
/* what it looks like in the monster's settings and on the touch button: a mouth, and rings of sound going out */
IC.echo = '<circle cx="5.5" cy="12" r="2"/><path d="M10 8.600a4.800 4.800 0 0 1 0 6.800M13.400 5.600a9 9 0 0 1 0 12.800M16.800 2.800a13 13 0 0 1 0 18.400"/>';
/* and its click: the mouth, and short strokes out of it */
IC.click = '<path d="M3.500 13.500c2.200-3.800 7-3.800 9.200 0-2.200 3.400-7 3.400-9.200 0z"/><path d="M5.800 13.500h4.600M15.200 5.800l1.200-3M18 9.200l3-1.400M18.600 13.500h3"/>';
/* per sound: [how far its wave runs (m), how bright, whose: 0 people, 1 gunfire, 2 its own, 3 water, 4 a monster's] */
const ECHO_SND = {
  scream: [60, 1, 0], shout: [48, .9, 0], hurt: [32, .8, 0], gasp: [14, .55, 0], sob: [12, .5, 0], grunt: [12, .5, 0], pant: [8, .4, 0], shiv: [6, .4, 0],
  yes: [8, .45, 0], no: [8, .45, 0], talk: [12, .5, 0], land: [30, .9, 0], fall: [24, .8, 0], bump: [12, .6, 0], thud: [22, .7, 0], clang: [34, .8, 0], stab: [16, .7, 0],
  crunch: [26, .9, 0], knock: [30, .8, 0], snap: [22, .75, 0], twig: [16, .6, 0], crackb: [30, .8, 0], icec: [24, .8, 0], creak: [10, .45, 0], ignite: [10, .5, 0], snuff: [8, .45, 0], hiss: [10, .5, 0],
  pick: [6, .45, 0], cloth: [5, .35, 0], paper: [5, .35, 0], rustle: [11, .55, 0], jump: [8, .5, 0], whoosh: [10, .5, 0], click: [8, .5, 0], load: [10, .5, 0], rip: [24, .8, 0], tear: [24, .8, 0],
  roar: [60, .9, 4], growl: [16, .5, 4], pclick: [30, .8, 4], sense: [30, .8, 4], latch: [12, .5, 4], leap: [14, .55, 4], mswing: [10, .45, 4], mdown: [26, .7, 4], mimic: [30, .7, 4], skturn: [26, .7, 4], skpain: [14, .5, 0], skhum: [9, .4, 0]
};
/* footsteps: a crouched creep barely ripples, a walk a little, a run lights the woods round them */
const echoStep = v => v < .25 ? [3.2, .4, 0] : v < .7 ? [10, .8, 0] : [24, 1.25, 0];
/* a wave. id: whose foot it was (a step only); wait: it sets out in so many seconds. (Called for a sound of the wild too: 53d noiseMade) */
function echoAdd(p, R, I, k, id, wait = 0) {
  if (!p || !(R > 0) || !echoOn()) return;
  /* wk: how long what it washed over stays drawn, seconds; 0: only the ring. Steps come fast: every one has its ring, but one body
     inks the ground once in a while, not at every foot (it would flicker) */
  const r = ECHO.r, w = ECHO.wake; let wk = lerp(.75, 1.5, smooth(8, 34, R));
  if (id != null) { const l = w.get(id); if (l != null && T0 - l < .7 && T0 >= l) wk = 0; else { w.set(id, T0); wk = lerp(.7, 1, smooth(6, 24, R)) } }
  r.push({p: [p[0], p[1] + (k == 1 ? 0 : .3), p[2]], t0: T0 + wait, R, I, k, wk, sp: k == 1 ? 70 : k == 2 ? R > 14 ? 30 : 13 : 24 + R * .25});
  if (r.length > 40) r.shift();
}
/* whoever makes a noise stirs (53e): on every page, the host's too, whoever looks */
function stirEar(e) {
  const by = e.id != null && (e.type == 'shot' || e.type == 'snd' && !/step$/.test(e.n)) ? ent(e.id) : null;
  if (by) stirNoise(by, e.type == 'shot' ? 110 : (ECHO_SND[e.n] || [0])[0] * min(1, e.v ?? 1));
}
/* every sound there is, on every page alike (the fx hook sees them all) */
function echoEv(e) {
  const me = G.me, hard = e.type == 'snd' && clickHard(e); if (!e.p) return;
  if (hard) { const by = ent(e.id); if (by) { by.clkAt = T0; by.clkL = clickRest(by) } if (by && by === me && isPale(me)) { if (!(me.pow > 0)) ECHO.pk = T0 + CLICK.show; if (!(G.pwN > T0)) { G.pwN = T0 + 60; say('They can hear you click.', 3.2) } } }
  if (!echoOn()) return;
  if (e.type == 'shot') { echoAdd(e.p, 110, 1.3, 1); return }
  if (e.type == 'smash') { echoAdd(e.p, 30, .8, 4); return }
  if (e.type != 'snd') return;
  const by = e.id != null ? G.ents.find(x => x.id === e.id) : null, mine = by === me && !!me;
  let D = e.n == 'step' ? echoStep(e.v ?? 1) : e.n == 'mstep' ? [e.v > .5 ? 22 : 8, .7, 4] : ECHO_SND[e.n];
  if (!D) return;
  /* (from the dark it waits until the white is up, or it would be gone before it is seen) */
  if (hard) { echoAdd(e.p, mine ? 46 : 46 * wxEar(e.p), 1.25, mine ? 2 : 4, null, mine ? max(0, .45 - ECHO.k * .5) : 0); return }
  /* its own: the clicks and a roar show it the woods; steps only the ground under it, a little further at a run */
  if (mine) D = e.n == 'mstep' ? (e.v ?? 1) > .5 ? [12, .34, 2] : [4, .3, 2] : [D[0], D[1] * (e.n == 'pclick' || e.n == 'sense' || e.n == 'roar' ? 1 : .6), 2];
  echoAdd(e.p, D[0] * (e.n == 'step' ? wxEar(e.p) : min(1.4, .6 + .4 * (e.v ?? 1)) * (mine ? 1 : wxEar(e.p))), D[1], D[2], /step$/.test(e.n) ? e.id ?? 'x' : null);
}
/* now and then a trunk creaks or a branch ticks, and it hears that too: never quite nothing to see. A fire crackles all the time */
function echoAmbient(dt, me) {
  if ((ECHO.fire -= dt) <= 0) {
    ECHO.fire = .55 + random() * .5; const L = [], put = p => { const d = dist(p, me.pos); if (d < 48) L.push(p) };
    for (const r of REGL) if (r.t == 'camp' && campLit(r)) put(fireP(r));
    for (const p of PLIGHTS) if (p.fire) put([p.x, p.y + .5, p.z]);
    for (const f of mfAll()) if (mfState(f) == 2) put(add(f.p, [0, .4, 0]));
    if (L.length) echoAdd(L[random() * L.length | 0], 7 + random() * 3, .8, 2);
  }
  ECHO.amb -= dt; if (ECHO.amb > 0) return;
  ECHO.amb = 1.1 + random() * 1.6;
  const a = random() * TAU, d = 8 + random() * 26, x = me.pos[0] + sin(a) * d, z = me.pos[2] + cos(a) * d;
  let best = null, bd = 1e9; treesNear(x, z, t => { const q = hypot(t.x - x, t.z - z); if (q < bd) { bd = q; best = t } });
  if (best && bd < 10) echoAdd([best.x, terrainH(best.x, best.z) + 2 + random() * 5, best.z], 6 + random() * 6, .4, 2);
}
/* is this page looking through it? */
const echoOn = () => !!(G.me && isPale(G.me) && alive(G.me) && (G.me.pow > 0 || G.me.eye > .02 || ECHO.k > .02 || T0 < ECHO.pk) && G.phase != 'menu');
/* how far the white has come up, 0 to 1. Slower than its eyes light (m.eye), so that it never hits the player's own */
function echoEase(me, dt) {
  const pk = T0 < ECHO.pk && !(me && me.pow > 0); let w = me && isPale(me) && alive(me) ? me.pow > 0 || pk ? 1 : 0 : 0; const d = clamp(dt, 0, .1);
  /* (switched to and fro in a hurry it turns round at most every .4 s: it must never flicker) */
  if ((ECHO.wt = (ECHO.wt || 0) + d) < .4) w = ECHO.w1 || 0; else if (w != (ECHO.w1 || 0)) { ECHO.w1 = w; ECHO.wt = 0 }
  ECHO.k = w > ECHO.k ? min(w, ECHO.k + d / (pk ? .5 : .8)) : max(w, ECHO.k - d / .5); if (!me || !isPale(me)) ECHO.k = 0;
  /* nothing is inked before it is all white: until then bodies are still in the picture (echoHides), and a wave would draw who keeps still */
  ECHO.i = echoHides() ? min(1, (ECHO.i || 0) + d / .3) : max(0, (ECHO.i || 0) - d / (w ? .12 : .4));
  echoPage(ECHO.k > .5 && G.phase == 'play');
  return ECHO.k * ECHO.k * (3 - 2 * ECHO.k);
}
/* what lies over the picture is then written in dark (main.css html.white) */
function echoPage(on) { if (on != !!ECHO.pg) { ECHO.pg = on; document.documentElement.classList.toggle('white', on) } }
/* it is all white now: bodies, what they hold and what lies about are not drawn with the world (85-fx-camera-input) */
const echoHides = () => ECHO.k > .97;
/* may the picture (the dot, a see-through hole) show the one who plays it that e is there? */
const echoSees = e => ECHO.k < .5 || !e || !isPale(G.me) || stirred(G.me, e);
/* how strongly somebody stands in the white: by how much they stir and how far off they are. Creeping shows a few steps off, walking some
   thirty metres, running or crying out through the whole wood */
function echoAmt(v, d) { const R = 2.5 + 88 * pow(v, 1.6); return v <= 0 ? 0 : smooth(R, R * .4, d) * lerp(.5, 1, smooth(.12, .62, v)) * smooth(0, .1, v) }
function echoWild(q) {
  let s = ECHO.wild.get(q); if (!s) ECHO.wild.set(q, s = {v: 0, t: T0}); const dt = clamp(T0 - s.t, 0, .2); s.t = T0;
  const v = q.o.v || 0, w = v > 3 ? 1 : v > .15 ? .5 : q.o.act == 'back' ? .3 : 0; s.v = damp(s.v, w, w > s.v ? STIR.up : STIR.down, dt); if (s.v < STIR.min && !w) s.v = 0; return s.v;
}
/* the bodies, each as strong as it stirs, into a picture of their own: red how strong, green how much it faces the eye. Same programs as heat sight (35-heat) */
function echoBodies(S, R, VP) {
  if (!(S.post.echo > .01)) return; heatPrograms();
  if (!R.eb) { const w = R.w, b = R.h; R.eb = tex2(w, b, gl.RGBA8); R.tx.push(R.eb); R.ebf = fbo([R.eb]); R.fb.push(R.ebf); R.ebw = [w, b] }
  /* (leaves and branches between the camera and its own back hide nobody: without ink there is nothing to see that they are in the way) */
  const [W, H] = R.ebw, cam = S.cam, me = G.me, thru = clamp(dist(cam, add(me.pos, [0, 2, 0])) * .85, .6, 5); maskOpen(R.ebf, W, H);
  const P = PR.chH, HU = {uVP: VP, uThru: thru, uDp: T(R.d, 4), uRs: [W, H], uNF: [CAMN, CAMF], uCam: cam}, amt = e => echoAmt(e.id === me.vic ? 1 : stirOf(e), dist(e.pos, me.pos)); gl.useProgram(P.p); setU(P, HU);
  for (const e of G.ents) {
    if (e === me || !e.rig || !e.rig.B || !e.rig.w || !e.rig.w.pel) continue; const a = amt(e); if (a < .02) continue;
    HU.uHeat = [1, 1, 1, -a]; FURP.heat = HU; gl.useProgram(P.p); setU(P, {uHeat: HU.uHeat}); drawChars(P, VP, null, null, cam, [e]);
    if (e.echoL && e.echoL.length && dist(e.pos, cam) < 60) maskProps(e.echoL, () => a, HU);
  }
  fenced('wild echo', () => { const f = M4.planes(VP); wilDraw(WILM_.H, VP, HU, (x, y, z, r) => inFr(f, x, y, z, r), cam, 110, (q, d) => echoAmt(echoWild(q), d)) });
  maskShut();
}
/* what the composite pass is told: nothing at all for anybody else (uEcho 0) */
function echoU(S, R) {
  const k = S.post.echo || 0;
  if (!(k > .01) || !G.me) { ECHO.lt = T0; return {uEcho: 0} }
  const me = G.me, r = ECHO.r, U = ECHO.U, I = ECHO.I, W = ECHO.W, A = ECHO.A, dt = min(.1, max(0, T0 - (ECHO.lt ?? T0))); ECHO.lt = T0;
  echoAmbient(dt, me);
  const end = q => (T0 - q.t0 - q.R / q.sp) / (q.wk > 0 ? q.wk * 2.6 : .12);   // over 1: gone from the furthest it reached
  for (let i = r.length - 1; i >= 0; i--) { const q = r[i]; if (end(q) > 1 || T0 < q.t0 - 1) r.splice(i, 1) }
  /* the strongest and nearest first when there are more than the pass can take; one that has to go fades out first */
  const n0 = Q === QUAL.low ? 9 : 13, L = r.map(q => [q, q.I * (1 - .7 * clamp(end(q))) * (q.wk > 0 ? 1 : .55) * (1 - .8 * clamp((T0 - q.t0) * q.sp / q.R - .2)) / (1 + dist(q.p, S.cam) / 60)]).sort((a, b) => b[1] - a[1]);
  L.forEach(([q], i) => { q.v = damp(q.v ?? 0, i < n0 ? 1 : 0, 11, dt) });
  let n = 0;
  for (const [q] of L) { if (n >= ECHO_MAX) break; if (q.v < .02) continue; U.set([q.p[0], q.p[1], q.p[2], max(.01, (T0 - q.t0) * q.sp)], n * 4); I.set([T0 < q.t0 ? 0 : q.I * q.v, q.sp, q.R, q.k], n * 4); W.set([q.wk, 0], n * 2); n++ }
  /* out of view: that edge darkens towards it, for a second or so */
  let na = 0; const D = CAMV.D, Rt = S.right, Up = S.up;
  if (D) for (const q of r) {
    if (na >= ECHO_EDGE || q.k == 2 || q.R < 6) continue;
    const age = T0 - q.t0; if (age > 1.4) continue;
    const w = sub(q.p, S.cam), d = len(w); if (d < 3 || d > q.R * 3.2) continue;
    const z = dot(w, D), x = dot(w, Rt), y = dot(w, Up);
    if (z > 0 && abs(x / z) < (CAMV.hx || .9) * .9 && abs(y / z) < (CAMV.hy || .6) * .9) continue;   // on the screen: the wave itself shows it
    const l = hypot(x, y) || 1;
    A.set([x / l, y / l, min(1.2, q.I) * smooth(0, .12, age) * smooth(1.4, .25, age) * clamp(1.4 - d / (q.R * 3.2)), q.k], na * 4); na++;
  }
  return {uEcho: k, uEin: ECHO.i || 0, uEk: env.ex, uEw: ECHO_W[S.calm ? 1 : 0], uEN: n, uER: U, uEI: I, uEW: W, uEAN: na, uEA: A, uMe: me.pos, uEb: T(R.eb, 6), uEbK: R.eb ? 1 : 0};
}
/* a composite of its own for whoever looks through it: the one everybody else has stays as small and quick as it was */
const echoProg = k => k > .01 ? PR.cmE || (PR.cmE = prog(FSV, CMF, 'ECHO')) : PR.cm;
/* the composite's part. uEk: the exposure the picture gets after it, so it looks the same on every night */
function echoUni() { return `
#ifdef ECHO
uniform float uEcho,uEin,uEk,uEw,uEbK;uniform int uEN,uEAN;uniform vec4 uER[16],uEI[16],uEA[6];uniform vec2 uEW[16];uniform vec3 uMe;uniform sampler2D uEb;
/* the light that the last pass turns into this tone on the screen (30-render FNF: aces, then the 1/2.2) */
vec3 echoTone(vec3 s){vec3 y=pow(clamp(s,0.,.97),vec3(2.2)),a=2.51-2.43*y,b=.59*y-.03;return (b+sqrt(b*b+.56*a*y))/(2.*a);}
#endif
` }
function echoGLSL() {
  return `
#ifdef ECHO
if(uEcho>0.){float z=sky?900.:L,zc=lz(d);vec2 pq=uPx*1.5;
  float zl=lz(texture(uD,v-vec2(pq.x,0.)).r),zr=lz(texture(uD,v+vec2(pq.x,0.)).r),zd=lz(texture(uD,v-vec2(0.,pq.y)).r),zu=lz(texture(uD,v+vec2(0.,pq.y)).r);
  /* where one thing ends before another: a line, on the nearer one (a slope has none) */
  float ln=sky?0.:smoothstep(.035,.22,(max(zl-zc,0.)*step(zc,zl)+max(zr-zc,0.)+max(zd-zc,0.)+max(zu-zc,0.)-abs(zl-zr)*.5-abs(zd-zu)*.5)/zc);
  vec3 nn=normalize(cross(dFdx(P),dFdy(P))+1e-9);if(dot(nn,r)>0.)nn=-nn;nn=normalize(mix(nn,vec3(0.,1.,0.),.8*smoothstep(.35,.8,nn.y)));/* (the ground's small bumps are only noise here) */
  /* bark, leaves, stones: what is darker than what lies round it in the picture there was, whatever light that had */
  float l0=dot(min(cA.rgb,vec3(60.)),vec3(.3,.5,.2)),la=0.;vec2 dq=uPx*mix(4.5,2.,smoothstep(4.,30.,zc));for(int i=0;i<8;i++){float an=float(i)*.7854+.39;la+=dot(min(texture(uC,v+vec2(cos(an),sin(an))*dq*(i%2==0?1.:.5)).rgb,vec3(60.)),vec3(.3,.5,.2));}
  float det=clamp(1.-l0/max(la*.125,1e-6),-.6,.8)*(1.-.45*smoothstep(.55,.9,nn.y));
  /* (leaves are edges all over: they would only be grain) */
  ln*=1.-.65*step(2.5,step(.03,abs(zl-zc)/zc)+step(.03,abs(zr-zc)/zc)+step(.03,abs(zd-zc)/zc)+step(.03,abs(zu-zc)/zc));
  /* the waves: ink for what they have washed over, a line where each front is now, a blot where a loud one came from */
  float ink=0.,cold=0.,warm=0.,blot=0.,dm=sky?99.:length(P-uMe-vec3(0.,clamp(P.y-uMe.y,0.,2.8),0.));
  for(int i=0;i<16;i++){if(i>=uEN)break;vec4 q=uER[i],k=uEI[i];float wk=uEW[i].x,own=k.w>1.5&&k.w<2.5?1.:0.;
   vec3 cq=q.xyz-uCam;float tq=dot(cq,r),age=q.w/k.y;
   if(own<.5&&tq>.5){float h=length(cq-r*tq),s=.30+k.z*.011+tq*.006;blot+=k.x*exp(-h*h/(s*s))*smoothstep(0.,.07,age)*exp(-age*3.2)*smoothstep(4.,24.,k.z);}
   if(sky)continue;vec3 w=P-q.xyz;float dd=length(w);if(dd>k.z)continue;float a=(q.w-dd)/k.y,far=1.-dd/k.z,I=k.x*far*sqrt(far);
   if(wk>0.)ink+=I*smoothstep(-.015,.09,a)*exp(-max(a,0.)/wk)*(.62+.38*dot(nn,-w/max(dd,.01)));
   float wd=.10+.022*q.w,x=(dd-q.w)/wd,x2=(dd-q.w+wd*3.1)/(wd*.8),f=I*(exp(-x*x)+.45*exp(-x2*x2));if(own>.5)cold+=f*1.1;else warm+=f;}
  float sh=(1.-exp(-ink*1.9))*uEin;
  /* and always a hint of what it stands on and what is within an arm's reach or two: its own skin and breath (until the ink is in: itself alone) */
  sh=max(sh,.34*exp(-dm*dm*mix(.7,.030,uEin))*smoothstep(4.2,2.4,P.y-uMe.y));
  float pv=mix(.16,1.,exp(-z*.030)),fc=clamp(dot(nn,-r),0.,1.);
  float up=clamp(nn.y,0.,1.),dt=exp(-z*.045);
  /* (close walls stay pale: in a small room everything is near, and it is to be white there too) */float nw=mix(.45,1.,smoothstep(1.,9.,zc));
  float t=sky?0.:((.20+.34*(1.-fc)+.26*(1.-up)*(1.-up)+det*.62*dt)*nw+.62*ln*(.35+.65*dt))*pv;t=clamp(t*1.5,0.,1.)*sh;
  /* the paper: fog that hardly moves */
  float fg=texture(uNo,r.xz*.55/(1.2+abs(r.y))+uTime*vec2(.0021,.0013)).r*.6+texture(uNo,vec2(atan(r.x,r.z)*.9,r.y*1.3)+uTime*vec2(-.0016,.0009)).g*.4;
  vec3 pap=uEw*vec3(.985,1.,1.012)*(.93+.12*fg);
  vec3 col=mix(pap,vec3(.045,.060,.090),t);
  float cf=(1.-exp(-cold*.85))*uEin,wf=(1.-exp(-warm*1.15))*uEin;
  col=mix(col,vec3(.17,.22,.30),cf*.62*(.4+.6*pv));col=mix(col,vec3(.50,.17,.08),wf*.62*(.35+.65*pv));
  col=mix(col,vec3(.52,.16,.07),(1.-exp(-blot*.9))*.55);
  /* off the screen: that edge darkens */
  float ed=max(abs(v.x*2.-1.),abs(v.y*2.-1.));vec2 sq=(v*2.-1.)*vec2(uPx.y/uPx.x,1.),sd=sq/max(length(sq),.001);
  for(int i=0;i<6;i++){if(i>=uEAN)break;vec4 a=uEA[i];float m=pow(max(dot(sd,a.xy),0.),12.)*smoothstep(.55,1.,ed)*a.z;col=mix(col,vec3(.42,.13,.06),min(m*.4,.4));}
  /* who moves: ember where the body faces, near black at its edges, trembling a little as sound does */
  if(uEbK>.5){vec2 e=1.2/vec2(textureSize(uEb,0));vec2 tr=(texture(uNo,v*vec2(3.1,2.3)+uTime*vec2(.9,.7)).rg-.5)*uPx*5.;vec2 u=v+tr;
   vec2 b=(2.*texture(uEb,u).rg+texture(uEb,u+e).rg+texture(uEb,u-e).rg+texture(uEb,u+vec2(e.x,-e.y)).rg+texture(uEb,u+vec2(-e.x,e.y)).rg)/6.;float bk=smoothstep(.04,.62,b.x)*max(b.x,.0)/max(b.x,.62);bk=max(bk,b.x);
   float ha=0.;for(int i=0;i<8;i++){float an=float(i)*.7854+.3;vec2 o=vec2(cos(an),sin(an))*uPx*(uPx.y>.0016?1.:2.);ha+=.6*texture(uEb,u+o*5.).r+.4*texture(uEb,u+o*13.).r;}
   col=mix(col,vec3(.50,.20,.12),ha*.125*.42*(1.-bk));
   float f=b.y/max(b.x,.01);col=mix(col,mix(vec3(.045,.014,.020),vec3(.60,.135,.045),f*f*f*.9),bk);}
  /* (a glint can be brighter than the picture can hold: infinity times nothing is not nothing) */c=mix(min(c,vec3(60.)),echoTone(col)/max(uEk,1e-4),uEcho);}
#endif
`;
}
/* the same sounds for its AI (53b-pale-sense) and as rings on the map of whoever plays it (53d-noise) */
{ const f = fxHook; fxHook = e => { f(e); if (G.ents && G.phase != 'menu') fenced('echo', () => { stirEar(e); echoEv(e); paleEar(e); paleMap(e); paleTurn(e) }) } }
{ const f = waterEv; waterEv = (t, x, y, z, s) => { f(t, x, y, z, s); if (!echoOn() || !/^(splash|plunge|wade|swim)$/.test(t)) return;
  const own = hypot(x - G.me.pos[0], z - G.me.pos[2]) < 2.2, R = /^(sp|pl)/.test(t) ? 14 + 22 * clamp(s ?? 1) : 8;   // (its own wading shows it no more than its own steps do)
  if (own) echoAdd([x, y, z], min(12, R * .6), .3, 2, 'wade'); else echoAdd([x, y, z], R, t == 'splash' ? .8 : .5, 3) } }
