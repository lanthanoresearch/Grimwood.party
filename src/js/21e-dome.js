/* ===== The dome over the world (owner message 447) =====
   A shell of clear glass stands on the land all along the edge of the world, a step or three inside the lip, and arches over the middle, more than six
   hundred metres up. From the woods nothing gives it away; near it you see it: the night's own colours (31e) running through it as through a soap film, small
   stars set in it, and the sky beyond shows through. Nothing goes in and nothing comes out: people, creatures, bodies, bullets and whatever is thrown stop at it,
   and it rings and ripples where they touch it. Only the helicopter (54h) glides through it: the glass lights up and ripples round it, and what is past the
   glass is gone from sight.
   Everything is worked out from the line of the edge (21c) and the seed, so every page has the same dome; nothing of it goes over the wire.
   The stars and the clouds are on it: seen from the ground they are where they always were, and who flies up comes nearer to them (31-sky dmap). The
   moon and the sun are far outside (owner message 448). */
const DOME = {top: 640, n: 2048, off: .35, low: 62, high: 260};
let DOML = null;
function domeLine() {
  if (DOML && DOML.w === RIML && DOML.sd === SEED) return DOML;
  const L = rimLine(), N = DOME.n, R = new Float32Array(N), Y = new Float32Array(N), r0 = new Float32Array(N), y0 = new Float32Array(N), at = i => (i + N * 4) % N;
  for (let i = 0; i < N; i++) { const a = i / N * TAU, c = cos(a), s = sin(a); let m = 0; for (let k = -6; k <= 6; k++) m = min(m, rimAt(L.inn, a + k * .0011)); r0[i] = rimR(c * WORLD_R, s * WORLD_R) + m - DOME.off; }
  for (let i = 0; i < N; i++) { let v = 1e9, s = 0; for (let k = -2; k <= 2; k++) v = min(v, r0[at(i + k)]); for (let k = -3; k <= 3; k++) s += r0[at(i + k)]; R[i] = min(v, s / 7); }
  for (let i = 0; i < N; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += R[at(i + k)]; r0[i] = s / 5 - .1; }
  for (let i = 0; i < N; i++) { const a = i / N * TAU; y0[i] = terrainH(cos(a) * r0[i], sin(a) * r0[i]); }
  for (let i = 0; i < N; i++) { let s = 0; for (let k = -3; k <= 3; k++) s += y0[at(i + k)]; Y[i] = s / 7; }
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
function domeGap(p) { const s = domeS(p), q = DMS; return (1 - s) * s / max(1e-6, hypot(q.d / (q.R * q.R), q.h / (q.H * q.H))) }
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
/* somebody: stopped, and what speed they had toward it is gone */
function domeBody(e) {
  if (e.by != null && !e.mon || e.hng > 0 || e.hab) return; const r = e.mon ? isShrike(e) ? .9 : .85 : .34, g = domeKeep(e.pos, r, e); if (!g) return;
  const n = domeN(e.pos), v = dot(e.vel, n) * (e.dmO ? -1 : 1); if (v < 0) e.vel = madd(e.vel, n, -v * (e.dmO ? -1 : 1)); if (e.wv) { const w = (e.wv[0] * n[0] + e.wv[1] * n[2]) * (e.dmO ? -1 : 1); if (w < 0) { const k = w * (e.dmO ? -1 : 1); e.wv[0] -= n[0] * k; e.wv[1] -= n[2] * k } }
  e.dmV = max(e.dmV || 0, -v);
}
{ const f = worldFall; worldFall = () => { for (const e of G.ents) if (!e.mon || alive(e)) domeBody(e); f() } }

/* ---------- where something touches it ---------- */
/* [x, y, z, when it began, how hard]: the last four, each page's own */
const DOMH = [];
function domeHit(p, k = .5, snd = 1) { const o = DOMH.find(h => T0 - h[3] < .35 && dist(h, p) < 1.2); if (o) { o[4] = max(o[4], k); return } DOMH.unshift([...p, T0, min(1, k)]); DOMH.length = min(DOMH.length, 4); if (snd) sfx('dome', p, .25 + .75 * min(1, k), {}) }
/* a shot that meets nothing else on its way */
function domeShot(p, d) {
  if (!p || !d || domeFar(p) && p[0] * p[0] + p[2] * p[2] < 9e5) return; let a = 0, b = 0; for (let t = 4; t < 160; t += 4) if (domeS(madd(p, d, t)) > 1) { a = t - 4; b = t; break } if (!b) return;
  for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (domeS(madd(p, d, m)) > 1) b = m; else a = m } const q = madd(p, d, a); if (terrainH(q[0], q[2]) > q[1] || sweep(p, q, .03) < .995) return; domeHit(q, .9);
}
/* each frame: who leans on it, what flew into it */
function domeFrame(dt) {
  if (G.phase != 'play') return;
  for (const e of G.ents) {
    if (domeFar(e.pos) || e.dmO) { e.dmT = 0; continue } const r = e.mon ? 1 : .42, on = domeGap(add(e.pos, [0, .9, 0])) < r + .25;
    if (on) { const v = max(e.dmV || 0, e.dmT ? 0 : hypot(...e.vel)); if (!e.dmT && v > .4 || (e.dmV || 0) > 3) { const n = domeN(e.pos), h = e.mon ? 2 : 1.25 * sizeOf(e); domeHit(madd(add(e.pos, [0, h, 0]), n, -r), min(1, .25 + v / 9 + (e.mon ? .25 : 0))) } e.dmT = 1; if (e === G.me && alive(e)) achGet('e_dome') } else e.dmT = 0; e.dmV = 0;
  }
  if (HV.gate && abs(HV.gate.t) < 9) { if (!HV.gs) { HV.gs = 1; domeHit(HV.gate.p, 1) } } else if (!HV.gate) HV.gs = 0;
  for (const it of G.items) if (it.fly && it.p && !domeFar(it.p)) { if (domeGap(it.p) < .22 && !it.dmT) { it.dmT = 1; domeHit(it.p, .45) } } else if (it.dmT) it.dmT = 0;
}

