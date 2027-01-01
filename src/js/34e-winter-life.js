/* ===== Winter: what lives in it, breath in the cold air, snow that falls and settles =====
   Frogs, fireflies, moths, bats, fish near the surface and the raccoon are gone until spring (34, 34d ask SEA.n); deer,
   foxes, rabbits, the owl and what howls far off stay. Drawing the falling snow follows the rain's way (31c): each flake
   has its spot in a box that travels with the camera, worked out from its number on the graphics card, so it costs no
   buffers and never pops. */

/* the depth of the snow for things that move about: looked up on a 40 cm grid and kept, cheap to ask every frame */
const SNQ = new Map();
function snowQ(x, z) {
  if (SEA.n != WINTER) return 0;
  const i = round(x / .4), k = round(z / .4), q = i * 16384 + k; let d = SNQ.get(q);
  if (d === undefined) { if (SNQ.size > 9000) SNQ.clear(); SNQ.set(q, d = snowAt(i * .4, k * .4)) } return d;
}

/* ---------- breath ---------- */
/* every breath out is a small cloud: more of it and quicker the harder they run. It is lit like the air (31c airLight):
   it never glows in the dark, a torch near it shows it warm. (wbt, wbx, wbn, wbl, wbI are the breath's own: brn and brx mean on fire, 54e) */
const airC = (p, k) => { const c = [0, 1, 2].map(i => env.amU[i] * 1.25 + (env.lightI > .001 ? env.lightC[i] * env.lightI * .10 : 0)); for (const l of WBR.L) { const d = dist2(l.p, p), a = d < l.r ? k / (1.6 + .5 * d * d) : 0; if (a) for (let i = 0; i < 3; i++) c[i] += l.c[i] * a } const g = c[0] * .35 + c[1] * .5 + c[2] * .15; return c.map(v => lerp(g, v, .45)) };
const WBR = {L: []};
function winterBreath(dt, LC) {
  if (SEA.n != WINTER) return; WBR.L = LC; const cam = CAMV.pos; if (!cam || !(dt > 0)) return; const low = Q === QUAL.low;
  const puff = (p, f, v, s, a, own) => { const c = airC(p, .06); part({p, v: [f[0] * .55 + v[0] * .8, f[1] * .3 + .06, f[2] * .55 + v[2] * .8], g: -.04, life: own ? .7 : 1.1 + .5 * random(), s, gr: own ? .16 : .24, t: 3, c: [c[0], c[1], c[2], a]}) };
  for (const e of G.ents) {
    if (e.state == 'dead' || e.out || e.headless || isSkin(e)/* no warmth in it, whoever it looks like */ || (e.under || 0) > .3) continue; const W = e.rig && e.rig.w; if (!W || !W.hea || !W.Rh) continue; const d = dist(W.hea, cam); if (d > (low ? 22 : 40)) continue;
    const v = hypot(e.vel[0], e.vel[2]), x = clamp(max(v / 5, 1 - (e.en ?? 100) / 60)); e.wbx = damp(e.wbx || 0, x, .5, dt); const T = lerp(3.4, 1.15, e.wbx) * (e.mon ? 1.35 : 1);
    const r = e.rig, C = !e.mon && r.brV != null, st = C ? r.brV && !e.wbI : 0; if (C) e.wbI = r.brV;/* with the chest: 16c */
    e.wbt = (e.wbt ?? random() * T) + dt; if (C ? st : e.wbt > T) { e.wbt = 0; e.wbn = low ? 2 : 4 } if (!(e.wbn > 0) || e.wbt < (e.wbl || 0)) continue;
    if (e.wbt === 0) e.wbl = 0; e.wbl = e.wbt + .1; e.wbn--; const k = e.mon ? MK : sizeOf(e), own = e === CAMV.hide, f = [W.Rh[6], W.Rh[7], W.Rh[8]], p = add(W.hea, m3v(W.Rh, [0, (own ? -.09 : -.04) * k, (e.mon ? .3 : .13) * k]));
    puff(own ? madd(p, f, .25) : p, f, e.vel, (e.mon ? .1 : .035) * (1 + .5 * e.wbx), (own ? .07 : e.mon ? .30 : .24) * (.6 + .5 * e.wbx), own);
  }
  if (!low) for (const g of WIL.g) if (g && g.awake) for (const q of g.an) { const E = q.rig && q.rig.w && q.rig.w.eyes; if (!q.ok || !E || q.d > 24 || q.c.k == 'rabbit') continue; q.wbt = (q.wbt ?? random() * 3) + dt; if (q.wbt < 3.4) continue; q.wbt = 0; const a = q.o.yaw || 0, e0 = Array.isArray(E[0]) ? E[0] : E; if (e0 && isFinite(e0[1])) puff(add(e0, [sin(a) * .16, -.08, cos(a) * .16]), [sin(a), -.2, cos(a)], [0, 0, 0], .04, .2) }
}

