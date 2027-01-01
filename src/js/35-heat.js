/* ===== The creature's sight: red night vision with heat on top =====
   Its normal sight is plain night sight, like a person's. Its special sight (Q / the eye button) is layered:
   - night vision: the dark world amplified into a clear, grainy picture in deep reds, with a little local contrast
     and the outlines of near things drawn from the depth buffer, so trunks, ground and props read in the dark;
   - heat on top: living warm things, fire and heat stand out orange through yellow to white;
   - bright lights blind it: torches, lamps, fires, flashlights, muzzle flashes and the infrared beams of people's
     night-vision goggles bloom white, and looking into them washes the view out, with a short recovery after
     looking away (monSightTick: glare, from the lights in view).
   Heat is rendered per object into its own buffer (RTs.mk, half resolution, red channel 0..1), not guessed from the
   final colours:
   - people: a per-region heat from the body shader's own clothing fields: bare skin hottest (the face most), then the
     torso through clothing, cooler limbs, boots coldest; it fades over minutes after death. heatOf(e) (outfits that hide
     your heat, from the people stream) multiplies head/torso/limbs when it exists.
   - the creature itself and other creatures: warm, less than a person.
   - fire: torches, campfires and lamps burn white-hot; flashlight bulbs are warm.
   - fresh blood and the warm spots where someone sat or lay glow and cool over time.
   Occlusion uses the scene's depth, so you see heat through gaps in the leaves but not through trunks or hills.
   Costs nothing while the sight is off. */

