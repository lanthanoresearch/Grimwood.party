/* ===== Ice on the water (winter only: docs/work/seasons.md) =====
   Ponds are frozen over: thick enough for a person, never for the creature (88e breaks it). Slow water has a shelf of thin
   ice along its banks, and rapids run open and dark. All of it is drawn by the water's own shader (33-water, WINTER): no
   other mesh, so it can never stand off the water. Holes: [x, z, radius, when], in the order they broke; the same list on
   every page for the ponds (88e sends it), each page's own for the shelves, which nobody can stand on. */
const WICE = {h: [], u: new Float32Array(48), n: 0};
const iceReset = () => { WICE.h.length = 0 };
/* 0 no hole here, else how far inside its edge */
function iceHoleAt(x, z) { let b = 0; for (const h of WICE.h) { const dx = x - h[0], dz = z - h[1]; if (dx * dx + dz * dz < h[2] * h[2]) b = max(b, h[2] - hypot(dx, dz)) } return b }
/* does ice bear a person at (x, z)? o: a waterSample of that place */
const iceHolds = (x, z, o) => SEA.n == WINTER && o.k == 2 && o.out < 1.6 && !iceHoleAt(x, z);
/* it breaks: a new hole (false when there is one already) */
function iceBreak(x, z, r) {
  for (const h of WICE.h) if (hypot(x - h[0], z - h[1]) + r * .55 < h[2]) return false;
  WICE.h.push([x, z, r, T0]); if (WICE.h.length > 160) WICE.h.shift(); return true;
}
/* the twelve nearest the camera, for the shader */
function iceU(cam) {
  const L = WICE.h.map(h => [hypot(h[0] - cam[0], h[1] - cam[2]) - h[2], h]).filter(a => a[0] < 90).sort((a, b) => a[0] - b[0]); WICE.n = min(12, L.length);
  for (let i = 0; i < WICE.n; i++) { const h = L[i][1]; WICE.u.set([h[0], h[1], h[2] * min(1, .55 + (T0 - h[3]) * 4), 0], i * 4) }
  return {uIcH: WICE.u, uIcN: WICE.n, uSnK: SNOW.k};
}
/* how much of the surface is ice; called before the water's shape is used. shore: metres from the waterline (< 0 on the water) */
const ICE_COVER = `
#ifdef WINTER
#define NOWOOD
${SNOW_GLSL}
uniform vec4 uIcH[12];uniform int uIcN;
float iceCover(vec2 p,float spd,float tu,float shore,out float lip){
 float n=texture(uNo,p*.113).r,m=texture(uNo,p*.53).g,f=texture(uNo,p*2.1).b,w=.35+3.4*max(0.,n-.28)+.7*(m-.5)+.18*(f-.5);
 float d=shore+w,e=max(smoothstep(.16,-.02,-(d))*smoothstep(1.,.5,spd)*smoothstep(.55,.3,tu),smoothstep(.09,.03,spd)*smoothstep(-1.,-2.,shore));lip=smoothstep(.0,.05,d)*smoothstep(.34,.05,d)*step(.09,spd+smoothstep(-2.,-1.,shore));
 for(int i=0;i<uIcN;i++){float q=length(p-uIcH[i].xy)+(m-.5)*.5+(f-.5)*.22-uIcH[i].z;if(q<.5){e*=smoothstep(-.04,.03,q);lip=max(lip,smoothstep(-.02,.03,q)*smoothstep(.4,.05,q));}}
 return e;}
#endif
`;
/* and what it looks like: dark clear ice with white cracks and trapped air, snow blown over most of it. col: the water under
   it with its mirror; sn_: how much of it is snow */
const ICE_LOOK = `
#ifdef WINTER
 if(ic>.003){
  float a_=texture(uNo,p*.047).r*.55+texture(uNo,p*.19).g*.3+texture(uNo,p*.9).b*.15,far=smoothstep(60.,20.,dist);
  float sn=smoothstep(.40,.54,a_+.22*smoothstep(-2.6,-.1,shore)-.10*lip),cr=0.;
  cr=max(smoothstep(.014,.002,abs(texture(uNo,p*.083).g-.5)),.8*smoothstep(.02,.004,abs(texture(uNo,p.yx*.17+.3).r-.52)))*far;
  float air=smoothstep(.62,.8,texture(uNo,p*1.7).r)*.3*far;
  vec3 gN_=vec3(0,1,0),t_=texture(uNo,p*.7).rgb-.5,Ni=normalize(vec3(t_.x*.5*sn+t_.z*.03,1.,t_.y*.5*sn-t_.x*.03));
  vec3 A_=mix(vec3(.105,.135,.15)+.22*cr+.1*air,snowC(vP),max(sn,.7*lip));
  vec3 ci=lit(vP,Ni,gN_,A_,mix(.22,.8,sn),1.,0.,mix(.35,.05,sn));ci=snowSees(ci,sn);
  float body=clamp(max(max(sn,.75*lip),.2+.5*cr+.4*air),0.,1.);
  col=mix(col,mix(col*.8,ci,body),ic);alpha=max(alpha,ic*max(body,.75));}
#endif
`;
