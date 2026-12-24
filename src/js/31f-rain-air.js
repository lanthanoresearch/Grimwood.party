/* ===== Air full of rain (owner message 157) =====
   "Through dense rain, you're not seeing super far. It's not a cloak or something in front of you that you see through. It's
   like a whole thing, like it gets foggy, kinda, but it's rain."
   Rain is in the air between you and everything: each metre of it takes a share of what comes through and gives back a little of
   the light that is about. The composite (30-render CMF) walks along the line of sight through sheets of it that drift with
   the wind, so near things are clear, farther ones greyer and softer, and then they are gone; a light reaches less far and
   glows round itself. One number says how thick it is, wxRainK (31b, a share per metre; wxRainOD: how much lies between here
   and there): the picture, on every quality, and what people, AI people and the creature can see (wxSee, wxHeat: 53-sense) all
   read that one.
   Uniforms: uRn  how thick, how rain leans (x, z), steps to take; uRo2 how far the sheets have come; uRc the light in it. */
const RAINA = {cam: null, n: [0, 0, 0, 0], o: [0, 0], c: [0, 0, 0]};
/* GLSL for the composite; after fogGLSL (uNo, uCam) */
function rainGLSL() {
  return `uniform vec4 uRn;uniform vec2 uRo2;uniform vec3 uRc;
/* how thick it is here next to the average: curtains some tens of metres apart with finer ones in them, leaning as the rain does */
float rainD(vec3 P){vec2 q=P.xz-uRn.yz*P.y-uRo2;float n=textureLod(uNo,q*.0125,0.).r*.62+textureLod(uNo,q*.047+.31,0.).g*.38;return .28+1.5*smoothstep(.34,.68,n);}
/* how much rain lies on the way to something t metres off, in metres of full rain (31b wxRainOD) */
float rainG(float t){return 1.22*t*t/(t+7.);}
/* rgb: the light of the rain between here and F metres on; a: how much of what is behind it comes through */
vec4 rainWalk(vec3 r,float F,float jit){float T=1.,far=min(F,110.),t0=0.;vec3 o=vec3(0),C=uRc*mix(.62,1.3,smoothstep(-.4,.5,r.y));/* lighter toward the sky than toward the ground: never one flat sheet */
 for(int i=0;i<8;i++){if(float(i)>=uRn.w)break;float x=(float(i)+1.)/uRn.w,t1=far*x*(.3+.7*x),D=rainD(uCam+r*mix(t0,t1,.15+.7*jit)),a=1.-exp(-uRn.x*D*(rainG(t1)-rainG(t0)));o+=T*a*C*(.62+.4*D)*(.4+.6*smoothstep(3.,20.,t1));/* close by it is dark: what is at your feet keeps its blacks */T*=1.-a;t0=t1;}
 return vec4(o,T);}
`;
}
/* what the composite is given this frame. In the creature's sight and through goggles it is there as well: a little less of it */
function rainU(S) {
  const r = WCAM.under ? 0 : WXN.uF[1], k = wxRainK(r) * (1 - .25 * (S.post.sense || 0)), N = RAINA; N.cam = S.cam;
  N.n[0] = k; N.n[1] = WXN.uR[0]; N.n[2] = WXN.uR[2]; N.n[3] = Q === QUAL.low ? 3 : Q === QUAL.high ? 7 : 5;
  N.o[0] = WXD.o[0] * .8; N.o[1] = WXD.o[2] * .8;
  /* grey: the light of the sky and the haze with the colour taken out, brighter in a flash (env.fogC has it) */
  const f = env.fogC, l = f[0] * .3 + f[1] * .5 + f[2] * .2, g = RAIN_GAIN;
  for (let i = 0; i < 3; i++) N.c[i] = lerp(l, f[i], .4) * g;
  return {uRn: N.n, uRo2: N.o, uRc: N.c};
}
let RAIN_GAIN = .95;
/* the same air for the creature's red sight (35-heat): how thick rain and fog are, per metre */
const airU = () => [RAINA.n[0], WX.k ? env.fd * WX.gc * WX.gc : 0];
