/* ===== Water shading: rivers, creeks and ponds =====
   The surface is lit like real water at night: a Fresnel mix of what it mirrors (the night sky rendered into a
   hemisphere map, the banks and trees by screen-space reflection, torches and lamps as long shimmering streaks)
   and what lies under it (the scene refracted, absorbed and scattered by depth, with caustics in the shallows).
   Its shape comes from: an interactive ripple simulation (37-water-sim), wind waves on open water (Gerstner),
   the wave map advected and stretched along the current (flow cells), standing waves in rapids, pillows and wakes
   at rocks. Foam is aerated water lit by the scene, made from turbulence, rocks, splashes and slack water at the banks.
   Meshes and the render pass are in 38-water-pass. */

/* shared: world flow map, wave map, wind waves */
const WCOM = `
uniform sampler2D uWF,uWN,uSim;uniform vec4 uWFp,uSP;uniform vec2 uWind;uniform float uWQ,uWs/* the wind's strength, 1 = an ordinary night: a mirror in a calm */;
vec4 wf(vec2 p){vec4 w=texture(uWF,p*uWFp.y+.5);return vec4((w.rg-.5)*8.,w.b,w.a);}
float wh1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
/* wind waves on open water: six trochoids around the wind with deep-water dispersion. A forest pond at night is
   sheltered: mostly glassy (a mirror), with gusts sweeping across it as patches of ruffled water (cat's paws) */
float gustW(vec2 p){vec2 q=p*.03-uWind*uTime*.05;return (.08+1.1*smoothstep(.42,.85,texture(uWN,q*.11).b*.6+texture(uWN,q*.37+.5).b*.4))*uWs;}
vec3 windW(vec2 p,float amp){vec3 s=vec3(0);if(amp<.001)return s;
 for(int i=0;i<6;i++){float fi=float(i),a=(fi-2.5)*.3+(mod(fi,2.)-.5)*.25;vec2 d=vec2(uWind.x*cos(a)-uWind.y*sin(a),uWind.x*sin(a)+uWind.y*cos(a));
  float lam=2.4*pow(.66,fi),k=6.2832/lam,w=sqrt(9.81*k),A=amp*lam*.03,ph=k*dot(d,p)-w*uTime+fi*1.7;s+=vec3(d*(A*k*cos(ph)),A*sin(ph));}
 return s;}
/* standing waves in fast water: trains of crests across the current that stay put while the water rushes through
   them (wavelength from the speed, 2 pi v^2 / g). Each 12 m cell holds its own train (several crests, its own phase and
   a slight skew); neighbouring cells are blended by energy, not averaged, so the trains keep their height instead of
   cancelling into a flat mush where two cells meet */
vec3 standW(vec2 p){vec2 g=p/12.-.5,i0=floor(g),f=fract(g);f=f*f*(3.-2.*f);vec3 s=vec3(0);float W=0.;
 for(int j=0;j<4;j++){vec2 o=vec2(float(j&1),float(j>>1));float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y);vec2 c=(i0+o+.5)*12.;vec4 q=wf(c);float sp=length(q.xy);W+=w*w;if(sp<1.)continue;
  float sk=(wh1(c+2.)-.5)*.5;vec2 fd=q.xy/sp;fd=vec2(fd.x*cos(sk)-fd.y*sin(sk),fd.x*sin(sk)+fd.y*cos(sk));vec2 fp=vec2(-fd.y,fd.x),r=p-c;
  float al=dot(r,fd),ac=dot(r,fp),lam=clamp(.64*sp*sp,1.3,5.5),k=6.2832/lam,kc=k*.55;
  float A=.24*q.z*smoothstep(1.,2.6,sp)*(.8+.2*sin(uTime*2.3+wh1(c)*6.)),ph=k*al+wh1(c+.5)*6.,pc=kc*ac+wh1(c+1.)*6.,m=.6+.4*sin(pc);
  /* (a little sharper at the crest than a sine: the second harmonic) */
  float h=sin(ph)+.25*cos(2.*ph),dh=cos(ph)-.5*sin(2.*ph);
  s+=w*vec3(fd*(A*k*dh*m)+fp*(A*h*.4*kc*cos(pc)),A*h*m);}
 return s/max(sqrt(W),.5);}
vec4 simS(vec2 p){vec2 u=(p-uSP.xy)/uSP.z;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0);return texture(uSim,u);}
`;