/* ---------- people in winter ---------- */
/* colder skin: paler, a little blue where it is not red. A copy of each look's colours (10-characters palOf) */
const WPAL = new Map();
{ const f = palOf; palOf = A => { const p = f(A); if (SEA.n != WINTER) return p; let q = WPAL.get(p); if (!q) { q = new Float32Array(p); const g = p[0] * .3 + p[1] * .5 + p[2] * .2, k = .22; for (const [i, m] of [[0, .96], [1, .95], [2, 1.07]]) q[i] = lerp(p[i], g, k) * m; WPAL.set(p, q); if (WPAL.size > 80) WPAL.clear() } return q } }
/* snow lying on someone, 0..1: gathers on the shoulders and hat while it falls, falls off by a fire or under a roof, sooner
   when they run. Handed to the body's shader as less than no wetness (13-charshader uRw) */
function snowOn(e) {
  const sn = wxAt().sn, dt = e.sot != null ? clamp(T0 - e.sot, 0, .5) : 0; e.sot = T0; if (!sn && !e.sob) return 0;
  if (e.sow == null || (e.sok = (e.sok || 0) + dt) > .5) { e.sok = 0; e.sow = wxUnder(e.pos) ? 1 : warmAt(e) == 2 ? 2 : 0 }
  const v = hypot(e.vel ? e.vel[0] : 0, e.vel ? e.vel[2] : 0), up = e.sow || (e.wd || 0) > .8 ? 0 : sn * (1 - .45 * smooth(3, 6, v));
  e.sob = e.sob == null ? up * .7 : up > e.sob ? min(up, e.sob + dt / 55) : max(up, e.sob - dt / (e.sow == 2 ? 9 : (e.wd || 0) > .8 ? 1 : 60)); return e.sob;
}
{ const f = wxBody; wxBody = e => { const w = f(e); if (SEA.n != WINTER) return w; const s = max(snowOn(e), frostOn(e)); return s > .02 && s > w * .5 ? -s : w } }

/* ---------- the falling snow ---------- */
/* uRo: how far it has come, pixel size at 1 m; uRv: its velocity; uSf: how much falls, how hard it is driven (0 drifting ..
   1 a blizzard) */
const WXN_VS = () => `uniform mat4 uVP;uniform vec4 uRv,uRo;uniform vec3 uBx;uniform vec2 uSf;uniform float uTime;uniform vec4 uDo;/* no snow outside the dome: 21e */out vec2 vU;out vec3 vC;out float vA,vD;flat out float vS;${wxGLSL()}${WXD_LIGHT}
void main(){int i=gl_InstanceID;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float h=h1(i,4),far=float(i%5>1),t=uTime*(.7+.9*h)+h*60.;vec3 B=uBx*mix(1.,2.7,far);
 vec3 P=vec3(h1(i,1),h1(i,2),h1(i,3))*B+uRo.xyz*vec3(.8+.4*h,.7+.6*h,.8+.4*h);
 /* it does not fall straight: every flake slides about on the air */
 P+=vec3(sin(t*1.1)+.5*sin(t*2.3+h*9.),.35*sin(t*1.7),cos(t*.9)+.5*cos(t*2.7+h*5.))*mix(.22,.42,uSf.y)*mix(1.,1.6,far);
 vec3 rel=mod(P-uCam+B*.5,B)-B*.5;P=uCam+rel;float d=length(rel),px=uRo.w*d;
 vec3 v=uRv.xyz*mix(.004,.0085,uSf.y);/* driven hard they draw short streaks */
 float s=mix(.0034,.0068,h1(i,5)*h1(i,5))*mix(1.,2.3,far),w=max(s,px*.62);vec3 F=rel/max(d,.01),X=normalize(cross(F,v+vec3(0.,1e-3,0.))),Y=cross(X,F);float l=length(v-F*dot(v,F));vec3 sd=l>1e-4?normalize(v-F*dot(v,F)):Y;
 vec4 mc=uVP*vec4(P,1.);
 /* a hard wind tears it along in veils: a few big soft ones, only seen as the air going white */
 vS=0.;if(i<int(uBx.x*3.2)&&i%5>1){vS=1.;w=1.3+2.2*h;l=w*.8;}
 vA=min(1.,s/w*s/w*1.5+.14)*(1.-smoothstep(.36,.5,max(max(abs(rel.x)/B.x,abs(rel.z)/B.z),abs(rel.y)/B.y)))*smoothstep(.55,2.2,d);
 if(vS>.5)vA=uSf.y*(.10+.16*h1(i,6))*smoothstep(2.5,8.,d)*(1.-smoothstep(.3,.48,max(abs(rel.x)/B.x,abs(rel.z)/B.z)));
 if(vS<.5&&(mc.w<.05||abs(mc.x)>mc.w*1.1||abs(mc.y)>mc.w*1.1||wxRoof(P,.25)>.5)||mc.w<.05)vA=0.;
 if(uDo.w>0.){vec3 a=(P-vec3(0.,uDo.z,0.))/uDo.xyx;if(dot(a,a)>1.)vA=0.;}
 vC=vA>.003?airLight(P,.35,1.1,1.1):vec3(0);vC=mix(vec3(dot(vC,vec3(.35,.5,.15))),vC,.36)*.62;/* white, whatever lights it */vC/=1.+.55*max(vC.r,vC.b);
 P+=X*q.x*w+sd*q.y*(w+l);vU=q;gl_Position=vA>.003?uVP*vec4(P,1.):vec4(2.,2.,2.,1.);vD=mc.w;}`;
