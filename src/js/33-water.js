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
uniform sampler2D uWF,uWN,uSim;uniform vec4 uWFp,uSP;uniform vec2 uWind;uniform float uWQ;
vec4 wf(vec2 p){vec4 w=texture(uWF,p*uWFp.y+.5);return vec4((w.rg-.5)*8.,w.b,w.a);}
float wh1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
/* wind waves on open water: six trochoids around the wind with deep-water dispersion; gusts sweep across as patches */
float gustW(vec2 p){vec2 q=p*.03-uWind*uTime*.05;return .35+.95*smoothstep(.3,.8,texture(uWN,q*.11).b*.6+texture(uWN,q*.37+.5).b*.4);}
vec3 windW(vec2 p,float amp){vec3 s=vec3(0);if(amp<.001)return s;
 for(int i=0;i<6;i++){float fi=float(i),a=(fi-2.5)*.3+(mod(fi,2.)-.5)*.25;vec2 d=vec2(uWind.x*cos(a)-uWind.y*sin(a),uWind.x*sin(a)+uWind.y*cos(a));
  float lam=2.4*pow(.66,fi),k=6.2832/lam,w=sqrt(9.81*k),A=amp*lam*.03,ph=k*dot(d,p)-w*uTime+fi*1.7;s+=vec3(d*(A*k*cos(ph)),A*sin(ph));}
 return s;}