const WVS_FAR = `layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec2 aU;
uniform mat4 uVP;out vec3 vP;out vec4 vF,vE;out float vZ;
void main(){vP=aP;vF=aN;vE=vec4(aU,0.,0.);gl_Position=uVP*vec4(aP,1.);vZ=gl_Position.w;}`;
/* the dense grid that follows the camera: one 16x16 patch per instance, heights from the environment textures,
   displaced by the ripples, the wind waves and the standing waves (fading out toward the grid's edge) */
const WVS_NEAR = `layout(location=0)in vec2 aP;layout(location=4)in vec4 iP;
uniform mat4 uVP;uniform vec3 uCam;uniform float uTime,uEN,uEdx;uniform sampler2D uE1,uE2;uniform vec4 uWR;out vec3 vP;out vec4 vF,vE;out float vZ;${WCOM}
void main(){vec2 I=iP.xy+aP;ivec2 st=ivec2(mod(I,uEN));vec4 e1=texelFetch(uE1,st,0),e2=texelFetch(uE2,st,0);vec2 p=(I+.5)*uEdx;
 float ed=min(min(p.x-uWR.x,uWR.z-p.x),min(p.y-uWR.y,uWR.w-p.y));float fd=smoothstep(32.,14.,distance(p,uCam.xz))*smoothstep(0.,6.,ed)*step(-.5,-e2.a);
 vec2 wv=e1.gb;float sp=length(wv);float h=simS(p).r+windW(p,e2.b*smoothstep(1.,.3,sp)*uWQ*.35).z*gustW(p)+standW(p).z;
 vec3 P=vec3(p.x,e2.r+h*fd,p.y);vP=P;vF=vec4(e1.gb,e1.a,e1.r);vE=vec4(e2.b,e2.a,1.,h*fd);gl_Position=uVP*vec4(P,1.);vZ=gl_Position.w;}`;

