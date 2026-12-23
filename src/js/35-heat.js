/* ===== The creature's heat vision =====
   When its sight is on, the world is a dim, cool thermal picture and warm things glow by their real heat.
   Heat is rendered per object into its own buffer (RTs.mk, half resolution, red channel 0..1), not guessed from the
   final colours:
   - people: a per-region heat from the body shader's own clothing fields: bare skin hottest (the face most), then the
     torso through clothing, cooler limbs, boots coldest; it fades over minutes after death. heatOf(e) (outfits that hide
     your heat, from the people stream) multiplies head/torso/limbs when it exists.
   - the creature itself and other creatures: warm, less than a person.
   - fire: torches, campfires and lamps burn white-hot; flashlight bulbs are warm.
   - fresh blood and the warm spots where someone sat or lay glow and cool over time.
   Occlusion uses the scene's depth, so you see heat through gaps in the leaves but not through trunks or hills.
   The final pass maps it to an iron thermal palette (black, blue, violet, red, orange, yellow, white) with bloom,
   a little grain and faint scanlines. Costs nothing while the sight is off. */

/* GLSL used by the final pass (30-render FNF). A function so it can be read before this file has run. */
function heatGLSL() {
  return `
vec3 thermal(float t){t=clamp(t,0.,1.);
 vec3 c=mix(vec3(.0,.0,.008),vec3(.035,.04,.11),smoothstep(.0,.16,t));/* cold: near black, a little cool, never a blue filter */
 c=mix(c,vec3(.30,.03,.46),smoothstep(.14,.34,t));c=mix(c,vec3(.78,.07,.22),smoothstep(.32,.52,t));
 c=mix(c,vec3(.98,.40,.03),smoothstep(.5,.68,t));c=mix(c,vec3(1.,.80,.16),smoothstep(.66,.84,t));return mix(c,vec3(1.,1.,.94),smoothstep(.82,1.,t));}
vec3 heatView(vec3 c,vec2 u){
 /* cold things: only their shape, low in the palette, so the forest stays readable but never competes with heat */
 float l=dot(c,vec3(.3,.5,.2)),w=clamp(pow(log(1.+l*900.)/7.4,1.25),0.,1.2);float cold=.02+.125*w;
 vec2 px=1./vec2(textureSize(uM,0));
 /* the heat buffer is half resolution: a small tent filter keeps silhouettes soft instead of stair-stepped */
 float h=(2.*texture(uM,u).r+texture(uM,u+px*vec2(.9,.9)).r+texture(uM,u+px*vec2(-.9,.9)).r+texture(uM,u+px*vec2(.9,-.9)).r+texture(uM,u+px*vec2(-.9,-.9)).r)/6.;
 float b=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a));b+=texture(uM,u+d*px*2.5).r+.55*texture(uM,u+d*px*6.).r+.3*texture(uM,u+d*px*12.).r;}b/=14.8;
 h=max(h,smoothstep(2.5,9.,l)*.9);/* anything burning that slipped past the heat buffer */
 float T=max(cold,h)+b*.32*(1.-h);
 float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime*7.)*97.,vec2(12.9898,78.233)))*43758.5)-.5;T+=g*.022+.004*sin(gl_FragCoord.y*3.1416);/* a little grain, the faintest scanlines */
 return thermal(T)*1.3;}`;
}
/* the heat-pass fragment shader: same vertex shader and varyings as the character shader (13-charshader) */
const heatFS = () => `in vec3 vP,vN,vR,vT,vNr;in vec4 vA,vB,vC,vD,vM,vL;in float vAO,vHd;out vec4 o;
uniform int uKind;uniform vec4 uCut,uPart,uHeat;uniform float uOnly,uHide;uniform vec3 uCam;uniform sampler2D uDp;uniform vec2 uRs,uNF;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){
 /* behind something solid: not seen (the scene's depth, with room for the body itself) */
 float zf=lin(gl_FragCoord.z);if(zf>lin(texture(uDp,gl_FragCoord.xy/uRs).r)+.22+zf*.012)discard;/* a few blades of grass right in front of someone far off do not hide them */
 if(uKind!=2){if(uOnly>-.5){if(vL[int(uOnly)]<.5)discard;}else for(int i=0;i<4;i++)if(uCut[i]>.5&&vL[i]>.5)discard;
  if(uPart.x>1.5){if(vHd<.5)discard;}else if(uPart.x<-1.5){if(vHd>.5)discard;}else if(uPart.x!=0.&&uPart.x*(vR.y-uPart.y)<0.)discard;}
 float limb=clamp(vL.x+vL.y+vL.z+vL.w,0.,1.),leg=clamp(vL.z+vL.w,0.,1.),head=clamp(vHd,0.,1.);
 float zone=mix(mix(uHeat.y,uHeat.z,limb),uHeat.x,head);/* head, torso, limbs */
 float h;
 if(uKind==2)h=.5+.08*head;/* the creature: warm-blooded, not as hot as a person */
 else if(uKind==1){int Mk=int(vM.x*255.+.5);/* hats, masks, scarves: warm through; outfits (14b-outfit) hold heat in by kind */
  h=Mk<16?.42:Mk==21?(gl_FrontFacing?.1:.05):Mk==19?.28:Mk==17?.3:Mk==18?.3:Mk==20?.4:.36;}
 else{const float FU=${HUMF.toFixed(4)};float fJ=vA.x*FU,fP=vA.y*FU,fB=vA.z*FU,fS=vA.w*FU,fBe=vB.x*FU,fC=vB.z*FU;int M=int(vM.x*255.+.5);
  h=1.;/* bare skin */
  if(M==1)h=1.;else if(M>1)h=.6;
  else if(fB>0.)h=.22;else if(fJ>0.)h=.74;else if(fP>0.)h=.5;else if(fC>0.)h=.5;else if(fS>0.)h=.68;else if(fBe>0.)h=.8;
  h*=1.-.3*leg*(1.-head);/* blood keeps the core warm; legs and feet run cooler */
  h*=mix(.93,1.03,head);}
 vec3 N=normalize(vN),V=normalize(uCam-vP);h*=.78+.22*abs(dot(N,V));/* grazing surfaces read a little cooler */
 o=vec4(vec3(h*zone*uHeat.w),1.);}`;

