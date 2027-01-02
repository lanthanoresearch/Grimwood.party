/* how a light falls off with distance (D.w > -1: a flashlight, whose lens throws the light far instead of burning what is right
   in front of it). Softer than the bare inverse square, as eyes used to the dark see it: a torch lights a room of forest
   round you, not one bright patch at your feet. lightFall in 31-weather is the same on the CPU */
const LFALL='float lfall(float d2,vec4 D,float r){float k=1.-d2/(r*r);return k*k/(D.w>-1.?6.+.22*d2:3.2+.38*d2);}';
const LIT=`
uniform vec3 uCam,uSunD,uSunC,uAmU,uAmD;uniform float uNR;uniform int uNL,uTL,uTS;uniform vec4 uLP[8];uniform vec3 uLC[8];uniform vec4 uLD[8];uniform mat4 uSM,uTM;uniform sampler2DShadow uShT,uToT;uniform float uTime,uSunS;
uniform highp sampler2DShadow uSB;uniform vec2 uSlot[36];uniform vec4 uSBp;uniform float uBk;
${wxGLSL()}/* clouds over the moon: 31-weather.js */
${LFALL}
/* eyes open for the dark would see everything close to a flame as one pale, burnt patch; they set themselves to each part of
   the view, so close light counts for less the stronger it is (uKn: how far they are open, 31-weather) and keeps its grain */
uniform float uKn;float lknee(float at,vec3 C){float e=at*uKn*dot(C,vec3(.3,.5,.2));return at*inversesqrt(1.+e*e/(1.+.35*e));}
/* people, what they hold and what lies about to be picked up (uKp > 0: how far the eyes are open) level off as a whole: one
   flame at arm's length or friends with torches all round, skin and steel never become one flat glare. It works on what
   lknee has left, so nothing is held back twice. lKn(P) before adding lamps up at P, then lAt for each */
uniform float uKp;float gKn=1.;float lAt(int i,float d2,float r){return lknee(lfall(d2,uLD[i],r),uLC[i])*gKn;}
void lKn(vec3 P){gKn=1.;if(uKp<=0.)return;float s=0.;for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r||uLD[i].w>-1.&&dot(-L,uLD[i].xyz)<uLD[i].w*sqrt(d2))continue;s+=dot(uLC[i],vec3(.3,.5,.2))*lknee(lfall(d2,uLD[i],r),uLC[i]);}s*=uKp;s*=s;gKn=inversesqrt(sqrt(1.+s*s));}
/* what a wet surface throws back of the sky, most of it where you look along it */
/* (b: noise, so that it lies in glossy patches and never as an even film) */
vec3 wxSheen(float W,vec3 N,vec3 P,float b){vec3 V=normalize(uCam-P);float f=1.-max(dot(N,V),0.);f*=f;f*=f;return uAmU*W*(.006+.24*f)*smoothstep(.3,.75,b)*(.4+.6*max(N.y,0.));}
/* baked moon shadow of everything static (see 32-bake): 1 = lit */
float shStat(vec3 P,vec3 N){P+=N*.08+vec3(0,.03,0);vec2 uv=vec2(P.x-uSBp.x*P.y,P.z-uSBp.y*P.y);float T=uSBp.z;vec2 a=floor(uv/T);vec2 sl=mod(a,6.);int i=int(sl.y)*6+int(sl.x);
 if(uSlot[i]!=a)return 1.;float m=2.*T/uSBp.w;vec2 f=(uv-(a*T-m))/(T+2.*m);float d=-P.y/700.*.5+.5-.00005;
 float e=.95/(6.*uSBp.w),an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28;vec2 r=vec2(cos(an),sin(an))*e;
 f=clamp(f,vec2(1.5/uSBp.w),vec2(1.-1.5/uSBp.w));vec2 c=(sl+f)/6.;
 return (texture(uSB,vec3(c+r,d))+texture(uSB,vec3(c-r,d))+texture(uSB,vec3(c+vec2(r.y,-r.x),d))+texture(uSB,vec3(c+vec2(-r.y,r.x),d)))*.25;}
float shDyn(vec3 P,vec3 N);
float shSun(vec3 P,vec3 N){float s=uBk>.5?shStat(P,N):1.;return s<.01?0.:min(s,shDyn(P,N));}
float shDyn(vec3 P,vec3 N){if(uSunS<.5)return 1.;vec4 q=uSM*vec4(P+N*.07,1.);vec3 c=q.xyz*.5+.5;if(any(lessThan(c,vec3(.01)))||any(greaterThan(c,vec3(.99))))return 1.;float s=0.,e=1.1/float(textureSize(uShT,0).x);float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28;vec2 r=vec2(cos(a),sin(a))*e*1.3;s+=texture(uShT,vec3(c.xy+r,c.z-.0012));s+=texture(uShT,vec3(c.xy-r,c.z-.0012));s+=texture(uShT,vec3(c.xy+vec2(r.y,-r.x),c.z-.0012));s+=texture(uShT,vec3(c.xy+vec2(-r.y,r.x),c.z-.0012));return s*.25;}
float smp(vec3 c){float e=1./float(textureSize(uToT,0).x);float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28;vec2 r=vec2(cos(a),sin(a))*e*1.5;return(texture(uToT,vec3(c.xy+r,c.z))+texture(uToT,vec3(c.xy-r,c.z)))*.5;}
float shTor(vec3 P,vec3 N,vec3 LP){P+=N*.05;if(uTS==1){vec4 q=uTM*vec4(P,1.);if(q.w<.1)return 1.;vec3 c=q.xyz/q.w*.5+.5;if(any(lessThan(c.xy,vec2(0.)))||any(greaterThan(c.xy,vec2(1.))))return 1.;return smp(vec3(c.xy,c.z-.0004));}
 vec3 d=P-LP;vec2 a=abs(d.xz);float z;float u;vec2 o;if(a.x>a.y){z=a.x;u=d.x>0.?d.z:-d.z;o=d.x>0.?vec2(0,0):vec2(1,0);}else{z=a.y;u=d.z>0.?-d.x:d.x;o=d.z>0.?vec2(0,1):vec2(1,1);}
 vec2 p=vec2(u/z/1.03,d.y/z/2.4);if(abs(p.y)>.98||z<.2)return 1.;float ed=smoothstep(.72,.96,abs(p.y));/* right under the flame the shadow map ends: the shadow thins out there, never a square cut */const float n=.2,f=34.;float dz=(f+n)/(f-n)-2.*f*n/((f-n)*z);return mix(smp(vec3((p*.5+.5+o)*.5,dz*.5+.5-.0006-.0012/z)),1.,ed);}
/* the glow of the sky under the world (31e): it comes from out past the rim and below, so it lights what faces the drop and
   draws a bright line along everything that stands before it. uEdg: the rim's radius here, how strong; uEdA, uEdB: two of its colours */
uniform vec2 uEdg;uniform vec3 uEdA,uEdB;
#ifndef EDGE_K
#define EDGE_K 1.
#endif
vec3 edgeLit(vec3 P,vec3 N,vec3 V,vec3 A,float ao,float tr){vec2 h=normalize(P.xz);float e=smoothstep(-13.,-.5,length(P.xz)-uEdg.x)*uEdg.y;if(e<=0.)return vec3(0);
 float s=dot(N.xz,vec2(-h.y,h.x)),f=dot(N,normalize(vec3(h.x,-.45,h.y))),w=max((f+.38+tr*.3)/1.38,0.);vec3 C=mix(uEdA,uEdB,smoothstep(-1.1,1.1,s*.75+.7*sin(dot(P.xz,vec2(.071,.057))+P.y*.09)));
 float nv=clamp(dot(N,V),0.,1.),r=pow(1.-max(nv,.26),2.)*smoothstep(-.12,.16,dot(N,V))/* (broad and soft: a sharp one breaks up into dots) */*smoothstep(.15,.7,length(N.xz))*smoothstep(-.55,.35,dot(N.xz,h))*smoothstep(.2,-.75,dot(V.xz,h));return e*EDGE_K*C*(A*w*sqrt(w)*ao*1.15+r*(.26/EDGE_K+A*1.5)*ao);}
vec3 lit(vec3 P,vec3 N,vec3 gN,vec3 A,float R,float ao,float tr,float sp){lKn(P);vec3 V=normalize(uCam-P);vec3 o=A*mix(uAmD,uAmU,N.y*.5+.5)*ao;float nv=max(dot(N,V),.05);float a2=max(R*R*R*R,.002);
 {float nl=dot(N,uSunD);float d=max(nl,0.)*(1.-tr*.4)+tr*.45*max(0.,.55-nl*.45);if(d>0.){float s=shSun(P,gN)*(wxMoon(P)+7.*uWf.z/* lightning */);vec3 H=normalize(V+uSunD);float nh=max(dot(N,H),0.),q=nh*nh*(a2-1.)+1.;float D=a2/(3.14*q*q);o+=uSunC*s*(A*d+sp*D*max(nl,0.)*.22*mix(.35,1.,ao));}}
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L);float r=uLP[i].w;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;float at=lAt(i,d2,r);if(uLD[i].w>-1.){float c=dot(-L,uLD[i].xyz);float w=uLD[i].w;float h=smoothstep(w,w+.05,c);h=h*(.45+.55*smoothstep(w+.04,1.,c))+.12*smoothstep(-.1,w,c);/* the lens spills a dim, wide light round the beam: the ground in front of your feet */at*=h;if(h<=0.)continue;}
  float nl=dot(N,L);float d=(uLD[i].w>-1.?max(nl,0.):max((nl+.18)/1.18,0.)/* a flame is wide and flickers: it reaches along the ground */)*(1.-tr*.35)+tr*.5*max(0.,.5-nl*.5);float s=i==uTL?shTor(P,gN,uLP[i].xyz):1.;vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),q=nh*nh*(a2-1.)+1.;float D=min(a2/(3.14*q*q),40.);o+=uLC[i]*at*(s*(A*d+sp*D*max(nl,0.)*.25)+A*ao*.055);}
 if(uEdg.y>0.)o+=edgeLit(P,N,V,A,ao,tr);
 return o;}`;
const TBN=`vec3 pn3(vec3 N,vec3 P,vec2 u,vec3 t){vec3 a=dFdx(P),b=dFdy(P);vec2 c=dFdx(u),d=dFdy(u);vec3 p=cross(b,N),q=cross(N,a);vec3 T=p*c.x+q*d.x,B=p*c.y+q*d.y;float m=inversesqrt(max(dot(T,T),dot(B,B))+1e-12);return normalize(T*m*t.x+B*m*t.y+N*t.z);}`;
/* the wind (31b-weather-night.js wxGust is the same formula): uWd = direction, strength, how far the gusts have come.
   At strength 0 everything hangs dead still */
const WIND=`uniform vec4 uWd;float gust(vec2 p){/* gusts travel across the forest as fronts */float s=dot(p,vec2(-uWd.y,uWd.x)),h=uWd.w,a=sin(dot(p,uWd.xy)*.05-h*1.29+sin(s*.034+h*.32)*1.6);float b=.5+.5*sin(h*.21+1.)*sin(h*.108);return uWd.z*(.67+(.48+2.26*b)*smoothstep(-.2,1.,a));}
vec3 wind(vec3 P,float s,float y){float g=gust(P.xz)*1.5;P.xz+=uWd.xy*.118*s*g;vec2 w=vec2(sin(uTime*1.3+P.x*.35+P.z*.2)+.5*sin(uTime*2.9+P.z*1.1),cos(uTime*1.1+P.z*.3)+.5*sin(uTime*3.3+P.x*1.3));P.xz+=w*s*.075*g;P.y-=s*.02*w.x*g;return P;}`;
const SVS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aE;layout(location=4)in vec4 iP;layout(location=5)in vec4 iQ;layout(location=6)in vec4 iS;
uniform mat4 uVP;uniform float uTime,uFR,uTreeS,uStf/* it has a trunk */;uniform vec3 uCam;uniform vec4 uCh[8];uniform int uBend;out vec3 vP,vN;out vec2 vU;flat out vec4 vE;out vec2 vA;flat out float vS;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}${WIND}
void main(){vec3 s=iS.xyz;if(uFR>0.)s*=smoothstep(uFR,uFR*.78,distance(iP.xyz,uCam));vec3 l=aP*s;vec3 P=iP.xyz+qr(iQ,l);vN=qr(iQ,normalize(aN/s));float sw=aE.y;
 if(sw>0.){vec3 W=wind(P,sw*(1.+uTreeS*l.y*.06),l.y)-P;/* needles and leaves stay on their tree in a storm's gust: past a hand's width they give less and less */if(uStf>0.){float q=length(W),m=mix(.05,.18,uTreeS);if(q>m)W*=(m+m*(1.-exp((m-q)/.35)))/q;}P+=W;}if(uTreeS>0.){float g=gust(iP.xz),b=l.y*l.y*.0011*g;P.xz+=uWd.xy*b*(.62+.62*sin(uTime*(.75+iS.w*.3)+iS.w*9.))+vec2(-uWd.y,uWd.x)*b*.35*cos(uTime*(.66+iS.w*.25)+iS.w*7.);}
 if(uBend>0&&sw>0.)for(int i=0;i<8;i++){vec3 d=P-uCh[i].xyz;d.y*=.6;float q=dot(d,d),r=uCh[i].w;if(q<r*r){float k=1.-sqrt(q)/r;P.xz+=normalize(d.xz+1e-3)*k*.5*sw;P.y-=k*k*.45*sw*min(1.,l.y*2.);}}
 vP=P;vU=aU;vE=vec4(floor(aE.z*255.+.5)/* (a card may make 12.000001 of 12) */,aE.w,floor(iP.w)/* (a map: how wet, 36d) */,fract(iP.w)/* how bright it is by itself just now (86f glowNow) */);vA=vec2(aE.x,l.y);vS=iS.w;gl_Position=uVP*vec4(P,1.);}`;
const SFS=`${RIM_GLSL}in vec3 vP,vN;in vec2 vU;flat in vec4 vE;in vec2 vA;flat in float vS;uniform sampler2DArray uA,uN;uniform sampler2D uNo;uniform float uMoss,uMs,uFl;uniform vec4 uBl[8],uSee;uniform vec3 uSeeK;uniform int uBlN;
#ifdef BAKE
layout(location=0)out vec4 o;layout(location=1)out vec4 o1;
#else
out vec4 o;uniform sampler2D uPap;
#endif
${LIT}${TBN}${SNOW_GLSL}
#if !defined(BAKE)&&!defined(DEPTH)
${MAP_GLSL}
#endif
void main(){float l=vE.x;bool fo=l>5.5&&l<10.5||l>14.5&&l<15.5||l>32.5&&l<34.5;/* 33 corn, 34 dry stalks (20b); from 36 on the things and houses with their own pictures (02d, 02e), from 44 on things without one: 44 polished brass, 45 walnut (40c), 46 army paint (39k), 47 red enamel (39b), 48 blades (40d) */vec2 u=vU+(fo||l>35.5?0.:vS*3.7);vec4 A;
#ifdef DEPTH
 if(fo){if(texture(uA,vec3(u,l>33.5?8.:l>32.5?21.:l)).a<.4)discard;}
#else
 vec3 N=normalize(vN),gN=N;float R=.8,ao=vA.x,sp=.04,sh_=0.;/* how wet it shines */vec3 alb;float al=1.;
 #ifndef BAKE
 /* somebody looked at from outside (92d orbit): what stands between the lens and them fades (plants in a wide lane, posts and
    furniture in a narrow one, and only above the ground they are on), and while the camera flies in, the wall it goes through */
 if(uSee.w>0.){vec3 sa=uSee.xyz-uCam;float t=clamp(dot(vP-uCam,sa)/dot(sa,sa),0.,1.),q=distance(vP,uCam+sa*t),r=fo?uSee.w*(1.-.2*t):uSeeK.x,cut=(1.-smoothstep(r*.72,r+1e-3,q))*(fo?1.:smoothstep(0.,.3,vP.y-uSeeK.z)*step(t,.97));
  cut=max(cut,1.-smoothstep(uSeeK.y*.7,uSeeK.y+1e-3,distance(vP,uCam)));if(cut>0.&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))<cut)discard;}
 #endif

