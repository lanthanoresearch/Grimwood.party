/* ===== The Pale One's own sight: sound made visible (39b-monsters, docs/work/monsters.md; owner messages 113, 114, 168) =====
   With it off the Pale One sees the night as the Beast does without its heat. With it on (the sight button) light means next to
   nothing to it: a dim grey shell of the world a few steps round it, and lamps and fires as smudges. What it sees is sound.
   Every noise starts a wave that runs out from where it was made and lights what it washes over (ground, trunks, rocks,
   bodies) as it passes; whoever made it glows for a moment. The louder the sound the further its wave runs, and it runs
   through trees: a runner lights up at every step, somebody who creeps barely ripples, somebody still is not there at
   all, but for the faint beat of the heart when it is near (53c-life), stronger when they have been running, are hurt or
   afraid. A noise off to the side glows at that edge of the screen.
   It clicks with its tongue every few seconds (53b paleClicks), and each click's own wave shows it the woods for a moment.
   Its own noise costs it nothing more (message 168): it is half blind already.
   Drawn in the composite pass (30-render CMF asks for the two pieces of GLSL below): each wave is a sphere in the world, the
   depth buffer gives the world point under every pixel, so a front is lit where it meets real ground and bark. */
const ECHO = {r: [], amb: 0, U: new Float32Array(64), I: new Float32Array(64), A: new Float32Array(24), Lf: new Float32Array(48), Lg: new Float32Array(48), ph: new WeakMap(), lk: new WeakMap()};
/* a heart that has stopped is not gone from its sight at once: it beats slower and fainter for half a minute, as a body cools in the
   Beast's (owner message 303: nothing ever tells a monster that somebody died) */
