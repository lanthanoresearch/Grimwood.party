/* ===== The dome over the world (owner message 447) =====
   A shell of clear glass stands on the land all along the edge of the world, a step or three inside the lip, and arches over the middle, more than six
   hundred metres up. From the woods nothing gives it away; near it you see it: the night's own colours (31e) running through it as through a soap film, small
   stars set in it, and the sky beyond shows through. Nothing goes in and nothing comes out: people, creatures, bodies, bullets and whatever is thrown stop at it,
   and it rings and ripples where they touch it. Only the helicopter (54h) glides through it: the glass lights up and ripples round it, and what is past the
   glass is gone from sight.
   Everything is worked out from the line of the edge (21c) and the seed, so every page has the same dome; nothing of it goes over the wire.
   The stars and the clouds are on it: seen from the ground they are where they always were, and who flies up comes nearer to them (31-sky dmap). The
   moon and the sun are far outside (owner message 448). */
/* see: from how near its colours show, near to where they are all there; clr: from how near you see through it, all of it from the second on. The same at every height
   (owner messages 452, 453): from afar the night is only the night, with whatever weather it has */
const DOME = {top: 640, n: 1024, off: .35, see: 60, clr: [250, 6]};
let DOML = null;
function domeLine() {
  if (DOML && DOML.w === RIML && DOML.sd === SEED) return DOML;
  const L = rimLine(), N = DOME.n, R = new Float32Array(N), Y = new Float32Array(N), r0 = new Float32Array(N), y0 = new Float32Array(N), at = i => (i + N * 4) % N;
  for (let i = 0; i < N; i++) { const a = i / N * TAU, c = cos(a), s = sin(a); let m = 0; for (let k = -6; k <= 6; k++) m = min(m, rimAt(L.inn, a + k * .0015)); r0[i] = rimR(c * WORLD_R, s * WORLD_R) + m - DOME.off; }
  for (let i = 0; i < N; i++) { let v = 1e9, s = 0; for (let k = -1; k <= 1; k++) { v = min(v, r0[at(i + k)]); s += r0[at(i + k)] } R[i] = min(v, s / 3); }
  for (let i = 0; i < N; i++) { let s = 0; for (let k = -1; k <= 1; k++) s += R[at(i + k)]; r0[i] = s / 3 - .1; }
  for (let i = 0; i < N; i++) { const a = i / N * TAU; y0[i] = terrainH(cos(a) * r0[i], sin(a) * r0[i]); }
  for (let i = 0; i < N; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += y0[at(i + k)]; Y[i] = s / 5; }
  DOML = {w: RIML, sd: SEED, R: r0, Y, a: 0}; return DOML;
}
const domeTab = (T_, a) => { const u = (a / TAU + 2) % 1 * DOME.n, i = floor(u) % DOME.n, f = u - floor(u); return T_[i] * (1 - f) + T_[(i + 1) % DOME.n] * f };
const domeAt = (a, o = 0) => { const r = domeTab(DOML.R, a) + o; return [cos(a) * r, sin(a) * r] };
/* how far along it p is, 0 in the middle to 1 on the glass, for something of size r (out: on the outside of it) */
const DMS = {a: 0, d: 0, R: 0, h: 0, H: 0, s: 0};
function domeS(p, r = 0) { const L = domeLine(), q = DMS; q.a = atan2(p[2], p[0]); q.d = hypot(p[0], p[2]); q.R = domeTab(L.R, q.a) - r; const y = domeTab(L.Y, q.a); q.H = DOME.top - y - r; q.h = max(0, p[1] - y); q.y = y; return q.s = hypot(q.d / q.R, q.h / q.H) }
/* (most of the world is nowhere near it) */
const domeFar = p => p[1] < 300 && p[0] * p[0] + p[2] * p[2] < 1020 * 1020;
/* how many metres of room there are to the glass */
function domeGap(p) { const s = domeS(p), q = DMS; return s < .05 ? 600 : (1 - s) * s / max(1e-6, hypot(q.d / (q.R * q.R), q.h / (q.H * q.H))) }
/* p is kept on its side of the glass (changed); r: how wide it is; o: {out} which side that is, kept there from step to step.
   Returns how far it was past it */