#ifdef WINTER
 if(l>51.5){snowPart(l,vP,alb,R,sp,ao);}else
#endif
 if(l>19.5&&l<27.9||l>28.5&&l<31.5||l>43.5&&l<50.5){sp=.5;R=.42;alb=l>48.5?(l<49.5?vec3(.60,.125,.016):vec3(.27,.022,.015))/* the flare gun's orange, a hand flare's red paper (54c) */:l>47.5?vec3(.21,.205,.195):l>46.5?vec3(.205,.016,.012):l>44.5?vec3(.062,.027,.011):l>43.5?vec3(.50,.29,.075):l>30.5?vec3(.115,.052,.024):l>28.5?(l<29.5?vec3(.42,.38,.31):vec3(.20,.09,.045)):l<20.5?vec3(.16,.155,.15):l<21.5?vec3(.022,.018,.016):l<22.5?vec3(.02):l<23.5?vec3(.26,.2,.12):l<24.5?vec3(.018):l<25.5?vec3(.5,.5,.46):l<26.5?vec3(.05,.05,.055):vec3(.9,.8,.6);float n=texture(uNo,vU*.7+vP.xz*.3).r;if(l<20.5)alb=mix(alb,vec3(.14,.06,.03),smoothstep(.45,.6,n));if(l>20.5&&l<24.5){R=.9;sp=.04;}if(l>22.5&&l<23.5)alb*=uMs>0.?.74+.2*sin(vU.y*47.+vU.x*20.)/* (a bracket fungus: soft bands, not a target) */:.5+.5*sin(vU.y*60.+vU.x*20.);if(l>48.5){}else if(l>47.5){/* a blade (40d): its sides dull, scratched along and stained, its ground edge bright (vU.x) */float w=texture(uNo,vU.yy*vec2(.9,3.1)+vP.xz*.0).r,q=texture(uNo,vec2(vU.y*.37,vU.y*.21)+.2).g,g=step(.5,vU.x);alb=mix(alb*(.55+.6*w),vec3(.14,.062,.03),(1.-g*.75)*smoothstep(.56,.72,q)*.6);alb=mix(alb,vec3(.46,.455,.44),g*.8);R=mix(.46,.22,g);sp=mix(.35,.75,g);}else if(l>46.5){/* a tin box's paint, rubbed */R=.38;sp=.12;alb*=.72+.5*n;}else if(l>45.5){/* old army paint on steel (39k-helmet): dull, worn to the metal along the edge (vU.y near .8) and in scratches, a little rust in the worn places */float w=texture(uNo,vU*vec2(.55,.8)).r,q=texture(uNo,vU*vec2(2.6,3.4)+.3).g,k=smoothstep(.60,.74,w*.62+q*.42+.30*smoothstep(.55,.78,vU.y));alb=mix(vec3(.050,.054,.036)*(.7+.6*w),mix(vec3(.17,.165,.155),vec3(.13,.058,.026),smoothstep(.42,.6,q)),k);R=mix(.62,.40,k);sp=mix(.10,.42,k);}else if(l>44.5){/* oiled walnut: its grain runs along, darker where hands wore it */float w=texture(uNo,vec2(vU.x*1.7+vU.y*.12,vU.y*.17)).r,q=texture(uNo,vec2(vU.x*6.,vU.y*.5)).g;alb*=.45+1.0*smoothstep(.25,.75,w)*(.7+.6*q);R=.42;sp=.05;}else if(l>43.5){R=.24;sp=.8;alb*=.8+.4*n;}else if(l>28.5){R=.5;sp=.06;}if(l>48.5){/* scuffed and dirty in the corners */alb*=(.72+.5*n)*(.55+.45*ao);R=l<49.5?.42:.8;sp=l<49.5?.10:.03;}else if(l>30.5&&l<31.5){/* oiled walnut: dark lines along it, wavy, a worn sheen */float g=texture(uNo,vec2(vU.x*3.1,vU.y*.16)).r,g2=texture(uNo,vec2(vU.x*9.+g*.5,vU.y*.5)).g;alb*=.45+1.1*smoothstep(.28,.72,g)*(.65+.7*g2);R=.38;sp=.22;}if(l>25.5&&l<26.5){R=.28;sp=.9;}if(l>26.5&&l<28.){o=vec4(vec3(7.,4.6,2.1)*uFl,1.);
 #ifdef BAKE
 o1=vec4(0);
 #endif
 return;}}

 else if(l>34.5&&l<35.5){/* hay: straw lying along v, some of it dark and wet, stalks catching the light */float a=texture(uNo,vec2(vU.x*8.+.05*sin(vU.y*5.),vU.y*.55)+vS).r,b=texture(uNo,vec2(vU.x*23.,vU.y*1.7)+.37).g,c=texture(uNo,vU*.45+vS*2.).r;alb=mix(vec3(.085,.052,.018),vec3(.40,.285,.115),smoothstep(.30,.72,a*.55+b*.45));alb*=.62+.7*c;alb=mix(alb,vec3(.055,.040,.022),.6*smoothstep(.55,.72,c));N=normalize(N+(a-.5)*.5*normalize(cross(N,vec3(.1,1.,.2))));R=.9;sp=.05;
#ifdef WINTER
  alb=mix(vec3(dot(alb,vec3(.3,.5,.2)))*vec3(1.2,1.02,.8),alb,.3)*.8;winterWood(12.,false,vS,vP,gN,vA.y,alb,N,R,sp,ao);
#endif
 }
#ifndef BAKE
 else if(l>50.5){/* the map of the area (36d): its front is the sheet, the back bare paper */R=.93;sp=.02;vec3 c=mapPage(vU,vE.y,vE.z,vS,N,R,sp);alb=c*c*.66;}
 #endif
 else if(l>42.5){/* old wallpaper (02e), vU in metres: faded stripes with a small flower, brown where water ran, torn off the plaster and the laths */
  vec2 q=vU;float n=texture(uNo,q*.31).r,n1=texture(uNo,q*vec2(1.7,1.1)+.3).r,n2_=texture(uNo,q*vec2(.62,.12)+.7).g;
  float st=smoothstep(.40,.46,abs(fract(q.x*4.2)-.5));vec2 c=vec2(q.x*4.2,q.y*3.1);c.y+=.5*mod(floor(c.x),2.);vec2 f=fract(c)-.5;float a=atan(f.y,f.x),fl=smoothstep(.02,-.02,length(f)-.13-.045*cos(a*5.));
  alb=mix(vec3(.205,.215,.150),vec3(.150,.170,.120),st);alb=mix(alb,vec3(.23,.115,.085),fl*.62);alb=mix(alb,vec3(.10,.13,.075),.6*smoothstep(.02,-.02,abs(f.x+.04*sin(f.y*18.))-.012)*step(.13,abs(f.y)));
  alb*=.72+.5*n1;float w=smoothstep(.50,.72,n2_*.7+.3*n+.10*smoothstep(1.6,2.8,q.y));alb=mix(alb,vec3(.105,.074,.040),w*.72);
  float t=n*.72+.28*n1-.05*smoothstep(2.,2.9,q.y),tr=smoothstep(.425,.415,t),lp=smoothstep(.445,.43,t)-tr;alb=mix(alb,vec3(.30,.28,.22),lp*.8);
  if(tr>0.){float deep=smoothstep(.355,.345,t),lt=smoothstep(.08,.16,abs(fract(q.y*22.)-.5));vec3 pl=vec3(.24,.225,.195)*(.6+.7*n1),la=mix(vec3(.02),vec3(.13,.10,.066),lt)*(.6+.7*texture(uNo,q*vec2(.9,14.)).r);alb=mix(alb,mix(pl,la,deep),tr);N=normalize(N+(n1-.5)*.25*tr);}
  R=.88;sp=.03;}
 else if(l>41.5){/* white boards (02e), the grain along v: paint gone chalky, cracked along the grain and flaked off the grey wood */
  vec3 A_=texture(uA,vec3(vU,13.)).rgb,nm=texture(uN,vec3(vU,13.)).rgb;float g=texture(uNo,vec2(vU.x*2.6,vU.y*.21)).r,g2=texture(uNo,vec2(vU.x*9.,vU.y*.9)+.4).g,b=texture(uNo,vP.xz*.21+vP.y*.17).r;
  float pk=g*.55+g2*.25+b*.30-.10*(1.-vA.x),wd=smoothstep(.485,.455,pk),ed=smoothstep(.53,.49,pk)*(1.-wd);vec3 pt=vec3(.40,.385,.325)*(.66+.55*g2);pt=mix(pt,vec3(.17,.155,.11),.55*smoothstep(.52,.74,b));pt*=1.-.35*ed;
  vec3 wood=A_*A_*vec3(1.05,1.05,1.05);wood=mix(wood,vec3(dot(wood,vec3(.33)))*1.15,.6);alb=mix(pt,wood,wd);N=normalize(N+(g2-.5)*.22);R=mix(.62,.9,wd);sp=mix(.10,.03,wd);}
 else if(l>31.5&&l<32.5){/* thin ice on still water (88d): ragged at the edge, white where it is thick or cracked, dark as the water where it is clear */
  float n=texture(uNo,vP.xz*.13+vS).r,m=texture(uNo,vP.xz*.47).r,e=1.-length(vU)+(m-.5)*.7+(n-.5)*.4;if(e<.03)discard;
  float c=smoothstep(.022,.004,abs(texture(uNo,vP.xz*.21+vS*5.).r-.5))+.7*smoothstep(.016,.003,abs(texture(uNo,vP.zx*.38+vS*3.).r-.52)),k=clamp(.12+.5*smoothstep(.1,.8,e)*smoothstep(.3,.7,n)+.42*c+.3*smoothstep(.12,.03,e),0.,1.);
  alb=mix(vec3(.022,.034,.036),vec3(.17,.2,.215),k*k*.6+k*.2);R=.34;sp=.16;/* (for eyes open to the night: at .4 and a mirror's shine it was the brightest thing in the wood, a hole of white under the moon) */N=normalize(N+vec3(m-.5,0.,n-.5)*.12);}
 else{float ly=l;vec3 tint=vec3(1);if(l>35.5){ly=l-14.;/* the held things (02d) */}else if(l>32.5){ly=l>33.5?8.:21.;if(l>33.5)tint=vec3(2.05,1.6,1.05);}else if(l>27.9&&l<28.5||l>30.5){if(l<28.5){ly=4.;tint=vec3(1.6,1.5,1.2);}else{ly=3.;tint=vec3(2.6,2.1,1.1);}}
  if(ly==2.&&rimStone(vP.xz,.7)>.3)ly=20.;/* broken off the same rock as the rim, and as dark (21b) */
  A=texture(uA,vec3(u,ly));vec4 n=texture(uN,vec3(u,ly));alb=A.rgb*A.rgb*tint;
  #ifndef BAKE
  #ifndef DEPTH
  if(fo){/* leaves right in front of the lens melt away */float cd=distance(vP,uCam);if(cd<uNR&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>(cd-.26*uNR)/(.74*uNR))discard;}
  #endif
  #endif
  if(fo){vec2 sz=vec2(textureSize(uA,0).xy);vec2 dx=dFdx(u)*sz,dy=dFdy(u)*sz;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));al=A.a*(1.+lod*.22);
 #ifdef BAKE
   if(al<.4)discard;al=1.;
 #else
   #ifdef A2C
   al=clamp((al-.42)/max(fwidth(al),.02)+.5,0.,1.);if(al<.02)discard;
   #else
   if(al<.42)discard;al=1.;
   #endif
 #endif
   alb*=.7+.45*fract(vS*7.3);{float gr=dot(alb,vec3(.3,.5,.2));alb=mix(vec3(gr),alb,l>14.?.8:.62);}R=.62;sp=.05;
  }
  else{R=ly==2.?.72:.86;if(ly<1.5)alb*=.62;if(ly==20.)alb*=.62;if(ly==14.)alb*=.24;if(ly==13.)alb*=.8;if(ly>21.5){/* their own roughness and metal */R=clamp(n.b,.2,1.);sp=mix(.05,.8,n.a*(1.-.6*n.b));alb*=1.-.3*n.a;}else ao*=n.a;sp=ly>21.5?sp:ly==12.?.12:.05;
   if(l<28.5&&l>27.5&&vE.y>.5){/* canvas (the tent, 88f): each its own colour, stained from the ground up, faded on the ridge */float k=texture(uNo,vU*.33+vS*3.).r,h=fract(vS*7.3);vec3 pc=h<.34?vec3(.105,.115,.062):h<.62?vec3(.19,.155,.095):h<.82?vec3(.20,.082,.03):vec3(.075,.10,.12);
    alb=pc*(.72+.5*k)*(.93+.14*step(.5,fract(vU.x*46.))*step(.5,fract(vU.y*46.)));alb*=mix(.5,1.,smoothstep(0.,.34,vA.y+(k-.5)*.4));n.xy=mix(n.xy,vec2(.5),.75);R=.92;sp=.03;}
   if(ly==12.&&vE.y>.5){/* old paint over the rust (the car, 02c): each car its own colour, flaking from below and along the edges, chalky from the sun */float k=texture(uNo,vU*.62+vS*3.1).r*.6+texture(uNo,vU*2.3+vS).g*.4,h=fract(vS*5.7);vec3 pc=h<.26?vec3(.135,.17,.165):h<.5?vec3(.20,.185,.145):h<.72?vec3(.16,.052,.036):h<.88?vec3(.072,.098,.135):vec3(.11,.13,.082);
    float e=k+min(.13,(vA.y-.62)*.3),q=smoothstep(.485,.525,e),ru=dot(alb,vec3(.4,.45,.15));/* bare metal has gone to rust, dark and pitted; lighter where the paint has just let go */alb=vec3(.215,.088,.036)*(.42+2.8*ru)*mix(.62,1.2,smoothstep(.36,.485,e));alb=mix(alb,pc*(.72+.5*texture(uNo,vU*.21+vS*7.).b),q);R=mix(.86,.5,q);sp=mix(.06,.2,q);n.xy=mix(n.xy,vec2(.5),q*.8);}}
  N=pn3(N,vP,u,vec3(n.xy*2.-1.,1.)*vec3(fo?.5:1.1,fo?.5:1.1,1.));
  if(uKp>0.&&l==2.)alb*=vec3(.44,.42,.38);/* a stone to hold: earth on it, not washed white by the rain */
  if(uMs>0.)alb*=l==16.?.56:l==13.?.76:1.;/* (old boards and barkless trunks by the water: grey and damp, not bleached; sawn ones a little: by a torch they were the palest thing in the picture) */