/* GLSL used by the final pass (30-render FNF). A function so it can be read before this file has run. */
function heatGLSL() {
  return `
uniform sampler2D uD,uBa;uniform vec2 uNF;uniform float uNvG,uGlare;
/* the palette: 0..~.48 the cold world from black through deep red to red; above that heat, orange, yellow, white */
vec3 redSight(float t){t=clamp(t,0.,1.);
 vec3 c=mix(vec3(0.),vec3(.055,.002,.001),smoothstep(.0,.1,t));
 c=mix(c,vec3(.25,.012,.005),smoothstep(.08,.26,t));c=mix(c,vec3(.62,.05,.018),smoothstep(.24,.46,t));
 c=mix(c,vec3(1.,.30,.035),smoothstep(.46,.6,t));c=mix(c,vec3(1.15,.75,.16),smoothstep(.6,.8,t));
 return mix(c,vec3(1.3,1.25,1.1),smoothstep(.8,1.,t));}
/* the scene's average brightness (with exposure), from the coarsest bloom level: night-vision gain follows it */
float nvAvg(){float av=0.;for(int i=0;i<5;i++){vec2 q=vec2(.5)+vec2(i==1?-.3:i==2?.3:0.,i==3?-.28:i==4?.28:0.);av+=dot(texture(uBa,q).rgb,vec3(.3,.5,.2));}return av*uEx/5.;}
float sLz(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
vec3 monSight(vec3 c,vec2 u){
 /* night vision: amplify (uNvG keeps moonlit or sky-lit ground in the middle of the range, clear or overcast),
    compress, and sharpen against the blurred picture so shapes stand out */
 float L0=dot(c,vec3(.3,.5,.2)),B0=dot(texture(uB,u).rgb*uEx,vec3(.3,.5,.2));
 /* the eyes' own gain: the scene's average (the coarsest bloom level) is pulled toward the middle, so a dark forest
    floor still reads, while a fire or torch in view turns the rest of the view down, and being dazzled more so */
 float ag0=clamp(.45/max(nvAvg()*uNvG,1e-4),.1,4.),ag=ag0*(1.-.6*uGlare);
 float l=L0*uNvG*ag,lb=B0*uNvG*ag;
 float w=1.-exp(-l*1.5),wb=1.-exp(-lb*1.5),det=clamp(w+(w-wb)*.7,0.,1.);
 /* outlines of near things, from depth; the sky stays dim so the world is what stands out */
 vec2 px=1./uRes;float zr=texture(uD,u).r,z=sLz(zr),e=0.;
 for(int i=0;i<4;i++){vec2 o=vec2(i==0?1.5:i==1?-1.5:0.,i==2?1.5:i==3?-1.5:0.)*px;e=max(e,abs(sLz(texture(uD,u+o).r)-z));}
 float edge=smoothstep(.2,.6,e/z)*smoothstep(40.,10.,z);
 float T=.03+.37*pow(det,.75)+edge*.04*(1.-det);
 if(zr>=1.)T*=.36;
 /* heat: red = warm bodies, blood, warm spots and the hot core of a flame; green = the warm air round a fire.
    The buffer is half resolution, so a small tent filter keeps silhouettes soft */
 vec2 hp=1./vec2(textureSize(uM,0));
 vec2 h2=(2.*texture(uM,u).rg+texture(uM,u+hp*vec2(.9,.9)).rg+texture(uM,u+hp*vec2(-.9,.9)).rg+texture(uM,u+hp*vec2(.9,-.9)).rg+texture(uM,u+hp*vec2(-.9,-.9)).rg)/6.;
 float h=h2.x,hz=h2.y;
 float b=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a));b+=texture(uM,u+d*hp*2.5).r+.55*texture(uM,u+d*hp*6.).r+.3*texture(uM,u+d*hp*12.).r;}b/=14.8;
 float hk=smoothstep(.015,.065,h);
 /* warm things over the cold world, orange through yellow to white, keeping a little of their shape's shading */
 T=mix(T,.54+.46*h+(det-.5)*.08*(1.-h),hk);
 T=mix(T,max(T,.42+.22*b),smoothstep(.02,.26,b)*.68*(1.-hk));/* a warm haze round a body */
 T=mix(T,max(T,.3+.22*hz),smoothstep(.0,.35,hz)*(1.-hk));/* hot air round a fire */
 /* bright lights burn out to white (the lights themselves, not what they light), with a flare round them that
    spreads wide while it is dazzled */
 float gl=clamp(smoothstep(2.5,12.,L0)+smoothstep(2.,10.,B0)*.45*(.5+.5*smoothstep(40.,300.,uNvG)),0.,1.);
 T=mix(T,max(T,.5+.5*gl),smoothstep(0.,.12,gl));
 float B4=dot(texture(uBa,u).rgb,vec3(.3,.5,.2))*uEx*uNvG*ag0;/* the widest bloom, against the eyes' gain */
 float fl=smoothstep(1.,7.,B4)*(.2+1.1*uGlare);
 T=max(T,(.3+.62*min(fl,1.))*smoothstep(0.,.15,fl));
 /* blinded: the blacks lift into a dull red veil and the picture loses its contrast */
 T=mix(T,T*.45+.24,uGlare*.8);
 /* grain, more in the dark, and the faintest scanlines */
 float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime*7.)*97.,vec2(12.9898,78.233)))*43758.5)-.5;
 T+=g*(.05-.03*det)+.004*sin(gl_FragCoord.y*3.1416);
 return redSight(T);}`;
}
/* the heat-pass fragment shader: same vertex shader and varyings as the character shader (13-charshader) */
/* the same programs draw the bodies for the Pale One's sight (87c-echo), when how warm they are is given below nothing: how strong, how much it faces the eye, and how
   far off it is (of 130 m, in two bytes) */