const WFS = `${RIM_LINE_GL}in vec3 vP;in vec4 vF,vE;in float vZ;out vec4 o;
uniform sampler2D uSky,uSC,uSD,uNo;uniform mat4 uVP,uIVP;uniform vec2 uRes,uNF;uniform vec4 uWR,uRk[24];uniform int uWRk,uSSRn;uniform float uClr;uniform float uNear,uHasC,uSSR,uCau,uDbg;${LIT}uniform vec3 uMD;${WCOM}${ICE_COVER}
float lz(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
vec3 skyR(vec3 r,float lod){r.y=max(r.y,0.);return textureLod(uSky,r.xz/(1.+r.y)*.5+.5,lod).rgb;}
/* the wave map carried downstream: four cells each read the current at their centre, two phases per cell hide the resets */
vec4 flowT(vec2 p,float C,float sc,float rate){vec2 g=p/C-.5,i0=floor(g),f=fract(g);f=f*f*(3.-2.*f);vec4 acc=vec4(0);
 for(int j=0;j<4;j++){vec2 o=vec2(float(j&1),float(j>>1));float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y);vec2 c=(i0+o+.5)*C;vec4 q=wf(c);float s=length(q.xy);
  vec2 fd=s>.04?q.xy/s:normalize(uWind+vec2(.3,.1)),fp=vec2(-fd.y,fd.x),r=p-c,lq=vec2(dot(r,fd),dot(r,fp));float st=1.+min(s,3.5)*.6,ph=wh1(c*.37),tt=uTime*rate+ph;
  float t0=fract(tt),t1=fract(tt+.5),b0=1.-abs(t0*2.-1.),dr=max(s,.06)/rate;
  vec2 u0=vec2((lq.x-dr*(t0-.5))/st,lq.y)/sc+vec2(wh1(c+floor(tt)),wh1(c.yx+floor(tt)*1.3)),u1=vec2((lq.x-dr*(t1-.5))/st,lq.y)/sc+vec2(wh1(c+floor(tt+.5)+7.),wh1(c.yx+floor(tt+.5)*1.3+3.));
  vec4 n=texture(uWN,u0)*b0+texture(uWN,u1)*(1.-b0);vec2 d=(n.rg*2.-1.)*vec2(1./st,1.);acc+=w*vec4(fd*d.x+fp*d.y,n.b,n.a);}
 return acc;}
void main(){vec2 p=vP.xz;/* no water past the lip of the world: there it falls (38b) */if(rimPast(p)>.12)discard;if(uNear<.5&&p.x>uWR.x&&p.x<uWR.z&&p.y>uWR.y&&p.y<uWR.w)discard;
 vec3 Vv=uCam-vP;float dist=length(Vv);vec3 V=Vv/dist;bool below=uCam.y<vP.y-.02;
 vec2 fl=vF.xy;float spd=length(fl),tu=vF.z,fetch=vE.x,shore=vE.y;
 float lod1=smoothstep(140.,20.,dist),lod2=smoothstep(45.,6.,dist);
 /* --- shape --- */
 vec2 sl=vec2(0);float foam=0.,fp=0.;
 vec4 a=flowT(p,7.,4.2,.22);sl+=a.xy*.11*(.12+.88*smoothstep(.05,.6,spd))*lod1;fp=a.w;
 if(uWQ>.5){vec4 b=flowT(p,3.2,1.25,.45);sl+=b.xy*.07*lod2*(.4+.6*smoothstep(.1,.8,spd)+tu*.8);fp=fp*.55+b.w*.45;}
 float calm=fetch*smoothstep(1.,.25,spd);
 if(calm>.01){float g=gustW(p);vec3 w=windW(p,calm*uWQ*.35);sl+=w.xy*g;
  vec2 q1=p/.9+uWind*uTime*.32,q2=mat2(.8,.6,-.6,.8)*p/.37+vec2(uWind.y,-uWind.x)*uTime*.2+uWind*uTime*.3;
  sl+=((texture(uWN,q1).rg*2.-1.)*.05*lod1+(texture(uWN,q2).rg*2.-1.)*.035*lod2)*calm*g;}
 vec3 sw=standW(p);sl+=sw.xy*lod1;
 /* churn: in white water the surface boils and chops between the standing waves, short steep facets torn along the
    current (the wave map at a small scale, carried at the water's own speed) */
 float ch=smoothstep(.3,.85,tu)*lod2;
 if(ch>.01){vec2 fd=spd>.05?fl/spd:vec2(1,0);vec2 q=vec2(dot(p,fd),dot(p,vec2(-fd.y,fd.x)))*vec2(.55,1.25);
  vec2 c1=texture(uWN,q*.45-vec2(uTime*spd*.25,0.)).rg*2.-1.,c2=texture(uWN,q*1.1+vec2(.37,.11)-vec2(uTime*spd*.55,uTime*.1)).rg*2.-1.;
  sl+=(c1.x*fd+c1.y*vec2(-fd.y,fd.x))*.22*ch+(c2.x*fd+c2.y*vec2(-fd.y,fd.x))*.16*ch;}
 /* rocks: a pillow of water piled against them, foam where the water meets the rock, eddy lines and foam trails behind
    (slow water only wrinkles round a rock: the foam comes with speed) */
 float rf=0.;
 for(int i=0;i<uWRk;i++){vec4 R=uRk[i];vec2 r=p-R.xy;float d=length(r);if(d>R.z*9.)continue;vec2 fd=spd>.05?fl/spd:vec2(1,0),fq=vec2(-fd.y,fd.x);float al=dot(r,fd),ac=dot(r,fq),rr=R.z;
  float em=smoothstep(-.25,.05,R.w),sub_=smoothstep(-.5,-.05,R.w)*(1.-em),v=min(spd,4.)/3.;
  float edge=d-rr*(.95+.1*sin(atan(r.y,r.x)*5.+uTime*2.));rf+=em*exp(-edge*edge/(.03+.08*v))*(.35+.8*v*smoothstep(.5*rr,-rr,al))*(.08+.92*smoothstep(.5,2.2,spd));
  float pil=exp(-P2((al+rr*1.1)/(rr*.7))-P2(ac/(rr*1.1)))*(em+sub_)*v*.35;sl+=-fd*pil*(al+rr*1.1)/(rr*rr*.5)*.25;
  float wake=smoothstep(-.2*rr,rr*.6,al)*exp(-max(al,0.)/(rr*(4.+5.*v)));float wl=rr*(1.+al/(rr*5.));
  rf+=(em+sub_*.6)*wake*v*smoothstep(.6,2.,spd)*(exp(-P2((abs(ac)-wl)/(rr*.32)))*.9+exp(-ac*ac/(rr*rr*.5))*sub_*.8);
  sl+=fq*sign(ac)*wake*v*.06*sin(al*6./rr-uTime*5.)*(em+sub_);}
 /* ripples from the simulation, and the foam it carries */
 float sf=0.;vec2 gs=vec2(0);{vec2 u=(p-uSP.xy)/uSP.z;if(u.x>.01&&u.y>.01&&u.x<.99&&u.y<.99){float e=uSP.w/uSP.z;vec4 c=texture(uSim,u);
  vec2 g=vec2(texture(uSim,u+vec2(e,0)).r-texture(uSim,u-vec2(e,0)).r,texture(uSim,u+vec2(0,e)).r-texture(uSim,u-vec2(0,e)).r)/(2.*uSP.w);
  float k=smoothstep(.01,.06,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));gs=g*k;sl+=gs*1.5;sf=c.b*k;}}
 /* rain on it: rings, and a haze of small ones farther off */
 float rn=0.;/* ring crests and the spray over them, lit like froth */
 if(uWf.y>.01){float rk=uWf.y*(1.-wxRoof(vP,.3)),rl=smoothstep(24.,9.,dist);if(rl>0.){vec2 g=wxRings(p,uTime,uWf.y);sl+=g*.42*rl*rk;rn=smoothstep(.12,.8,length(g))*rl*rk;}sl+=(texture(uWN,p*1.9+uTime*vec2(.9,-.7)).rg*2.-1.)*.05*rk*smoothstep(60.,8.,dist);}
#ifdef WINTER
 float lip,ic=iceCover(p,spd,tu,shore,lip);if(below)ic=0.;/* (20e-ice) */sl*=1.-.985*ic;tu*=1.-ic;rf*=1.-ic;sf*=1.-ic;rn*=1.-ic;
#endif
 float rough=.012+.05*uWf.y+.05*smoothstep(10.,160.,dist)+tu*.05;
 vec3 N=normalize(vec3(-sl.x,1.,-sl.y));
 /* --- foam: churned water, rocks, splashes, slack water at the banks --- */
 float dep=vF.w;
 /* white water gathers on the crests of the standing waves and thins in the troughs between them */
 float crest=smoothstep(-.03,.12,sw.z)*smoothstep(.25,.6,tu);
 float slack=smoothstep(.45,.05,spd)*smoothstep(-1.6,-.25,shore)*smoothstep(.45,.8,fp)*.4*(1.-calm*.5);
 /* af: the share of the surface that is broken. Riffles (turbulence under about .35) stay clear water */
 float af=clamp(smoothstep(.32,.95,tu)*(.55+.55*crest)+crest*.18+rf+sf*.8+slack,0.,1.);
 /* (blending cells, phases and layers flattens the pattern toward its mean: stretch it back to full contrast) */
 float fpt=clamp((fp*.7+texture(uWN,p*.31+fl*uTime*-.05).a*.3-.4)*2.4+.5,0.,1.);
 /* the froth is revealed from its densest clumps down as af grows, with soft edges: thin foam is a translucent lace of
    bubbles the dark water shows through, only thick churned water turns opaque */
 float thr=mix(.9,.1,af),fm=smoothstep(thr-.26,thr+.14,fpt);
 foam=fm*(.25+.7*af)*(.8+.2*lod1);if(uClr>0.)foam*=mix(.16,.75,smoothstep(.45,.9,af));/* (the morning after: the thin froth of quiet water is nearly gone, it would lie white in the sun over whoever is down there) */ foam=max(foam,rn*.34+uWf.y*.035*(1.-wxRoof(vP,.3)));if(uDbg==3.)foam=0.;
#ifdef WINTER
 foam*=1.-ic;
#endif

 vec3 Nf=normalize(N+vec3(fpt-.5,0.,fp-.5)*.6);
 /* --- light at the surface --- */
 float sh=shSun(vP,vec3(0,1,0));
 vec3 Li=uAmU*1.3+uSunC*max(uSunD.y,0.)*.6*sh;
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-vP;float d2=dot(L,L);float r=uLP[i].w;if(d2>r*r)continue;Li+=uLC[i]*lfall(d2,uLD[i],r)*.35;}
 /* --- what is under the surface --- */
 vec2 suv=gl_FragCoord.xy/uRes;float nv=max(dot(N,V),.001);
 /* forest water: tannin-stained, olive-brown in depth, a faint in-scatter (it must stay darker than the land at night) */
 vec3 sig=vec3(.75,.55,.6)*(1.-uClr),scol=vec3(.007,.011,.009),under;
#ifdef WINTER
 sig=vec3(.8,.66,.6);scol=vec3(.0065,.0085,.0105);/* cold and clear: nothing green in it */
#endif
float path,alpha=1.;
 if(uHasC>.5){float zs=lz(texture(uSD,suv).r);float k=clamp((zs-vZ)*.6,0.,1.);vec2 ruv=suv+vec2(N.x,N.z)*.06*k/(1.+vZ*.04);
  float zr=lz(texture(uSD,ruv).r);if(zr<vZ)ruv=suv,zr=zs;path=max(0.,(zr-vZ)*dist/vZ);
  under=texture(uSC,ruv).rgb;
  if(uCau>.5){vec4 B=uIVP*vec4(ruv*2.-1.,texture(uSD,ruv).r*2.-1.,1.);vec3 Pb=B.xyz/B.w;float bd=max(0.,vP.y-Pb.y);vec2 q=Pb.xz*1.7+fl*uTime*.3;
   float c1=texture(uWN,q*.21+uTime*vec2(.031,.017)).b,c2=texture(uWN,q*.29-uTime*vec2(.023,.027)).b;float cs=pow(1.-abs(c1-c2),7.);
   under*=1.+(cs*1.6-.35)*exp(-bd*1.1)*smoothstep(.0,.15,bd)*(1.-foam);}
  float vd=max(dep,0.);vec3 T=exp(-sig*(path+vd));under=under*T+scol*Li*(1.-exp(-(path+vd*.5)*.7));
 }else{path=max(dep,0.)/max(nv,.25);vec3 T=exp(-sig*path*1.2);alpha=1.-dot(T,vec3(.3,.4,.3));under=scol*Li*(1.-exp(-path*.7));}
 /* --- what it mirrors --- */
 vec3 Rd=reflect(-V,N);if(below)Rd=reflect(-V,-N);
 float lod=clamp(rough*60.+(1.-lod1)*2.,0.,6.);vec3 refl=skyR(Rd,lod);
 float md=dot(normalize(Rd),uMD);refl*=mix(1.,sh,smoothstep(.97,.999,md));
 /* the banks and the trees darken the low sky they hide; screen-space reflection finds them when they are on screen */
 float occ=mix(.1,1.,smoothstep(.0,.5,Rd.y));refl*=occ;
 /* screen-space reflection: the mirrored ray is marched in even steps across the screen (not in metres), so every
    few pixels along its path are tested and thin things (trunks, poles, people) are caught as well as banks; depth
    along the ray is perspective-correct (1/w is linear on screen). A hit is where the ray passes from in front of the
    scene to just behind it. The loop is a texture read and a compare, kept small so software renderers compile it
    cheaply; the hit is shaded once, after the loop */
 if(uSSR>.25&&uHasC>.5&&!below){
  vec4 c0=uVP*vec4(vP,1.),cd=uVP*vec4(Rd,0.);float tm=80.;if(cd.w<0.)tm=min(tm,(c0.w-.2)/-cd.w);vec4 c1=c0+cd*tm;
  vec2 s0=c0.xy/c0.w*.5+.5,s1=c1.xy/c1.w*.5+.5;float i0=1./c0.w,i1=1./c1.w;
  /* (cut the segment where it leaves the screen) */
  vec2 dv=s1-s0;float gm=1.;
  if(dv.x>1e-5)gm=min(gm,(1.-s0.x)/dv.x);if(dv.x<-1e-5)gm=min(gm,-s0.x/dv.x);if(dv.y>1e-5)gm=min(gm,(1.-s0.y)/dv.y);if(dv.y<-1e-5)gm=min(gm,-s0.y/dv.y);
  /* (uSSRn steps, a little denser near the water; the bound is a uniform so compilers keep one copy of the loop
     instead of unrolling it, which made software renderers use gigabytes) */
  float fn=float(uSSRn),jit=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),f=-jit/fn;
  float gh=-1.,dp=-1.,wp=c0.w;
  for(int i=0;i<uSSRn;i++){f+=1./fn;float g=gm*f*(.6+.4*f);vec2 u=s0+dv*g;float w=1./mix(i0,i1,g);
   float dd=w-lz(textureLod(uSD,u,0.).r);
   if(dd>.02&&dp<=.02&&dd<max((w-wp)*2.5,.6)){gh=g;break;}
   dp=dd;wp=w;}
  if(gh>=0.){vec2 uh=s0+dv*gh;
   float e=smoothstep(0.,.06,min(min(uh.x,uh.y),min(1.-uh.x,1.-uh.y)));refl=mix(refl,textureLod(uSC,uh,0.).rgb,e*smoothstep(.0,.05,Rd.y+.05));if(uDbg==5.)refl=vec3(1,0,0);}}
 float F=.02+.98*pow(1.-nv,5.);
 if(below){/* from under the water: the sky through Snell's window, mirror-dark everywhere else */
  float cw=dot(V,-N);F=smoothstep(.62,.7,1.-cw*cw)*.9+.1;refl=scol*Li*.4;}
 /* torches and lamps: each one a long broken streak across the water */
 vec3 sp=vec3(0);
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-vP;float d2=dot(L,L);float r=uLP[i].w*1.6;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),nl=max(dot(N,L),0.);
  float al=max(rough*1.6,.0025)+.06/(d1+1.);al=min(al+.04/(dist*.1+1.)*0.,1.);float a2=al*al,q=nh*nh*(a2-1.)+1.,D=a2/(3.1416*q*q);float fl_=.02+.98*pow(1.-max(dot(H,V),0.),5.);
  float at=1./(d2*.25+1.)*P2(1.-d2/(r*r));if(uLD[i].w>-1.)at*=smoothstep(uLD[i].w-.1,1.,dot(-L,uLD[i].xyz))*.5+.05;sp+=uLC[i]*D*fl_*nl*at*.06*(1.-foam);}
 if(uClr>0.)sp*=.1;
 vec3 col=mix(under,refl,F)+sp;
 /* ripple rings catch the sky: a facet tilted by a passing ring mirrors more of it than the flat water around
    (Fresnel rises steeply off the flat), so rings read as faint bright lines on dark water even on a moonless night */
 col+=skyR(vec3(0,1,0),4.)*min(length(gs)*3.,.8)*(1.-foam)*(uClr>0.?.05:1.)/* (that is for dark nights: under a bright sky every ring would be a white oval) */*(below?0.:1.);
 /* foam is lit like any rough white surface, with the shape of the water it rides on; the pits of the froth are
    darker, the clumps brighter. Under it the water is milky with bubbles (rapids read as white water as a whole,
    not white patches on dark glass) */
 vec3 fc=lit(vP+vec3(0,.01,0),Nf,vec3(0,1,0),vec3(.5,.54,.55)*(.55+.45*fpt),.85,1.,.4,.1);
 vec3 milk=vec3(.2,.24,.23)*Li*.8;
 col=mix(col,milk,clamp(af*.4,0.,.35)*(1.-F));
 col=mix(col,fc,foam);alpha=max(alpha,foam);${ICE_LOOK}
 /* soft shorelines */
 float sfade=smoothstep(0.,.07,uHasC>.5?path*nv+.004:dep);
 if(uDbg==4.)col=vec3(foam*.3,sf*.3,clamp(tu,0.,1.)*.3);
 if(uDbg==5.)col=refl;
 if(uDbg==6.)col=vec3(1,0,1)*(.3+.7*float(uNear>.5));
 if(uHasC>.5){col=mix(texture(uSC,suv).rgb,col,sfade);o=vec4(col,1.);}
 else{alpha=clamp(max(alpha,F),0.,1.)*sfade;o=vec4(col*alpha,alpha);}
}`;