#ifdef WINTER
  winterWood(l,fo,vS,vP,gN,vA.y,alb,N,R,sp,ao);
#else
  if(uMoss>0.&&!fo&&(l<2.5||l==14.||l==16.)){float q=texture(uNo,vP.xz*.11+vP.y*.07).r;float m=smoothstep(.15,.75,N.y*.75-uMs+(q-.5)*(1.5+uMs*2.)+(l<1.5?max(0.,1.-vA.y*.8)*.55:.1)+(n.b-.5)*.3);m*=uMoss*(1.-.9*rimStone(vP.xz,.7));vec4 ma=texture(uA,vec3(vP.xz*.55+vP.y*.3,4.));alb=mix(alb,ma.rgb*ma.rgb*1.15,m);R=mix(R,.95,m);}
#endif
 }
 #ifndef BAKE
 /* blood on what is not earth: floorboards, boulders, logs (the ground's own is in TFS) */
 for(int i=0;i<uBlN;i++){vec3 d=vP-uBl[i].xyz;if(d.y>.3||d.y<-1.3)continue;float r=uBl[i].w,q=length(d.xz);if(q>r+.4)continue;q+=(texture(uNo,vP.xz*.061).r-.5)*.9+(texture(uNo,vP.xz*.33).g-.5)*.4;float k=smoothstep(r,r*.6,q)*smoothstep(.25,.55,gN.y);alb=mix(alb,vec3(.034,.0024,.0018)*(.75+.5*al),k*.93);R=mix(R,.24,k);sp=mix(sp,.12,k);}
 if(uWf.x>.004&&!(l>50.5&&l<51.5)/* (a map is as wet as it is: 36d) */){/* the rain (31c): under a roof everything stays dry; water runs down what stands upright */float W=uRfN<1?uWf.x:uWf.x*(1.-wxRoof(vP+(texture(uNo,vP.xz*.6).rgb-.5)*.3,.02));
#ifdef WINTER
  W*=1.-.85*snCov;
#endif
  if(W>0.){if(!fo&&abs(N.y)<.6)W*=.55+.7*texture(uNo,vec2((vP.x+vP.z)*.9,vP.y*.22+uTime*.05*uWf.y)).r;W=min(W,1.);
   if(fo){/* a wet leaf is a little darker and carries drops that catch the light; the leaf itself never turns into a mirror */alb*=1.-.22*W;float dr=0.;if(uWf.w>.5){vec3 e=vP-uCam;float n_=dot(e,e);/* low: only near you */if(n_<150.)dr=smoothstep(.66,.8,textureLod(uNo,vU*4.7+vS*3.,0.).b)*smoothstep(150.,70.,n_)*W;}else dr=smoothstep(.66,.8,texture(uNo,vU*4.7+vS*3.).b)*W;sp=mix(sp*(1.-.5*W),.42,dr);R=mix(.7,.3,dr);}
   else{wxWetten(W,N.y,.9,alb,R,sp);sh_=W;float hl=length(gN.xz);if(uWf.y>.02&&hl>.25&&gN.y>.3){/* rain runs down a roof in threads */vec2 dn=gN.xz/hl;float ac=dot(vP.xz,vec2(-dn.y,dn.x)),al=dot(vP.xz,dn),f=texture(uNo,vec2(ac*1.7,al*.16-uTime*.32)).r*.6+texture(uNo,vec2(ac*3.9,al*.31-uTime*.55)).g*.4,k=smoothstep(.46,.62,f)*W*min(1.,uWf.y*1.6);
    R=mix(R,.16,k);sp=mix(sp,.34,k);N=normalize(N+vec3(-dn.y,0.,dn.x)*(f-.54)*2.2*k);alb*=1.-.42*k;}}}}
 #endif
 #ifdef BAKE
 o=vec4(sqrt(alb*mix(.55,1.,ao)),1.);o1=vec4(normalize(vN)*.5+.5,1.);
 #else
 vec3 L_=lit(vP,N,gN,alb,R,ao,fo?1.:l>50.5&&l<51.5?.7:0.,sp);if(l>50.5&&l<51.5)L_+=alb*max(uAmU*1.55,vec3(.14,.153,.176)*smoothstep(1.2,.7,distance(vP,uCam)));if(l>24.5&&l<25.5)L_+=vec3(.55,.42,.20)*ao;/* a lit phone screen glows *//* (paper: a light behind it comes through, and what little there is lies on all of it. Right before your own eyes it can always be read, dimly: eyes get used to a pale sheet) */
#ifdef WINTER
 L_=snowSees(L_,snCov);
#endif
 if(vE.w>.004&&uKp>0.)L_+=(min(alb,vec3(.16))*1.3+.02)*vE.w*.42/uKp;/* by how far the eyes are open, so it looks the same in any night */
 if(sh_>0.)L_+=wxSheen(sh_,N,vP,uWf.w>.5?texture(uNo,vP.xz*1.4+vP.y*.5).r:texture(uNo,vP.xz*.9+vP.y*.4).r*.6+texture(uNo,vP.xz*2.7+vP.y).g*.4)*ao;o=vec4(L_,al);
 #endif
#endif
}`;
const TVS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 aE;
#ifdef WINTER
layout(location=2)in float aS;out float vSn;uniform vec4 uHol[8];
#endif
uniform mat4 uVP;uniform vec3 uCam;uniform float uFar;out vec3 vP,vN;out float vAO;void main(){vec3 P=aP;
#ifdef WINTER
 vSn=uFar>0.?.13:aS*.6375;/* metres (20c) */if(uFar<=0.)for(int i=0;i<8;i++){vec4 h=uHol[i];if(h.w>0.){float k=smoothstep(h.w,h.w*.4,distance(P.xz,h.xz))*step(abs(P.y-h.y),2.);P.y-=vSn*.75*k;}}
#endif
 vAO=uFar>0.?1.:aE.x;if(uFar>0.){float d=distance(P.xz,uCam.xz);P.y-=1.5+26.*(1.-smoothstep(uFar,uFar+60.,d));}vP=P;vN=aN;gl_Position=uVP*vec4(P,1.);}`;