function domeKeep(p, r, o) {
  if (domeFar(p) && !(o && o.dmO)) return 0;
  const s = domeS(p); if (o && o.dmO == null) o.dmO = s > 1.0004 ? 1 : 0;
  if (o && o.dmO) { if (DMS.h > 40 || p[1] < DMS.y - 1.5) return 0; const k = DMS.R * sqrt(max(0, 1 - (DMS.h / DMS.H) ** 2)) + r; if (DMS.d < k) { const m = k / DMS.d; p[0] *= m; p[2] *= m; return DMS.d * (m - 1) } return 0 }
  const t = domeS(p, r); if (t <= 1) return 0; const g = (t - 1) * hypot(DMS.d, DMS.h); p[0] /= t; p[2] /= t; if (DMS.h > 30) p[1] = DMS.y + DMS.h / t; return g;
}
/* the way the glass faces there, inwards */
function domeN(p) { domeS(p); const q = DMS, k = q.R * q.R, h = q.h / (q.H * q.H); return norm([-p[0] / k, -h, -p[2] / k]) }
const domeBy = p => !domeFar(p) && domeGap(p) < 6;
/* where the line a-b goes out through the glass: {t 0..1, n: the way it faces, flat}, or null. For claws, arms and whoever is in a monster's hands it is a wall
   like those of the houses (46c wallHit: they flatten against it, they never go in) */
function domeCross(a, b) {
  if (domeFar(b) || domeS(b) <= 1 || domeS(a) > 1) return null; let x = 0, y = 1; for (let i = 0; i < 9; i++) { const m = (x + y) / 2; if (domeS(mix3(a, b, m)) > 1) y = m; else x = m }
  const n = domeN(mix3(a, b, x)), l = hypot(n[0], n[2]) || 1; return {t: x, n: [n[0] / l, 0, n[2] / l]};
}
/* how far somebody reaches from their middle toward the glass: a flying Shrike with its beak, its wings and its claws, and when it tumbles all round */
const domeMid = e => [e.pos[0], e.pos[1] + (isShrike(e) && (wingOf(e).air || wingOf(e).hit) ? flyMid : 0), e.pos[2]];
function domeR(e, p = e.pos) {
  if (!e.mon) return .36; if (!isShrike(e)) return .85; const w = wingOf(e); if (w.hit) return 2; if (!w.air) return .9;
  const n = domeN(p), f = dirOf(e.yaw), a = n[0] * f[0] + n[2] * f[2], b = n[0] * f[2] - n[2] * f[0], k = w.k * (w.dive ? .35 : 1), B = e.anim ? .5 : 0;
  return max(.9, hypot((a < 0 ? 1.85 + B : 1.5) * a, lerp(1, 4, k) * b, lerp(1.6, 3.2, k) * n[1]));
}
/* somebody: stopped, and what speed they had toward it is gone. Gives back how fast they came at it */
function domeBody(e) {
  if (e.by != null && !e.mon || e.hng > 0 || e.hab) return 0; if (domeFar(e.pos) && !e.dmO) return 0;
  const c = domeMid(e), h = c[1] - e.pos[1], r = domeR(e, c), a = [...c]; let g = domeKeep(a, r, e); if (!g) return 0;
  /* (what it is made of stops at once; wings and beak that come round toward the glass push it off softly) */
  const core = min(r, e.mon ? .9 : r), m = core < r && dot(e.vel, domeN(c)) > -1 ? .09 / g : 1, q = m < 1 ? mix3(c, a, m) : a; if (m < 1) domeKeep(q, core, e); e.pos[0] = q[0]; e.pos[1] = q[1] - h; e.pos[2] = q[2];
  const s = e.dmO ? -1 : 1, n = mul(domeN(c), s), v = dot(e.vel, n); if (v < 0) e.vel = madd(e.vel, n, -v); if (e.wv) { const w = e.wv[0] * n[0] + e.wv[1] * n[2]; if (w < 0) { e.wv[0] -= n[0] * w; e.wv[1] -= n[2] * w } }
  e.dmV = max(e.dmV || 0, -v); return max(0, -v);
}
{ const f = worldFall; worldFall = () => { for (const e of G.ents) if (!e.mon || alive(e)) domeBody(e); f() } }