/* standing waves in fast water: crests across the current that stay put while the water rushes through them */
vec3 standW(vec2 p){vec2 g=p/5.-.5,i0=floor(g),f=fract(g);f=f*f*(3.-2.*f);vec3 s=vec3(0);
 for(int j=0;j<4;j++){vec2 o=vec2(float(j&1),float(j>>1));float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y);vec2 c=(i0+o+.5)*5.;vec4 q=wf(c);float sp=length(q.xy);if(sp<1.)continue;
  vec2 fd=q.xy/sp,fp=vec2(-fd.y,fd.x);vec2 r=p-c;float al=dot(r,fd),ac=dot(r,fp);float lam=clamp(.64*sp*sp,1.3,5.5),k=6.2832/lam;
  float A=.16*q.z*smoothstep(1.,2.6,sp)*(.75+.25*sin(uTime*2.3+wh1(c)*6.)),ph=k*al+wh1(c+.5)*6.,m=.65+.35*sin(ac*k*.7+wh1(c+1.)*6.);
  s+=w*vec3(fd*(A*k*cos(ph)*m)+fp*(A*sin(ph)*.35*k*.7*cos(ac*k*.7+wh1(c+1.)*6.)),A*sin(ph)*m);}
 return s;}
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
 vec2 wv=e1.gb;float sp=length(wv);float h=simS(p).r+windW(p,e2.b*smoothstep(1.,.3,sp)*uWQ).z*gustW(p)+standW(p).z;
 vec3 P=vec3(p.x,e2.r+h*fd,p.y);vP=P;vF=vec4(e1.gb,e1.a,e1.r);vE=vec4(e2.b,e2.a,1.,h*fd);gl_Position=uVP*vec4(P,1.);vZ=gl_Position.w;}`;

const WFS = `in vec3 vP;in vec4 vF,vE;in float vZ;out vec4 o;
uniform sampler2D uSky,uSC,uSD,uNo;uniform mat4 uVP,uIVP;uniform vec2 uRes,uNF;uniform vec4 uWR,uRk[24];uniform int uWRk;uniform float uNear,uHasC,uSSR,uCau;${LIT}uniform vec3 uMD;${WCOM}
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
void main(){vec2 p=vP.xz;if(uNear<.5&&p.x>uWR.x&&p.x<uWR.z&&p.y>uWR.y&&p.y<uWR.w)discard;
 vec3 Vv=uCam-vP;float dist=length(Vv);vec3 V=Vv/dist;bool below=uCam.y<vP.y-.02;
 vec2 fl=vF.xy;float spd=length(fl),tu=vF.z,fetch=vE.x,shore=vE.y;
 float lod1=smoothstep(140.,20.,dist),lod2=smoothstep(45.,6.,dist);
 /* --- shape --- */
 vec2 sl=vec2(0);float foam=0.,fp=0.;
 vec4 a=flowT(p,7.,4.2,.22);sl+=a.xy*.11*(.35+.65*smoothstep(.05,.6,spd))*lod1;fp=a.w;
 if(uWQ>.5){vec4 b=flowT(p,3.2,1.25,.45);sl+=b.xy*.07*lod2*(.4+.6*smoothstep(.1,.8,spd)+tu*.8);fp=fp*.55+b.w*.45;}
 float calm=fetch*smoothstep(1.,.25,spd);
 if(calm>.01){float g=gustW(p);vec3 w=windW(p,calm*uWQ);sl+=w.xy*g;
  vec2 q1=p/.9+uWind*uTime*.32,q2=mat2(.8,.6,-.6,.8)*p/.37+vec2(uWind.y,-uWind.x)*uTime*.2+uWind*uTime*.3;
  sl+=((texture(uWN,q1).rg*2.-1.)*.05*lod1+(texture(uWN,q2).rg*2.-1.)*.035*lod2)*calm*g;}
 sl+=standW(p).xy*lod1;
 /* rocks: a pillow of water piled against them, foam where the water meets the rock, eddy lines and foam trails behind */
 float rf=0.;
 for(int i=0;i<24;i++){if(i>=uWRk)break;vec4 R=uRk[i];vec2 r=p-R.xy;float d=length(r);if(d>R.z*9.)continue;vec2 fd=spd>.05?fl/spd:vec2(1,0),fq=vec2(-fd.y,fd.x);float al=dot(r,fd),ac=dot(r,fq),rr=R.z;
  float em=smoothstep(-.25,.05,R.w),sub_=smoothstep(-.5,-.05,R.w)*(1.-em),v=min(spd,4.)/3.;
  float edge=d-rr*(.95+.1*sin(atan(r.y,r.x)*5.+uTime*2.));rf+=em*exp(-edge*edge/(.03+.08*v))*(.35+.8*v*smoothstep(.5*rr,-rr,al));
  float pil=exp(-pow((al+rr*1.1)/(rr*.7),2.)-pow(ac/(rr*1.1),2.))*(em+sub_)*v*.35;sl+=-fd*pil*(al+rr*1.1)/(rr*rr*.5)*.25;
  float wake=smoothstep(-.2*rr,rr*.6,al)*exp(-max(al,0.)/(rr*(4.+5.*v)));float wl=rr*(1.+al/(rr*5.));
  rf+=(em+sub_*.6)*wake*v*(exp(-pow((abs(ac)-wl)/(rr*.32),2.))*.9+exp(-ac*ac/(rr*rr*.5))*sub_*.8);
  sl+=fq*sign(ac)*wake*v*.06*sin(al*6./rr-uTime*5.)*(em+sub_);}
 /* ripples from the simulation, and the foam it carries */
 float sf=0.;{vec2 u=(p-uSP.xy)/uSP.z;if(u.x>.01&&u.y>.01&&u.x<.99&&u.y<.99){float e=uSP.w/uSP.z;vec4 c=texture(uSim,u);
  vec2 g=vec2(texture(uSim,u+vec2(e,0)).r-texture(uSim,u-vec2(e,0)).r,texture(uSim,u+vec2(0,e)).r-texture(uSim,u-vec2(0,e)).r)/(2.*uSP.w);
  float k=smoothstep(.01,.06,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));sl+=g*k;sf=c.b*k;}}
 float rough=.012+.05*smoothstep(10.,160.,dist)+tu*.05;
 vec3 N=normalize(vec3(-sl.x,1.,-sl.y));
 /* --- foam: churned water, rocks, splashes, slack water at the banks --- */
 float dep=vF.w;
 float af=clamp(tu*1.45-.28,0.,1.)+rf+sf*.9+smoothstep(.45,.05,spd)*smoothstep(-1.6,-.25,shore)*smoothstep(.3,.75,fp)*.55*(1.-calm*.5);
 float fpt=fp*.7+texture(uWN,p*.31+fl*uTime*-.05).a*.3;
 foam=smoothstep(1.-min(af,1.2)*.85,1.15-min(af,1.2)*.85,fpt+af*.12)*clamp(af*1.5,0.,1.);
 vec3 Nf=normalize(N+vec3(fpt-.5,0.,fp-.5)*.6);
 /* --- light at the surface --- */
 float sh=shSun(vP,vec3(0,1,0));
 vec3 Li=uAmU*1.3+uSunC*max(uSunD.y,0.)*.6*sh;
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-vP;float d2=dot(L,L);float r=uLP[i].w;if(d2>r*r)continue;Li+=uLC[i]/(d2+1.5)*pow(1.-d2/(r*r),2.)*.35;}
 /* --- what is under the surface --- */
 vec2 suv=gl_FragCoord.xy/uRes;float nv=max(dot(N,V),.001);
 /* forest water: tannin-stained, olive-brown in depth, a faint in-scatter (it must stay darker than the land at night) */
 vec3 sig=vec3(.44,.31,.36),scol=vec3(.026,.04,.034),under;float path,alpha=1.;
 if(uHasC>.5){float zs=lz(texture(uSD,suv).r);float k=clamp((zs-vZ)*.6,0.,1.);vec2 ruv=suv+vec2(N.x,N.z)*.06*k/(1.+vZ*.04);
  float zr=lz(texture(uSD,ruv).r);if(zr<vZ)ruv=suv,zr=zs;path=max(0.,(zr-vZ)*dist/vZ);
  under=texture(uSC,ruv).rgb;
  if(uCau>.5){vec4 B=uIVP*vec4(ruv*2.-1.,texture(uSD,ruv).r*2.-1.,1.);vec3 Pb=B.xyz/B.w;float bd=max(0.,vP.y-Pb.y);vec2 q=Pb.xz*1.7+fl*uTime*.3;
   float c1=texture(uWN,q*.21+uTime*vec2(.031,.017)).b,c2=texture(uWN,q*.29-uTime*vec2(.023,.027)).b;float cs=pow(1.-abs(c1-c2),7.);
   under*=1.+(cs*1.6-.35)*exp(-bd*1.1)*smoothstep(.0,.15,bd)*(1.-foam);}
  float vd=max(dep,0.);vec3 T=exp(-sig*(path+min(vd,path)*.6));under=under*T+scol*Li*(1.-exp(-(path+vd*.5)*.7));
 }else{path=max(dep,0.)/max(nv,.25);vec3 T=exp(-sig*path*1.2);alpha=1.-dot(T,vec3(.3,.4,.3));under=scol*Li*(1.-exp(-path*.7));}
 /* --- what it mirrors --- */
 vec3 Rd=reflect(-V,N);if(below)Rd=reflect(-V,-N);
 float lod=clamp(rough*60.+(1.-lod1)*2.,0.,6.);vec3 refl=skyR(Rd,lod);
 float md=dot(normalize(Rd),uMD);refl*=mix(1.,sh,smoothstep(.97,.999,md));
 /* the banks and the trees darken the low sky they hide; screen-space reflection finds them when they are on screen */
 float occ=mix(.18,1.,smoothstep(.0,.32,Rd.y));refl*=occ;
 if(uSSR>.25&&uHasC>.5&&!below){float t=.25;int ns=uSSR>.75?22:12;float gr=uSSR>.75?1.3:1.45;for(int i=0;i<22;i++){if(i>=ns)break;vec3 Q=vP+Rd*t;vec4 c=uVP*vec4(Q,1.);if(c.w<.1)break;vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;
   float zs=lz(texture(uSD,u).r);if(c.w>zs+.04&&c.w<zs+.35+t*.12){float e=smoothstep(0.,.08,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));refl=mix(refl,texture(uSC,u).rgb,e*smoothstep(.0,.05,Rd.y+.05));break;}t*=gr;}}
 float F=.02+.98*pow(1.-nv,5.);
 if(below){/* from under the water: the sky through Snell's window, mirror-dark everywhere else */
  float cw=dot(V,-N);F=smoothstep(.62,.7,1.-cw*cw)*.9+.1;refl=scol*Li*.4;}
 /* torches and lamps: each one a long broken streak across the water */
 vec3 sp=vec3(0);
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-vP;float d2=dot(L,L);float r=uLP[i].w*1.6;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),nl=max(dot(N,L),0.);
  float al=max(rough*1.6,.0025)+.06/(d1+1.);al=min(al+.04/(dist*.1+1.)*0.,1.);float a2=al*al,q=nh*nh*(a2-1.)+1.,D=a2/(3.1416*q*q);float fl_=.02+.98*pow(1.-max(dot(H,V),0.),5.);
  float at=1./(d2*.25+1.)*pow(1.-d2/(r*r),2.);if(uLD[i].w>-1.)at*=smoothstep(uLD[i].w-.1,1.,dot(-L,uLD[i].xyz))*.5+.05;sp+=uLC[i]*D*fl_*nl*at*.06*(1.-foam);}
 vec3 col=mix(under,refl,F)+sp;
 /* foam is lit like any rough white surface */
 vec3 fc=lit(vP+vec3(0,.01,0),Nf,vec3(0,1,0),vec3(.7,.73,.72),.85,1.,.4,.1);
 col=mix(col,fc,foam*.92);alpha=max(alpha,foam);
 /* soft shorelines */
 float sfade=smoothstep(0.,.07,uHasC>.5?path*nv+.004:dep);
 if(uHasC>.5){col=mix(texture(uSC,suv).rgb,col,sfade);o=vec4(col,1.);}
 else{alpha=clamp(max(alpha,F),0.,1.)*sfade;o=vec4(col*alpha,alpha);}
}`;

/* the ripple simulation step: a damped wave equation on a camera-following height field, advected by the current,
   walls where the env says there is no water, plus the foam it carries */
const WSIM = `in vec2 v;out vec4 o;uniform sampler2D uS,uE;uniform vec2 uO,uPO;uniform float uM,uDs,uEW,uDt,uT;uniform vec4 uSrc[48];uniform int uNS;
vec4 S(vec2 w){vec2 u=(w/uDs-uPO)/uM;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0);return texture(uS,u);}
float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){vec2 ij=floor(gl_FragCoord.xy);vec2 w=(uO+ij+.5)*uDs;vec4 e=texture(uE,w/uEW);float dep=e.r;
 vec2 p=w-e.gb*uDt;vec4 c=S(p),n=S(p+vec2(0,uDs)),s=S(p-vec2(0,uDs)),a=S(p+vec2(uDs,0)),b=S(p-vec2(uDs,0));
 float cw=min(1.15,sqrt(9.81*max(dep,.0005))),k=cw*uDt/uDs;k*=k;
 float damp=.9965-.012*e.a-.05*smoothstep(.06,.0,dep);
 float h=c.r,hn=h+(h-c.g)*damp+k*(n.r+s.r+a.r+b.r-4.*h);hn*=.9995;
 float fo=c.b*(.9935-.006*(1.-e.a));
 for(int i=0;i<48;i++){if(i>=uNS)break;vec4 q=uSrc[i];float d=length(w-q.xy)/q.w;if(d<2.2){float g=exp(-d*d*2.2);hn-=q.z*.012*g*(1.-.6*d*d);fo+=max(0.,q.z-.35)*g*.25;}}
 fo+=max(0.,abs(hn-h)-.0025)*12.;
 float ch=hs(floor(w*2.)+floor(uT*3.));fo+=smoothstep(.35,.95,e.a)*uDt*2.2*step(.6,ch);
 vec2 eg=min(ij,uM-1.-ij);float edge=smoothstep(0.,10.,min(eg.x,eg.y));
 if(dep<=.0){hn=0.;fo*=.9;}
 o=vec4(hn*edge,h*edge,min(fo,1.5)*edge,0.);}`;

/* the wave map: tileable heights from a few dozen wave trains plus detail, normals by differences, and a bubbly foam pattern */
const WNGEN = `in vec2 v;out vec4 o;uniform vec4 uK[40];${GLN}
float H(vec2 u){float h=0.;for(int i=0;i<40;i++){vec4 k=uK[i];h+=k.z*sin(6.2832*dot(k.xy,u)+k.w);}return h*.5+(pf(u,8.,4)-.5)*.35;}
float foamP(vec2 u){vec3 a=vor(u*7.,vec2(7.)),b=vor(u*17.+.3,vec2(17.)),c=vor(u*31.+.7,vec2(31.));
 float w=smoothstep(.12,.0,a.y-a.x)*.6+smoothstep(.1,.0,b.y-b.x)*.5+smoothstep(.09,.0,c.y-c.x)*.35;w+=smoothstep(.22,.05,b.x)*.25*step(.6,b.z);return clamp(w*(.55+.6*pf(u,5.,3)),0.,1.);}
void main(){vec2 u=gl_FragCoord.xy/256.;float e=1./256.;float h=H(u),hx=H(u+vec2(e,0))-H(u-vec2(e,0)),hz=H(u+vec2(0,e))-H(u-vec2(0,e));
 vec2 n=vec2(-hx,-hz)/(2.*e)*.012;o=vec4(clamp(n*.5+.5,0.,1.),clamp(h*.25+.5,0.,1.),foamP(u));}`;

/* the night sky (31-sky) seen in every direction of the upper hemisphere, for the water to mirror */
function skyHemiFS() {
  const a = 'vec4 a=uIV*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);';
  if (!SKF2.includes(a)) return null;
  return SKF2.replace(a, 'vec2 hq=v*2.-1.;float hr=dot(hq,hq);vec3 d=normalize(vec3(2.*hq.x,1.-hr,2.*hq.y));');
}
