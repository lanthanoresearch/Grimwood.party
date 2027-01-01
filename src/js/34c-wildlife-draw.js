/* ===== Wild animals: drawing =====
   Loads assets/models/wild.bin (scripts/wildlife/bake.mjs), poses the animals near enough to see (34b) and draws them with
   one small skinned shader: lit like everything else, a coat of short hair up close, plain far away. They cast shadows,
   glow in the creature's heat sight, and their eyes give a light back to whoever holds it (wilEyes).
   Three levels of detail; nothing is posed or drawn past WILD_FAR. */
const WILM_ = {buf: null, kinds: null, parts: [], P: null, D: null, H: null};
const WILD_FAR = () => Q === QUAL.low ? 95 : 150;
/* how many frames apart an animal is posed: d metres off, seen or not. Posing is what animals cost (a phone's processor
   most of all), and nobody can tell for one 30 m off or behind your back. */
const wilStride = (d, seen) => Q === QUAL.low ? (d > 45 || !seen ? 3 : d > 16 ? 2 : 1) : d > 90 || !seen && d > 12 ? 3 : d > 40 ? 2 : 1;
const WILD_BIG = {
  m: {[WBN.nk1]: [1.38, 1, 1.20], [WBN.nk2]: [1.30, 1, 1.16]},
  fawn: {[WBN.nk1]: [.9, .86, .9], [WBN.nk2]: [.95, .84, .95], [WBN.head]: [1.16, 1.06, 1.16], [WBN.earL]: [1.1, 1.1, 1.1], [WBN.earR]: [1.1, 1.1, 1.1]},
};
const wildVS = () => `layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=3)in vec4 aE;layout(location=7)in vec4 aW;layout(location=8)in uvec4 aI;
uniform mat4 uVP;uniform vec4 uB[${WBN.N * 3}];out vec3 vP,vN,vR,vT;out vec4 vC;out float vAO;
void main(){vec4 a=vec4(0),b=vec4(0),c=vec4(0);for(int k=0;k<4;k++){float w=aW[k];if(w<=0.)continue;int i=int(aI[k])*3;a+=uB[i]*w;b+=uB[i+1]*w;c+=uB[i+2]*w;}
 vec4 p=vec4(aP,1.);vP=vec3(dot(a,p),dot(b,p),dot(c,p));vN=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz));
 vec3 t=normalize(vec3(0.,-.55,-1.));t-=aN.xyz*dot(t,aN.xyz);vT=vec3(dot(a.xyz,t),dot(b.xyz,t),dot(c.xyz,t));vR=aP;vC=aE;vAO=aN.w;gl_Position=uVP*vec4(vP,1.);}`;