const TFS=`in vec3 vP,vN;in float vAO;out vec4 o;uniform sampler2DArray uA,uN;uniform sampler2D uNo,uMk;uniform float uMW;uniform vec4 uBl[8];uniform vec4 uPth[12];${RIM_GLSL}${LIT}${RIM_ROCK}${SNOW_GROUND}
#ifndef DEPTH
${FLD_GLSL}
#endif
#ifdef PITS
uniform vec4 uPit[4];
#endif
void main(){
#ifdef PITS
 for(int i=0;i<4;i++)if(distance(vP.xz,uPit[i].xy)<uPit[i].z)discard;/* a well or a pit: 22h */
#endif
#ifndef DEPTH
 vec3 G=normalize(vN);vec2 p=vP.xz;vec3 a=texture(uNo,p*.0137).rgb,b=texture(uNo,p*.061).rgb;float D=distance(vP,uCam);
 float wm=smoothstep(.47,.60,a.r*.65+b.g*.4),wd=smoothstep(.50,.64,a.g*.6+b.r*.42),wr=smoothstep(.80,.66,G.y+(b.b-.5)*.25);float op=0.;for(int i=0;i<12;i++){float d=distance(p,uPth[i].xy);op=max(op,smoothstep(uPth[i].z+8.,uPth[i].z-6.,d+(b.r-.5)*14.)*uPth[i].w);}wm=max(wm,op*.9);
 vec2 u=p*.36,u2=mat2(.8,.6,-.6,.8)*p*.21+.3;
/* near the rim (21b) */float rs=rimStone(p,b.b*.6+a.r*.4);
 vec2 u3=G.y<.74?(abs(G.x)>abs(G.z)?vP.zy:vP.xy)*.085:u2;
#ifdef WINTER
 vec2 pS=p,tgS;vec4 tkS;float qS,sK=snowCover(pS,G,D,b,tkS,tgS,qS);vec4 l0=vec4(.25,.25,.25,1.),l1=l0,l2=l0,l3=l0,n0=vec4(.5,.5,.5,1.),n1=n0,n2=n0,n3=n0;
vec4 w=vec4(1.-max(wm,wd),wm,wd*(1.-wm*.6),0.);w*=(1.-wr);w.w=wr;
 /* only what shows between the snow is looked up: none of it under full snow, elsewhere the one or two layers that lie there (a field and the rim use them all) */
 if(sK<1.){bool fl=uFld.z>0.||uRimA.y>0.&&rs>0.;if(fl||w.x>.01){l0=texture(uA,vec3(u,3.));n0=texture(uN,vec3(u,3.));}if(fl||w.y>.01){l1=texture(uA,vec3(u*1.15,4.));n1=texture(uN,vec3(u*1.15,4.));}if(fl||w.z>.01){l2=texture(uA,vec3(u2*1.6,5.));n2=texture(uN,vec3(u2*1.6,5.));}if(fl||w.w>.01){l3=texture(uA,vec3(u3,2.));n3=texture(uN,vec3(u3,2.));}}
#else
 vec4 l0=texture(uA,vec3(u,3.)),l1=texture(uA,vec3(u*1.15,4.)),l2=texture(uA,vec3(u2*1.6,5.)),l3=texture(uA,vec3(u3,2.));vec4 n0=texture(uN,vec3(u,3.)),n1=texture(uN,vec3(u*1.15,4.)),n2=texture(uN,vec3(u2*1.6,5.)),n3=texture(uN,vec3(u3,2.));
#endif

 
#ifdef WINTER
 l1.rgb=sqrt(vec3(dot(l1.rgb*l1.rgb,vec3(.3,.45,.25)))*vec3(1.35,1.06,.7));/* the moss and the grass are dead and brown */
#endif

#ifndef WINTER
 vec4 w=vec4(1.-max(wm,wd),wm,wd*(1.-wm*.6),0.);w*=(1.-wr);w.w=wr;
#endif
 vec4 h=vec4(n0.b,n1.b,n2.b,n3.b)+w*1.4;float m=max(max(h.x,h.y),max(h.z,h.w))-.28;w=max(h-m,0.)*step(.01,w);w/=dot(w,vec4(1));
 vec3 A=l0.rgb*l0.rgb*w.x+l1.rgb*l1.rgb*w.y+l2.rgb*l2.rgb*w.z+l3.rgb*l3.rgb*w.w;vec4 n=n0*w.x+n1*w.y+n2*w.z+n3*w.w;A*=(.5+.75*a.b)*mix(1.,.5,smoothstep(.7,.4,G.y));{float gr=dot(A,vec3(.35,.45,.2));A=mix(vec3(gr),A,.68)*.8;}vec3 t=vec3(n.xy*2.-1.,0.)*mix(1.25,.5,smoothstep(8.,60.,D));vec3 N=normalize(G+vec3(t.x,0.,t.y)*.95);float R=.88,sp=.045;float ao=n.a;
 float wet=smoothstep(.58,.7,a.b*.7+b.r*.35);R=mix(R,.5,wet*.6);A*=mix(1.,.72,wet);
 if(
#ifdef WINTER
  sK<1.&&
#endif
  uFld.z>0.)fldPaint(p,G,b,l2.rgb*l2.rgb,l1.rgb*l1.rgb,l0.rgb*l0.rgb*vec3(2.3,1.9,1.05),wr,A,N,R);/* ploughed, sown, cut (20b) */
 /* trails, the road and creek banks from the world mask */
 float low=0.;/* trodden ground: water stands there */
 {vec4 mk=texture(uMk,vP.xz/uMW+.5);float tr=smoothstep(.2,.75,mk.r+(b.r-.5)*.35)*(1.-wr),rd=smoothstep(.2,.7,mk.b+(b.g-.5)*.3)*(1.-wr),wv=min(mk.g*2.,1.),bd=clamp(mk.g*2.-1.,0.,1.),wt=smoothstep(.1,.8,wv+(b.b-.5)*.3);
  
#ifdef WINTER
  vec4 dg=vec4(.25,.25,.25,1.),gv=dg,gn=vec4(.5,.5,1.,1.);if(sK<1.&&(tr>0.||rd>0.||bd+(b.g-.5)*.45>0.)){dg=texture(uA,vec3(u*1.1,5.));gv=texture(uA,vec3(u*.9,17.));gn=texture(uN,vec3(u*.9,17.));}
#else
  vec4 dg=texture(uA,vec3(u*1.1,5.)),gv=texture(uA,vec3(u*.9,17.)),gn=texture(uN,vec3(u*.9,17.));
#endif
 
  low=max(tr,rd);A=mix(A,dg.rgb*dg.rgb*vec3(1.25,1.15,1.05)*(.8+.4*b.r),tr*.85);A=mix(A,gv.rgb*gv.rgb*.85,rd);N=normalize(mix(N,normalize(G+vec3(gn.x*2.-1.,0.,gn.y*2.-1.)*.8),rd));R=mix(R,.8,max(tr,rd));ao=mix(ao,gn.a,rd);
  /* river beds and gravel bars (mask G above .5: 35-rivers) */float gk=smoothstep(.15,.55,bd+(b.g-.5)*.45+(gn.b-.5)*.3)*(1.-wr);A=mix(A,gv.rgb*gv.rgb*vec3(.95,.9,.82)*(.75+.5*a.r),gk);N=normalize(mix(N,normalize(G+vec3(gn.x*2.-1.,0.,gn.y*2.-1.)),gk));ao=mix(ao,gn.a,gk);
  A*=mix(1.,.5,wt);R=mix(R,.22,wt);sp=mix(sp,.2,wt);}
 if(
#ifdef WINTER
  sK<1.&&
#endif
  uRimA.y>0.){vec3 q,M=G;float oa=1.;q=rimRock(p,G,oa,M);float k=smoothstep(.12,.75,rs+(h.x-h.w)*.18-.1*step(rs,.01));A=mix(A,q,k);N=normalize(mix(N,M,k));ao=mix(ao,oa,k);R=mix(R,.9,k);sp=mix(sp,.045,k);}

#ifdef WINTER
 float sc=snowGround(sK,tkS,tgS,qS,pS,G,D,wr,low,a,b,A,N,R,sp,ao);
#endif
 ao*=vAO;
 for(int i=0;i<8;i++){if(uBl[i].w<=0.)continue;vec3 d=vP-uBl[i].xyz;float q=length(d.xz)+(b.r-.5)*.9+(n.b-.5)*.5;float k=smoothstep(uBl[i].w,uBl[i].w*.6,q)*step(abs(d.y),2.);A=mix(A,
#ifdef WINTER
 mix(vec3(.034,.0024,.0018),vec3(.13,.009,.007),sc)
#else
 vec3(.034,.0024,.0018)
#endif
 *(.5+n.b),k*.93);R=mix(R,.26,k);sp=mix(sp,.12,k);}
 /* rain (31c): the ground soaks dark, water stands in the low flat places and rings where drops fall */
 float pd=0.,sh_=0.;if(uWf.x>.004){float W=uWf.x*(1.-wxRoof(vP,.02));
#ifdef WINTER
  W*=1.-.8*sc;
#endif
  float pq=texture(uNo,p*.17).g*.55+b.r*.3+a.g*.15+(1.-n.a)*.05+low*.05,pw=smoothstep(.91,.965,G.y)*smoothstep(.45,1.,W)*(1.-wr);pd=smoothstep(.567,.612,pq)*pw;float mud=smoothstep(.505,.575,pq)*pw;/* mud round it, soaked black */
  wxWetten(W,N.y,1.,A,R,sp);A*=1.-.45*mud;R=mix(R,.3,mud*.8);sp=mix(sp,.13,mud*.8);A=mix(A,A*.22+vec3(.006,.005,.004),pd);/* clear water over dark mud */R=mix(R,.16,pd);sp=mix(sp,.012,pd);/* lamps in it are drawn below, once */ao=mix(ao,1.,pd);sh_=W*(1.-pd);
  /* the ground jumps under heavy rain: every drop a tiny white spray for a moment */
  if(uWf.y>.05&&D<13.){vec2 q=p*7.5,c=floor(q),f=fract(q)-.5;int x=int(c.x),y=int(c.y);float hh=wxHs(x,y),T=uTime*(2.2+hh)+hh*17.,n_=floor(T),u_=(T-n_)*3.;int m_=int(n_);if(u_<1.&&wxHs(x+m_*5,y-m_*3)<uWf.y*.85){vec2 d=f-(vec2(wxHs(x-m_,y+3),wxHs(x+9,y+m_))-.5)*.6;float r=length(d),s_=(1.-u_)*(smoothstep(.08+.09*u_,.0,abs(r-.2*u_))*.7+smoothstep(.07,.0,r))*smoothstep(13.,6.,D)*(1.-pd*.7);A=mix(A,vec3(.42,.44,.46),min(s_,1.)*.4);}}vec3 Np=G;if(uWf.y>.02&&pd>.01&&D<16.){vec2 g=wxRings(vP.xz*1.6,uTime,uWf.y);Np=normalize(G-vec3(g.x,0.,g.y)*.8*smoothstep(16.,7.,D));}N=normalize(mix(N,Np,pd));}
 vec3 L_=lit(vP,N,G,A,R,ao,0.,sp);
#ifdef WINTER
 L_=snowSees(L_,sc);
#endif
 if(pd>.01){/* what a puddle mirrors: the sky, and every light near it drawn out long by the ripples */vec3 V=normalize(uCam-vP),q=reflect(-V,N),fl=vec3(1.,.5,1.);float fr=.05+.95*pow(1.-max(dot(N,V),0.),5.);vec3 m=vec3(0);/* the sky, the trees, the cabin: 31d mirror(), in the composite */q=normalize(q*fl);
  for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-vP;float d2=dot(L,L),r=uLP[i].w*1.4;if(d2>r*r||uLD[i].w>-1.)continue;float c=max(dot(q,normalize(L*fl)),0.),e=1.-d2/(r*r);c*=c;c*=c;float c2=c*c;c2*=c2;float c3=c2*c2*c2;c3*=c3;m+=uLC[i]*e*e*(c*.003+c2*.012+c3*.12+c3*c3*.7)/(1.+d2*.05);/* a small bright streak on black water, not a pale patch */}
  L_+=pd*(fr+.05)*m;}
 if(sh_>0.)L_+=wxSheen(sh_,N,vP,uWf.w>.5?n.b*.45+.28/* low: the surface's own height does for its patches */:texture(uNo,vP.xz*.9+vP.y*.4).r*.6+texture(uNo,vP.xz*2.7+vP.y).g*.4)*ao;
 o=vec4(L_,1.+pd);
#endif
}`;
/* the character shaders (people and the monster) live in 13-charshader.js */
const IVS=`layout(location=0)in vec2 aP;layout(location=4)in vec4 iP;layout(location=5)in vec4 iQ;uniform mat4 uVP;uniform vec3 uCam;uniform vec4 uIm[16];uniform float uTime,uFarT,uUp;out vec2 vU;out vec3 vP;flat out vec3 vR,vF;flat out float vH;flat out vec2 vC;
void main(){int k=int(iQ.x);vC=vec2(k%8,k/8);vec4 m=uIm[k];vec3 f=normalize(vec3(uCam.x-iP.x,0.,uCam.z-iP.z));vec3 r=vec3(f.z,0.,-f.x)*(iQ.y>.5?1.:-1.);float s=iP.w;vec3 up=vec3(0.,1.,0.);if(uUp>0.){/* looked down on, a tree is a crown, not the edge of a card: it leans away from you */vec3 e=normalize(uCam-iP.xyz);float t=uUp*smoothstep(.25,.9,e.y)*.85;up=vec3(0.,cos(t),0.)-f*sin(t);}vec3 P=iP.xyz+r*aP.x*m.x*s+up*(m.y+(m.z-m.y)*aP.y)*s;if(uFarT>0.&&distance(iP.xz,uCam.xz)<uFarT)P=vec3(0,-999,0);vP=P+f*.8*s;vR=r;vF=f;vU=vec2((float(k%8)+aP.x*.5+.5)/8.,(float(k/8)+aP.y)/2.);vH=iQ.z;gl_Position=uVP*vec4(P,1.);}`;
const IFS=`in vec2 vU;in vec3 vP;flat in vec3 vR,vF;flat in float vH;flat in vec2 vC;uniform sampler2D uIA,uIN;out vec4 o;${LIT}
void main(){vec2 sz=vec2(textureSize(uIA,0)),gx=dFdx(vU),gy=dFdy(vU),dx=gx*sz,dy=gy*sz;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
 /* never past the middle of this picture's own edge texels: far away the sheet is read blurred, and the foot of the tree above drew a line in the sky over the top of this one */
 vec2 cs=sz/vec2(8.,2.),hb=min(vec2(.5*exp2(ceil(lod))),cs*.45),uv=clamp(vU*sz,vC*cs+hb,(vC+1.)*cs-hb)/sz;vec4 A=textureGrad(uIA,uv,gx,gy);float al=A.a*(1.+lod*.3);
#ifdef A2C
 al=clamp((al-.4)/max(fwidth(al),.02)+.5,0.,1.);if(al<.02)discard;
#else
 if(al<.4)discard;al=1.;
#endif
 vec3 n=textureGrad(uIN,uv,gx,gy).xyz*2.-1.;vec3 N=normalize(vR*n.x+vec3(0,n.y,0)+vF*n.z);o=vec4(lit(vP,N,N,A.rgb*A.rgb/max(A.a*A.a,.1)*vH*(1.-.3*uWf.x),.9,1.,.6,.0),al);}`;
const SKY=`uniform vec3 uSD,uMD;uniform float uDk,uDawn,uWxDim,uSkM;/* against the eyes' setting: 31-weather WX.sk */vec3 skyG(vec3 d){float y=max(d.y,-.04),c=max(dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(uSD.x,0,uSD.z))),0.);float h=exp(-max(y,0.)*7.);vec3 day=mix(vec3(.055,.075,.15),vec3(.20,.115,.125),h);day+=vec3(1.15,.33,.065)*pow(c,5.)*exp(-max(y,0.)*9.)+vec3(.5,.11,.035)*pow(c,1.5)*exp(-max(y,0.)*15.);/* full morning (92e) */if(uDawn>0.)day=mix(day,mix(vec3(.15,.23,.40),vec3(.42,.415,.40),h)+vec3(.62,.40,.20)*pow(c,5.)*exp(-max(y,0.)*7.),uDawn);vec3 ni=mix(vec3(.0022,.0036,.008),vec3(.0042,.0065,.0115),exp(-max(y,0.)*4.));ni+=vec3(.009,.013,.02)*pow(max(dot(d,uMD),0.),10.);ni*=1.-uWxDim;/* a clouded night sky is darker (31-weather) */return mix(day,ni,uDk);}`;
const SKF=`in vec2 v;out vec4 o;uniform mat4 uIV;uniform float uTime,uSunR;uniform sampler2D uNo;${GLN}${SKY}
void main(){vec4 a=uIV*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);vec3 c=skyG(d);
 if(d.y>.0){vec2 p=d.xz/(d.y+.10);float f=texture(uNo,p*.028+uTime*.0005).r*.6+texture(uNo,p*.083-uTime*.0008).g*.28+texture(uNo,p*.31).b*.14;float k=smoothstep(.5,.72,f)*smoothstep(.0,.16,d.y);float s=max(dot(d,uSD),0.);vec3 cd=mix(vec3(.11,.075,.10),vec3(1.5,.42,.13),pow(s,6.)*.9+.12);cd*=.45+smoothstep(.75,.5,f)*1.1;float m=max(dot(d,uMD),0.);vec3 cn=vec3(.006,.009,.014)+vec3(.06,.07,.085)*pow(m,24.)+vec3(.014,.018,.025)*pow(m,3.);
  vec3 q=d*170.;vec3 ce=floor(q);float h=h1(ce.xy+ce.z*17.3);vec3 fr=fract(q)-.5;float st=step(.992,h)*smoothstep(.28,.0,length(fr))*(.4+2.5*fract(h*917.));st*=.75+.25*sin(uTime*3.+h*900.);c+=vec3(.75,.85,1.)*st*uDk*(1.-k)*smoothstep(.02,.25,d.y)*.28;
  float md=acos(min(dot(d,uMD),1.));float disc=smoothstep(.0235,.0222,md);vec2 mp=(d.xz-uMD.xz)*22.;vec3 mc=vec3(1.5,1.55,1.5)*(.55+.6*texture(uNo,mp*.35+.2).r)*(1.-.5*smoothstep(.5,.6,texture(uNo,mp*.2+.6).g));c=mix(c,mc,disc*uDk);c+=vec3(.05,.06,.075)*exp(-md*22.)*uDk;c=mix(c,mix(cd,cn,uDk),k*.88);}
 float sd=acos(clamp(dot(d,uSD),-1.,1.));float r=uSunR;c+=(vec3(11.,2.1,.22)*smoothstep(r,r*.95,sd)+vec3(1.5,.30,.04)*exp(-sd*18.)+vec3(.6,.13,.02)*exp(-sd*5.))*(1.-uDk);o=vec4(c,1.);}`;