/* how hot a body is: [head, torso, limbs, overall] */
const HEATB = new WeakMap();
function heatVec(e) {
  let hd = 1, to = 1, li = 1, w = 1;
  if (e.gib) { if (!HEATB.has(e)) HEATB.set(e, T0); return [1, 1, 1, .62 * exp(-(T0 - HEATB.get(e)) / 70)] }
  if (e.mon) w = .95;
  else if (e.state == 'dead') w = .82 * exp(-max(0, G.t - (e.deadAt ?? G.t)) / 75) + .04;
  if (!e.mon && typeof heatOf == 'function') {
    const r = heatOf(e);
    if (typeof r == 'number') hd = to = li = r;
    else if (Array.isArray(r)) [hd, to, li] = [r[0] ?? 1, r[1] ?? r[0] ?? 1, r[2] ?? r[1] ?? 1];
    else if (r) { hd = r.head ?? 1; to = r.torso ?? 1; li = r.limbs ?? 1 }
  }
  const c = x => clamp(+x || 0, 0, 1.6);   // a big, heavy body runs hotter than 1 (39-stats)
  return [c(hd), c(to), c(li), w];
}
/* warm spots: where someone sat, lay or fell (cools in about a minute) */
const HEATS = {spots: [], t: 0, blood: new WeakMap()};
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
  /* st: the sprite stretched upright by st (1 = round) */
  const cam = S.cam, glow = (p, s, h, st = 1) => { if (h > .01 && dist(p, cam) < 260) push(p[0], p[1], p[2], s, [h, h, h, 1], 0, st, 0, 0) };
  for (const l of S.heat || []) {
    const I = l.c[0] + l.c[1] + l.c[2];
    if (l.d) { glow(l.p, .16, .55); continue }               /* a flashlight's bulb */
    /* far away a fire keeps a few pixels of white-hot core: its glow grows with distance */
    /* a torch is a small hot flame; a campfire (about 33) or a lamp a big one, and a campfire's bed of embers glows too */
    const f = smooth(8, 30, I), s = (.3 + .58 * f) * max(1, dist(l.p, cam) / 22), h = clamp(I / 22, .55, 1);
    glow(l.p, s, h); glow(l.p, s * 3.2, h * .3);
    if (I > 25 && I < 45) glow(add(l.p, [0, -.42, 0]), s * 1.3, .85);
  }
  for (const b of G.blood) {/* blood is body-warm when it is spilt and cools */
    if (!HEATS.blood.has(b)) HEATS.blood.set(b, T0);
    const age = T0 - HEATS.blood.get(b); glow(add(b.p, [0, .04, 0]), (b.r || .4) * 1.5, .62 * exp(-age / 90));
  }
  fenced('wild heat', wilHeat, glow, cam); fenced('wild heat', wilSmallHeat, glow);   // wild animals (34c)
  for (const s of HEATS.spots) glow(s.p, .55, .34 * exp(-(T0 - s.t) / 25));
  /* heat decoys (39b-gear): set off, a person-shaped warmth standing there, at any distance; folded, a small warm lump */
  for (const it of G.items) {
    if (it.k != 'decoy') continue; const h = decoyHeat(it); if (h < .02) continue;
    if (it.up && !it.fly) { const px = max(1, dist(it.p, cam) / 34); glow(add(it.p, [0, 1.0, 0]), .42 * px, .62 * h, 2.3); glow(add(it.p, [0, 1.6, 0]), .2 * px, .8 * h) }
    else glow(it.p, .3, .5 * h);
  }
  /* living bodies far off: past 16 m the drawn body gets small, so a glow in the shape of a person keeps it readable
     however far they are: an upright body (lying flat when they are down or crawling) and a hotter head on top, each a
     few pixels at least. Close up only the bodies themselves are drawn (heatPass). */
  for (const e of G.ents) {
    if (e === G.me || !alive(e) || !e.rig || !e.rig.w) continue;
    const W = e.rig.w, c = W.che || add(e.pos, [0, 1.2, 0]), d = dist(c, cam); if (d < 16) continue;
    const hv = heatVec(e), k = smooth(16, 30, d) * hv[3], low = e.state == 'crawl' || e.state == 'down' || e.prone, px = max(1, d / 34);/* never under a few pixels */
    const mid = W.pel ? mix3(W.pel, c, .4) : add(e.pos, [0, .95, 0]), hd = W.hea || add(e.pos, [0, 1.6, 0]);
    glow(mid, (low ? .75 : .42) * px, .62 * k * hv[1], low ? .45 : 2.3);
    glow(hd, .2 * px, .8 * k * hv[0]);
  }
}
/* the heat pass itself: sprites, then bodies, into RTs.mk */
function heatPass(S, R, VP, hsO, hsN) {
  if (!PR.chH) PR.chH = prog(charVS(CHNB), heatFS());
  if (!(S.post.sense > 0)) return;
  const W = R.w >> 1, H = R.h >> 1, cam = S.cam;
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.mkf); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND);
  if (hsN) { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(PR.pa.p);
    setU(PR.pa, {uVP: VP, uCam: cam, uRt: S.right, uUp: S.up, uD: T(R.d, 4), uNo: T(TNoise, 2), uRes: [W, H], uNF: [CAMN, CAMF], uTime: S.time}); drawI(MS.bill, hsO, hsN) }
  gl.blendEquation(gl.MAX);
  const P = PR.chH; gl.useProgram(P.p); setU(P, {uDp: T(R.d, 4), uRs: [W, H], uNF: [CAMN, CAMF], uCam: cam});
  for (const e of S.ents) {
    /* never your own body: in third person it would be the biggest warm thing on screen and hide the people
       you are looking for (it still shows, dim, as a cold shape like the trees) */
    if (e === CAMV.hide || e === G.me || !e.rig || !e.rig.B || dist(e.pos, cam) > 160) continue;
    setU(P, {uHeat: heatVec(e)}); drawChars(P, VP, x => x === e, null, cam, S.ents);
  }
  fenced('wild heat', () => { const f = M4.planes(VP); wilDraw(WILM_.H, VP, {uDp: T(R.d, 4), uRs: [W, H], uNF: [CAMN, CAMF], uCam: cam}, (x, y, z, r) => inFr(f, x, y, z, r), cam, 110) });
  gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.depthMask(true);
}