/* the ripple simulation step: a damped wave equation on a camera-following height field, advected by the current,
   walls where the env says there is no water, plus the foam it carries */
const WSIM = `in vec2 v;out vec4 o;uniform sampler2D uS,uE;uniform vec2 uO,uPO;uniform float uM,uDs,uEW,uDt,uT;uniform vec4 uSrc[48];uniform int uNS;
vec4 S(vec2 w){vec2 u=(w/uDs-uPO)/uM;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0);return texture(uS,u);}
void main(){vec2 ij=floor(gl_FragCoord.xy);vec2 w=(uO+ij+.5)*uDs;vec4 e=texture(uE,w/uEW);float dep=e.r;
 vec2 p=w-e.gb*uDt;vec4 c=S(p),n=S(p+vec2(0,uDs)),s=S(p-vec2(0,uDs)),a=S(p+vec2(uDs,0)),b=S(p-vec2(uDs,0));
 float cw=min(1.15,sqrt(9.81*max(dep,.0005))),k=cw*uDt/uDs;k*=k;
 float damp=.9965-.012*e.a-.05*smoothstep(.06,.0,dep);
 float h=c.r,hn=h+(h-c.g)*damp+k*(n.r+s.r+a.r+b.r-4.*h);hn*=.999;
 /* foam only where something actually broke the surface: splashes (strong sources) and waves steep enough to break.
    It drifts with the current and thins out within a couple of seconds (sooner in churning water, where the surface
    shader already draws the white water); ordinary ripples and wakes never whiten the water */
 float fo=c.b*(.988-.01*e.a);
 /* a source narrower than the grid can hold is spread over at least about a texel and a half, keeping its volume.
    Two kinds: a blow on the surface (a splash, a foot coming down), once; and a body that stays in it (radius below zero), which
    presses a dent of a few centimetres that the water flows round and closes behind it. (As blows, frame after frame, the
    bodies dug holes metres deep and threw waves as high: owner message 304) */
 for(int i=0;i<48;i++){if(i>=uNS)break;vec4 q=uSrc[i];float r=abs(q.w),rw=max(r,uDs*1.4),d=length(w-q.xy)/rw;if(d<2.2){float g=exp(-d*d*2.2),z=q.z*g*min(1.,r/rw+.35);
   if(q.w<0.)hn-=k*uDs*uDs/(rw*rw)*8.8*(1.-2.2*d*d)*z*.11;else{hn-=z*.032*(1.-1.6*d*d);fo+=smoothstep(.4,1.4,q.z)*g*.5;}}}
 /* never higher or deeper than this, whatever happens in it, and never down to the bottom */
 hn=clamp(hn,-min(.3,max(dep,0.)*.5),.3);
 float sl=length(vec2(a.r-b.r,n.r-s.r))/(2.*uDs);fo+=smoothstep(.5,.95,sl)*.04;
 vec2 eg=min(ij,uM-1.-ij);float edge=smoothstep(0.,10.,min(eg.x,eg.y));
 if(dep<=.0){hn=0.;fo*=.9;}
 o=vec4(hn*edge,h*edge,min(fo,1.)*edge,0.);}`;

