/* ===== Goggles: night vision and heat vision, on and off (docs/work/gear-rules.md, owner message 134) =====
   One pair sits before the face, in the slot e.nvg: {k: 'nvg' night vision | 'thg' heat vision | 'duo' both in one (a rare find, 39q), hv: 1 while that shows heat, up: 1 when pushed up on the
   forehead}. Down, you look through them; up, you see as anyone does. The same switch for both (Q, the d-pad, a button
   that is there while you wear a pair), with a small click each way.
   Night vision makes the dark bright (30-render, 53-sense nvgLight). Heat vision shows what is warm, near or far, and
   nothing of the light: people, animals, the creature, fires, blood just spilt, decoys; the ground, the trunks and the
   way ahead are only faint shapes in the cold (thermGLSL below; the warmth itself is drawn by 35-heat's heat pass, so it
   never shows through a trunk, a wall or a hill). */
const gogOn = e => e.nvg && !e.nvg.up && e.state != 'dead' /* they show nothing to the dead (202) */ ? e.nvg.k == 'duo' ? e.nvg.hv ? 'thg' : 'nvg' : e.nvg.k : null;
/* how far off a warm body stands out: for the creature's sight and for heat vision goggles (53-sense) */
const HEAT_R = 62, THG_R = 72;
function gogFlip(e) {
  const g = e.nvg; if (!g) return;
  /* both in one: up, night, heat, and up again */
  if (g.k == 'duo' && !g.up && !g.hv) { g.hv = 1; emit('snd', {n: 'gogdn', p: e.pos, id: e.id}); return }
  if (g.up) { delete g.up; delete g.hv } else g.up = 1;
  emit('snd', {n: g.up ? 'gogup' : 'gogdn', p: e.pos, id: e.id});
}
/* how far they turn up (radians); the bracket slides them back at the same time, so they lie against the forehead or the
   hat, clear of it by a hair (39g gogSeat measures where: S.uz) */
const GOG_UP = 1.85;
/* AI people use the same switch: night vision down in the dark, up where there is light enough; heat vision down to look
   round, up to run, because with it nobody sees where they put their feet */
function aiGoggles(e, I) {
  const g = e.nvg, A = e.ai; if (!g || G.t < (A.gogT || 0)) return;
  A.gogT = G.t + 1.2 + random();
  const L = senseLight(e), lit = e.lt && e.lt.lit, up = !!g.up;
  const want = g.k != 'thg' ? L > (up ? .75 : 1.1) : !!lit || L > (up ? .7 : 1) || I.run || hypot(e.vel[0], e.vel[2]) > 3.4;
  if (want != up) I.q = 1;
}
/* the helmet and the goggles of someone, as things to draw on their head (85 heldProps, 95a-portrait). They are as big as
   the head they are on */
function headProps(e, props) {
  const P = e.rig.w; if (!P || !P.hea || e.headless || e === CAMV.hide) return;
  const k = e.rig.k || 1, s = [k, k, k], at = o => add(P.hea, m3v(P.Rh, mul(o, k)));
  if (e.nvg) {
    /* it swings on its hinge to where it is switched: down before the eyes, or up over the forehead */
    const u = e.nvg.up ? 1 : 0; e.gu = abs((e.gu ?? u) - u) < .01 ? u : damp(e.gu ?? u, u, 16, 1 / 60);
    const S = gogSeat(apOn(e) || AP0, e.helm), [o, R] = gogPose(S, e.gu);
    props.push({m: S.m, p: at([0, 0, 0]), q: m3q(P.Rh), s, ts: 1});
    props.push({m: e.nvg.k + 'B', p: at(o), q: m3q(m3m(P.Rh, R)), s, ts: 1});
  }
  if (e.helm) props.push({m: 'helm', p: at(HELM.at), q: m3q(P.Rh), s, ts: 1});
}
/* what a worn look has on the head that is a thing of its own: a helmet, goggles */
const headPicks = A => ['sg', 'fg'].map(f => GEAR_ON[f][A[f] | 0]).filter(k => k);
/* a look's own head gear, put on (the menu's person, portraits) */
function headGearOf(e, A = e.ap || AP0) {
  e.nvg = e.helm = null; headPicks(A).forEach((k, i) => e[HEADK[k]] = {id: 9003 + i, k, ...(k == 'nvg' || k == 'thg' || k == 'duo' ? {up: 1} : {})});
}
/* what the eyes see through heat vision: the picture is made of warmth alone. Cold things are told apart only faintly,
   by how they stand to the open sky (it takes their heat) and by where one ends and another begins; warm ones stand out
   from grey to white, with a warm haze round them. Low, coarse picture like a real one's: a sensor of a few hundred
   lines */
function thermGLSL() {
  return `
uniform float uTh;
float thHeat(vec2 u,vec2 hp){return(2.*texture(uM,u).r+texture(uM,u+hp*vec2(.9,.9)).r+texture(uM,u+hp*vec2(-.9,.9)).r+texture(uM,u+hp*vec2(.9,-.9)).r+texture(uM,u+hp*vec2(-.9,-.9)).r)/6.;}
vec3 thermSight(vec2 u0){
 float L=300.;vec2 gd=vec2(L*uRes.x/uRes.y,L),u=mix(u0,(floor(u0*gd)+.5)/gd,.75),px=1./uRes;
 float zr=texture(uD,u).r,z=sLz(zr);
 /* the lie of the ground from the depth: what faces the sky is a little colder than what faces you */
 float zx=sLz(texture(uD,u+vec2(2.5*px.x,0.)).r)-z,zy=sLz(texture(uD,u+vec2(0.,2.5*px.y)).r)-z;
 float up=clamp(zy/max(z,.5)*26.,-1.,1.),ed=smoothstep(.12,.5,max(abs(zx),abs(zy))/max(z,.5));
 float n=texture(uNo,u*vec2(3.1,2.3)+z*.013).r-.5;
 float T=.115-.03*up+.05*n+.03*ed*smoothstep(60.,8.,z);
 T=mix(T,.10,smoothstep(12.,70.,z));/* distance: all one cold grey */
 if(zr>=1.)T=.035+.03*u.y;
 vec2 hp=1./vec2(textureSize(uM,0));float h=thHeat(u,hp),air=texture(uM,u).g;
 float b=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a));b+=texture(uM,u+d*hp*2.5).r+.55*texture(uM,u+d*hp*6.).r;}b/=12.4;
 float hk=smoothstep(.03,.13,h);
 T=mix(T,.36+.74*h,hk);T=max(T,.10+.30*smoothstep(.02,.5,b)*(1.-hk));T=max(T,.12+.3*smoothstep(0.,.4,air)*(1.-hk));
 float g=fract(sin(dot(floor(u0*gd)+fract(uTime*9.)*83.,vec2(12.9898,78.233)))*43758.5)-.5;
 T+=g*.035+.012*sin(floor(u0.y*gd.y)*1.9+uTime*2.);T*=.96+.04*sin(uTime*1.3);
 T=clamp(T,0.,1.1);
 /* cold: blue-grey; warm: through a pale amber into white */
 vec3 c=mix(vec3(.010,.020,.034),vec3(.20,.27,.34),smoothstep(0.,.4,T));
 c=mix(c,vec3(1.05,.80,.52),smoothstep(.36,.66,T));return mix(c,vec3(1.5,1.5,1.45),smoothstep(.66,1.,T));}`;
}