function echoOut(k, n) { return `vec4((${k}),(${k})*abs(dot(${n},normalize(uCam-vP))),floor(clamp(length(uCam-vP)/130.,0.,.9999)*255.)/255.,fract(clamp(length(uCam-vP)/130.,0.,.9999)*255.))` }
const heatFS = () => `in vec3 vP,vN,vR,vT,vNr;in vec4 vA,vB,vC,vD,vM,vL;in float vAO,vHd;out vec4 o;
uniform int uKind;uniform vec4 uCut,uPart,uHeat;uniform float uTorn;uniform float uOnly,uHide;uniform vec3 uCam;uniform sampler2D uDp;uniform float uThru;uniform vec2 uRs,uNF;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){
 /* behind something solid: not seen (the scene's depth, with room for the body itself) */
 float zf=lin(gl_FragCoord.z);/* the room is only for the body's own front surface (this pass is half resolution against the full scene depth), so
    a person pressed to the far side of a wall or a trunk never shows through it; grass and leaves in front cut the
    body up where they are solid, which is the slight blocking foliage should give */
 float zs=lin(texture(uDp,gl_FragCoord.xy/uRs).r);if(zs>uThru&&zf>zs+(uKind==2?.16:.07)+zf*.004)discard;/* the creature's fur stands off its skin */
 if(uKind!=2){if(uOnly>-.5){if(vL[int(uOnly)]<.5)discard;}else for(int i=0;i<4;i++)if(uCut[i]>.5&&vL[i]>.5)discard;
  if(uPart.x>1.5){if(vHd<.5)discard;}else if(uPart.x<-1.5){if(vHd>.5)discard;}else if(uTorn!=0.&&vL.x+vL.y>.5){if(uTorn<0.)discard;}else if(uPart.x!=0.&&uPart.x*(vR.y-uPart.y)<0.)discard;}
 float limb=clamp(vL.x+vL.y+vL.z+vL.w,0.,1.),leg=clamp(vL.z+vL.w,0.,1.),head=clamp(vHd,0.,1.);
 float zone=mix(mix(uHeat.y,uHeat.z,limb),uHeat.x,head);/* head, torso, limbs */
 float h;
 if(uKind==2)h=.5+.08*head;/* the creature: warm-blooded, not as hot as a person */
 else if(uKind==1){int Mk=int(vM.x*255.+.5);/* hats, masks, scarves: warm through; outfits (14b-outfit) hold heat in by kind */
  h=Mk<16?.56:Mk==26?.58:Mk==29?.6:Mk==31?.5:Mk==32?.54:Mk==21?(gl_FrontFacing?.12:.06):Mk==19?.46:Mk==17?.42:Mk==18?.42:Mk==20?.52:.55;}
 else{const float FU=${HUMF.toFixed(4)};float fJ=vA.x*FU,fP=vA.y*FU,fB=vA.z*FU,fS=vA.w*FU,fBe=vB.x*FU,fC=vB.z*FU;int M=int(vM.x*255.+.5);
  h=1.;/* bare skin */
  if(M==1)h=1.;else if(M>1)h=.72;
  else if(fB>0.)h=.42;else if(fJ>0.)h=.82;else if(fP>0.)h=.64;else if(fC>0.)h=.66;else if(fS>0.)h=.78;else if(fBe>0.)h=.86;
  h*=1.-.18*leg*(1.-head);/* blood keeps the core warm; legs and feet run cooler */
  h*=mix(.96,1.03,head);}
 vec3 N=normalize(vN),V=normalize(uCam-vP);h*=.78+.22*abs(dot(N,V));/* grazing surfaces read a little cooler */
 o=vec4(h*zone*uHeat.w,0.,0.,1.);if(uHeat.w<0.)o=${echoOut('-uHeat.w', 'N')};}`;

/* how hot a body is: [head, torso, limbs, overall] */
const HEATB = new WeakMap();
/* how much of its warmth somebody dead still has: 1 at first, half after two minutes, next to nothing after seven. Heat sight and their
   circle on the monster's map (86e) go by the same (owner message 446) */