const CMF=`in vec2 v;out vec4 o;uniform sampler2D uC,uD,uNo;uniform float uPud;uniform vec4 uWl;uniform vec2 uGz;/* the moon through the clouds */uniform mat4 uIV;uniform vec3 uCam,uFC,uMC;uniform vec2 uRim;uniform float uTime,uFd,uFy,uAO,uFd2,uFk,uUp,uUpM/* in the air, and how much moon: 34f */;uniform vec4 uGf;/* mist (31d): density, how much of the land it covers; z, w: how much better far and near things show in the dark than the eyes' setting says */uniform vec2 uGw,uLt;/* what counts as lit by a light: from, to */uniform int uNL;uniform vec4 uLP[8],uLD[8];uniform vec3 uLC[8];uniform vec2 uPx;uniform vec2 uNF;${echoUni()}${SKY}
float lz(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
${fogGLSL()}${mirrorGLSL()}/* mist holds what light the sky has, more toward the moon */
/* the air between the trees glows towards the lightning: trunks stand black against it */
vec3 boltAir(vec3 r){float b=max(dot(r,normalize(vec3(uWl.x,.3,uWl.z))),0.);return vec3(.10,.125,.17)*uWl.w*(.07+.42*b*b+.8*pow(b,10.));}
vec3 fogCol(vec3 r){float mm=max(dot(r,uMD),0.);return boltAir(r)*.5+uFC*(1.+uGf.z*.9+uGf.w*.3)*(1.25+.5*max(r.y,0.)+uGz.x*(2.2*pow(mm,5.)+5.*pow(mm,40.)));}
/* from high up (34f): how much of what lies there still shows, 0..1. Only its distance counts and how far tonight's light lets you see (uFd2), and towards the end of
   the land it goes sooner, so that no edge shows. What a lamp or a fire lights stays, as far as it lights; b: so bright in itself that it is one */
float upLit(vec3 P,float b){float l=0.;for(int i=0;i<uNL;i++){vec3 q=P-uLP[i].xyz;l=max(l,exp(-dot(q,q)/max(uLP[i].w*uLP[i].w*.16,9.)));}return max(min(l,1.),b);}
void main(){vec4 cA=texture(uC,v);if(badF(dot(cA,vec4(1.)))){/* a dot gone wrong takes the colour of those beside it */cA=vec4(uFC,1.);for(int i=0;i<4;i++){vec4 q=texture(uC,v+uPx*vec2(i<2?float(i)*4.-2.:0.,i<2?0.:float(i)*4.-10.));if(!badF(dot(q,vec4(1.))))cA=q;}}vec3 c=cA.rgb;float d=texture(uD,v).r;vec4 a=uIV*vec4(v*2.-1.,d*2.-1.,1.);vec3 P=a.xyz/a.w;vec3 r=P-uCam;float L=length(r);r/=L;float jit=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 if(uAO>0.&&d<1.){float z=lz(d);if(z<45.){float k=0.,R=min(.09,.42/z);for(int i=0;i<8;i++){float an=(float(i)+jit)*2.4,ra=(float(i)+.5+jit*.5)/8.5;vec2 q=vec2(cos(an)*uPx.x/uPx.y,sin(an))*ra*R;float e=z-lz(texture(uD,v+q).r);float rr=ra*.42;k+=smoothstep(.02+z*.004,.12+z*.004,e)*smoothstep(1.1,.3,e);}c*=1.-uAO*k/8.*smoothstep(45.,25.,z);}}
 bool sky=d>=1.;float F=sky?500.:L;
 /* standing water: black, and a mirror of what stands round it (31d) */
 if(cA.a>1.02&&!sky){float pd=min(cA.a-1.,1.);vec2 w=(texture(uNo,P.xz*.9+uTime*vec2(.07,.05)).rg-texture(uNo,P.xz*.9+.37-uTime*vec2(.05,.08)).rg)*(.02+.10*uPud);vec3 q=reflect(r,normalize(vec3(w.x,1.,w.y)));q.y=abs(q.y)+.004;
  float fr=.03+.97*pow(1.-clamp(-r.y,0.,1.),5.);vec3 sk=skyG(q)*uSkM*mix(.22,1.2,smoothstep(.08,.55,q.y));c+=pd*fr*mirror(P+vec3(0.,.02,0.),normalize(q),jit,sk);}float y0=uCam.y-uFy,hs=16.;float ry=abs(r.y)<1e-3?1e-3:r.y;float op=uFd*exp(-clamp(y0/hs,-2.5,6.))*(1.-exp(-clamp(F*ry/hs,-30.,30.)))/(ry/hs);if(uUp>0.)op=mix(op,uFd*(exp(-clamp(y0/hs,-2.5,60.))-exp(-clamp((y0+F*ry)/hs,-1.5,60.)))/(ry/hs),uUp)/* from high above it is a thin layer on the ground */;op=clamp(op,0.,6.);if(sky)op*=mix(.16,1.,uGf.y*uGf.y)/* in real fog the sky is gone too (uGf.y: how much of the land it covers) */;
 vec2 np=(uCam+r*min(F,16.)).xz*.02;float no=texture(uNo,np+uTime*.0012).r;op*=.55+.9*no;float T=exp(-op);vec3 fc=sky?uFC:mix(skyG(normalize(vec3(r.x,max(r.y,0.)*.4+.03,r.z))),uFC,.35);
 /* the dark at night (31-weather sets these): dim things fade into blackness past a few tens of metres, while anything a
    light falls on keeps reading from far; the haze over the ground is darker than the sky, so ridges and treetops stand
    out against it as silhouettes */
 float vis=sky?1.-uUp*smoothstep(.20,-.04,r.y):1.;
 if(!sky&&uFd2>0.){float lu=dot(c,vec3(.3,.5,.2));float k2=exp(-F*F*uFd2*(.7+.6*no)),li=smoothstep(uLt.x,uLt.y,lu);if(uUp>0.){float la=upLit(P,smoothstep(.35,1.2,dot(cA.rgb,vec3(.6,.3,.1))));k2*=1.-uUp*smoothstep(uRim.x-190.,uRim.x-30.,length(P.xz));li=mix(li,la,uUp);vis=mix(1.,max(k2,la),uUp);}c*=mix(k2,1.,li);fc*=(1.-uFk*(1.-uGf.y*uGf.y))*(1.+1.1*uGf.y*uGf.y)/* (fog is pale: it holds what light there is) */;
  /* the eye does not set itself for the whole picture at once: with a light in your hand the dark ground round it still
     shows (31-weather WX.nb). Dim things are lifted, bright ones hardly, and never past each other */
  c*=1.+(uGf.z*exp(-F*F*.0012)+uGf.w*exp(-F*F*.016))/(1.+lu/.0035);}
 c=(sky?c*vis:c)*T+fc*vis*(1.-T);if(uUpM>0.)c+=skyG(normalize(vec3(r.x,.03,r.z)))*uSkM*uUpM*(1.-vis)*smoothstep(-.45,0.,r.y);/* (high up the haze goes with what lies under it; what is too far to see is the night air itself, a little paler by the horizon under a moon, the same for land and sky: 34f) */if(uWl.w>.002)c+=boltAir(r)*(1.-exp(-(sky?min(400.,34./max(r.y,.02)):F)*.011))/* the sky down by the trees glows as much as the air before them, or the far woods would stand there paler than the sky */;
 /* mist lying in the hollows and over the water: 31d */
 if(uGf.x>0.){/* (grain that changes from frame to frame: a fixed pattern showed as a weave on small screens) */vec4 g=fogWalk(r,F,fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5),fogCol(r));c=c*g.a+g.rgb*vis;}
 /* mist banks drifting far below the rim, over the chasm */
 for(int k=1;k>=0;k--){float yp=uRim.y-float(k)*48.;if(r.y<-.0005){float t=(yp-uCam.y)/r.y;if(t>0.&&t<(sky?1e5:L)){vec3 H=uCam+r*t;float rr=length(H.xz)-uRim.x;if(rr>-8.){
  float n=texture(uNo,H.xz*.0019+uTime*vec2(.0009,.0006)+float(k)*.37).r*.62+texture(uNo,H.xz*.0071-uTime*vec2(.0013,.0004)).g*.38;
  float a=smoothstep(.28,.72,n)*smoothstep(-8.,70.,rr)*(k==0?.55:.85)*(1.-exp(-t*.004))*smoothstep(.004,.06,-r.y)*(1.-uUp);c=mix(c,uMC*(.45+.7*n),a);}}}}
 /* light in the air: a halo round a flame, a beam from a flashlight; far stronger where there is mist to light, and then in
    the shape of its banks. A light in your own hand (within a step of your eyes) does not veil what you look at */
 vec3 s=vec3(0);float clr=.0011+.013*uFd;for(int i=0;i<uNL;i++){vec3 q=uCam-uLP[i].xyz;float b=dot(r,q),m=dot(q,q)-b*b,h=sqrt(max(m,.0)+.22),qa=atan(b/h),qb=atan((F+b)/h),own=smoothstep(.6,2.4,length(q)),I=0.;
  float fg=uGf.x>0.?uGf.x*.030*(.12+1.3*fogD(uCam+r*clamp(-b,min(1.5,F),F))):0.;
  if(uLD[i].w>-1.){/* steps evenly spread in angle round the lens: no grain, no dots */for(int j=0;j<7;j++){float th=mix(qa,qb,(float(j)+.35+.3*jit)/7.);vec3 w=q+r*(h*tan(th)-b);float cs=dot(w,uLD[i].xyz)/max(length(w),.05);cs=smoothstep(uLD[i].w-.01,1.,cs);I+=cs*cs*(.35+.65*cs);}I*=(qb-qa)/h/7.*exp(-h*.05);s+=uLC[i]*I*(clr*mix(.25,1.,own)+fg*mix(.45,1.,own));}
  else{I=(qb-qa)/h;s+=uLC[i]*I*(clr*exp(-h*.42)*mix(.02,.28,own)/* clear air hardly glows: more than this lay over the ground and the trees as a brown haze */+fg*exp(-h*.2)*mix(.3,1.,own));}}
 vec3 sc=s*(.7+.6*no);c+=sc/(1.+14.*dot(sc,vec3(.4,.5,.1)));
 ${echoGLSL()/* the Pale One's sight: 87c-echo.js */}
 o=vec4(min(c,vec3(60.)),1.);}`;
const PVS=`layout(location=0)in vec2 aP;layout(location=4)in vec4 iP;layout(location=5)in vec4 iQ;layout(location=6)in vec4 iS;uniform mat4 uVP;uniform vec3 uCam,uRt,uUp;out vec2 vU;out vec4 vC;flat out float vT,vSd;out float vD;
void main(){vec2 p=aP;float a=iS.z;p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;vec3 P=iP.xyz+(uRt*p.x*iP.w+uUp*p.y*iP.w*iS.y);vU=aP;vC=iQ;vT=iS.x;vSd=iS.w;gl_Position=uVP*vec4(P,1.);vD=gl_Position.w;}`;
const PFS=`in vec2 vU;in vec4 vC;flat in float vT,vSd;in float vD;uniform sampler2D uD,uNo;uniform vec2 uRes,uNF;uniform float uTime;out vec4 o;
void main(){float d=texture(uD,gl_FragCoord.xy/uRes).r;float z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));float r=length(vU);float so=clamp((z-vD)/(vT>2.5&&vT<3.5?1.2:.12),0.,1.);
 if(vT<.5){float a=pow(max(0.,1.-r),2.2);o=vec4(vC.rgb*a*vC.a,0.)*so;}
 else if(vT<1.5){/* fire: hot gas rising in separate tongues that stretch, curl and tear off at the top */
  vec2 p=vU;float y=p.y*.5+.5,T=uTime+vSd*11.;vec2 w1=vec2(texture(uNo,vec2(p.x*.16+vSd,y*.20-T*.42)).r,texture(uNo,vec2(p.x*.16+vSd+.4,y*.20-T*.42)).g)-.5;vec2 q=p+w1*vec2(1.25,.55)*y*1.25;q.x+=sin(T*3.1+y*5.)*.10*y;
  float n=texture(uNo,vec2(q.x*.30+vSd,y*.26-T*.95)).r*.62+texture(uNo,vec2(q.x*.72-vSd,y*.55-T*1.75)).g*.38;float tn=texture(uNo,vec2(q.x*.42+vSd*3.,-T*.55+y*.10)).b;
  float hgt=.50+.62*tn;float yy=y/hgt;float wd=(.60*pow(max(0.,1.-yy),.62)+.02)*smoothstep(-.02,.15,y);float d=1.-abs(q.x)/max(wd,.01);float f=clamp(d*1.3,0.,1.)*smoothstep(1.08,.35,yy+(.52-n)*1.15);f=smoothstep(.06,.62,f*(.5+n));float core=smoothstep(.45,1.,f)*(1.-yy*.55);
  vec3 c=mix(vec3(1.5,.16,.012),vec3(5.4,1.45,.14),smoothstep(.0,.55,f));c=mix(c,vec3(10.5,6.0,2.1),core*core);c=mix(c,vec3(.25,.42,1.5),smoothstep(.13,.0,y)*(1.-core)*.75);float a=f*(1.-.55*smoothstep(.55,1.05,yy));o=vec4(c*a*vC.a,a*.16)*so;}
 else if(vT<2.5){float a=smoothstep(1.,.2,r);o=vec4(vC.rgb*a*vC.a,0.)*so;}
 else if(vT<3.5){float n=texture(uNo,vU*.22+vSd+uTime*.004).r;float a=smoothstep(1.,.1,r)*smoothstep(.3,.75,n)*vC.a*so;o=vec4(vC.rgb*a,a);}
 else{float a=smoothstep(1.,.5,r+.5*(texture(uNo,vU*.3+vSd).r-.5))*vC.a*so;o=vec4(vC.rgb*a,a);}}`;
const FNF=`in vec2 v;out vec4 o;uniform sampler2D uC,uB,uM,uNo;uniform float uTime,uEx,uMon,uBld,uSense,uHurt,uFade,uDk,uDz,uNv,uPow,uTir,uTm,uVig,uRed;uniform vec2 uRes;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}${heatGLSL()}${thermGLSL()}${FROST_GLSL}
void main(){vec2 u=v;vec2 q=v-.5;float r=length(q*vec2(1.,.82));vec2 ca=q*r*r*(.006+.03*uBld+.01*uHurt)*uVig;if(uBld>0.){u+=.004*uBld*vec2(sin(v.y*14.+uTime*3.),cos(v.x*12.+uTime*2.6));}
 vec3 c=vec3(texture(uC,u+ca).r,texture(uC,u).g,texture(uC,u-ca).b);if(uDz>0.){vec2 w=vec2(sin(uTime*1.3),cos(uTime*1.7))*.022*uDz;c=c*.4+texture(uC,u+w).rgb*.32+texture(uC,u-w*1.3).rgb*.28;c=mix(c,texture(uB,u).rgb,.30*uDz);}c=mix(c,texture(uB,u).rgb,.075+.05*uBld);c*=uEx;
 if(uMon>0.){float l=dot(c,vec3(.3,.5,.2));vec3 m=mix(c,vec3(l)*vec3(.85,1.0,1.02),.35);c=mix(c,m*1.5,uMon);}if(uPow>0.){/* the creature's red night and heat sight: 35-heat.js */c=mix(c,monSight(c,u),uPow);}if(uTh>0.)c=mix(c,thermSight(u),uTh);/* people's heat vision goggles: 39f-goggles.js */if(uNv>0.){/* people's night-vision goggles: their gain follows the scene, so they still see on an overcast night (35-heat nvAvg) */float l=dot(c,vec3(.33,.4,.27));l=1.-exp(-l*clamp(.55/max(nvAvg(),1e-5),45.,900.));c=mix(c,vec3(.12,.95,.22)*l*.75,uNv);}
 
 /* firelight keeps its colour: a hot red channel does not run out into yellow */if(uTm>0.){float m=max(max(c.r,c.g),max(c.b,1e-5)),t=aces(vec3(m)).r;c=mix(aces(c),c*(t/m),.7*uTm);}else c=aces(c);c=pow(c,vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5)-.5;c+=g*(.035+.02*uDk)*(1.-.6*dot(c,vec3(.33)));c=mix(c,c*c*(3.-2.*c),.25);c*=1.-smoothstep(.32,.85,r)*.62*uVig;if(uTir>0.){float b=.5+.5*sin(uTime*5.2);c*=1.-uTir*smoothstep(.22,.75,r)*(.35+.4*b);float l=dot(c,vec3(.33));c=mix(c,vec3(l),uTir*.3);}if(uHurt>0.){float l=dot(c,vec3(.33,.45,.22));c=mix(c,vec3(l),uHurt*.55);}if(uNv+uTh>0.)c*=1.-(uNv+uTh)*smoothstep(.36,.47,r);
 if(uSense>0.){vec2 e=1.5/uRes;float m=texture(uM,v).r,k=0.;for(int i=0;i<8;i++){float a=float(i)*.785;k=max(k,texture(uM,v+vec2(cos(a),sin(a))*e*2.2).r);}float gl=0.;for(int i=0;i<8;i++){float a=float(i)*.785+.3;gl+=texture(uM,v+vec2(cos(a),sin(a))*e*8.).r;}c+=vec3(1.,.06,.03)*((k-m)*1.3+gl*.04+m*.10)*uSense;}
 if(uBld>0.||uHurt>0.){float b=max(uBld,uHurt*.75);float n=texture(uNo,v*vec2(1.5,1.)+vec2(0,uTime*.012)).r,n2=texture(uNo,v*4.+.3).g;float k=smoothstep(1.02-b*.75,1.3-b*.55,r*1.15+n*.62+n2*.16);/* red only as far as there is blood (43b); cold, water and broken bones darken it */c=mix(c,mix(vec3(.010,.012,.014),vec3(.30,.008,.006),uRed)*(.4+n2),clamp(k,0.,1.)*.94);c=mix(c,c*mix(vec3(.62,.66,.70),vec3(1.3,.5,.45),uRed),b*.6);}

#ifdef WINTER
 c=frost(c,v,r);
#endif
 o=vec4(c*uFade,1.);}`;