/* the wave map: tileable heights from a few dozen wave trains plus detail, normals by differences, and a bubbly foam pattern */
const WNGEN = `in vec2 v;out vec4 o;uniform vec4 uK[40];${GLN}
float H(vec2 u){float h=0.;for(int i=0;i<40;i++){vec4 k=uK[i];h+=k.z*sin(6.2832*dot(k.xy,u)+k.w);}return h*.5+(pf(u,8.,4)-.5)*.35;}
/* aerated froth: soft clumps (smooth noise) riddled with round bubble holes of two sizes, so it never reads as a
   network of lines; the threshold in the surface shader reveals the densest clumps first as the foam thickens */
float foamP(vec2 u){float m=pf(u,5.,4)*.7+pf(u+.37,11.,3)*.3;
 vec3 a=vor(u*14.,vec2(14.)),b=vor(u*31.+.3,vec2(31.));
 float holes=smoothstep(.4,.16,a.x)*step(.4,a.z)+smoothstep(.34,.12,b.x)*step(.45,b.z)*.7;
 return clamp(smoothstep(.28,.72,m)*(1.-min(holes,1.)*.8)+(pf(u,32.,2)-.5)*.18,0.,1.);}
void main(){vec2 u=gl_FragCoord.xy/256.;float e=1./256.;float h=H(u),hx=H(u+vec2(e,0))-H(u-vec2(e,0)),hz=H(u+vec2(0,e))-H(u-vec2(0,e));
 vec2 n=vec2(-hx,-hz)/(2.*e)*.012;o=vec4(clamp(n*.5+.5,0.,1.),clamp(h*.25+.5,0.,1.),foamP(u));}`;

/* the night sky (31-sky) seen in every direction of the upper hemisphere, for the water to mirror */
function skyHemiFS() {
  const a = 'vec4 a=uIV*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);';
  if (!SKF2.includes(a)) return null;
  return SKF2.replace(a, 'vec2 hq=v*2.-1.;float hr=dot(hq,hq);vec3 d=normalize(vec3(2.*hq.x,1.-hr,2.*hq.y));');
}