const bodyWarm = e => { const t = max(0, e.deadT || 0, e.deadAt != null ? G.t - e.deadAt : 0); return exp(-max(0, t - 20) / 140) };
function heatVec(e) {
  let hd = 1, to = 1, li = 1, w = 1;
  if (e.gib) { if (!HEATB.has(e)) HEATB.set(e, T0); return [1, 1, 1, .62 * exp(-(T0 - HEATB.get(e)) / 70)] }
  if (e.of) e = e.of;/* a Skinwalker as a person is as cold as itself (53e) */
  if (e.mon) w = .95 * monHeat(e);
  else if (e.state == 'dead') w = .82 * bodyWarm(e) + .04;
  if (!e.mon && typeof heatOf == 'function') {
    const r = heatOf(e);
    if (typeof r == 'number') hd = to = li = r;
    else if (Array.isArray(r)) [hd, to, li] = [r[0] ?? 1, r[1] ?? r[0] ?? 1, r[2] ?? r[1] ?? 1];
    else if (r) { hd = r.head ?? 1; to = r.torso ?? 1; li = r.limbs ?? 1 }
  }
  if (e.mon || e.state != 'dead') w *= wxHeat();/* rain and fog hide some of it (31b) */
  const c = x => clamp(+x || 0, 0, 1.6);   // a big, heavy body runs hotter than 1 (39-stats)
  return [c(hd), c(to), c(li), w];
}
/* bushes, ferns and tall grass round someone hold some of their heat back (owner, message 83: foliage slightly blocks
   the night and heat sight). The leaves drawn in front of them already cut the body up through the depth test; this
   dims what shows through the gaps, the same cover the AI's heat sight counts (53-sense senseCover). Never below half:
   foliage only slightly blocks heat; trunks, rocks and walls block it fully (depth). */