const BDF=`in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;uniform float uK;void main(){vec3 s=vec3(0);s+=texture(uC,v+uPx*vec2(-1,-1)).rgb+texture(uC,v+uPx*vec2(1,-1)).rgb+texture(uC,v+uPx*vec2(-1,1)).rgb+texture(uC,v+uPx*vec2(1,1)).rgb;s+=4.*texture(uC,v).rgb+texture(uC,v+uPx*vec2(2,0)).rgb+texture(uC,v-uPx*vec2(2,0)).rgb+texture(uC,v+uPx*vec2(0,2)).rgb+texture(uC,v-uPx*vec2(0,2)).rgb;if(badF(s.x+s.y+s.z))s=vec3(0);o=vec4(min(s/12.,vec3(30.))*uK,1.);}`;

const QUAL={low:{tex:512,ms:0,sh:1024,tsh:1024,l0:18,l1:46,R:256,ug:38,far:1,ao:.6,nl:6,res:.0225,sc:.75,tgrid:32},med:{tex:512,ms:2,sh:1536,tsh:1024,l0:28,l1:72,R:256,ug:38,far:1,ao:.75,nl:7,res:.018,sc:.85,tgrid:64},high:{tex:1024,ms:4,sh:2048,tsh:2048,l0:46,l1:110,R:256,ug:38,far:1,ao:.8,nl:8,res:.0155,sc:1,tgrid:64}};
let Q=QUAL.high,PR={},MS={},RTs=null,IMP=null,SH={},canvas,hdrOK=true,dynScale=1,FARM=null,FART=null;
const env={dk:0,dawn:0,sunD:[-1,.05,0],moonD:norm([.52,.62,.42]),sunR:.034,fd:.004,ex:1};
const CAMN=.03,CAMF=2600;
function initGL(c){canvas=c;gl=c.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__T});if(!gl)return false;const a=gl.getExtension('EXT_color_buffer_float'),b=gl.getExtension('EXT_color_buffer_half_float');hdrOK=!!(a||b);gl.getExtension('OES_texture_float_linear');ANI=gl.getExtension('EXT_texture_filter_anisotropic');emptyVAO=gl.createVertexArray();return hdrOK}
async function buildAssets(tick){
 gearFetch();await bakeTextures(Q.tex,tick);await tick('Compiling light and fog',0);
 const A=WIN.A=Q.ms?'A2C':'';PR={st:prog(SVS,SFS,A),stD:prog(SVS,SFS,'DEPTH'),stB:prog(SVS,SFS,'BAKE'),te:prog(TVS,TFS),tp:prog(TVS,TFS,'PITS'),teD:prog(TVS,TFS,'DEPTH'),im:prog(IVS,IFS,A),sky:prog(FSV,SKF),cm:prog(FSV,CMF),pa:prog(PVS,PFS),fn:prog(FSV,FNF),bd:prog(FSV,BDF)};
 await tick('Growing trees',.3);
 const O=TREES;/*,w:3.3,a0:-.05,st:.8,stub:20},{H:19,r:.28,lo:.13,w:3.5,a0:-.12,st:.62,stub:8}];
 */
 MS.tree=O.map((o,i)=>[0,1].map(q=>{const m=(o.f||conifer)(o.seed,q,o);if(!q)SPINE[i]=m.spine;return m.build()}));MS.tree0=[/*[conifer(11,0,O[0]).build(),conifer(11,1,O[0]).build()],[conifer(23,0,O[1]).build(),conifer(23,1,O[1]).build()],[bareTree(5,0,{H:15,r:.33}).build(),bareTree(5,1,{H:15,r:.33}).build()],[bareTree(88,0,{H:18,r:.42}).build(),*/];
 await tick('Breaking rocks',.45);
 MS.rock=[0,1,2].map(i=>[rockMesh(i*7+3,Q===QUAL.high?4:3).build(),rockMesh(i*7+3,2).build()]);const s=stumpMesh().build();MS.rock.push([s,s]);MS.log=[logMesh(3,0).build(),logMesh(3,1).build()];
 MS.ug=[[fernMesh(0).build(),fernMesh(1).build()],[grassMesh(0).build(),grassMesh(1).build()],[bushMesh(0).build(),bushMesh(1).build()],[],[MS.rock[0][1]],[conifer(SAPS[0].seed,0,SAPS[0]).build(),conifer(SAPS[0].seed,1,SAPS[0]).build()]];MS.ug.push([mushMesh().build()],[brambleMesh(0).build(),brambleMesh(1).build()],[conifer(SAPS[1].seed,0,SAPS[1]).build(),conifer(SAPS[1].seed,1,SAPS[1]).build()]);MS.ug[6][1]=MS.ug[6][0];MS.ug[3][1]=MS.ug[3][0];MS.ug[4][1]=MS.ug[4][0];for(const i of[5,8])for(const m of MS.ug[i])m.stf=1;/* the young spruces */fieldMeshes();
 MS.barn=barnMesh().build();MS.wreck=winKeep(carMeshOf(0)).build();MS.lamp=lampMesh().build();MS.camp=campMesh().build();
 MS.fork=forkMesh().build();MS.torch=torchMesh().build();MS.flash=flashMesh().build();MS.bar=barMesh().build();MS.cabin=cabinMesh().build();MS.house=farmhouseMesh().build();buildSticks();MS.revolver=revolverMesh().build();MS.shotgun=shotgunMesh().build();MS.rifle=rifleMesh().build();MS.axe=axeMesh().build();MS.tq=tqMesh().build();Object.assign(MS,gearMeshes(),beltGunMeshes(),armMeshes());for(const k of['nvg','thg','duo']){MS[k]=gogItem(k).build();MS[k+'B']=gogBody(k).build()}/* 39g */MS.helm=helmMesh().build();MS.armor=armorItemMesh().build();MS.rock1=MS.rock[1][1];MS.limb=limbMesh().build();buildPropMeshes();buildBranchMeshes();sbInit();gearLoad(Q.tex);
 await buildCharacters(tick);fenced('wild animals',wilBuild);
 const q=gl.createVertexArray();gl.bindVertexArray(q);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,0,1,0,-1,1,-1,1,1,0,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(let k=4;k<7;k++){gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1)}MS.quad={va:q,n:6};
 const q2=gl.createVertexArray();gl.bindVertexArray(q2);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(let k=4;k<7;k++){gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1)}MS.bill={va:q2,n:6};gl.bindVertexArray(null);
 instB=gl.createBuffer();
 SH.sun=tex2(Q.sh,Q.sh,gl.DEPTH_COMPONENT24,{cmp:1});SH.sunF=fbo([],SH.sun);SH.tor=tex2(Q.tsh,Q.tsh,gl.DEPTH_COMPONENT24,{cmp:1});SH.torF=fbo([],SH.tor);
 await tick('Baking the far forest',.95);bakeImpostors()}
let instB;const IF=12;let iA=new Float32Array(60000*IF),iN=0;
function drawI(m,off,cnt){if(!cnt||!m.n)return;gl.bindVertexArray(m.va);gl.bindBuffer(gl.ARRAY_BUFFER,instB);for(let k=0;k<3;k++)gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,IF*4,(off*IF+k*4)*4);m.t?gl.drawElementsInstanced(gl.TRIANGLES,m.n,m.t,0,cnt):gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,cnt);ST.tri+=m.n/3*cnt;ST.dc++}
const ST={tri:0,dc:0};
function push(x,y,z,s,q,sx,sy,sz,sd){const o=iN*IF;if(o+IF>iA.length){const n=new Float32Array(iA.length*2);n.set(iA);iA=n}iA[o]=x;iA[o+1]=y;iA[o+2]=z;iA[o+3]=s;iA[o+4]=q[0];iA[o+5]=q[1];iA[o+6]=q[2];iA[o+7]=q[3];iA[o+8]=sx;iA[o+9]=sy;iA[o+10]=sz;iA[o+11]=sd;return iN++}
function bakeImpostors(){if(IMP){gl.deleteTexture(IMP.A);gl.deleteTexture(IMP.B)}/* the other season's (30b) */const W=Q.tex>600?512:320,H=W*2,N=MS.tree.length,C=8;IMP={};const A=tex2(W*C,H*2,gl.RGBA8,{mips:8}),B=tex2(W*C,H*2,gl.RGBA8,{mips:8});const D=tex2(W*C,H*2,gl.DEPTH_COMPONENT24,{near:1}),F=fbo([A,B],D);gl.viewport(0,0,W*C,H*2);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);
 iN=0;push(0,0,0,1,[0,0,0,1],1,1,1,.3);gl.bindBuffer(gl.ARRAY_BUFFER,instB);gl.bufferData(gl.ARRAY_BUFFER,iA.subarray(0,12),gl.DYNAMIC_DRAW);IMP.m=[];gl.useProgram(PR.stB.p);
 MS.tree.forEach((t,i)=>{const m=t[0],hw=m.r*1.02,y0=0,y1=m.ymax*1.01;gl.viewport(W*(i%C),H*floor(i/C),W,H);const P=M4.ortho(hw,(y1-y0)/2,.1,200),V=M4.look([0,(y0+y1)/2,80],[0,(y0+y1)/2,0],[0,1,0]);setU(PR.stB,{uVP:M4.mul(P,V),uTime:0,uFR:0,uTreeS:0,uBend:0,uMoss:.6,uSnw:1,uSnD:[0,0],uSnK:SNOW.k,uA:T(TA,0,gl.TEXTURE_2D_ARRAY),uN:T(TN,1,gl.TEXTURE_2D_ARRAY),uNo:T(TNoise,2),uFl:1});drawI(m,0,1);IMP.m.push(hw,y0,y1,1)});
 for(const t of[A,B]){gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D)}IMP.A=A;IMP.B=B;gl.bindFramebuffer(gl.FRAMEBUFFER,null);/* the depth of the baking is not needed again (12 MB, 32 MB on high) */gl.deleteFramebuffer(F);gl.deleteTexture(D)}
function buildFar(){/* distant hills for the sunset */const n=96,S=2900,w=n+1,f=new Float32Array(w*w*4),b=new Int8Array(f.buffer),st=S/n;for(let j=0;j<w;j++)for(let i=0;i<w;i++){const x=(i-n/2)*st,z=(j-n/2)*st,k=j*w+i,y=baseH(x,z);f[k*4]=x;f[k*4+1]=y;f[k*4+2]=z;const N=norm([baseH(x-9,z)-baseH(x+9,z),18,baseH(x,z-9)-baseH(x,z+9)]);for(let q=0;q<3;q++)b[k*16+12+q]=N[q]*127}const ix=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*w+i;ix.push(k,k+w,k+1,k+1,k+w,k+w+1)}
 /* a new world each night: the old hills' buffers go with their VAO (they used to stay behind, one pair a night) */if(FARM){gl.deleteVertexArray(FARM.va);gl.deleteBuffer(FARM.vb);gl.deleteBuffer(FARM.ib)}const va=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,16,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);gl.bindVertexArray(null);FARM={va,vb,ib,n:ix.length};
 const a=[];const C=8.5;for(let i=-150;i<0;i++)for(let j=-100;j<=100;j++){const x=(i+hsh(i,j,70))*C,z=(j+hsh(i,j,71))*C,d=hypot(x,z);if(d<Q.R-20||abs(z)>-x*.85||d>1300||rimDist(x,z)>-30)continue;const h=baseH(x,z);a.push(x,h-1,z,(.85+.5*hsh(i,j,72))*1.1,[0,10,4,14,7,1,5,10,9,3,2,11][floor(hsh(i,j,73)*12)],hsh(i,j,75),.6+.6*hsh(i,j,76),0,0,0,0,0)}
 const bf=FART?FART.b:gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);FART={b:bf,n:a.length/12};buildWater();fenced('fog map',fogMap);sbReset()}
function resize(){const dpr=min(window.devicePixelRatio||1,2),s=Q.sc*dynScale,mx=Q===QUAL.low?1280:Q===QUAL.med?1700:2560;let w=canvas.clientWidth*dpr*s,h=canvas.clientHeight*dpr*s;const k=min(1,mx/max(w,h));w=max(64,w*k|0);h=max(64,h*k|0);if(RTs&&RTs.w==w&&RTs.h==h)return;canvas.width=w;canvas.height=h;
 if(RTs){for(const t of RTs.tx)gl.deleteTexture(t);for(const t of RTs.fb)gl.deleteFramebuffer(t);for(const t of RTs.rb)gl.deleteRenderbuffer(t)}const R=RTs={w,h,tx:[],fb:[],rb:[],bl:[]};const t=(a,b,f,o)=>{const x=tex2(a,b,f,o);R.tx.push(x);return x},fb=(c,d)=>{const x=fbo(c,d);R.fb.push(x);return x};
 R.c=t(w,h,gl.RGBA16F);R.d=t(w,h,gl.DEPTH_COMPONENT24,{near:1});R.f=fb([R.c],R.d);R.c2=t(w,h,gl.RGBA16F);R.f2=fb([R.c2]);
 if(Q.ms){const n=min(Q.ms,...[...gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES),0].slice(0,1));R.m=gl.createFramebuffer();R.fb.push(R.m);gl.bindFramebuffer(gl.FRAMEBUFFER,R.m);for(const[a,f]of[[gl.COLOR_ATTACHMENT0,gl.RGBA16F],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]]){const b=gl.createRenderbuffer();R.rb.push(b);gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,f,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,b)}}
 let a=w,b=h;for(let i=0;i<5;i++){a=max(2,a>>1);b=max(2,b>>1);const x=t(a,b,gl.RGBA16F);R.bl.push({x,f:fb([x]),w:a,h:b})}R.mk=t(w>>1,h>>1,gl.RGBA8);R.mkf=fb([R.mk]);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