const wildFS = () => `in vec3 vP,vN,vR,vT;in vec4 vC;in float vAO;out vec4 o;uniform float uTone,uSz,uSpot,uKeep;
${LIT}
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
void main(){
#ifndef DEPTH
 vec3 N=normalize(vN),gN=N,V=normalize(uCam-vP);float d=distance(uCam,vP)*uSz,fur=vC.w,nv=dot(N,V),near=smoothstep(26.,7.,d)*step(.5,fur);/* how much of the coat one dot of the screen covers: detail finer than that would only sparkle (owner message 269) */float px=max(length(dFdx(vR)),length(dFdy(vR)))*uSz,f1=smoothstep(1./900.,1./2400.,px),f2=smoothstep(1./380.,1./1000.,px),f3=smoothstep(1./80.,1./220.,px);
 vec3 A=vC.rgb*vC.rgb*uTone;float R=mix(.12,.82,fur),sp=mix(.5,.035,fur),h=.5;
#ifndef LOWQ
 if(near>0.){/* hair: fine streaks that lie back and down along the body, lighter tips over a darker underside */
  vec3 q=vR*uSz,T=normalize(vec3(0.,-.55,-1.));vec3 s=(q-T*dot(q,T)*.90);h=mix(.5,v3(s*620.),f1)*.55+mix(.5,v3(s*260.+7.),f2)*.45;float cl=mix(.5,v3((q-T*dot(q,T)*.6)*55.),f3),ln=smoothstep(.45,.9,length(vT)*uSz);h=mix(mix(.5,v3(q*430.),f2),h,ln);/* where the coat points straight at you there are only the tips */
  A*=mix(1.,(.72+.56*h)*(.80+.40*cl),near);N=normalize(N+cross(N,vT/max(length(vT),1e-4))*(h-.5)*.40*near*ln);
  }
#endif
 if(uSpot>0.&&fur>.5){vec3 q=vR*vec3(0.,17.,15.);q.y+=floor(q.z)*.5;vec2 c=fract(q.yz)-.5;A=mix(A,vec3(.45,.40,.33),uSpot*smoothstep(.24,.14,length(c+(v3(floor(q)*3.1)-.5)*.3))*smoothstep(.60,.68,vR.y)*smoothstep(.27,.18,vR.z)*step(vR.y,.92));}
 /* a coat is darkest along the back and pale underneath, and the light under a body is thin: it reads as round even in flat light */
 A*=mix(1.,mix(1.14,.66,smoothstep(-.05,.95,gN.y)),step(.5,fur));float ao=mix(.35,1.,vAO)*mix(.55,1.,smoothstep(-.9,.5,gN.y));
 vec3 c=lit(vP,N,gN,A,R,ao,.08*fur,sp);
 /* soft edge: the outermost hairs catch a little of the sky and the moon behind, never brighter than the wood round them */
 float ri=pow(1.-min(abs(nv),1.),3.)*fur;c+=(uAmU*.12+uSunC*wxMoon(vP)*max(0.,dot(-V,uSunD))*.04)*A*ri;
 o=vec4(c,1.);
#endif
}`;
const wildHS = () => `in vec3 vP,vN,vR,vT;in vec4 vC;in float vAO;out vec4 o;uniform float uHot,uStir,uWarm;uniform vec3 uCam;uniform sampler2D uDp;uniform float uThru;uniform vec2 uRs,uNF;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){float zf=lin(gl_FragCoord.z);float zs=lin(texture(uDp,gl_FragCoord.xy/uRs).r);if(zs>uThru&&zf>zs+.22+zf*.012)discard;
 float leg=smoothstep(.5,.15,vR.y*uHot),h=mix(.52,.33,leg);if(vC.w<.5)h=.85;/* a thick coat keeps the warmth in: the face and eyes are the hottest, the legs cool */
 vec3 N=normalize(vN),V=normalize(uCam-vP);o=vec4(vec3(h*uWarm*(.78+.22*abs(dot(N,V)))),1.);if(uStir>0.)o=${echoOut('uStir', 'N')};}`;

/* called while the game loads its meshes, and again after a lost graphics context */
function wilBuild() {
  const low = Q === QUAL.low ? 'LOWQ' : '';
  WILM_.P = prog(wildVS(), wildFS(), low); WILM_.D = prog(wildVS(), wildFS(), 'DEPTH'); WILM_.H = prog(wildVS(), wildHS()); WILM_.parts = []; WILM_.kinds = null;
  const up = b => {
    WILM_.buf = b; const n = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), D0 = 4 + n;
    WILM_.parts = J.parts.map(([vo, vn, io, cnt]) => {
      const va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(va);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, D0 + vo, vn * 28), gl.STATIC_DRAW);
      for (const [l, s, t, nz, o] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [3, 4, gl.UNSIGNED_BYTE, true, 16], [7, 4, gl.UNSIGNED_BYTE, true, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, t, nz, 28, o) }
      gl.enableVertexAttribArray(8); gl.vertexAttribIPointer(8, 4, gl.UNSIGNED_BYTE, 28, 20);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, D0 + io, cnt * 2), gl.STATIC_DRAW); gl.bindVertexArray(null);
      return {va, n: cnt};
    });
    WILM_.kinds = J.kinds;
  };
  if (WILM_.buf) up(WILM_.buf);
  else loadBin('assets/models/wild.bin' + (location.protocol == 'file:' ? '' : '?v=2')).then(b => fenced('wild meshes', up, b)).catch(e => oops('wild meshes', e));   // no meshes: no animals to see, nothing else changes
  wilLifeBuild();
}