function heatCover(e) {
  if (e.mon || e.gib || !e.p && !e.pos || typeof senseCover != 'function') return 1;
  const ht = e.prone || e.state == 'crawl' || e.state == 'down' || e.state == 'dead' ? .45 : e.crouch ? 1.1 : 1.75;
  return 1 - .5 * senseCover(e.pos || e.p, ht);
}
/* warm spots: where someone sat, lay or fell (cools in about a minute) */
const HEATS = {spots: [], feet: [], fs: new Map(), t: 0, blood: new WeakMap()};
/* bare feet leave warm prints for about half a minute (see heatFootStep) */
function heatFootStep(dt) {
  if (!(dt > 0) || G.phase != 'play' && G.phase != 'over') return;
  for (const e of G.ents) {
    if (e.mon || e === G.me || !alive(e) || e.out || e.away || !e.rig || !e.rig.w || e.climb || e.tree || e.state == 'seat' || e.state == 'crawl' || e.state == 'down' || e.state == 'held') continue;
    if (!(e.ap && e.ap.sh == 3)) continue;/* bare feet only: boots shut the heat in */
    const R = e.rig, W = R.w; let S = HEATS.fs.get(e.id); if (!S || S.r !== R) HEATS.fs.set(e.id, S = {r: R, on: [0, 0]});
    for (let i = 0; i < 2; i++) {
      const F = R.ft && R.ft[i], on = F && F.s < 0 && !F.air && e.ground !== false && !e.air, c = i ? 'R' : 'L', a = W['an' + c], b = W['ba' + c];
      if (on && !S.on[i] && a && b && hypot(a[0] - e.pos[0], a[2] - e.pos[2]) < 2.5) {
        const x = lerp(a[0], b[0], .5), z = lerp(a[2], b[2], .5), y = terrainH(x, z);
        if (e.pos[1] - y < .6 && abs(x) < WORLD_R - 2 && abs(z) < WORLD_R - 2 && HEATS.feet.length < 160) HEATS.feet.push({x, y, z, yaw: atan2(b[0] - a[0], b[2] - a[2]), t: T0});
      }
      S.on[i] = on ? 1 : 0;
    }
  }
  HEATS.feet = HEATS.feet.filter(f => T0 - f.t < 28);
}
function heatSpotsTick() {
  if (T0 - HEATS.t < .5) return; HEATS.t = T0;
  for (const e of G.ents) {
    if (e.mon || !alive(e)) continue;
    const low = e.seat || e.prone || e.state == 'down' || e.state == 'crawl' || e.state == 'held';
    if (!low) continue;
    const s = HEATS.spots.find(q => dist2(q.p, e.pos) < .6);
    if (s) s.t = T0; else HEATS.spots.push({p: e.seat ? [...e.seat] : [e.pos[0], terrainH(e.pos[0], e.pos[2]) + .05, e.pos[2]], t: T0});
  }
  HEATS.spots = HEATS.spots.filter(s => T0 - s.t < 70).slice(-40);
}
/* sprites for the heat buffer, pushed into the instance stream: glow particles (type 0) whose colour is the heat */
function heatSprites(S, push) {
  heatSpotsTick();
  /* st: the sprite stretched upright by st (1 = round). Red is heat itself (bodies, flames, blood); green, air, is
     the hot air round a fire, drawn as a soft orange haze rather than as a warm thing */
  const cam = S.cam, glow = (p, s, h, st = 1, air = 0) => { if (h > .01 && dist(p, cam) < 260) push(p[0], p[1], p[2], s, air ? [0, h, 0, 1] : [h, 0, 0, 1], 0, st, 0, 0) };
  for (const l of S.heat || []) {
    const I = l.c[0] + l.c[1] + l.c[2];
    if (l.ir) continue;                                       /* an infrared illuminator is cold */
    if (l.d) { glow(l.p, .16, .55); continue }               /* a flashlight's bulb */
    if (l.f) continue;                                        /* muzzle flashes and sparks: light, not heat that lasts */
    /* a torch is a small hot flame, a campfire or a lamp a bigger one; far away a fire keeps a few pixels of
       white-hot core (its sprite grows with distance) */
    const big = l.tor ? 0 : smooth(20, 45, I), far = max(1, dist(l.p, cam) / 22), s = (.13 + .3 * big) * far, h = clamp(I / 22, .7, 1);
    glow(l.p, s, h);
    glow(add(l.p, [0, .2 + .5 * big, 0]), (.9 + 1.9 * big) * far, .55 + .3 * big, 1.5, 1);/* the hot air rising off it */
    if (!l.tor && I > 20 && I < 45) glow(add(l.p, [0, -.3, 0]), s * 1.1, .8);/* a campfire's bed of embers */
  }
  for (const b of G.blood) {/* blood is body-warm when it is spilt and cools */
    if (!HEATS.blood.has(b)) HEATS.blood.set(b, T0);
    const age = T0 - HEATS.blood.get(b); glow(add(b.p, [0, .05, 0]), (b.r || .4) * 1.4, .62 * exp(-age / 90) * (1 - (b.ws || 0)), .3);
  }
  fenced('wild heat', wilHeat, glow, cam); fenced('wild heat', wilSmallHeat, glow);   // wild animals (34c)
  for (const s of HEATS.spots) glow(add(s.p, [0, .05, 0]), .6, .34 * exp(-(T0 - s.t) / 25), .4);
  /* bare feet: a short trail of warm prints, cooling over half a minute */
  for (const f of HEATS.feet) { const a = T0 - f.t; if (a > 28) continue; const h = .52 * exp(-a / 16), sy = sin(f.yaw), cy = cos(f.yaw);
    glow([f.x - sy * .045, f.y + .035, f.z - cy * .045], .075, h, .5);
    glow([f.x + sy * .085, f.y + .035, f.z + cy * .085], .10, h * .92, .5); }
  /* heat decoys (39i): set off, a tall warmth standing there, at any distance; folded, a small warm lump */
  for (const it of G.items) {
    if (it.k != 'decoy') continue; const h = decoyHeat(it); if (h < .02) continue;
    /* (close up its own body is what is warm, heatDecoys; like a person's, the glow only comes in with distance) */
    if (it.up && !it.fly) { const d = dist(it.p, cam), px = max(1, d / 34), k = smooth(16, 30, d) * h; glow(add(it.p, [0, 1.05, 0]), .42 * px, .62 * k, 2.3); glow(add(it.p, [0, 1.45, 0]), .2 * px, .7 * k) }
    else glow(it.p, .3, .5 * h);
  }
  /* living bodies far off: past 16 m the drawn body gets small, so a glow in the shape of a person keeps it readable
     however far they are: an upright body (lying flat when they are down or crawling) and a hotter head on top, each a
     few pixels at least. Close up only the bodies themselves are drawn (heatPass). */
  for (const e of G.ents) {
    if (e === G.me || !alive(e) || !e.rig || !e.rig.w) continue;
    const W = e.rig.w, c = W.che || add(e.pos, [0, 1.2, 0]), d = dist(c, cam); if (d < 9) continue;
    const hv = heatVec(e), k = smooth(9, 20, d) * hv[3] * heatCover(e), low = e.state == 'crawl' || e.state == 'down' || e.prone, px = max(1, d / 34);/* never under a few pixels */
    const mid = W.pel ? mix3(W.pel, c, .4) : add(e.pos, [0, .95, 0]), hd = W.hea || add(e.pos, [0, 1.6, 0]);
    glow(mid, (low ? .82 : .55) * px, 1.08 * k * hv[1], low ? .45 : 2.3);
    glow(hd, .26 * px, 1.28 * k * hv[0]);
  }
}
/* things in somebody's hands or standing there, into the picture of bodies (heat here, sound in 87c-echo): L, a list of props; kOf(prop): how strong, 0 leaves it out.
   Its instances have a buffer of their own: the frame's stream is still in use */