const WXN_FS = `in vec2 vU;in vec3 vC;in float vA,vD;flat in float vS;uniform sampler2D uD;uniform vec2 uRes,uNF;uniform float uK;out vec4 o;
void main(){float d=texture(uD,gl_FragCoord.xy/uRes).r,z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));float r=dot(vU,vU),a=vA*exp(-r*2.2)*smoothstep(1.,.6,r)*1.25*(vS>.5?clamp((z-vD)*.45+.1,0.,1.):step(vD,z));o=vec4(vC*a*uK,a*.75*uK);}`;
const WXF = {p: null, o: [0, 0, 0], U: {uRv: [0, -1, 0, 0], uRo: [0, 0, 0, 0], uBx: [15, 11, 15], uSf: [0, 0], uK: 1}};
{ const f = wxDrawTick; wxDrawTick = (cam, dt, on) => { f(cam, dt, on); if (SEA.n != WINTER) return; const W = wxAt(), g = WXD.g, v = WXF.U.uRv, k = smooth(.6, 1, W.w); v[0] = WX.wd[0] * g * (2.2 + 3.4 * k); v[1] = -(1.05 + .9 * k); v[2] = WX.wd[1] * g * (2.2 + 3.4 * k); for (let i = 0; i < 3; i++) WXF.o[i] += v[i] * dt; WXF.U.uSf[0] = W.sn; WXF.U.uSf[1] = damp(WXF.U.uSf[1], smooth(.5, 1.3, g) * smooth(.45, .95, W.w), 1, dt || 1) } }
{ const f = wxDraw; wxDraw = (S, R, VP, LU) => {
  if (SEA.n != WINTER) return f(S, R, VP, LU);
  const w = WXN.uW[2]; WXN.uW[2] = 0; f(S, R, VP, LU); WXN.uW[2] = w;   // (no leaves on a winter wind)
  const sn = WXN.force || G.phase == 'play' || G.phase == 'over' || G.phase == 'cut' ? wxAt().sn : 0; if (sn < .02 || WCAM.under > 0) return;
  const low = Q === QUAL.low, hi = Q === QUAL.high, P = WXF.p || (WXF.p = prog(WXN_VS(), WXN_FS)), U = WXF.U; U.uK = 1 - .5 * (S.post.sense || 0); wxFill(U.uRo, WXF.o, 2 * CAMV.hy / R.h);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(P.p); setU(P, LU); setU(P, {uVP: VP, uD: T(R.d, 4), uRes: [R.w, R.h], uNF: [CAMN, CAMF], uDo: domeU(S.cam)}); setU(P, U); gl.bindVertexArray(emptyVAO);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (low ? 4800 : hi ? 18000 : 10000) * min(1.6, .06 + sn * .5 + .55 * sn * sn + .5 * U.uSf[1] * sn) * lerp(.6, 1, WXD.open) | 0); ST.dc++;
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
} }

/* ---------- hollows under whoever lies in the snow (30-render TVS): they press it down, it never buries them ---------- */
function snowHollows(cam) {
  const H = WIN.hol, L = []; H.fill(0);
  for (const e of G.ents) if (!e.out && (e.state == 'dead' || e.state == 'down' || e.state == 'crawl' || e.prone || e.state == 'pinned')) { const d = dist(e.pos, cam); if (d < 70) L.push([d, (e.rig && e.rig.w && e.rig.w.pel) || e.pos, e.mon ? 2.3 : 1.35 * sizeOf(e)]) }
  for (const g of G.gibs || []) if (g.pos) { const d = dist(g.pos, cam); if (d < 30) L.push([d + 20, g.pos, .45]) }
  L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < min(8, L.length); i++) { const p = L[i][1]; H.set([p[0], terrainH(p[0], p[2]), p[2], L[i][2]], i * 4) }
}