/* poses the animals near the camera: what the mind says (34-wildlife) into what the body does */
function wilRigs(dt) {
  const cam = CAMV.pos || [0, 0, 0], far = WILD_FAR(), t = max(G.t, wlfNow()), D = CAMV.D || [0, 0, 0], cx = D[0], cz = D[2];   // D: the way the camera looks
  for (const g of WIL.g) {
    if (!g) continue; const stare = g.awake && g.D > 0 && t > g.tf && t < g.tf + g.D;
    for (const q of g.an) {
      const o = q.o, d = q.ok ? hypot(o.x - cam[0], o.z - cam[2]) : 1e9; q.d = d; if (!(d <= far + 15)) {/* (nor one whose place is no number) */ q.rig = null; continue }
      const K = WILD_SP[q.c.k]; let first = 0;
      if (!q.rig) { q.rig = new WildRig(q.c.k, {sc: q.c.sc, big: {...(WILD_BIG[q.c.sex] || {})}, leg: q.c.sex == 'fawn' ? 1.1 : 1, seed: g.i * 7 + q.a}); q.vy = o.yaw; first = 1; q.sk = 0 }
      /* far ones, and those behind the camera, less often; never more than a tenth of a second at once */
      q.sk += dt; const sees = d < 6 || (o.x - cam[0]) * cx + (o.z - cam[2]) * cz > -2;
      if (!first && q.sk + dt < .1 && (frameNo + q.a) % wilStride(d, sees)) continue; const h = min(q.sk || dt, .1); q.sk = 0;
      const flee = o.act == 'flee' && o.v > .3, dy = wrapA(o.yaw - q.vy), mx = (flee ? 7.5 : o.v > .05 ? 2.4 : 1.2) * h, oy = q.vy; q.vy += clamp(dy * (1 - exp(-(flee ? 12 : 5) * h)), -mx, mx);
      const late = h3(q.a, g.tf * 4 | 0, 3) * .6, up = stare && t > g.tf + late, R = q.rig, I = q.I = q.I || {gy: (x, z) => terrainH(x, z) + .6 * snowQ(x, z)};
      I.x = o.x; I.z = o.z; I.yaw = q.vy; I.v = o.v; I.flee = o.act == 'flee' && o.leg && o.leg.t1 - g.c > .8; I.yr = clamp((q.vy - oy) / max(h, .001), -4, 4);
      I.alert = up || o.act == 'back' ? 1 : flee ? .6 : o.act == 'look' ? .75 : 0; I.feed = up || o.v > .15 ? 0 : o.act == 'graze' ? 1 : 0;
      I.chew = up ? 0 : o.act == 'graze' ? .8 : o.act == 'chew' ? 1 : 0; I.flag = q.c.k == 'deer' ? (flee ? 1 : up ? .12 : o.act == 'back' && t - g.t < 24 ? .35 * smooth(.6, .9, sin(t * 1.3 + q.a)) : 0) : 0;
      I.look = null; I.gz = 0;
      if (up && g.w.length) I.look = [g.w[0] / 10, terrainH(g.w[0] / 10, g.w[1] / 10) + .6, g.w[1] / 10];      // where the noise came from
      else if (up) { const e = G.ents.find(e => e.id == g.w); if (e) I.look = [e.pos[0], e.pos[1] + (e.mon ? 2.6 : 1.5), e.pos[2]] }
      else if (o.act == 'back') I.look = [g.x[0] / 10, terrainH(g.x[0] / 10, g.x[1] / 10) + 1.2, g.x[1] / 10];
      else if (o.act == 'look') I.gz = 1.3 * sin(t * .23 + q.a * 2 + g.i) * smooth(.1, .6, abs(sin(t * .31 + q.a)));
      else if (o.act == 'graze') I.gz = .7 * sin(t * .35 + q.a * 2.1);
      /* somebody had a hand on it: it lashes out behind and is off */
      const kt = g.k && o.act == 'flee' ? g.c - g.t : 9; if (kt < .05) q.kd = 0; if (kt < .5 && !q.kd) { const e = G.ents.find(e => e.id == g.w); q.kd = e && cos(atan2(e.pos[0] - o.x, e.pos[2] - o.z) - q.vy) > .35 ? .35 : 1 } I.kick = kt < .5 ? q.kd * sin(PI * clamp(kt / .42)) : 0;
      R.update(I, h);
      if (d < 60) wilSteps(q, R, d, flee);
    }
  }
}
/* one pass. vp: the view; see(x, y, z, r): is it in it; far: metres from c; stir(animal, metres): how strong it stands in
   the Pale One's sight (87c-echo), 0 leaves it out */