function maskProps(L, kOf, U) {
  const keep = instB; if (!HDEC.P) { HDEC.P = prog(hdecVS(), hdecFS()); HDEC.b = gl.createBuffer() }
  gl.useProgram(HDEC.P.p); setU(HDEC.P, U); instB = HDEC.b;
  for (const p of L) {
    const k = kOf(p), s = p.s || [1, 1, 1]; if (!k || !MS[p.m]) continue;
    HDEC.a.set([p.p[0], p.p[1], p.p[2], 1, ...p.q, s[0], s[1], s[2], 0]); gl.bindBuffer(gl.ARRAY_BUFFER, HDEC.b); gl.bufferData(gl.ARRAY_BUFFER, HDEC.a, gl.DYNAMIC_DRAW);
    setU(HDEC.P, {uH: k}); drawI(MS[p.m], 0, 1);
  }
  instB = keep;
}
/* a heat decoy that is up, as a warm body: its own parts, each as hot as that part of a clothed person (the head like a
   bare face, the arms and legs cooler), so in heat sight the two are the same thing until you are close enough to see it
   never moves. */
const HDEC = {b: null, P: null, a: new Float32Array(12)}, HDEC_H = {dcBody: .86, dcCap: .6};
const hdecVS = () => `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=4)in vec4 iP;layout(location=5)in vec4 iQ;layout(location=6)in vec4 iS;uniform mat4 uVP;out vec3 vP,vN;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 P=iP.xyz+qr(iQ,(aP+aN*.018)*iS.xyz);vP=P;vN=qr(iQ,aN);gl_Position=uVP*vec4(P,1.);}`;/* (a little fuller than the foil: clothes and flesh, not a dummy) */
const hdecFS = () => `in vec3 vP,vN;out vec4 o;uniform float uH;uniform vec3 uCam;uniform sampler2D uDp;uniform float uThru;uniform vec2 uRs,uNF;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){float zf=lin(gl_FragCoord.z);float zs=lin(texture(uDp,gl_FragCoord.xy/uRs).r);if(zs>uThru&&zf>zs+.09+zf*.004)discard;o=vec4(uH*(.78+.22*abs(dot(normalize(vN),normalize(uCam-vP)))),0.,0.,1.);if(uH<0.)o=${echoOut('-uH', 'normalize(vN)')};}`;
function heatDecoys(U, cam) {
  for (const it of G.items) {
    if (it.k != 'decoy' || !it.up || it.fly) continue; const h = decoyHeat(it) * wxHeat(); if (h < .02 || dist(it.p, cam) > 160) continue;
    const L = [], c = heatCover(it); decoyProps({...it}, L); maskProps(L, p => (HDEC_H[p.m] || 0) * h * c, U);
  }
}
/* the programs of the picture of bodies (the creatures in it too: made with the rest, not at the first look), and what every pass into one sets */
function heatPrograms() { if (!PR.chH) { PR.chH = prog(charVS(CHNB), heatFS()); beastOf(PR.chH); furOf(PR.chH) } }
function maskOpen(f, w, h) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX);
}
function maskShut() { gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.depthMask(true) }
/* the heat pass itself: sprites, then bodies, into RTs.mk */
function heatPass(S, R, VP, hsO, hsN) {
  heatPrograms();
  if (!(S.post.sense > 0) && !(S.post.th > 0)) return;
  const W = R.w >> 1, H = R.h >> 1, cam = S.cam;
  maskOpen(R.mkf, W, H);
  if (hsN) { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(PR.pa.p);
    setU(PR.pa, {uVP: VP, uCam: cam, uRt: S.right, uUp: S.up, uD: T(R.d, 4), uNo: T(TNoise, 2), uRes: [W, H], uNF: [CAMN, CAMF], uTime: S.time}); drawI(MS.bill, hsO, hsN) }
  gl.blendEquation(gl.MAX);
  const P = PR.chH; gl.useProgram(P.p); const HU = {uThru: 0, uDp: T(R.d, 4), uRs: [W, H], uNF: [CAMN, CAMF], uCam: cam}; setU(P, HU);
  for (const e of S.ents) {
    /* never your own body: in third person it would be the biggest warm thing on screen and hide the people
       you are looking for (it still shows, dim, as a cold shape like the trees) */
    if (e === CAMV.hide || e === G.me || !e.rig || !e.rig.B || dist(e.pos, cam) > 160) continue;
    HU.uHeat = heatVec(e); HU.uHeat[3] *= heatCover(e); FURP.heat = HU; setU(P, {uHeat: HU.uHeat}); drawChars(P, VP, x => x === e, null, cam, S.ents);
  }
  fenced('decoy heat', () => heatDecoys({uThru: 0, uVP: VP, uDp: T(R.d, 4), uRs: [W, H], uNF: [CAMN, CAMF], uCam: cam}, cam));
  fenced('wild heat', () => { const f = M4.planes(VP); wilDraw(WILM_.H, VP, {uThru: 0, uDp: T(R.d, 4), uRs: [W, H], uNF: [CAMN, CAMF], uCam: cam}, (x, y, z, r) => inFr(f, x, y, z, r), cam, 110) });
  maskShut();
}