/* ---------- where something touches it ---------- */
/* [x, y, z, when it began, how hard]: the last four, each page's own */
const DOMH = [];
function domeHit(p, k = .5, snd = 1) { const o = DOMH.find(h => T0 - h[3] < .35 && dist(h, p) < 1.2 || T0 - h[3] < .12 && dist(h, p) < 4.5); if (o) { o[4] = max(o[4], min(1.6, k)); return } DOMH.unshift([...p, T0, min(1.6, k)]); DOMH.length = min(DOMH.length, 6); if (snd) sfx('dome', p, .25 + .75 * min(1, k), {}) }
/* a shot that meets nothing else on its way */
function domeShot(p, d) {
  if (!p || !d || domeFar(p) && p[0] * p[0] + p[2] * p[2] < 9e5) return; let a = 0, b = 0; for (let t = 4; t < 160; t += 4) if (domeS(madd(p, d, t)) > 1) { a = t - 4; b = t; break } if (!b) return;
  for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (domeS(madd(p, d, m)) > 1) b = m; else a = m } const q = madd(p, d, a); if (terrainH(q[0], q[2]) > q[1] || sweep(p, q, .03) < .995) return; domeHit(q, .9);
}
/* the glass is right in front of them, within r: a blow they strike now lands on it (the flying one does not dive then: 46f) */
const domeFront = (e, r) => { if (domeFar(e.pos)) return false; const c = domeMid(e), f = dirOf(e.yaw), n = domeN(c); return f[0] * n[0] + f[2] * n[2] < -.4 && domeGap(c) < r };
const DMB = {stab: .3, claw: .4, bash: .42, smash: .42, stomp: .45, grab: .4};
/* claws, beaks, wings, fists and whatever is in a hand: it rings where they strike it, the harder the wider */
const DMJ = ['haL', 'haR', 'tip', 'w003', 'w103'];
function domeBlows(e, dt) {
  const W = e.rig && e.rig.w, J = e.dmJ || (e.dmJ = {}); if (!W || !alive(e)) return;
  /* a blow struck at it always rings it, hard, where it lands */
  const a = e.anim, at = a && DMB[a.n]; if (!at || a.t < (J.bt || 0)) J.b = 0; J.bt = a ? a.t : 0;
  if (at && !J.b && a.t > at * (a.sl || a.len || 1) && domeFront(e, e.mon ? isShrike(e) ? 3.3 : 3 : 1.6)) {
    J.b = 1; J.t = T0 + .3; const c = domeMid(e), H = [W.haL, W.haR].filter(Array.isArray).sort((p, q) => domeGap(p) - domeGap(q))[0] || add(c, [0, 1.3, 0]); domeHit(madd(H, domeN(H), -max(0, domeGap(H))), e.mon ? 1.15 : .6);
  }
  for (const k of DMJ) { const p = W[k]; if (!Array.isArray(p)) continue; const g = domeGap(p), o = J[k]; J[k] = g; if (o == null || g > (e.mon ? .5 : e.hold || e.rh ? .9 : .3)) continue; const v = (o - g) / dt; if (v > (e.mon ? 1.6 : 2.2) && v < 60 && !(J.t > T0)) { J.t = T0 + .16; domeHit(madd(p, domeN(p), -max(0, g)), (e.mon ? .4 : .2) + v / 10) } }
}
/* each frame: who leans on it, what flew into it */
function domeFrame(dt) {
  if (G.phase != 'play') return;
  for (const e of G.ents) {
    if (domeFar(e.pos) || e.dmO) { e.dmT = 0; e.dmJ = null; continue } const c = domeMid(e); if (e.pos[1] === c[1]) c[1] += .9; const gp = domeGap(c); if (gp > 9) { e.dmT = 0; e.dmJ = null; e.dmV = 0; continue } const r = domeR(e, c), on = gp < r + .25; if (gp < 5.5 && dt > 0) domeBlows(e, dt);
    if (on) { const v = max(e.dmV || 0, e.dmT ? 0 : hypot(...e.vel)); if (!e.dmT && v > .4 || (e.dmV || 0) > 3) { const n = domeN(c), h = c[1] - e.pos[1] > 1 ? 0 : e.mon ? 1.1 : 1.25 * sizeOf(e) - .9; domeHit(madd(add(c, [0, h, 0]), n, -gp), (.25 + v / 9 + (e.mon ? .25 : 0)) * (e.mon && v > 6 ? 1.3 : 1)) } e.dmT = 1; if (e === G.me && alive(e)) achGet('e_dome') } else e.dmT = 0; e.dmV = 0;
  }
  if (HV.gate && abs(HV.gate.t) < 9) { if (!HV.gs) { HV.gs = 1; domeHit(HV.gate.p, 1) } } else if (!HV.gate) HV.gs = 0;
  for (const it of G.items) if (it.fly && it.p && !domeFar(it.p)) { if (domeGap(it.p) < .22 && !it.dmT) { it.dmT = 1; domeHit(it.p, .45) } } else if (it.dmT) it.dmT = 0;
}