/* ---------- the helicopter glides through it ---------- */
/* where the helicopter's way meets the glass, how far off it is (t), and how much the glass answers (k, 0..1); null: nowhere near it */
function domeGate(H = heliAt(G.t)) {
  if (!H) return null; const v = hypot(H.v[0], H.v[2]); if (v < 4) return null; const d = [H.v[0] / v, 0, H.v[2] / v], s0 = domeS(H.p) > 1, f = t => domeS(madd(H.p, d, t)) > 1;
  const out = d[0] * H.p[0] + d[2] * H.p[2] > 0; let a = null; for (let t = 0; t < 420; t += 12) { if (f(t) != s0) { a = [t - 12, t]; break } if (f(-t) != s0) { a = [-t + 12, -t]; break } } if (!a) return null;
  let [x, y] = a; for (let i = 0; i < 12; i++) { const m = (x + y) / 2; if (f(m) == s0) x = m; else y = m } const t = x, past = -t;
  return {p: madd(H.p, d, t), t, out, past: s0, k: t > 0 ? smooth(70, 12, t) : 1 - smooth(14, 90, past)};
}
/* what of the helicopter can be seen: 0 none of it. HV.cut: the plane that ends it, [x, y, z, d] (54i) */
function domeHeli(H) {
  const g = domeGate(H), n = g && domeN(g.p); if (!g) return {cut: null, k: domeS(H.p) > 1 ? 0 : 1, g: null};
  const N = norm([n[0], 0, n[2]]), c = dot(N, g.p); return {cut: [...N, c], g, k: dot(N, H.p) > c - 11.5 ? 1 : 0};
}