function wilDraw(P, vp, LU, see, c, far, stir) {
  if (!WILM_.kinds || !wilOn()) return; let on = 0;
  const main = P === WILM_.P, low = Q === QUAL.low;
  for (const g of wilShown()) if (g && g.awake) for (const q of g.an) {
    if (!q.rig || !q.ok || !q.rig.feet || stir && q.lie) continue; const o = q.o, y = terrainH(o.x, o.z), k = WILD_SP[q.c.k].nk[0][1] / .8 * q.c.sc, d = dist([o.x, y, o.z], c);
    if (d > far || !see(o.x, y + .8 * k + max(0, q.rig.yb || 0), o.z, 1.5 * k)) continue;
    const sk = stir ? stir(q, d) : 0; if (stir && sk < .02) continue;
    if (!on) { gl.useProgram(P.p); if (LU) setU(P, LU); setU(P, {uVP: vp}); on = 1 }
    const K = WILM_.kinds[q.c.k], z = d / k, lod = main && !low ? (z < 16 ? 0 : z < 48 ? 1 : 2) : main ? (z < 7 ? 0 : z < 26 ? 1 : 2) : z < 30 ? 1 : 2;
    setU(P, {uB: q.rig.B, uTone: q.c.tone * (q.c.k == 'fox' ? .58 : 1), uSz: 1 / max(k, .3), uSpot: q.c.sex == 'fawn' ? .35 : 0, uHot: 1 / k, uStir: sk, uWarm: wilWarmth(q)});
    const part = i => { const m = WILM_.parts[i]; gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += m.n / 3 };
    part(K.lod[lod]); if (q.c.sex == 'm' && K.ant) part(K.ant[lod < 1 ? 0 : 1]);
  }
  /* the owl on its perch (34d) */
  const O = WLF.sit; if (O && !stir && WILM_.kinds.owl) {
    const d = dist(O.p, c), z = d / .5; if (d < min(far, 90) && see(O.p[0], O.p[1] + .25, O.p[2], .5)) {
      if (!on) { gl.useProgram(P.p); if (LU) setU(P, LU); setU(P, {uVP: vp}); on = 1 }
      setU(P, {uB: O.B, uTone: 1, uSz: 2, uSpot: 0, uHot: 2, uWarm: 1}); const m = WILM_.parts[WILM_.kinds.owl.lod[main ? (z < (low ? 8 : 20) ? 0 : z < 60 ? 1 : 2) : 1]]; gl.bindVertexArray(m.va); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); ST.dc++; ST.tri += m.n / 3;
    }
  }
  if (on) gl.bindVertexArray(null);
}
/* a night animal's eyes send light straight back: bright only for the one who holds it, and for a moment as the head turns */
function wilEyes(cam, src, parts) {
  if (!wilOn()) return;
  for (const g of WIL.g) if (g && g.awake) for (const q of g.an) {
    const R = q.rig; if (!R || !R.w.eyes || q.d > 90) continue;
    const c = q.c.k == 'fox' ? [.75, 1, .55] : q.c.k == 'rabbit' ? [1, .42, .3] : q.c.k == 'coon' ? [1, .9, .45] : [.85, 1, .72];
    for (let i = 0; i < 2; i++) {
      const p = R.w.eyes[i], fw = R.w.fw, to = norm(sub(cam, p)), s = i ? -1 : 1, X = cross([0, 1, 0], fw), ax = norm(add(mul(fw, .72), mul(X, s * .69))), f = dot(to, ax); if (f < .25) continue;   // eyes look half sideways
      let v = 0; for (const l of src) { const L = sub(p, l.p), n = len(L) || 1, on = l.d ? smooth(.90, .985, dot(mul(L, 1 / n), l.d)) : n < 14 ? .5 : 0; v = max(v, on * l.w * smooth(85, 12, n)) }
      v *= smooth(.25, .75, f) * (frac(T0 * .13 + q.a * .37 + g.i * .21) < .025 ? 0 : 1); if (v < .02) continue;
      const d = dist(p, cam), K = lerp(1.1, 2.2, smooth(6, 30, d)); parts.push({p: madd(p, to, .02), s: (.009 + d * .0009) * (q.c.k == 'deer' ? 1.1 : .8), t: 0, c: [K * v * c[0], K * v * c[1], K * v * c[2], 1]});   // (two small points that give the light back, not two lamps: owner message 269)
    }
  }
}
/* the creature's heat sight: a warm patch each, so they read at any distance (bodies near by: wilDraw with the heat program) */
function wilHeat(glow, cam) {
  if (!wilOn()) return;
  for (const g of WIL.g) if (g && g.awake) for (const q of g.an) {
    if (!q.ok) continue; const k = WILD_SP[q.c.k].nk[0][1] / .8 * q.c.sc, p = [q.o.x, terrainH(q.o.x, q.o.z) + .75 * k + max(0, q.rig && q.rig.yb || 0), q.o.z], d = dist(p, cam), w = smooth(14, 30, d); if (w <= 0) continue;
    glow(p, .42 * k * max(1, d / 40), .40 * w, 1.05);
  }
}