/* ---------- the helicopter glides through it ---------- */
/* the nearest place of the glass to the helicopter, whichever way it goes and however high: p, how far off it is (t, below 0 once it is out), how much the glass
   answers (k, 0..1); null: nowhere near it. There is no hole: it is in front of the glass, then in it, then behind it, and out there it is lost in the dark */
function domeGate(H = heliAt(G.t)) {
  if (!H || domeFar(H.p)) return null; const t = domeGap(H.p); if (abs(t) > 160) return null; const n = domeN(H.p); let p = madd(H.p, n, -t); for (let i = 0; i < 3; i++) p = madd(p, domeN(p), -domeGap(p));
  return {p, n, t, k: smooth(32, 7, abs(t))};
}
/* what of the helicopter can be seen: 0 none of it. cut: the glass beside it, [x, y, z, d] (54i: what is past it grows dim with how far past it is) */
function domeHeli(H) {
  const g = domeGate(H); if (!g) return {cut: null, k: domeS(H.p) > 1 ? 0 : 1, g: null}; const k = smooth(-150, -12, g.t);
  return {cut: g.t < 40 ? [...g.n, dot(g.n, g.p)] : null, g, k};
}

/* ---------- what it looks like ---------- */
/* As fine as it has to be: no piece of it lies more than three centimetres inside the real one. (In big flat pieces it lay up to 26 m inside it, high up: whoever
   flew against it was in the glass before they were at it.) Its points are worked out on the graphics card from two rows of numbers: the line it stands on, and how
   its arch goes. Drawn in pieces of SEG by BND, only those near enough */
const DOM = {tx: null, L: null, P: null, RN: 120, SEC: 64, BND: 8}; DOM.SEG = DOME.n / DOM.SEC;
const DOM_VS = `uniform highp sampler2D uLn;uniform vec3 uTl;uniform mat4 uVP;out vec3 vP;out vec2 vQ;
void main(){int q=gl_VertexID/6,c=gl_VertexID-q*6,i=int(uTl.x)+q/${DOM.BND}+(c==1||c>3?1:0),j=int(uTl.y)+q%${DOM.BND}+(c==2||c==3||c==5?1:0);
 vec4 a=texelFetch(uLn,ivec2(i%${DOME.n},0),0),r=texelFetch(uLn,ivec2(j,1),0);float h=r.y*(${DOME.top}.-a.y);vP=vec3(a.z*a.x*r.x,a.y+h,a.w*a.x*r.x);vQ=vec2(float(i)*${(TAU / DOME.n * 80).toFixed(7)},h);gl_Position=uVP*vec4(vP,1.);}`;