const qY=a=>[0,sin(a/2),0,cos(a/2)];
const qTree=t=>{const a=sin(t.a/2),b=cos(t.a/2);const x=t.tl/2,z=t.tm/2;return t.q||(t.q=m3q(rotYXZ(t.a,t.tl,t.tm)))};
const KNEE=.5;/* LIT's uKp for people and things, by the exposure */
let frameNo=0,sunWas=null,sunVP=null,sunC=[0,-1e9,0];
/* ---- one frame ---- */
/* the ground round the camera: chunks made (one new one a frame) and meshed, nearest first; returns [in view, near].
   A chunk with no mesh yet within 120 m must be drawn this frame (a hole in the ground is worse than a hitch), but
   after a jump of the camera (watching someone else, a respawn) there can be a dozen of them, made by the world
   queries round the people there: each at full detail stalled that frame by a quarter of a second or more on a phone.
   So beyond the camera's own chunk they are meshed coarse (cheap) first and brought to full detail at the usual pace. */
function groundChunks(cam,fr,warm){
 const cr=ceil(Q.R/CH),ccx=floor(cam[0]/CH),ccz=floor(cam[2]/CH);let budget=warm?1e3:1;const vis=[],near=[];
 const tmp=[];for(let j=-cr;j<=cr;j++)for(let i=-cr;i<=cr;i++){const X=(ccx+i+.5)*CH,Z=(ccz+j+.5)*CH,d=hypot(X-cam[0],Z-cam[2]);if(d<Q.R+20)tmp.push([d,ccx+i,ccz+j])}tmp.sort((a,b)=>a[0]-b[0]);
 for(const[d,x,z]of tmp){if(!chunks.has(x*4096+z)){if(budget<=0)continue;budget--}const c=chunk(x,z);const want=c.rim&&d<200?rimGrid(d):d<105?Q.tgrid:d<200?Q.tgrid/2:16;if(c.lod!=want&&(!c.gl||budget>0)&&(budget>0||!c.gl&&d<120)){terrainMesh(c,budget>0||d<48?want:min(want,8));budget-=.6}if(!c.gl)continue;c.d=d;const lo=min(c.lo,c.ymin)-2,hi=max(c.hi,c.ymax)+2,rr=hypot(CH*.72,(hi-lo)/2);c.v=inFr(fr,x*CH+32,(lo+hi)/2,z*CH+32,rr);if(c.v)vis.push(c);if(d<115)near.push(c)}
 return[vis,near]}