/* ---------- what it looks like ---------- */
const DOM_ROW = [-.0065, 0, .0011, .0026, .005, .008, .013, .02, .03, .043, .06, .085, .12, .165, .22, .29, .37, .46, .56, .66, .75, .83, .895, .945, .977, .994, 1], DOM_SEC = 64, DOM_SEG = 12;
const DOM = {va: null, L: null, P: null};
const DOM_VS = `layout(location=0)in vec3 aP;layout(location=1)in vec2 aQ;uniform mat4 uVP;out vec3 vP;out vec2 vQ;void main(){vP=aP;vQ=aQ;gl_Position=uVP*vec4(aP,1.);}`;
const DOM_FS = `in vec3 vP;in vec2 vQ;/* along the edge, up: metres */out vec4 o;uniform vec3 uCam,uMe,uMD;uniform float uT,uK,uRch;uniform sampler2D uNo,uD;uniform vec2 uRes;uniform vec3 uPa[5];uniform vec4 uHit[4],uGt;uniform float uHk[4],uCl;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
void main(){vec2 uv=gl_FragCoord.xy/uRes;if(texture(uD,uv).r<gl_FragCoord.z)discard;
 vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 N=-normalize(vec3(vP.x/1.3225e6,max(vQ.y,0.)/3.9e5,vP.z/1.3225e6));float fc=abs(dot(N,V)),fr=pow(1.-fc,3.);
 float near=smoothstep(uRch,uRch*.12,dist),a=0.;vec3 c=vec3(0);
 /* the glass: the night's colours in bands that wander through it, strongest where you look along it */
 float gq=0.,gg=0.;if(uGt.w>.01){float q=distance(vP,uGt.xyz);gq=sin(q*.62-uT*5.)*exp(-q*.10)*uGt.w*.75;gg=(exp(-q*q*.014)*.55+exp(-q*.12)*.32)*uGt.w;near=max(near,smoothstep(60.,8.,q)*uGt.w*smoothstep(1000.,400.,dist));}
 if(near>.001){vec2 m=vec2(vP.x+vP.z*.3,vP.z-vP.x*.3)*.0125+vP.y*vec2(.011,-.008);float n1=texture(uNo,m+uT*vec2(.0011,.0007)).r,n2=texture(uNo,m*2.7+n1*.5-uT*.0016).g,n3=texture(uNo,m*9.).b,t=n1*.95+n2*.32+vQ.y*.006;
  float rp=0.,fl=0.;for(int i=0;i<4;i++){if(uHk[i]<=0.)continue;float g=uT-uHit[i].w,d=distance(vP,uHit[i].xyz),f=d-g*8.5;if(g<0.||g>3.2)continue;float e=uHk[i]*exp(-g*1.5)*exp(-abs(f)*(f>0.?3.2:.85));rp+=sin(f*5.2)*e;fl+=e*.5+uHk[i]*exp(-d*d*2.2)*exp(-g*4.)*1.4;}
  rp+=gq*.8;fl+=gg*.55;t+=rp*.18;float ph=fract(t*2.6)*4.;vec3 A=ph<1.?mix(uPa[1],uPa[2],ph):ph<2.?mix(uPa[2],uPa[3],ph-1.):ph<3.?mix(uPa[3],uPa[4],ph-2.):mix(uPa[4],uPa[1],ph-3.);
  float bd=.35+.65*smoothstep(.25,.75,n2),ln=smoothstep(.10,.0,abs(fract(t*5.2)-.5))*smoothstep(.35,.65,n1);
  vec3 g=A*(.055+.75*fr)*bd+A*ln*(.10+.5*fr)+(uPa[1]*1.2+vec3(.05,.07,.10))*fr*.35;
  g+=(A+vec3(.10,.13,.18))*(fl*.9+abs(rp)*.5);
  /* the clouds are on it: shreds of mist that lie in the glass, lit by the moon */float mi=smoothstep(.52-.3*uCl,.95-.25*uCl,texture(uNo,m*.31+uT*.0009).r*.6+texture(uNo,m*1.3-uT*.0013).g*.3+n3*.14)*smoothstep(2.,26.,vQ.y);g=g*(1.-mi*.55)+vec3(.045,.053,.07)*mi*(.6+.7*n2);a+=mi*(.16+.3*uCl)*near;
  /* where it stands on the ground */float gb=exp(-max(vQ.y,0.)*1.5);g+=mix(uPa[1],uPa[4],.35+.3*sin(vQ.x*.07))*gb*.28*(.6+.8*n3);
  /* your own warmth on it */float me=distance(vP,uMe);g+=(uPa[4]+uPa[3])*.5*exp(-me*me*.9)*.55;
  /* the moon's glint */vec3 H=reflect(-V,N);g+=vec3(.8,.85,.95)*(pow(max(dot(H,uMD),0.),420.)*.8+pow(max(dot(H,uMD),0.),40.)*.05);
  /* small stars set in it */vec3 q=vP/1.9,k=floor(q);float hs=h3(k);if(hs<.20){vec3 j=vec3(h3(k+7.1),h3(k+3.3),h3(k+9.7))*.7+.15;float r=length(fract(q)-j)*1.9,sz=max(.011+.02*h3(k+1.9),dist*.0013);float tw=.55+.45*sin(uT*(1.3+4.*h3(k+4.4))+hs*90.);float b=exp(-r*r/(sz*sz))*min(1.,(.022*.022)/(sz*sz)*3.)+exp(-r*16.)*.03;g+=mix(vec3(1.,.86,.66),vec3(.7,.85,1.),h3(k+5.5))*b*tw*(1.1+1.8*h3(k+2.2));}
  c+=g*near;a+=(.03+.30*fr+.10*min(fl,1.))*near;}
 o=vec4(c*uK,min(a,.6)*uK);}`;