const DOM_FS = `in vec3 vP;in vec2 vQ;/* along the edge, and metres up */out vec4 o;uniform vec3 uCam,uMe,uMD;uniform float uT,uK,uRch;uniform sampler2D uNo,uD;uniform vec2 uRes;uniform vec3 uPa[5];uniform vec4 uHit[6],uGt;uniform float uHk[6];
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
void main(){vec2 uv=gl_FragCoord.xy/uRes;if(texture(uD,uv).r<gl_FragCoord.z)discard;
 vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=-normalize(vec3(vP.x/1.3225e6,max(vQ.y,0.)/3.9e5,vP.z/1.3225e6));float fc=abs(dot(N,V)),fr=pow(1.-fc,3.);
 float near=smoothstep(uRch,uRch*.12,dist),a=0.;vec3 c=vec3(0);
 /* the glass: the night's colours in bands that wander through it, strongest where you look along it */
 float gq=0.,gg=0.;if(uGt.w>.01){float q=distance(vP,uGt.xyz);gq=sin(q*.62-uT*5.)*exp(-q*.10)*uGt.w*.75;gg=(exp(-q*q*.014)*.55+exp(-q*.12)*.32)*uGt.w;near=max(near,smoothstep(60.,8.,q)*uGt.w*smoothstep(1000.,400.,dist));}
 for(int i=0;i<6;i++)if(uHk[i]>0.){float g=uT-uHit[i].w,q=distance(vP,uHit[i].xyz);if(g>=0.&&g<4.)near=max(near,smoothstep(10.+g*12.,g*6.,q)*min(uHk[i],1.)*smoothstep(4.,2.,g)*smoothstep(190.,90.,dist)*.8);}
 if(near>.001){vec2 m=vec2(vP.x+vP.z*.3,vP.z-vP.x*.3)*.0125+vP.y*vec2(.011,-.008);float n1=texture(uNo,m+uT*vec2(.0011,.0007)).r,n2=texture(uNo,m*2.7+n1*.5-uT*.0016).g,n3=texture(uNo,m*9.).b,t=n1*.95+n2*.32+vP.y*.006;
  float rp=0.,fl=0.;for(int i=0;i<6;i++){if(uHk[i]<=0.)continue;float g=uT-uHit[i].w,d=distance(vP,uHit[i].xyz),f=d-g*(7.5+uHk[i]*3.5);if(g<0.||g>4.||d>60.)continue;float e=uHk[i]*exp(-g*1.25)*exp(-abs(f)*(f>0.?3.2:.7/(.6+uHk[i]*.5)));rp+=sin(f*4.6)*e;fl+=e*.55+uHk[i]*exp(-d*d*2.2/(.5+uHk[i]))*exp(-g*4.)*1.4;}
  rp+=gq*.8;fl+=gg*.55;t+=rp*.18;float ph=fract(t*2.6)*4.;vec3 A=ph<1.?mix(uPa[1],uPa[2],ph):ph<2.?mix(uPa[2],uPa[3],ph-1.):ph<3.?mix(uPa[3],uPa[4],ph-2.):mix(uPa[4],uPa[1],ph-3.);
  float bd=.35+.65*smoothstep(.25,.75,n2),ln=smoothstep(.10,.0,abs(fract(t*5.2)-.5))*smoothstep(.35,.65,n1);
  vec3 g=A*(.10+.72*fr)*bd+A*ln*(.17+.45*fr)*smoothstep(.45,.95,near)+(uPa[1]*1.2+vec3(.05,.07,.10))*fr*.35;
  g+=(A+vec3(.10,.13,.18))*(fl*.9+abs(rp)*.5);
  /* where it stands on the ground */float gb=exp(-max(vQ.y,0.)*1.5);g+=mix(uPa[1],uPa[4],.35+.3*sin(vQ.x))*gb*.28*(.6+.8*n3);
  /* your own warmth on it */float me=distance(vP,uMe);g+=(uPa[4]+uPa[3])*.5*exp(-me*me*.9)*.55;
  /* the moon's glint */vec3 H=reflect(-V,N);g+=vec3(.8,.85,.95)*(pow(max(dot(H,uMD),0.),420.)*.8+pow(max(dot(H,uMD),0.),40.)*.05);
  /* small stars set in it */vec3 q=vP/1.9,k=floor(q);float hs=h3(k);if(hs<.20){vec3 j=vec3(h3(k+7.1),h3(k+3.3),h3(k+9.7))*.7+.15;float r=length(fract(q)-j)*1.9,sz=max(.011+.02*h3(k+1.9),dist*.0013);float tw=.55+.45*sin(uT*(1.3+4.*h3(k+4.4))+hs*90.);float b=exp(-r*r/(sz*sz))*min(1.,(.022*.022)/(sz*sz)*3.)+exp(-r*16.)*.03;g+=mix(vec3(1.,.86,.66),vec3(.7,.85,1.),h3(k+5.5))*b*tw*(1.1+1.8*h3(k+2.2));}
  c+=g*near;a+=(.03+.30*fr+.10*min(fl,1.))*near;}
 o=vec4(c*uK,min(a,.6)*uK);}`;