function renderScene(S){/* S:{cam,dir/right/up,view,proj,ents,lights,props,parts,post} */
 frameNo++;ST.tri=ST.dc=0;chunkClock=frameNo;resize();const cam=S.cam,VP=M4.mul(S.proj,S.view),fr=M4.planes(VP),R=RTs;
 const[vis,near]=groundChunks(cam,fr,S.warm);fenced('from the air',farLand,cam);/* 34f */
 if(frameNo%60==0){for(const[k,c]of chunks)if(frameNo-c.use>900){if(c.gl){gl.deleteVertexArray(c.gl.va);gl.deleteBuffer(c.gl.vb)}chunks.delete(k)}for(const[k,t]of tiles)if(frameNo-t.use>600)tiles.delete(k)}
 const bk=env.lightD===env.moonD;fenced('moon',moonTick,cam);/* 32a */fenced('bake',bakeTick,cam,S.warm);
 /* batches */
 iN=0;const B=[];const list=(m,f,o={})=>{const a=iN;f();if(iN>a)B.push({m,o:a,n:iN-a,...o})};
 const N4=()=>SP.map(()=>[]),t0=N4(),t1=N4(),ts=N4(),im=[],l0=Q.l0*Q.l0,l1=(S.l1||Q.l1)**2;/* (S.l1: how far real trees stand when a flight looks down on them, 92e) */const tp=S.tLight?S.tLight.q||S.tLight.p:null/* (q: the ground under a flare in the sky, 54c) */,tr=N4();
 for(const c of vis)for(const t of c.trees){if(t.cu||lobGlade(t.x,t.z))continue;/* (cut into: 88ta) *//* 94j */const dx=t.x-cam[0],dz=t.z-cam[2],d=dx*dx+dz*dz;if(d>l1)im.push(t);else{if(!inFr(fr,t.x,t.y+t.H*.5,t.z,t.H*.55+1))continue;(d<l0?t0:t1)[t.sp].push(t)}}
 for(const c of near)for(const t of c.trees){if(t.cu||lobGlade(t.x,t.z))continue;if(!bk&&hypot(t.x-sunFoc[0],t.z-sunFoc[2])<62)ts[t.sp].push(t);if(tp&&hypot(t.x-tp[0],t.z-tp[2])<(S.tLight.d?36:27))tr[t.sp].push(t)}
 const pt=a=>()=>{for(const t of a)push(t.x,t.y,t.z,1,qTree(t),t.s,t.s,t.s,frac(t.a*3.1))};
 for(let s=0;s<SP.length;s++){list(MS.tree[s][0],pt(t0[s]),{tree:1});list(MS.tree[s][1],pt(t1[s]),{tree:1});list(MS.tree[s][1],pt(ts[s]),{sh:1,tree:1});list(MS.tree[s][1],pt(tr[s]),{ts:1,tree:1})}
 const rk=[],rs=[],lg=[],ls=[],rt=[],lt=[];for(const c of vis)if(c.d<170){for(const r of c.rocks){const d=hypot(r.x-cam[0],r.z-cam[2]),m=max(...r.k);if(d<40+m*70&&inFr(fr,r.x,r.y,r.z,m*1.3))(rk[r.v*2+(d>14+m*9?1:0)]||(rk[r.v*2+(d>14+m*9?1:0)]=[])).push(r)}for(const l of c.logs)if(inFr(fr,l.x,(l.a[1]+l.b[1])/2,l.z,l.l*.6))lg.push(l)}
 for(const c of near){for(const r of c.rocks){if(!bk&&hypot(r.x-sunFoc[0],r.z-sunFoc[2])<45&&r.k[0]>.4)(rs[r.v]||(rs[r.v]=[])).push(r);if(tp&&hypot(r.x-tp[0],r.z-tp[2])<20)(rt[r.v]||(rt[r.v]=[])).push(r)}for(const l of c.logs){if(!bk&&hypot(l.x-sunFoc[0],l.z-sunFoc[2])<45)ls.push(l);if(tp&&hypot(l.x-tp[0],l.z-tp[2])<20)lt.push(l)}}
 const pr=a=>()=>{for(const r of a)push(r.x,r.y,r.z,1,qY(r.yaw),r.k[0],r.k[1],r.k[2],SEA.n?snowRock(r):frac(r.x))},pl=a=>()=>{for(const l of a){const q=l.q||(l.q=m3q((()=>{const d=norm(sub(l.b,l.a)),x=norm(cross([0,1,0],d)),y=cross(d,x);return[...x,...y,...d]})()));push((l.a[0]+l.b[0])/2,(l.a[1]+l.b[1])/2,(l.a[2]+l.b[2])/2,1,q,l.r,l.r,l.l,frac(l.x))}};
 rk.forEach((a,i)=>a&&list(MS.rock[i>>1][i&1],pr(a)));rs.forEach((a,i)=>a&&list(MS.rock[i][1],pr(a),{sh:1}));rt.forEach((a,i)=>a&&list(MS.rock[i][1],pr(a),{ts:1}));list(MS.log[0],pl(lg));list(MS.log[1],pl(ls),{sh:1});list(MS.log[1],pl(lt),{ts:1});
 const lb=[],lbT=[];for(const c of vis)if(c.d<130)for(const b of c.limbs)if(!lobGlade(b.tree.x,b.tree.z)&&hypot(b.x-cam[0],b.z-cam[2])<75)lb.push(b);if(tp)for(const c of near)for(const b of c.limbs)if(!lobGlade(b.tree.x,b.tree.z)&&hypot(b.x-tp[0],b.z-tp[2])<14)lbT.push(b);const pb=a=>()=>{for(const b of a)push(b.x,b.y,b.z,1,qY(b.a-PI/2),b.l,2.1,b.l,frac(b.x))};list(MS.limb,pb(lb));list(MS.limb,pb(lbT),{ts:1});
 /* structures & items */
 {const td=min(.05,max(0,T0-(tentsFrame.t??T0)));tentsFrame(cam,td);smashFrame(cam,td)}tentsFrame.t=T0;/* all that share a model go in one drawing: with places everywhere (20c) that is a dozen fewer each frame */const gM=new Map(),gS=new Map(),gT=new Map(),gA=(G_,m,x)=>{const a=G_.get(m);if(a)a.push(x);else G_.set(m,[x])};for(const r of REGL)if(r.S&&!(LOB_SC.on&&r===menuR&&G.phase=='menu')/* the lobby's ring stands in the open: 94j */){const d=hypot(r.x-cam[0],r.z-cam[2]);if(d<Q.R&&inFr(fr,r.x,r.h+3,r.z,10))gA(gM,regMesh(r),r);if(!bk&&hypot(r.x-sunFoc[0],r.z-sunFoc[2])<55)gA(gS,regMesh(r),r);if(tp&&hypot(r.x-tp[0],r.z-tp[2])<36)gA(gT,regMesh(r),r);if(r.ct&&r.ct.m&&d<Q.R){const m=r.ct.m,P=()=>push(r.x,r.h,r.z,1,qY(r.yaw),1,1,1,hsh(r.i,r.j,7));if(inFr(fr,r.x,r.h+1,r.z,4))list(m,P);if(d<55)list(m,P,{sh:1});if(tp&&hypot(r.x-tp[0],r.z-tp[2])<36)list(m,P,{ts:1})}}
 {const pR=a=>()=>{for(const r of a){const W=r.wob;/* (it shakes before it comes down: 88u) */push(r.x,r.h-(W?W[1]:0),r.z,1,W?W[0]:qY(r.yaw),1,1,1,hsh(r.i,r.j,7))}};for(const[m,a]of gM)list(m,pR(a));for(const[m,a]of gS)list(m,pR(a),{sh:1});for(const[m,a]of gT)list(m,pR(a),{ts:1})}
 const it={it:1},iM=new Map(),iN_=new Map(),iS=new Map(),iT=new Map();
 for(const p of S.props){if(p.many){/* many small things of one kind in one drawing (belt, cases: 40b) */if(inFr(fr,p.p[0],p.p[1],p.p[2],9))list(MS[p.m],()=>{for(const[c,q,k]of p.many)push(c[0],c[1],c[2],1,q,...k,.4)},{it:1,nr:p.nr});continue}if(dist2(p.p,S.focus)<30)gA(iS,MS[p.m],p);if(inFr(fr,p.p[0],p.p[1],p.p[2],1.6)){gA(p.nr?iN_:iM,MS[p.m],p);if(tp&&p.ts&&dist(p.p,tp)<12)gA(iT,MS[p.m],p)}}
 {const pI=a=>()=>{for(const p of a)push(p.p[0],p.p[1],p.p[2],p.w||1,p.q,...(p.s||[1,1,1]),p.sd||.4)};for(const[m,a]of iS)list(m,pI(a),{sh:1});for(const[m,a]of iN_)list(m,pI(a),{it:1,nr:1});for(const[m,a]of iM)list(m,pI(a),it/* no moss grows on what is carried, and it is lit as people are (uKp) */);for(const[m,a]of iT)list(m,pI(a),{ts:1})}
 try{worldBatches(S,cam,fr,vis,near,list,bk,tp)}catch(x){oops('world batches',x)}
 /* undergrowth */
 const ub=[];const tl=ceil(Q.ug/TL),tx=floor(cam[0]/TL),tz=floor(cam[2]/TL);let tb=S.warm?999:3;for(let j=-tl;j<=tl;j++)for(let i=-tl;i<=tl;i++){const X=(tx+i+.5)*TL,Z=(tz+j+.5)*TL,d=hypot(X-cam[0],Z-cam[2]);if(d>Q.ug+12)continue;if(!tiles.has((tx+i)*8192+tz+j)){if(tb--<=0&&d>14)continue}const t=tile(tx+i,tz+j);if(!t.o.length||!inFr(fr,X,t.o[0][2],Z,15))continue;for(const o of t.o){const e=hypot(o[1]-cam[0],o[3]-cam[2]);if(e>Q.ug||!inFr(fr,o[1],o[2]+.4,o[3],1.1)||S.see&&S.see.lie&&seePlant(S.see.lie,o)==0||mfPlant(o)<.05/* 54d */)continue;const k=(o[0]==3?40+stickLie(o):o[0])*2+(e>(Q===QUAL.high?18:Q===QUAL.med?11:5)?1:0);(ub[k]||(ub[k]=[])).push(o)}}
 ub.forEach((a,k)=>a&&list(MS.ug[k>>1][k&1],()=>{const l=S.see&&S.see.lie;for(const o of a)push(o[1],o[2],o[3],1,o[5],o[4],o[4]*(l?seePlant(l,o):1)*mfPlant(o),o[4],o[6])},{ug:1}));
 const imO=iN;for(const t of im)push(t.x,t.y-.1,t.z,t.s,[t.sp,frac(t.a),1,0],0,0,0,0);const imN=iN-imO;const paO=iN;for(const p of S.parts)push(p.p[0],p.p[1],p.p[2],p.s,p.c,p.t,p.a||1,p.r||0,p.sd||0);const paN=iN-paO;/* heat sources for the creature's sight (35-heat.js) */const hsO=iN;if(S.post&&(S.post.sense>0||S.post.th>0))fenced('heat sprites',heatSprites,S,push);const hsN=iN-hsO;
 gl.bindBuffer(gl.ARRAY_BUFFER,instB);gl.bufferData(gl.ARRAY_BUFFER,iA.subarray(0,iN*IF),gl.DYNAMIC_DRAW);
 const tA=T(TA,0,gl.TEXTURE_2D_ARRAY),tN=T(TN,1,gl.TEXTURE_2D_ARRAY),tNo=T(TNoise,2);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
 /* passes fenced (00-core): one that throws is skipped and logged once, the rest of the frame is still drawn */
 const chars=(P,vp,f,LU)=>{try{drawChars(P,vp,f,LU,cam,S.ents)}catch(x){oops('people draw',x)}};
 /* shadows */
 gl.disable(gl.CULL_FACE);const sunDir=WXN.fOn&&!bk&&env.lightD===env.moonD?WXN.fD:env.lightD,sunOn=env.lightI>.001,sunTurn=sunDir!==sunWas;sunWas=sunDir;/* while lightning lights the woods the light, and every shadow, comes from where it struck (31c) */
 if(sunOn){const d2=hypot(S.focus[0]-sunC[0],S.focus[2]-sunC[2]);if(frameNo%(Q===QUAL.high?2:3)==1||sunTurn||d2>4||S.warm){sunC=S.focus;sunFoc=S.focus;const ext=34,tx_=ext*2/Q.sh;const V=M4.look(add(S.focus,mul(sunDir,70)),S.focus,[0,1,.01]);const P_=M4.ortho(ext,ext,1,150);V[12]=round(V[12]/tx_)*tx_;V[13]=round(V[13]/tx_)*tx_;sunVP=M4.mul(P_,V);gl.bindFramebuffer(gl.FRAMEBUFFER,SH.sunF);gl.viewport(0,0,Q.sh,Q.sh);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(PR.stD.p);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);setU(PR.stD,{uVP:sunVP,uTime:S.time,uWd:WXN.uW,uFR:0,uTreeS:0,uBend:0,uA:tA});for(const b of B)if(b.sh){setU(PR.stD,{uStf:b.m.stf?1:0});drawI(b.m,b.o,b.n)}chars(PR.chD,sunVP,e=>dist2(e.pos,S.focus)<30);/* wild animals (34c) */if(!S.white)fenced('wild shadows',()=>wilDraw(WILM_.D,sunVP,null,()=>1,S.focus,32));gl.disable(gl.POLYGON_OFFSET_FILL)}}
 let uTM=sunVP||new Float32Array(16),tl_=-1,ts_=0;if(S.tLight){const L_=S.tLight;tl_=L_.i;gl.bindFramebuffer(gl.FRAMEBUFFER,SH.torF);gl.viewport(0,0,Q.tsh,Q.tsh);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);const H=Q.tsh/2;const pass=(vp,f)=>{const pf_=M4.planes(vp);gl.useProgram(PR.stD.p);setU(PR.stD,{uVP:vp,uTime:S.time,uWd:WXN.uW,uFR:0,uTreeS:0,uBend:0,uA:tA});for(const b of B)if(b.ts){setU(PR.stD,{uStf:b.m.stf?1:0});drawI(b.m,b.o,b.n)}chars(PR.chD,vp,e=>dist(e.pos,tp)<24&&!(L_.d&&!L_.q&&e===S.me)&&inFr(pf_,e.pos[0],e.pos[1]+1,e.pos[2],1.8));if(!S.white)fenced('wild shadows',()=>wilDraw(WILM_.D,vp,null,(x,y,z,r)=>inFr(pf_,x,y,z,r),tp,26))};
  if(L_.d){ts_=1;const u=abs(L_.d[1])>.95?[1,0,0]:[0,1,0];uTM=M4.mul(L_.q?M4.persp(34/L_.n,34/L_.n,max(1,L_.n-60),L_.n+34):M4.persp(.62,.62,.35,60),M4.look(L_.p,add(L_.p,L_.d),u));pass(uTM)}
  else for(let f=0;f<4;f++){const D=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]][f],o=[[0,0],[1,0],[0,1],[1,1]][f];gl.viewport(o[0]*H,o[1]*H,H,H);pass(M4.mul(M4.persp(1.03,2.4,.2,34),M4.look(L_.p,add(L_.p,D),[0,1,0])))}gl.disable(gl.POLYGON_OFFSET_FILL)}
 /* main */
 const LU={uNR:S.nearR||1.15,uCam:cam,uSunD:sunDir,uSunC:bk?env.lightC.map(v=>v*3):env.lightC,uKn:.45*env.ex*(WX.k||0),uMoC:env.lightC.map(v=>v*(bk?3:1)*WX.mv)/* the moon as it gets through the clouds where you are, for what does not ask per pixel */,uAmU:env.amU,uAmD:env.amD,uNL:S.L.n,uLP:S.L.p,uLC:S.L.c,uLD:S.L.d,uTL:tl_,uTS:ts_,uSM:sunVP||uTM,uTM,uShT:T(SH.sun,3),uToT:T(SH.tor,4),uTime:S.time,uSunS:sunOn?1:0,...sbUniforms(bk),uMk:T(MASKTEX,8),uPap:T(mapTex(),14),uWsp:T(mapSpotTex(),13),uMW:MASK_W,uA:tA,uN:tN,uNo:tNo,uVP:VP,uFl:S.flick,...wxU()};
 fenced('edge light',rimSkyLight,LU,S);/* 31e */
 if(SEA.n)fenced('tracks',trkDraw,cam);/* 20f */
 gl.bindFramebuffer(gl.FRAMEBUFFER,Q.ms?R.m:R.f);gl.viewport(0,0,R.w,R.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 {const cu={...LU,uKp:KNEE*env.ex},sees=e=>inFr(fr,e.pos[0],e.pos[1]+(e.mon?1.6:.9),e.pos[2],e.mon?3.2:2),mn=mapNear()/* 36d */;chars(PR.ch,VP,mn?e=>e!==G.me&&sees(e):sees,cu);if(mn)mapNearer(()=>chars(PR.ch,VP,e=>e===G.me,cu))}
 fenced('name tags',()=>tagDraw(VP,{...LU,uKp:KNEE*env.ex},cam,S.ents,e=>inFr(fr,e.pos[0],e.pos[1]+.9,e.pos[2],2),env.ex));/* 14t */
 if(!S.white)fenced('wild animals',()=>wilDraw(WILM_.P,VP,LU,(x,y,z,r)=>inFr(fr,x,y,z,r),cam,WILD_FAR()));if(!S.white)fenced('wild small',wilSmallDraw,VP,LU);/* (white: the Pale One's sight is full on, 87c-echo: nothing that lives is drawn with the world) */
 fenced('helicopter',heliDraw,LU,S,cam,fr);/* 54i */
 const use=P=>{gl.useProgram(P.p);setU(P,LU)};
 use(PR.te);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);const teU={uFar:0,uBl:S.blood,uPth:S.open,...fieldU(),uHol:WIN.hol,...SEA.n?trkU():0},teD=c=>{gl.bindVertexArray(c.gl.va);gl.drawElements(gl.TRIANGLES,c.gl.n,gl.UNSIGNED_SHORT,0);ST.dc++};/* (where a well or a pit is the ground has a hole in it: 22h) */const hU=holeU(cam),pits=hU[2]?vis.filter(holeChunk):[];if(pits.length){use(PR.tp);setU(PR.tp,{...teU,uPit:hU});for(const c of pits)teD(c);use(PR.te)}setU(PR.te,teU);for(const c of vis)if(!pits.length||!holeChunk(c))teD(c);
 if(FARM){setU(PR.te,{uFar:Q.R-50});gl.bindVertexArray(FARM.va);gl.drawElements(gl.TRIANGLES,FARM.n,gl.UNSIGNED_SHORT,0)}gl.disable(gl.CULL_FACE);fenced('cliff',()=>rimCliffDraw(LU,cam,fr,S.warm));/* 21c */
 use(PR.st);const a2c=v=>Q.ms&&(v?gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE):gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE));a2c(1);setU(PR.st,{uMoss:1,uCh:S.bend,uBl:S.blood,uSee:S.see?S.see.p:[0,0,0,0],uSeeK:S.see?S.see.k:[0,0,0]});const nBl=S.blood.findIndex((v,i)=>i%4==3&&!v),blN=nBl<0?8:nBl>>2;for(const b of B)if(!b.sh&&!b.ts){setU(PR.st,{uBlN:b.tree||b.ug?0:blN,uMoss:b.it||b.nm||b.m.nm/* (what has just come down is not overgrown: 88ta, 88ua) */?0:b.ug?.3:1,uMs:b.mo||0/* less moss: patches of it (22b, 22c) */,uKp:b.it?KNEE*env.ex:0,uFR:b.ug?Q.ug:0,uTreeS:b.tree?1:0,uStf:b.tree||b.m.stf?1:0,uBend:b.ug?1:0,uSnw:b.it||b.m.ns/* (a fresh cut: 88ta) */?0:1});if(b.nr)mapNearer(()=>drawI(b.m,b.o,b.n));else drawI(b.m,b.o,b.n)}
 use(PR.im);setU(PR.im,{uUp:FLND.k,uIA:T(IMP.A,5),uIN:T(IMP.B,6),uIm:IMP.m,uFarT:0});drawI(MS.quad,imO,imN);if(FART&&env.dk<.97){const s=instB;instB=FART.b;setU(PR.im,{uFarT:Q.R-30});drawI(MS.quad,0,FART.n);instB=s}fenced('far woods',farWoods,S);a2c(0);/* 34f */
 /* sky behind everything */const iv=M4.inv(VP);gl.depthFunc(gl.LEQUAL);const SU={uIV:iv,uSD:env.sunD,uMD:env.moonV,uDk:env.dk,uSunR:env.sunR,uTime:S.time,uNo:tNo,uDawn:env.morn||0,uCam:cam,uDm:domeSky(cam),...wxU(),uWxDim:WX.dim||0};gl.depthMask(false);gl.enable(gl.DEPTH_TEST);SKYP=SKYP||prog(FSV.replace('0.,1.)','1.,1.)'),SKF2);fsq(SKYP,SU);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);
 if(Q.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.m);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.f);gl.blitFramebuffer(0,0,R.w,R.h,0,0,R.w,R.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.blitFramebuffer(0,0,R.w,R.h,0,0,R.w,R.h,gl.DEPTH_BUFFER_BIT,gl.NEAREST)}
 /* water (38-water-pass): drawn into the resolved scene with depth, before the composite fogs it */try{waterPass(S,R,LU,VP,cam,fr)}catch(x){oops('water draw',x)}
 fenced('rotor',heliBlur,S,R,VP);/* 54i */fenced('echo bodies',echoBodies,S,R,VP);/* 87c */
 gl.bindFramebuffer(gl.FRAMEBUFFER,R.f2);gl.viewport(0,0,R.w,R.h);fsq(echoProg(S.post.echo),{...SU,uC:T(R.c,3),uD:T(R.d,4),uNo:tNo,uCam:cam,uFC:env.fogC,uMC:mistC(),uRim:[WORLD_R-10,-34],uFd:env.fd,uFy:S.fogY,uUp:FLND.k,uUpM:FLND.k*FLND.mo*.3,uFd2:(WX.fd2||0)*(1-.85*(S.post.sense||0))*FLND.far/* the creature's night sight sees past the dark */,uFk:WX.fk||0,uSkM:WX.sk,uGf:[(WCAM.under?0:WX.gf||0)*(1-.35*(S.post.sense||0)),WX.gc||0,(WX.nf||0)*(1-(S.post.sense||0)),(WX.nb||0)*(1-(S.post.sense||0))],uLt:WX.lt,uGz:[WX.mv*(WX.k||0),0],uFgN:Q===QUAL.low?((WX.gf||0)<.02?3:6)/* a thin mist needs few looks */:Q===QUAL.high?10:8,...fogU(),uPud:WXN.uF[1],uMVP:VP,uMirN:Q===QUAL.low?9:20,uGw:WXN.uG,uAO:Q.ao,uNL:S.L.n,uLP:S.L.p,uLC:S.L.c,uLD:S.L.d,uPx:[1/R.w*1,1/R.h],uNF:[CAMN,CAMF],...echoU(S,R)});
 try{rimSkyPass(S,R,SU,cam)}catch(x){oops('edge',x)}/* 31e */fenced('dome',domeDraw,S,R,VP,cam);/* 21e */
 if(paN&&!S.white){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(PR.pa.p);setU(PR.pa,{uVP:VP,uCam:cam,uRt:S.right,uUp:S.up,uD:T(R.d,4),uNo:tNo,uRes:[R.w,R.h],uNF:[CAMN,CAMF],uTime:S.time});drawI(MS.bill,paO,paN);gl.disable(gl.BLEND)}
 if(!S.white)fenced('rain',wxDraw,S,R,VP,LU);/* drops, splashes, leaves on the wind: 31c-weather-draw.js */
 fenced('depth of field',dofPass,R);/* menu depth of field: 95-dof.js */
 let src=R.c2,pw=R.w,ph=R.h;for(const b of R.bl){gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);fsq(PR.bd,{uC:T(src,3),uPx:[1/pw,1/ph],uK:1});src=b.x;pw=b.w;ph=b.h}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=3;i>=0;i--){const b=R.bl[i],s=R.bl[i+1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);fsq(PR.bd,{uC:T(s.x,3),uPx:[1/s.w,1/s.h],uK:.9})}gl.disable(gl.BLEND);if(S.see&&S.see.meter)fenced('light meter',()=>meterRead(R,VP,S.see.p));
 try{heatPass(S,R,VP,hsO,hsN)}catch(x){oops('heat sight',x)}/* the creature's heat vision: 35-heat.js */
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,R.w,R.h);fsq(PR.fn,{uC:T(R.c2,3),uB:T(R.bl[0].x,4),uM:T(R.mk,5),uNo:tNo,uTime:S.time%100,uEx:env.ex,uMon:S.post.mon,uBld:S.post.blood,uSense:0,uHurt:S.post.hurt,uRed:S.post.red||0,uDz:S.post.dz,uTir:S.post.tir||0,uNv:S.post.nv,uTh:S.post.th||0,uPow:S.post.sense,uD:T(R.d,6),uBa:T(R.bl[4].x,7),uNF:[CAMN,CAMF],uNvG:S.post.nvG||60,uGlare:S.post.glare||0,uFade:S.post.fade,uTm:(WX.k||0)*(1-clamp(S.post.sense||0))*(S.post.nv||S.post.th?0:1),uDk:env.dk,uVig:G.phase=='play'?1+.45*RLM.hid/* (hidden, in realistic mode: 86f) */:G.phase=='cut'||G.phase=='rise'?1:0,uRes:[R.w,R.h],...SEA.n?frostU():0});
 /* the depth and bloom the final pass read must not stay bound while the next frame renders into them */for(const u of[6,7]){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,null)}
 gl.activeTexture(gl.TEXTURE0);}
let SKYP=null,sunFoc=[0,0,0];
/* undergrowth where somebody lies (L: points along their body, looked at from outside): ferns and grass are pressed flat under
   and beside them, bushes and saplings make room. How high the plant o still stands (1 all of it, 0 not there) */
function seePlant(L,o){let d=9;for(const p of L)d=min(d,hypot(o[1]-p[0],o[3]-p[2]));const r=.3+o[4]*.55;return d>r+.5?1:o[0]==3||o[0]==4||o[0]==6?1:o[0]<2?d<r*.45?0:lerp(.12,1,smooth(r*.8,r+.6,d)):d<r?0:smooth(r-.2,r+.5,d)}