function domeMesh() {
  const L = domeLine(), M = DOM_SEC * DOM_SEG, K = DOM_ROW.length, v = new Float32Array((M + 1) * K * 5), ix = []; let n = 0;
  for (let i = 0; i <= M; i++) { const a = i / M * TAU, R = domeTab(L.R, a), y = domeTab(L.Y, a), H = DOME.top - y, c = cos(a), s = sin(a), arc = (i > M / 2 ? i - M : i) / M * TAU * R; for (const f of DOM_ROW) { const r = R * sqrt(max(0, 1 - f * f)); v.set([c * r, y + f * H, s * r, arc, f * H], n); n += 5 } }
  /* (in strips of its own, one for each part of the way round, so that only what is near is drawn) */
  for (let s = 0; s < DOM_SEC; s++) for (let i = s * DOM_SEG; i < (s + 1) * DOM_SEG; i++) for (let j = 0; j < K - 1; j++) { const a = i * K + j, b = a + K; ix.push(a, b, a + 1, a + 1, b, b + 1) }
  if (DOM.va) { gl.deleteVertexArray(DOM.va); gl.deleteBuffer(DOM.vb); gl.deleteBuffer(DOM.ib) }
  DOM.va = gl.createVertexArray(); gl.bindVertexArray(DOM.va); DOM.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, DOM.vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); DOM.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, DOM.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12); gl.bindVertexArray(null); DOM.L = L; DOM.per = ix.length / DOM_SEC;
}
/* over the finished scene, after the sky below the world (30-render); nothing at all while you are nowhere near it and nothing glides through */
function domeDraw(S, R, VP, cam) {
  if (S.warm) { DOM.P = DOM.P || prog(DOM_VS, DOM_FS); if (DOM.L !== domeLine()) domeMesh() }
  if (G.phase != 'play' && G.phase != 'over' || S.white) return; const gap = abs(domeGap(cam)), rch = lerp(DOME.low, DOME.high, smooth(40, 260, cam[1] - DMS.y)), g = HV.gate && HV.gate.k > .01 && dist(HV.gate.p, cam) < 900 ? HV.gate : null; if (gap > rch && !g) return;
  DOM.P = DOM.P || prog(DOM_VS, DOM_FS); if (DOM.L !== domeLine()) domeMesh();
  const P = S.post || {}, k = (1 - .85 * clamp(max(P.sense || 0, P.echo || 0, P.th || 0))) * lerp(.3, 1, env.dk) * (P.nv ? .5 : 1), h = new Float32Array(16), hk = new Float32Array(4); DOMH.forEach((q, i) => { h.set(q.slice(0, 4).map((v, j) => j == 3 ? S.time - (T0 - v) : v), i * 4); hk[i] = T0 - q[3] < 3.2 ? q[4] : 0 });
  const me = S.me && S.me.pos ? add(S.me.pos, [0, S.me.mon ? 2 : 1.25, 0]) : [0, -999, 0];
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.f2); gl.viewport(0, 0, R.w, R.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(DOM.P.p);
  setU(DOM.P, {uVP: VP, uCam: cam, uMe: me, uMD: env.moonD, uT: S.time, uK: k, uRch: rch, uNo: T(TNoise, 2), uD: T(R.d, 4), uRes: [R.w, R.h], uPa: rimSkyNight().uPa, uHit: h, uHk: hk, uCl: clamp(1 - (WX.mv ?? 1)), uGt: g ? [...g.p, g.k] : [0, 0, 0, 0]}); gl.bindVertexArray(DOM.va);
  /* the parts of it that are near enough, one call for each run of them */
  const see = s => { const a = (s + .5) / DOM_SEC * TAU, R_ = domeTab(DOM.L.R, a), t = [cos(a) * R_, 0, sin(a) * R_], near = w => hypot(w[0] - t[0], w[2] - t[2]); return near(cam) < rch + 75 || cam[1] - DMS.y > 180 && gap < rch || g && near(g.p) < 90 }; let from = -1;
  for (let s = 0; s <= DOM_SEC; s++) { const on = s < DOM_SEC && see(s); if (on && from < 0) from = s; if (!on && from >= 0) { gl.drawElements(gl.TRIANGLES, DOM.per * (s - from), gl.UNSIGNED_SHORT, DOM.per * from * 2); ST.dc++; from = -1 } }
  gl.bindVertexArray(null); gl.disable(gl.BLEND);
}
/* for the sky (31-sky dmap): how much the night sky is a picture on the dome from where the camera is, and how big that is */
const domeSky = cam => [G.phase == 'play' ? smooth(70, 330, cam[1] - (domeFar(cam) ? terrainH(cam[0], cam[2]) : 20)) : 0, WORLD_R, DOME.top, 0];