/* ---- the creature's sight on the CPU: night-vision gain, glare, and the infrared beams ---- */
const MSI = {glare: 0, gain: 0, vis: new Map(), t: 0};
/* people's night-vision goggles have an infrared illuminator: a beam like a flashlight's that only night-vision eyes
   see (the creature's sight, or goggles). Pushed as a light only for such a viewer, so nobody else ever sees it. */
function irBeams(LC, parts, cam) {
  MSI.ir = 0;
  const me = G.me; if (!me || (G.phase != 'play' && G.phase != 'over')) return;
  const k = !alive(me) ? 0 : me.mon ? (isPale(me) ? 0 : me.eye || 0) : gogOn(me) == 'nvg' ? 1 : 0;
  if (k < .02) return;
  for (const e of hunters()) {
    const W = e.rig && e.rig.w; if (gogOn(e) != 'nvg' || !alive(e) || e.headless || !W || !W.hea) continue;
    const f = m3v(W.Rh, [0, 0, 1]), p = add(W.hea, m3v(W.Rh, [0, .118, .135])), d = dist(cam, p);
    if (d > 140) continue;
    MSI.ir++;
    /* the wearer sees no lamp at all, only the whole dark wood evenly (owner messages 200, 211): nvFill below */
    if (e === me) continue;
    LC.push({p, c: [16 * k, 16 * k, 16 * k], r: 46, d: norm(add(f, [0, -.16, 0])), own: e, ir: 1});
    /* the illuminator itself, a small bright point when it faces you */
    /* (no streak drawn out from the forehead: the illuminator is only the light and a small glowing point when it faces you) */
    if (e !== CAMV.hide) { const fa = smooth(.1, .95, dot(norm(sub(cam, p)), f)) * k; if (fa > .01) parts.push({p, s: .02 + d * .0022, t: 0, c: [3.5 * fa, 3.5 * fa, 3.5 * fa, 1]}) }
  }
}
/* what the goggles make of the dark for the one who wears them: a little light from everywhere, more from above, so all of the
   wood is there and no part of it is lit up. (Only for the picture on that screen; the creature sees the lamp itself.) */