function domeMesh() {
  const L = domeLine(), N = DOME.n, v = new Float32Array(N * 8); for (let i = 0; i < N; i++) { const a = i / N * TAU; v.set([L.R[i], L.Y[i], cos(a), sin(a)], i * 4) } for (let j = 0; j <= DOM.RN; j++) { const f = lerp(-.0065, PI / 2, j / DOM.RN); v.set([cos(f), sin(f)], (N + j) * 4) }
  DOM.tx = DOM.tx || tex2(N, 2, gl.RGBA32F, {near: 1}); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, DOM.tx); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 2, gl.RGBA, gl.FLOAT, v); DOM.L = L;
  /* (the middle of every piece) */ DOM.C = []; for (let b = 0; b < DOM.RN / DOM.BND; b++) for (let s = 0; s < DOM.SEC; s++) { const a = (s + .5) / DOM.SEC * TAU, f = lerp(-.0065, PI / 2, (b + .5) * DOM.BND / DOM.RN), R = domeTab(L.R, a) * cos(f), y = domeTab(L.Y, a); DOM.C.push([cos(a) * R, y + sin(f) * (DOME.top - y), sin(a) * R]) }
}
/* over the finished scene, after the sky below the world (30-render); nothing at all while you are nowhere near it and nothing glides through */
function domeDraw(S, R, VP, cam) {
  if (S.warm) { DOM.P = DOM.P || prog(DOM_VS, DOM_FS); if (DOM.L !== domeLine()) domeMesh() }
  if (G.phase != 'play' && G.phase != 'over' || S.white) return; const gap = abs(domeGap(cam)), rch = DOME.see, g = HV.gate && HV.gate.k > .01 && dist(HV.gate.p, cam) < 900 ? HV.gate : null, hits = DOMH.filter(q => T0 - q[3] < 4 && dist(q, cam) < 190); if (gap > rch && !g && !hits.length) return;
  DOM.P = DOM.P || prog(DOM_VS, DOM_FS); if (DOM.L !== domeLine()) domeMesh();
  const P = S.post || {}, k = (1 - .85 * clamp(max(P.sense || 0, P.echo || 0, P.th || 0))) * lerp(.3, 1, env.dk) * (P.nv ? .5 : 1), h = new Float32Array(24), hk = new Float32Array(6); hits.forEach((q, i) => { h.set(q.slice(0, 4).map((v, j) => j == 3 ? S.time - (T0 - v) : v), i * 4); hk[i] = q[4] });
  const me = S.me && S.me.pos ? add(S.me.pos, [0, S.me.mon ? 2 : 1.25, 0]) : [0, -999, 0];
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.f2); gl.viewport(0, 0, R.w, R.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(DOM.P.p);
  setU(DOM.P, {uVP: VP, uCam: cam, uMe: me, uMD: env.moonD, uT: S.time, uK: k, uRch: rch, uNo: T(TNoise, 2), uD: T(R.d, 4), uRes: [R.w, R.h], uPa: rimSkyNight().uPa, uHit: h, uHk: hk, uLn: T(DOM.tx, 5), uGt: g ? [...g.p, g.k] : [0, 0, 0, 0]}); gl.bindVertexArray(emptyVAO);
  /* the parts of it that are near enough, one call for each run of them */
  const B = DOM.RN / DOM.BND, per = DOM.SEG * DOM.BND * 6, see = k => { const c = DOM.C[k]; return dist(c, cam) < rch + 85 || g && dist(c, g.p) < 130 || hits.some(q => dist(c, q) < 120) };
  for (let b = 0; b < B; b++) { let from = -1; for (let s = 0; s <= DOM.SEC; s++) { const on = s < DOM.SEC && see(b * DOM.SEC + s); if (on && from < 0) from = s; if (!on && from >= 0) { setU(DOM.P, {uTl: [from * DOM.SEG, b * DOM.BND, 0]}); gl.drawArrays(gl.TRIANGLES, 0, per * (s - from)); ST.dc++; from = -1 } } }
  gl.bindVertexArray(null); gl.disable(gl.BLEND);
}
/* for the sky (31-sky dmap): how much the night sky is a picture on the dome from where the camera is, and how big that is */
const domeSky = cam => [G.phase == 'play' ? smooth(70, 330, cam[1] - (domeFar(cam) ? terrainH(cam[0], cam[2]) : 20)) : 0, WORLD_R, DOME.top, 0];
/* the shape of it about the camera, for the shaders: [how wide, how high, where it stands, near enough to matter] */
const domeU = (cam, far = 60, all) => { if (G.phase != 'play' && G.phase != 'over' || !all && domeFar(cam) || domeGap(cam) > far) return [1, 1, 0, 0]; domeS(cam); return [DMS.R, DMS.H, DMS.y, 1] };
/* whatever moves the camera, it never leaves the dome and never cuts into the glass (owner message 453): the last word on where it is (85 draw) */
function domeCam(c) { if (G.phase != 'play' && G.phase != 'over' || !c || domeFar(c) || domeGap(c) > .42 && domeS(c) <= 1) return c; const p = [...c]; domeKeep(p, .42, {dmO: 0}); return p }