const HEART_END = 35;
function lifeFade(x, L, me) {
  if (x === me || x.mon || x.state != 'dead' || x.out) return;
  const k = 1 - (x.deadT || 0) / HEART_END; if (k <= 0) return;
  const w = x.rig && x.rig.w && x.rig.w.che, p = w && dist2(w, x.pos) < 3 ? [...w] : add(x.pos, [0, .25, 0]), d = dist(p, me.pos), b = ECHO.lk.get(x) || {bpm: 90, k: .6};
  if (d < HEART_R) L.push([x, {p, bpm: 30 + (b.bpm - 30) * k * k, k: b.k * k}, d]);
}
const ECHO_MAX = 16, ECHO_EDGE = 6, ECHO_LIFE = 12, HEART_R = 26;   // HEART_R: how far off it sees a heart, metres
/* what it looks like in the monster's settings and on the touch button: a mouth, and rings of sound going out */
IC.echo = '<circle cx="5.5" cy="12" r="2"/><path d="M10 8.600a4.800 4.800 0 0 1 0 6.800M13.400 5.600a9 9 0 0 1 0 12.800M16.800 2.800a13 13 0 0 1 0 18.400"/>';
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
/* (called for a sound of the wild too: 53d noiseMade) */
function echoAdd(p, R, I, k, f) {
  if (!p || !(R > 0) || !echoOn()) return;
  const r = ECHO.r;
  r.push({p: [p[0], p[1] + (k == 1 ? 0 : .3), p[2]], t0: T0, R, I, k, f: f || 0, sp: k == 1 ? 70 : k == 2 ? 32 : 24 + R * .25});
  if (r.length > 40) r.shift();
}
/* every sound there is, on every page alike (the fx hook sees them all) */
function echoEv(e) {
  const me = G.me; if (!e.p || !echoOn()) return;
  if (e.type == 'shot') { echoAdd(e.p, 110, 1.3, 1); return }
  if (e.type == 'smash') { echoAdd(e.p, 30, .8, 4); return }
  if (e.type != 'snd') return;
  const by = e.id != null ? G.ents.find(x => x.id === e.id) : null, mine = by === me && !!me;
  let D = e.n == 'step' ? echoStep(e.v ?? 1) : e.n == 'mstep' ? [e.v > .5 ? 22 : 8, .7, 4] : ECHO_SND[e.n];
  if (!D) return;
  /* its own: the clicks and a roar show it the woods; steps only the ground under it, a little further at a run */
  if (mine) D = e.n == 'mstep' ? (e.v ?? 1) > .5 ? [12, .34, 2] : [4, .3, 2] : [D[0], D[1] * (e.n == 'pclick' || e.n == 'sense' || e.n == 'roar' ? 1 : .6), 2];
  echoAdd(e.p, D[0] * (e.n == 'step' ? wxEar(e.p) : min(1.4, .6 + .4 * (e.v ?? 1)) * (mine ? 1 : wxEar(e.p))), D[1], D[2], mine ? 1 : 0);
}
/* now and then a trunk creaks or a branch ticks, and it feels that too: never quite nothing to see */
function echoAmbient(dt, me) {
  ECHO.amb -= dt; if (ECHO.amb > 0) return;
  ECHO.amb = 1.1 + random() * 1.6;
  const a = random() * TAU, d = 8 + random() * 26, x = me.pos[0] + sin(a) * d, z = me.pos[2] + cos(a) * d;
  let best = null, bd = 1e9; treesNear(x, z, t => { const q = hypot(t.x - x, t.z - z); if (q < bd) { bd = q; best = t } });
  if (best && bd < 10) echoAdd([best.x, terrainH(best.x, best.z) + 2 + random() * 5, best.z], 5 + random() * 5, .26, 2, 1);
}
/* is this page looking through it? */
const echoOn = () => !!(G.me && isPale(G.me) && alive(G.me) && (G.me.pow > 0 || G.me.eye > .02) && G.phase != 'menu');
/* the hearts near it: where, how bright right now (two beats close together, then a rest), and how far out its ring has gone */
function echoLife(me, dt) {
  const F = ECHO.Lf, C = ECHO.Lg, L = [];
  lifeNear(me, HEART_R, (x, l, d) => { L.push([x, l, d]); if (!x.mon && x.state) ECHO.lk.set(x, l) });
  for (const x of G.ents) lifeFade(x, L, me);
  L.sort((a, b) => a[2] - b[2]);
  let n = 0; const eye = [me.pos[0], me.pos[1] + 2, me.pos[2]];
  for (const [x, l, d] of L) {
    if (n >= ECHO_LIFE) break;
    let h = ECHO.ph.get(x); if (!h) ECHO.ph.set(x, h = {p: random(), wt: -9, w: 0, v: 0});
    h.p += dt * l.bpm / 60; if (h.p >= 1) h.p %= 1;
    if (T0 - h.wt > .3 || T0 < h.wt) { h.wt = T0; h.w = wallCut(eye, l.p) ? 0 : 1; if (h.v < .001) h.v = h.w * .01 }   // (nothing comes through the wall of a house)
    h.v = damp(h.v, h.w, 6, dt);
    const b = x => x < 0 ? 0 : smooth(0, .045, x) * exp(-max(0, x - .045) * 8.5), beat = b(h.p) + .62 * b(h.p - .27) + b(h.p + 1);
    const I = pow(clamp(1 - d / HEART_R), 1.35) * l.k * h.v * (.2 + 1.15 * beat); if (I < .004) continue;
    F.set([l.p[0], l.p[1], l.p[2], I], n * 4); C.set([(x.mon ? .42 : l.r || .24) * (1 + .12 * beat), clamp(h.p / .62), l.k, x.mon ? 1 : 0], n * 4); n++;
  }
  return {uLN: n, uLf: F, uLg: C};
}
/* what the composite pass is told: nothing at all for anybody else (uEcho 0) */
function echoU(S) {
  const k = S.post.echo || 0;
  if (!(k > .01) || !G.me) { ECHO.lt = T0; return {uEcho: 0} }
  const me = G.me, r = ECHO.r, U = ECHO.U, I = ECHO.I, A = ECHO.A, dt = min(.1, max(0, T0 - (ECHO.lt ?? T0))); ECHO.lt = T0;
  echoAmbient(dt, me);
  for (let i = r.length - 1; i >= 0; i--) { const q = r[i], rad = (T0 - q.t0) * q.sp; if (rad > q.R * 1.15 || T0 < q.t0 - 1) r.splice(i, 1) }
  /* the strongest and nearest first when there are more than the pass can take (half as many on low) */
  const L = r.map(q => [q, q.I * (1 - .8 * clamp((T0 - q.t0) * q.sp / q.R)) / (1 + dist(q.p, S.cam) / 60)]).sort((a, b) => b[1] - a[1]).slice(0, Q === QUAL.low ? 8 : ECHO_MAX);
  let n = 0;
  for (const [q] of L) {
    const rad = max(.01, (T0 - q.t0) * q.sp), u = rad / q.R, fade = pow(clamp(1 - u), 1.3) * smooth(0, .05, T0 - q.t0);
    U.set([q.p[0], q.p[1], q.p[2], rad], n * 4); I.set([q.I * fade, .35 + rad * .05, q.R, q.k], n * 4); n++;
  }
  /* out of view: a glow at the edge towards it, for a second or so */
  let na = 0; const D = CAMV.D, Rt = S.right, Up = S.up;
  if (D) for (const q of r) {
    if (na >= ECHO_EDGE || q.k == 2 || q.R < 6) continue;
    const age = T0 - q.t0; if (age > 1.4) continue;
    const w = sub(q.p, S.cam), d = len(w); if (d < 3 || d > q.R * 3.2) continue;
    const z = dot(w, D), x = dot(w, Rt), y = dot(w, Up);
    if (z > 0 && abs(x / z) < (CAMV.hx || .9) * .9 && abs(y / z) < (CAMV.hy || .6) * .9) continue;   // on the screen: the wave itself shows it
    const l = hypot(x, y) || 1;
    A.set([x / l, y / l, q.I * smooth(1.4, .2, age) * clamp(1.4 - d / (q.R * 3.2)), q.k], na * 4); na++;
  }
  return {uEcho: k, uEk: env.ex, uEN: n, uER: U, uEI: I, uEAN: na, uEA: A, uMe: me.pos, ...echoLife(me, dt)};
}
/* a composite of its own for whoever looks through it: the one everybody else has stays as small and quick as it was */
const echoProg = k => k > .01 ? PR.cmE || (PR.cmE = prog(FSV, CMF, 'ECHO')) : PR.cm;
/* the composite's part. uEk: the exposure the picture gets after it, so it looks the same on every night */
function echoUni() { return '\n#ifdef ECHO\nuniform float uEcho,uEk;uniform int uEN,uEAN,uLN;uniform vec4 uER[16],uEI[16],uEA[6],uLf[12],uLg[12];uniform vec3 uMe;\n#endif\n' }
function echoGLSL() {
  return `
#ifdef ECHO
if(uEcho>0.){vec3 nn=normalize(cross(dFdx(P),dFdy(P)));if(dot(nn,r)>0.)nn=-nn;float lum=dot(c,vec3(.3,.5,.2))*uEk,near=sky?0.:exp(-dot(P-uMe,P-uMe)*.012);
  /* light: a shell a few steps deep, and what shines by itself as a smudge */
  vec3 b=vec3(.42,.47,.55)*(1.-exp(-lum*7.))*.34*near+vec3(.75,.8,.88)*max(lum-.8,0.)*.10+vec3(.004,.006,.009);
  /* the ground under it and what stands on it, felt more than seen, even on the blackest night */
  if(!sky)b+=vec3(.040,.047,.060)*near*(.35+1.1*texture(uNo,P.xz*.23+P.y*.31).r)*(.7+.3*nn.y);
  vec3 e=vec3(0);vec2 gx=dFdx(P.xz)*.35,gy=dFdy(P.xz)*.35;/* (taken here: inside the loop below neighbouring pixels go different ways) */
  if(!sky)for(int i=0;i<16;i++){if(i>=uEN)break;vec4 q=uER[i],k=uEI[i];vec3 w=P-q.xyz;float d=length(w);if(d>q.w+k.y*3.&&d>2.6)continue;float x=(d-q.w)/k.y;
   /* the front, a finer second one close behind it, and a thin wake: what it has passed goes dark again */
   float x2=(d-q.w+k.y*2.6)/(k.y*.7),ring=exp(-x*x)+.28*exp(-x2*x2)+.07*exp(-max(-x,0.)*.9)*step(d,q.w);
   /* whoever made it glows, a column where they stand, while it is fresh */
   if(k.w<1.5||k.w>3.5){vec3 u=w-vec3(0,clamp(w.y,-.2,k.w>3.5?2.6:1.5),0);ring+=1.1*exp(-dot(u,u)*2.2)*smoothstep(1.,.1,q.w/max(k.z,1.));}
   float sh=.3+.7*max(dot(nn,-w/max(d,.01)),0.),fl=.45+.62*textureGrad(uNo,P.xz*.35+q.xz,gx,gy).r;
   vec3 col=k.w<.5?vec3(.72,.88,1.):k.w<1.5?vec3(1.,.82,.6):k.w<2.5?vec3(.30,.42,.66):k.w<3.5?vec3(.45,.85,.85):vec3(.95,.50,.42);
   e+=col*ring*sh*fl*k.x*1.5;}
  float ed=max(abs(v.x*2.-1.),abs(v.y*2.-1.));vec2 sq=(v*2.-1.)*vec2(uPx.y/uPx.x,1.),sd=sq/max(length(sq),.001);
  for(int i=0;i<6;i++){if(i>=uEAN)break;vec4 a=uEA[i];float m=pow(max(dot(sd,a.xy),0.),14.)*smoothstep(.62,1.,ed)*a.z;e+=(a.w<.5?vec3(.6,.8,1.):a.w<1.5?vec3(1.,.75,.5):a.w<3.5?vec3(.45,.85,.85):vec3(.95,.5,.42))*m*.8;}
  /* hearts: a soft beat at the chest, and a ring going out from each beat. Through a trunk only a hint of it */
  for(int i=0;i<12;i++){if(i>=uLN)break;vec4 q=uLf[i],g=uLg[i];vec3 w=q.xyz-uCam;float t=dot(w,r);if(t<.3)continue;float h=length(w-r*t),s=max(g.x,t*.015);if(h>s*9.)continue;
   float rr=(h-s*(.9+3.3*g.y))/(s*(.30+.5*g.y)),oc=sky?1.:mix(.3,1.,smoothstep(1.3,.5,t-L));
   e+=mix(vec3(1.,.56,.50),vec3(.95,.27,.22),g.w)*(exp(-h*h/(s*s*.36))*1.15+exp(-h*h/(s*s*2.2))*.28+exp(-h/(s*2.1))*.16+exp(-rr*rr)*(1.-g.y)*(1.-g.y)*.32*g.z)*q.w*oc;}
  e/=1.+.8*max(0.,max(e.x,max(e.y,e.z))-.6);/* (many at once never wash the picture out) */
  c=mix(c,(b+e)/max(uEk,1e-4),uEcho);}
#endif
`;
}
/* the same sounds for its AI (53b-pale-sense) and as rings on the map of whoever plays it (53d-noise) */
{ const f = fxHook; fxHook = e => { f(e); if (G.ents && G.phase != 'menu') fenced('echo', () => { echoEv(e); paleEar(e); paleMap(e); paleTurn(e) }) } }
{ const f = waterEv; waterEv = (t, x, y, z, s) => { f(t, x, y, z, s); if (!echoOn() || !/^(splash|plunge|wade|swim)$/.test(t)) return;
  const own = hypot(x - G.me.pos[0], z - G.me.pos[2]) < 2.2, R = /^(sp|pl)/.test(t) ? 14 + 22 * clamp(s ?? 1) : 8;   // (its own wading shows it no more than its own steps do)
  if (own) echoAdd([x, y, z], min(12, R * .6), .3, 2); else echoAdd([x, y, z], R, t == 'splash' ? .8 : .5, 3) } }