function nvFill(post) {
  if (!post.nv) return;
  const f = NVF / max(env.ex, 1e-3), L = c => .3 * c[0] + .5 * c[1] + .2 * c[2], up = (c, m) => { const k = max(0, m - L(c)); return [c[0] + k, c[1] + k, c[2] + k] };
  env.amU = up(env.amU, f); env.amD = up(env.amD, f * .38);
}
const NVF = .05;
/* once a frame for the creature's own view: how hard to amplify the dark, and how blinded it is right now */
function monSightTick(post, cam, D, LC, dt) {
  const me = G.me;
  if (!me || !me.mon || !(post.sense > .01)) { MSI.glare = 0; MSI.gain = 0; return }
  const L = x => .3 * x[0] + .5 * x[1] + .2 * x[2];
  /* a moonlit or sky-lit mid-grey surface sits in the middle of the range, clear night or overcast */
  const ref = env.ex * (L(env.amU) * .8 + L(env.lightC) * 3 * (WX.k ? WX.mvA : 1) * .45) * .2;
  const g = clamp(.85 / max(ref, 1e-5), 6, 1400);
  MSI.gain = MSI.gain ? damp(MSI.gain, g, 1.5, dt) : g;
  post.nvG = MSI.gain;
  /* glare: how much light from the lights in view reaches its eyes (hidden ones do not count) */
  let s = 0; MSI.t += dt; const fresh = MSI.t > .2; if (fresh) MSI.t = 0;
  for (const l of LC) {
    const v = sub(l.p, cam), d = len(v) || 1, u = mul(v, 1 / d), fw = dot(u, D);
    if (fw < .45 || d > 140) continue;
    let I = (l.c[0] + l.c[1] + l.c[2]) / (1 + d * d) * smooth(.45, .9, fw);
    if (l.d) I *= .12 + 6 * smooth(.72, .97, -dot(u, l.d));/* looking into a beam */
    if (l.ir) I *= .1;/* an infrared illuminator is weak: it dazzles a little, it does not blind */
    if (I < .01) continue;
    const key = (l.ir ? 'i' : '') + (l.i ?? (l.own && l.own.id) ?? '') + ':' + round(l.p[0]) + ',' + round(l.p[2]);
    let c = MSI.vis.get(key);
    if (c == null || fresh) { c = d < 1.2 || !rayTree(cam, madd(l.p, u, -.6)) ? 1 : 0; MSI.vis.set(key, c) }
    s += I * c;
  }
  if (MSI.vis.size > 300) MSI.vis.clear();
  /* a fire across the clearing dazzles a little; a torch or a flashlight in its face blinds it */
  const tg = 1 - exp(-pow(max(0, s - .15), 1.3) * .9 * clamp(Math.pow(MSI.gain / 80, .25), .6, 1.3));
  MSI.glare = damp(MSI.glare, tg, tg > MSI.glare ? 9 : 1.3, dt);
  post.glare = MSI.glare * post.sense;
}
