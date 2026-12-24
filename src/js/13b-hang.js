/* ===== Cloth that hangs (docs/work/gear.md: cloth follows the body, never a rigid sheet, also in ragdoll and death) =====
   Skirts of coats, the ends of a scarf, the lower part of a poncho or cloak and the strips of a ghillie suit are skinned
   like everything else, but bones only carry them; they do not make them fall. So each vertex of such a piece also knows
   the point it hangs from (o.hg: the way from there to it in the rest pose, and how far down the piece it is), and the
   vertex shader lets it fall from there, every frame, from the pose alone (nothing is simulated or stored, so it costs
   the same for everyone and never explodes): from its hanging point it goes down the cloth to the vertex in a few links,
   each hanging straight down from the end of the last, pushed out by the thighs, the trunk, the arms (under a cape) and
   the ground. So cloth that lies over a hip hangs on from there, and what is too long lies on the ground. Strips are
   short and many: they just hang straight down, or lie along the body where it is under them.
   The tests' software renderer does the same sums (scripts/lib-body-raster hangOf); the numbers are shared from here. */
const HANG = {
  unit: .004,                          // metres per step of the coarse byte of o.hg (13-charshader cA; cC adds the fraction)
  steps: 6, stiff: .35,                // links, and how much each keeps of the way it was cut (its flare)
  hand: .03,                          // a hand is wider than the arm: its thumb and fingers came out through a cape hanging over them
  arm: .06, armTop: [.85, .78], capes: [21, 24],   // the arms' radius (and how near the shoulder, 0..1 up from the elbow, they begin, how much slimmer: begun halfway down, a poncho had a step over the arm), for the garments worn over the arms (their materials)
  reach: [.20, .24],                   // cloth never falls in between an arm and the trunk: this far in from the arm it still goes out over it, and at most this much a link (13b sleeve)
  thigh: [.118, .106], hz: .022, trunk: [.118, .112],    // the thighs' radius at the hip and the knee, and how far in front of the hip joint their middle is; the trunk's front to back, at the hips and the chest
  tx: .07, ty: [.95, 1.34], tz: .027, off: .012, lift: .012,   // the trunk's two axes; the cloth's distance from all of it, and from the ground
  lining: .006,                        // a piece with an inside of its own (a cape): how far that keeps inside its outside (they lay in one place and showed through each other)
  /* what a heavy and a thin person's shape (uMorph.y = 1 and -1) adds: to the thighs' radius (hip, knee), the trunk's
     radius (hips, chest), how far forward the trunk's middle lies there, and the arms' radius (measured on the body; a heavy trunk a little more, its side came
     through a poncho when it turned in the water, and a heavy arm more, for
     its elbow in a whole sleeve, 14d-cover: crawling and swimming it came out through a cape) */
  fat: {thigh: [.016, .008], trunk: [.052, .032], z: [.015, .002], arm: .030}, thin: {thigh: [-.010, -.005], trunk: [-.009, -.006], z: [-.004, -.003], arm: -.008},
  full: .13,                           // how far below its hanging point it lies at that distance (at the hanging point: as far out as it is sewn)
  heap: [.012, .006, 9, 13],           // on the ground cloth lies in layers: how much higher its upper part lies than its hem, and its folds (how high, how many each way)
};
/* bytes for o.hg in the character layout: [coarse xyz, along] into the region bytes 28-31, [fine xyz] into 36-38 */
function hangBytes(i8, u8, q, h) {
  for (let k = 0; k < 3; k++) { const v = clamp(h[k] / HANG.unit, -126, 126), c = floor(v); i8[q + 28 + k] = c; u8[q + 36 + k] = (v - c) * 255 }
  i8[q + 31] = max(1, round(clamp(abs(h[3])) * 127)) * (h[3] < 0 ? -1 : 1);   // below nothing: the inside of a cape
}
/* how far down an arm pushes a cape: to the middle of the fingers (to the wrist only, a hand swung forward came out through it) */
const handEnd = s => HFING && HFING[s] ? mix3(HJ['wr' + s], mix3(HFING[s][2].j[2], HFING[s][0].j[2], .4)/* (toward the thumb, which stands out farthest) */, .85) : HJ['wr' + s];
const hangGLSL = () => {
  const by = (a, b) => `(uMorph.y>0.?${(+a).toFixed(5)}:${(-b).toFixed(5)})*uMorph.y`;   // what the build adds: a for heavy, b for thin
  const v3 = p => `vec3(${p.map(x => x.toFixed(4)).join(',')})`, f = x => x.toFixed(4), H = HANG;
  return `
 uniform vec4 uGr;/* the ground under them: height at x, z = x*uGr.x + z*uGr.z + uGr.w; y: is there any */
 vec3 capsule(vec3 x,vec3 a,vec3 b,float ra,float rb){vec3 h=b-a;float s=clamp(dot(x-a,h)/max(dot(h,h),1e-6),0.,1.);vec3 c=a+h*s,e=x-c;float l=length(e),r=mix(ra,rb,s);return l<r?c+e*(r/max(l,1e-4)):x;}
 float offLine(vec3 x,vec3 a,vec3 b){vec3 h=b-a;return length(x-a-h*clamp(dot(x-a,h)/max(dot(h,h),1e-6),0.,1.));}
 /* sc: the end of a scarf (it lies on the trunk: it slides over it and falls away from it, but never sinks toward it) */
 /* a slab with round edges: everything between the lines a-b and c-d. The trunk, and the two thighs with what spans
    from one to the other: cloth lies across them from hip to hip and never falls in between */
 vec3 slab(vec3 x,vec3 a,vec3 b,vec3 c,vec3 d,float ra,float rb){vec3 o=(a+c)*.5,h=(b+d)*.5-o;float s=clamp(dot(x-o,h)/max(dot(h,h),1e-6),0.,1.);vec3 p=mix(a,b,s),w=mix(c,d,s)-p;return capsule(x,p,p+w,mix(ra,rb,s),mix(ra,rb,s));}
 /* how far x is out from the middle of that (not counting how far beyond its ends), in shares of its radius */
 float inSlab(vec3 x,vec3 a,vec3 b,vec3 c,vec3 d,float ra,float rb){vec3 o=(a+c)*.5,h=(b+d)*.5-o;float s=clamp(dot(x-o,h)/max(dot(h,h),1e-6),0.,1.);vec3 p=mix(a,b,s),w=mix(c,d,s)-p,e=x-p-w*clamp(dot(x-p,w)/max(dot(w,w),1e-6),0.,1.);e-=h*(dot(e,h)/max(dot(h,h),1e-6));return length(e)/mix(ra,rb,s);}
 /* cloth worn over the arms, at one part a-b of an arm: what has come down between that arm and the trunk (its middle line t-u) goes out over
    the arm, the way m it hangs from the shoulders. Pushed out of the arm by the shortest way it fell in behind it, and a bent elbow
    or a whole forearm of a slim person stood out through a cape */
 vec3 sleeve(vec3 x,vec3 m,vec3 t,vec3 u,vec3 a,vec3 b,float ra,float rb){vec3 h=b-a;float hh=max(dot(h,h),1e-6),s=clamp(dot(x-a,h)/hh,0.,1.),r=mix(ra,rb,s);vec3 q=a+h*s,k=u-t,w=t+k*clamp(dot(q-t,k)/dot(k,k),0.,1.)-q;w-=h*(dot(w,h)/hh);float wl=max(length(w),1e-4);w/=wl;
  vec3 f=x-q,e=f-w*clamp(dot(f,w),0.,min(wl,${f(H.reach[0])}*r/.07));if(dot(e,e)>=r*r)return x;m-=h*(dot(m,h)/hh);m=normalize(m+vec3(0.,0.,1e-5));float mw=dot(m,w);if(mw>.95)return capsule(x,a,b,ra,rb);if(mw>0.){m=normalize(m-w*mw);mw=0.;}
  vec3 fp=f-w*dot(f,w),mp=m-w*mw;float A=dot(mp,mp),B=dot(fp,mp),d=A<1e-4?-1.:(-B+sqrt(max(0.,B*B-A*(dot(fp,fp)-r*r))))/A;if(d<0.||dot(f,w)+mw*d<0.){B=dot(f,m);d=-B+sqrt(max(0.,B*B-dot(f,f)+r*r));}return x+m*clamp(d,0.,${f(H.reach[1])}*r/.07);}
 /* P: where the bones put it; m: its bones; n: which way it faces */
 vec3 hangs(vec3 P,mat4 m,vec4 hg,bool strip,bool sc,bool cape,inout vec3 n){
  vec3 of=mat3(m)*hg.xyz,R=P-of;float L=length(of);if(L<1e-4)return P;vec3 d0=of/L,x=P;
  if(strip){vec3 d=vec3(0.,-1.,0.);d-=n*min(0.,dot(d,n)+.12);/* (over an edge it bends down, more toward its tip: it is burlap, not a bristle) */d=normalize(d+d0*.3);d=mix(d,vec3(0.,-1.,0.),.55*hg.w*hg.w*(1.-smoothstep(.88,.99,n.y)));x=R+normalize(d)*L;if(uGr.y>.5)x.y=max(x.y,x.x*uGr.x+x.z*uGr.z+uGr.w+${f(H.lift)}*.5);return x;}
  float k=length(uB[0][0].xyz),l=L/${f(H.steps)},in_=hg.w<0.?${f(H.lining)}:0.;
  vec3 hl=(uB[11]*vec4(${v3(add(HJ.hiL, [0, 0, H.hz]))},1.)).xyz,kl=(uB[11]*vec4(${v3(HJ.knL)},1.)).xyz,hr=(uB[14]*vec4(${v3(add(HJ.hiR, [0, 0, H.hz]))},1.)).xyz,kr=(uB[14]*vec4(${v3(HJ.knR)},1.)).xyz;
  float za=${by(H.fat.z[0], H.thin.z[0])},zb=${by(H.fat.z[1], H.thin.z[1])};
  vec3 al=(uB[0]*vec4(${v3([H.tx, H.ty[0], H.tz])}+vec3(0.,0.,za),1.)).xyz,bl=(uB[2]*vec4(${v3([H.tx, H.ty[1], H.tz])}+vec3(0.,0.,zb),1.)).xyz,ar=(uB[0]*vec4(${v3([-H.tx, H.ty[0], H.tz])}+vec3(0.,0.,za),1.)).xyz,br=(uB[2]*vec4(${v3([-H.tx, H.ty[1], H.tz])}+vec3(0.,0.,zb),1.)).xyz;
  vec3 ul=(uB[5]*vec4(${v3(mix3(HJ.elL, HJ.shL, H.armTop[0]))},1.)).xyz,ur=(uB[8]*vec4(${v3(mix3(HJ.elR, HJ.shR, H.armTop[0]))},1.)).xyz,el=(uB[5]*vec4(${v3(HJ.elL)},1.)).xyz,fl=(uB[7]*vec4(${v3(handEnd('L'))},1.)).xyz,er=(uB[8]*vec4(${v3(HJ.elR)},1.)).xyz,fr=(uB[10]*vec4(${v3(handEnd('R'))},1.)).xyz;
  if(sc){/* (flat across the whole of a scarf's end: rounding off under one edge of it, it twisted that edge out) */vec3 w=(al-ar)*.35;al+=w;ar-=w;w=(bl-br)*.35;bl+=w;br-=w;}
  float ra=(${f(H.thigh[0] + H.off)}+${by(H.fat.thigh[0], H.thin.thigh[0])})*k,rb=(${f(H.thigh[1] + H.off)}+${by(H.fat.thigh[1], H.thin.thigh[1])})*k,rt=(${f(H.trunk[0] + H.off)}+${by(H.fat.trunk[0], H.thin.trunk[0])})*k,ru=(${f(H.trunk[1] + H.off)}+${by(H.fat.trunk[1], H.thin.trunk[1])})*k,rm=(${f(H.arm + H.off)}+${by(H.fat.arm, H.thin.arm)})*k;ra-=in_;rb-=in_;rt-=in_;ru-=in_;rm-=in_;
  vec3 dn=normalize(vec3(0.,-1.,0.)+d0*${f(H.stiff)}+vec3(0.,1e-3,0.));x=R;
  /* where it hangs from a slimmer body it leaves that body smoothly, and reaches the full width further down: no shelf at the seam */
  float qt=inSlab(R,al,bl,ar,br,rt,ru),qh=inSlab(R,hl,kl,hr,kr,ra,rb),q1=1.;/* a scarf lies as far out as it was cut to: on a shirt or on a coat */if(sc)qt=qh=q1=clamp(inSlab(P,al,bl,ar,br,rt,ru),.75,1.6);else{qt=clamp(qt,.85,1.);qh=clamp(qh,.85,1.);}
  /* (the same over the arms: from a narrow shoulder a cape comes down onto the arm, and does not jump out over it) */
  float qa=1.,qb=1.;if(cape){qa=clamp(offLine(R,ul,el)/rm,.7,1.);qb=clamp(offLine(R,ur,er)/rm,.7,1.);}
  float lay=${f(H.lift)}-in_+${f(H.heap[0])}*(1.-abs(hg.w))+${f(H.heap[1])}*(1.+sin(hg.x*${f(H.heap[2])}+hg.z*${f(H.heap[3])}));
  vec3 tm=(al+ar)*.5,um=(bl+br)*.5,om=um-tm;om=R-tm-om*(dot(R-tm,om)/dot(om,om));
  float hd_=${f(H.hand)}*k;
  for(int i=0;i<${H.steps};i++){
   float g=min(1.,float(i+1)*l/(k*${f(H.full)})),gt=mix(qt,q1,g),gh=mix(qh,q1,g);vec3 o=x;x+=dn*l;
   for(int j=0;j<2;j++){
    x=slab(x,al,bl,ar,br,rt*gt,ru*gt);x=slab(x,hl,kl,hr,kr,ra*gh,rb*gh);x=capsule(x,hl,kl,ra*gh,rb*gh);x=capsule(x,hr,kr,ra*gh,rb*gh);
    if(cape){float a=rm*mix(qa,1.,g),b=rm*mix(qb,1.,g);x=sleeve(x,om,tm,um,ul,el,a*${f(H.armTop[1])},a);x=sleeve(x,om,tm,um,ur,er,b*${f(H.armTop[1])},b);/* (the forearm and the hand as one) */x=sleeve(x,om,tm,um,el,fl,a,a+hd_);x=sleeve(x,om,tm,um,er,fr,b,b+hd_);}
    if(uGr.y>.5)x.y=max(x.y,x.x*uGr.x+x.z*uGr.z+uGr.w+lay);
    if(j<1)x=o+normalize(x-o)*l;}}
  if(sc){vec3 a=(al+ar)*.5,h=(bl+br)*.5-a,e=P-a-h*clamp(dot(P-a,h)/dot(h,h),0.,1.);e=normalize(e);x-=e*min(0.,dot(x-P,e));if(uGr.y>.5)x.y=max(x.y,x.x*uGr.x+x.z*uGr.z+uGr.w+lay);}
  /* its face turns with it */
  vec3 d1=normalize(x-R),v=cross(d0,d1);float c=dot(d0,d1);if(c>-.95)n=normalize(n*c+cross(v,n)+v*(dot(v,n)/(1.+c)));
  return x;}`;
};
/* the ground under someone in hanging cloth, as a plane: asked for again only once they have moved */
const HANG_OFF = [0, 0, 0, 0];
function hangGround(r) {
  const W = r.w, p = W && W.pel, G = r.gnd; if (!p || !G) return HANG_OFF;
  const c = r._gr; if (c && abs(c.x - p[0]) + abs(c.z - p[2]) + abs(c.y - p[1]) < .03) return c.v;
  const at = (x, z) => G(x, z, p[1] + .4), y = at(p[0], p[2]), e = .35, gx = clamp((at(p[0] + e, p[2]) - at(p[0] - e, p[2])) / (2 * e), -.8, .8), gz = clamp((at(p[0], p[2] + e) - at(p[0], p[2] - e)) / (2 * e), -.8, .8);
  r._gr = {x: p[0], y: p[1], z: p[2], v: [gx, 1, gz, y - gx * p[0] - gz * p[2]]}; return r._gr.v;
}
