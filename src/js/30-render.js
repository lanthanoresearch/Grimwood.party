const LIT=`
uniform vec3 uCam,uSunD,uSunC,uAmU,uAmD;uniform int uNL,uTL,uTS;uniform vec4 uLP[8];uniform vec3 uLC[8];uniform vec4 uLD[8];uniform mat4 uSM,uTM;uniform sampler2DShadow uShT,uToT;uniform float uTime,uSunS;
uniform highp sampler2DShadow uSB;uniform vec2 uSlot[36];uniform vec4 uSBp;uniform float uBk;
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
 vec2 p=vec2(u/z/1.03,d.y/z/2.4);if(abs(p.y)>.98||z<.2)return 1.;const float n=.2,f=34.;float dz=(f+n)/(f-n)-2.*f*n/((f-n)*z);return smp(vec3((p*.5+.5+o)*.5,dz*.5+.5-.0006-.0012/z));}
vec3 lit(vec3 P,vec3 N,vec3 gN,vec3 A,float R,float ao,float tr,float sp){vec3 V=normalize(uCam-P);vec3 o=A*mix(uAmD,uAmU,N.y*.5+.5)*ao;float nv=max(dot(N,V),.05);float a2=max(R*R*R*R,.002);
 {float nl=dot(N,uSunD);float d=max(nl,0.)*(1.-tr*.4)+tr*.45*max(0.,.55-nl*.45);if(d>0.){float s=shSun(P,gN);vec3 H=normalize(V+uSunD);float nh=max(dot(N,H),0.),q=nh*nh*(a2-1.)+1.;float D=a2/(3.14*q*q);o+=uSunC*s*(A*d+sp*D*max(nl,0.)*.22*mix(.35,1.,ao));}}
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L);float r=uLP[i].w;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;float at=1./(d2+1.5)*pow(1.-d2/(r*r),2.);if(uLD[i].w>-1.){float c=dot(-L,uLD[i].xyz);float w=uLD[i].w;float h=smoothstep(w,w+.05,c);h=h*(.45+.55*smoothstep(w+.04,1.,c))+.02*smoothstep(0.,w,c);at*=h;if(h<=0.)continue;}
  float nl=dot(N,L);float d=max(nl,0.)*(1.-tr*.35)+tr*.5*max(0.,.5-nl*.5);float s=i==uTL?shTor(P,gN,uLP[i].xyz):1.;vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),q=nh*nh*(a2-1.)+1.;float D=min(a2/(3.14*q*q),40.);o+=uLC[i]*at*(s*(A*d+sp*D*max(nl,0.)*.25)+A*ao*.055);}
 return o;}`;
const TBN=`vec3 pn3(vec3 N,vec3 P,vec2 u,vec3 t){vec3 a=dFdx(P),b=dFdy(P);vec2 c=dFdx(u),d=dFdy(u);vec3 p=cross(b,N),q=cross(N,a);vec3 T=p*c.x+q*d.x,B=p*c.y+q*d.y;float m=inversesqrt(max(dot(T,T),dot(B,B))+1e-12);return normalize(T*m*t.x+B*m*t.y+N*t.z);}`;
const WIND=`float gust(vec2 p){/* gusts travel across the forest as fronts */float a=sin(dot(p,vec2(.043,.027))-uTime*.85+sin(dot(p,vec2(-.02,.031))+uTime*.21)*1.6);float b=.5+.5*sin(uTime*.137+1.)*sin(uTime*.071);return .28+(.2+.95*b)*smoothstep(-.2,1.,a);}
vec3 wind(vec3 P,float s,float y){float g=gust(P.xz)*1.5;P.xz+=vec2(.10,.063)*s*g;vec2 w=vec2(sin(uTime*1.3+P.x*.35+P.z*.2)+.5*sin(uTime*2.9+P.z*1.1),cos(uTime*1.1+P.z*.3)+.5*sin(uTime*3.3+P.x*1.3));P.xz+=w*s*.075*g;P.y-=s*.02*w.x*g;return P;}`;
const SVS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aE;layout(location=4)in vec4 iP;layout(location=5)in vec4 iQ;layout(location=6)in vec4 iS;
uniform mat4 uVP;uniform float uTime,uFR,uTreeS;uniform vec3 uCam;uniform vec4 uCh[8];uniform int uBend;out vec3 vP,vN;out vec2 vU;flat out vec4 vE;out vec2 vA;flat out float vS;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}${WIND}
void main(){vec3 s=iS.xyz;if(uFR>0.)s*=smoothstep(uFR,uFR*.78,distance(iP.xyz,uCam));vec3 l=aP*s;vec3 P=iP.xyz+qr(iQ,l);vN=qr(iQ,normalize(aN/s));float sw=aE.y;
 if(sw>0.)P=wind(P,sw*(1.+uTreeS*l.y*.06),l.y);if(uTreeS>0.){float g=gust(iP.xz),b=l.y*l.y*.0011*g;P.x+=b*(.55+.6*sin(uTime*(.75+iS.w*.3)+iS.w*9.));P.z+=b*(.34+.5*cos(uTime*(.66+iS.w*.25)+iS.w*7.));}
 if(uBend>0&&sw>0.)for(int i=0;i<8;i++){vec3 d=P-uCh[i].xyz;d.y*=.6;float q=dot(d,d),r=uCh[i].w;if(q<r*r){float k=1.-sqrt(q)/r;P.xz+=normalize(d.xz+1e-3)*k*.5*sw;P.y-=k*k*.45*sw*min(1.,l.y*2.);}}
 vP=P;vU=aU;vE=vec4(aE.z*255.,aE.w,0,0);vA=vec2(aE.x,l.y);vS=iS.w;gl_Position=uVP*vec4(P,1.);}`;
const SFS=`in vec3 vP,vN;in vec2 vU;flat in vec4 vE;in vec2 vA;flat in float vS;uniform sampler2DArray uA,uN;uniform sampler2D uNo;uniform float uMoss,uFl;
#ifdef BAKE
layout(location=0)out vec4 o;layout(location=1)out vec4 o1;
#else
out vec4 o;
#endif
${LIT}${TBN}
void main(){float l=vE.x;bool fo=l>5.5&&l<10.5||l>14.5&&l<15.5;vec2 u=vU+(fo?0.:vS*3.7);vec4 A;
#ifdef DEPTH
 if(fo){if(texture(uA,vec3(u,l)).a<.4)discard;}
#else
 vec3 N=normalize(vN),gN=N;float R=.8,ao=vA.x,sp=.04;vec3 alb;float al=1.;
 if(l>19.5&&l<27.9||l>28.5&&l<30.5){sp=.5;R=.42;alb=l>28.5?(l<29.5?vec3(.42,.38,.31):vec3(.20,.09,.045)):l<20.5?vec3(.16,.155,.15):l<21.5?vec3(.022,.018,.016):l<22.5?vec3(.02):l<23.5?vec3(.26,.2,.12):l<24.5?vec3(.018):l<25.5?vec3(.5,.5,.46):l<26.5?vec3(.05,.05,.055):vec3(.9,.8,.6);float n=texture(uNo,vU*.7+vP.xz*.3).r;if(l<20.5)alb=mix(alb,vec3(.14,.06,.03),smoothstep(.45,.6,n));if(l>20.5&&l<24.5){R=.9;sp=.04;}if(l>22.5&&l<23.5)alb*=.5+.5*sin(vU.y*60.+vU.x*20.);if(l>28.5){R=.5;sp=.06;}if(l>25.5&&l<26.5){R=.28;sp=.9;}if(l>26.5&&l<28.){o=vec4(vec3(7.,4.6,2.1)*uFl,1.);
 #ifdef BAKE
 o1=vec4(0);
 #endif
 return;}}
 else{float ly=l;vec3 tint=vec3(1);if(l>27.9&&l<28.5||l>30.5){if(l<28.5){ly=4.;tint=vec3(1.6,1.5,1.2);}else{ly=3.;tint=vec3(2.6,2.1,1.1);}}
  A=texture(uA,vec3(u,ly));vec4 n=texture(uN,vec3(u,ly));alb=A.rgb*A.rgb*tint;
  #ifndef BAKE
  #ifndef DEPTH
  if(fo){/* leaves right in front of the lens melt away */float cd=distance(vP,uCam);if(cd<1.15&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>(cd-.3)/.85)discard;}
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
   alb*=.7+.45*fract(vS*7.3);{float gr=dot(alb,vec3(.3,.5,.2));alb=mix(vec3(gr),alb,l>14.?.8:.62);}R=.62;sp=.05;}
  else{R=ly==2.?.72:.86;if(ly<1.5)alb*=.62;if(ly==14.)alb*=.24;if(ly==13.)alb*=.8;ao*=n.a;sp=ly==12.?.12:.05;}
  N=pn3(N,vP,u,vec3(n.xy*2.-1.,1.)*vec3(fo?.5:1.1,fo?.5:1.1,1.));
  if(uMoss>0.&&!fo&&(l<2.5||l==14.||l==16.)){float q=texture(uNo,vP.xz*.11+vP.y*.07).r;float m=smoothstep(.15,.75,N.y*.75+(q-.5)*1.5+(l<1.5?max(0.,1.-vA.y*.8)*.55:.1)+(n.b-.5)*.3);m*=uMoss;vec4 ma=texture(uA,vec3(vP.xz*.55+vP.y*.3,4.));alb=mix(alb,ma.rgb*ma.rgb*1.15,m);R=mix(R,.95,m);}
 }
 #ifdef BAKE
 o=vec4(sqrt(alb*mix(.55,1.,ao)),1.);o1=vec4(normalize(vN)*.5+.5,1.);
 #else
 o=vec4(lit(vP,N,gN,alb,R,ao,fo?1.:0.,sp),al);
 #endif
#endif
}`;
const TVS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 aE;uniform mat4 uVP;uniform vec3 uCam;uniform float uFar;out vec3 vP,vN;out float vAO;void main(){vec3 P=aP;vAO=uFar>0.?1.:aE.x;if(uFar>0.){float d=distance(P.xz,uCam.xz);P.y-=1.5+26.*(1.-smoothstep(uFar,uFar+60.,d));}vP=P;vN=aN;gl_Position=uVP*vec4(P,1.);}`;
const TFS=`in vec3 vP,vN;in float vAO;out vec4 o;uniform sampler2DArray uA,uN;uniform sampler2D uNo,uMk;uniform float uMW;uniform vec4 uBl[8];uniform vec4 uPth[12];${LIT}
void main(){
#ifndef DEPTH
 vec3 G=normalize(vN);vec2 p=vP.xz;vec3 a=texture(uNo,p*.0137).rgb,b=texture(uNo,p*.061).rgb;float D=distance(vP,uCam);
 float wm=smoothstep(.47,.60,a.r*.65+b.g*.4),wd=smoothstep(.50,.64,a.g*.6+b.r*.42),wr=smoothstep(.80,.66,G.y+(b.b-.5)*.25);float op=0.;for(int i=0;i<12;i++){float d=distance(p,uPth[i].xy);op=max(op,smoothstep(uPth[i].z+8.,uPth[i].z-6.,d+(b.r-.5)*14.)*uPth[i].w);}wm=max(wm,op*.9);
 vec2 u=p*.36,u2=mat2(.8,.6,-.6,.8)*p*.21+.3;
 vec2 u3=G.y<.74?(abs(G.x)>abs(G.z)?vP.zy:vP.xy)*.085:u2;vec4 l0=texture(uA,vec3(u,3.)),l1=texture(uA,vec3(u*1.15,4.)),l2=texture(uA,vec3(u2*1.6,5.)),l3=texture(uA,vec3(u3,2.));vec4 n0=texture(uN,vec3(u,3.)),n1=texture(uN,vec3(u*1.15,4.)),n2=texture(uN,vec3(u2*1.6,5.)),n3=texture(uN,vec3(u3,2.));
 vec4 w=vec4(1.-max(wm,wd),wm,wd*(1.-wm*.6),0.);w*=(1.-wr);w.w=wr;vec4 h=vec4(n0.b,n1.b,n2.b,n3.b)+w*1.4;float m=max(max(h.x,h.y),max(h.z,h.w))-.28;w=max(h-m,0.)*step(.01,w);w/=dot(w,vec4(1));
 vec3 A=l0.rgb*l0.rgb*w.x+l1.rgb*l1.rgb*w.y+l2.rgb*l2.rgb*w.z+l3.rgb*l3.rgb*w.w;vec4 n=n0*w.x+n1*w.y+n2*w.z+n3*w.w;A*=(.5+.75*a.b)*mix(1.,.5,smoothstep(.7,.4,G.y));{float gr=dot(A,vec3(.35,.45,.2));A=mix(vec3(gr),A,.68)*.8;}vec3 t=vec3(n.xy*2.-1.,0.)*mix(1.25,.5,smoothstep(8.,60.,D));vec3 N=normalize(G+vec3(t.x,0.,t.y)*.95);float R=.88,sp=.045;float ao=n.a;
 float wet=smoothstep(.58,.7,a.b*.7+b.r*.35);R=mix(R,.5,wet*.6);A*=mix(1.,.72,wet);
 /* trails, the road and creek banks from the world mask */
 {vec4 mk=texture(uMk,vP.xz/uMW+.5);float tr=smoothstep(.2,.75,mk.r+(b.r-.5)*.35)*(1.-wr),rd=smoothstep(.2,.7,mk.b+(b.g-.5)*.3)*(1.-wr),wt=smoothstep(.1,.8,mk.g+(b.b-.5)*.3);
  vec4 dg=texture(uA,vec3(u*1.1,5.)),gv=texture(uA,vec3(u*.9,17.)),gn=texture(uN,vec3(u*.9,17.));
  A=mix(A,dg.rgb*dg.rgb*vec3(1.25,1.15,1.05)*(.8+.4*b.r),tr*.85);A=mix(A,gv.rgb*gv.rgb*.85,rd);N=normalize(mix(N,normalize(G+vec3(gn.x*2.-1.,0.,gn.y*2.-1.)*.8),rd));R=mix(R,.8,max(tr,rd));ao=mix(ao,gn.a,rd);
  A*=mix(1.,.5,wt);R=mix(R,.22,wt);sp=mix(sp,.2,wt);}
 ao*=vAO;
 for(int i=0;i<8;i++){if(uBl[i].w<=0.)continue;vec3 d=vP-uBl[i].xyz;float q=length(d.xz)+(b.r-.5)*.9+(n.b-.5)*.5;float k=smoothstep(uBl[i].w,uBl[i].w*.6,q)*step(abs(d.y),2.);A=mix(A,vec3(.034,.0024,.0018)*(.5+n.b),k*.93);R=mix(R,.26,k);sp=mix(sp,.12,k);}
 o=vec4(lit(vP,N,G,A,R,ao,0.,sp),1.);
#endif
}`;
const CVS=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in float aU;layout(location=7)in vec4 aW;layout(location=8)in uvec4 aI;uniform mat4 uVP,uB[18];uniform float uSh,uMonV,uTime,uFat;out vec3 vP,vN,vR;out float vAO;flat out float vM;
void main(){mat4 m=uB[aI.x]*aW.x+uB[aI.y]*aW.y+uB[aI.z]*aW.z+uB[aI.w]*aW.w;vec3 p0=aP;if(uFat!=0.){float y=aP.y,ax=abs(aP.x);float tor=smoothstep(.90,1.02,y)*(1.-smoothstep(1.36,1.5,y))*(1.-smoothstep(.185,.25,ax));float be=exp(-pow((y-1.09)/.13,2.))*(1.-smoothstep(.17,.23,ax))*max(aN.z,0.);float th=smoothstep(.42,.75,y)*(1.-smoothstep(.88,1.,y));float ar=smoothstep(.2,.26,ax)*smoothstep(.98,1.1,y);float fc=smoothstep(1.56,1.62,y)*(1.-smoothstep(1.67,1.71,y));float nk=smoothstep(1.42,1.5,y)*(1.-smoothstep(1.56,1.6,y));float f=uFat>0.?uFat:uFat*.5;p0+=aN.xyz*f*(tor*.036+be*.085+th*.026+ar*.015+fc*.007+nk*.012);}vec4 P=m*vec4(p0,1.);vN=normalize(mat3(m)*aN.xyz);if(uSh>0.){float l=.082*smoothstep(.10,.5,aP.y)*(1.-smoothstep(.79,.86,abs(aP.x))*.8);if(aP.y>1.9)l*=1.-smoothstep(.20,.30,aP.z)*smoothstep(1.9,1.97,aP.y);P.xyz+=vN*l*uSh*1.1+vec3(sin(uTime*1.7+aP.y*5.)*.006,-l*.75*uSh*uSh,0.);}vP=P.xyz;vR=aP;vAO=aN.w;vM=aU;gl_Position=uVP*P;}`;
const CFS=`in vec3 vP,vN,vR;in float vAO;flat in float vM;out vec4 o;uniform vec3 uPal[16];uniform int uMon,uTop;uniform vec4 uClip,uCut;uniform float uOnly,uSh;uniform float uBlood,uEye;uniform sampler2DArray uA,uN;uniform sampler2D uNo;${LIT}${GLN}
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fb(vec3 p){return v3(p)*.55+v3(p*2.1+3.)*.28+v3(p*4.3+7.)*.17;}
float limbOf(vec3 r){float j=(fb(r*45.)-.5)*.05;vec3 q=vec3(abs(r.x),r.y,r.z);vec3 v=q-vec3(.185,1.44,-.015);vec3 d=vec3(.514,-.857,-.03);float t=dot(v,d);if(t>.13+j&&length(v-d*t)<.105)return r.x>0.?0.:1.;if(r.y<.70+j&&r.y<.8)return r.x>0.?2.:3.;return -1.;}
void main(){if(uMon==0&&(uCut.x+uCut.y+uCut.z+uCut.w>0.||uOnly>-.5)){float l=limbOf(vR);if(uOnly>-.5){if(abs(l-uOnly)>.1)discard;}else if(l>-.5&&uCut[int(l)]>.5)discard;}if(uSh>0.&&int(vM+.5)!=0)discard;if(uClip.x*(vR.y+uClip.z*(fb(vR*40.)-.5)-uClip.y)<0.)discard;
#ifdef DEPTH
#elif defined(MASK)
 o=vec4(1);
#else
 vec3 N=normalize(vN);bool gore=!gl_FrontFacing;vec3 gN=N;int M=int(vM+.5);vec3 A=M<16?uPal[M]:vec3(.1);float R=.8,sp=.045,ao=mix(.35,1.,vAO);vec3 p=vR;float tr=0.;vec3 em=vec3(0);
 vec3 q=p*vec3(1.,1.,1.);float hb=0.;
 #define GR(F) (vec3(F(p+vec3(.004,0,0)),F(p+vec3(0,.004,0)),F(p+vec3(0,0,.004)))-F(p))
 vec3 g=vec3(0);
 if(uMon==1){if(uSh>0.){vec3 q=vR*vec3(250.,70.,250.);q.x+=sin(vR.y*40.)*1.5;float n=v3(q)*.75+v3(vR*vec3(90.,30.,90.))*.45;if(n<.30+uSh*.62)discard;float cl=fb(vR*9.);A=mix(vec3(.030,.021,.015),vec3(.115,.082,.056),uSh*uSh)*(.5+1.*cl);A=mix(A,vec3(.17,.15,.13),smoothstep(.62,.8,cl)*.35*uSh);R=.55;sp=.06;ao=mix(.25,1.,uSh)*mix(.5,1.,vAO);tr=.35;g=(vec3(v3(q),v3(q+3.),v3(q+7.))-.5)*.9;gore=false;}
  else if(M==0){A*=.24;float f=fb(p*9.),f2=fb(p*34.),vn=abs(fb(p*vec3(13.,6.,13.)+2.)-.5);A=mix(A*.55,A*1.25,f);A=mix(A,vec3(.20,.09,.09),smoothstep(.05,.0,vn)*.5);A*=.65+.6*f2;A=mix(A,vec3(.07,.03,.025),smoothstep(.55,.9,1.-vAO)*.8);R=.42+.25*f2;sp=.09;g=vec3(v3(p*60.+vec3(1,0,0)),v3(p*60.+5.),v3(p*60.+9.))-.5;g=g*.28+(vec3(v3(p*21.),v3(p*21.+4.),v3(p*21.+8.))-.5)*.35;tr=.15;float lim=smoothstep(.5,.1,p.y)+smoothstep(.7,.85,abs(p.x));A=mix(A,A*vec3(.35,.3,.3),clamp(lim,0.,1.)*.75);}
  else if(M==11){A*=.6+.6*v3(p*50.);R=.3;sp=.2;}else if(M==12){A=vec3(.028,.008,.007)*(.5+v3(p*70.));R=.22;sp=.2;}else if(M==8){A=vec3(.018,.012,.008);em=vec3(1.,.62,.22)*uEye*7.;R=.2;sp=.12;}}
 else{float f=fb(p*14.);
  if(M==0||M==10){float f2=v3(p*130.);A*=.82+.3*f;A=mix(A,A*vec3(1.1,.72,.66),smoothstep(.0,.05,p.z)*.35*f);A*=.94+.12*f2;R=.5;sp=.06;tr=.25;g=(vec3(f2,v3(p*130.+3.),v3(p*130.+6.))-.5)*.12;float gr=smoothstep(.5,.75,fb(p*17.+4.));A=mix(A,A*.5,gr*.5);
   if(p.y>1.56&&p.z>.03){vec2 e=vec2(abs(p.x)-.0315,p.y-1.6985);float ht=.0056*(1.-pow(e.x/.0142,2.));float op=smoothstep(-.0007,.0007,ht-abs(e.y-.0004))*step(abs(e.x),.0142);float lid=smoothstep(.0034,.0,abs(abs(e.y-.0004)-max(ht,0.)))*step(abs(e.x),.0155);A=mix(A,A*vec3(.35,.28,.26),lid*.75);
    float id=length(e-vec2(0.,.0003));vec3 ey=mix(vec3(.40,.36,.33),vec3(.085,.055,.03),smoothstep(.0059,.0052,id));ey=mix(ey,vec3(.004),smoothstep(.0031,.0025,id));ey*=smoothstep(.0056,.0012,e.y);A=mix(A,ey,op);R=mix(R,.06,op);sp=mix(sp,.45,op);g*=1.-op;
    float bx=abs(p.x);float by=1.7195+.0035*sin((bx-.012)*70.);float br=smoothstep(.0046,.0012,abs(p.y-by)*(1.+max(0.,bx-.03)*40.))*smoothstep(.009,.014,bx)*smoothstep(.054,.045,bx);A=mix(A,uPal[6]*.8,br*(.45+.5*v3(p*vec3(700.,250.,300.))));
    float lp=smoothstep(.0068,.0035,abs(p.y-1.6432)/(1.-.55*smoothstep(0.,.024,bx)))*smoothstep(.0255,.02,bx)*step(.07,p.z);A=mix(A,A*vec3(.95,.60,.56),lp*.8);A*=1.-.8*smoothstep(.0013,.0004,abs(p.y-1.6432))*smoothstep(.024,.019,bx)*step(.07,p.z);
    float st=smoothstep(.2,.8,uPal[6].x<.06?.65:.2)*smoothstep(1.668,1.645,p.y)*smoothstep(.49,.62,v3(p*900.))*step(p.x*p.x,1.);A=mix(A,uPal[6]*.7,st*.35);A=mix(A,A*vec3(1.12,.86,.8),smoothstep(.03,.0,length(p-vec3(0.,1.675,.1)))*.5);}}
  else if(M==1){float w=sin(p.x*900.)*sin(p.y*900.);A*=.72+.5*f;A*=.94+.06*w;float pl=step(.5,fract(p.y*9.+.2))*.5+step(.5,fract((p.x+p.z*.6)*9.))*.5;if(uTop==1)A=mix(A,A*vec3(.22),pl*.8);else if(uTop==2){float kx=p.x*62.+(p.z<0.?.5:0.),ky=p.y*62.;float kn=abs(fract(kx)-.5)*2.;float vv=fract(ky+kn*.5);A*=.55+.6*smoothstep(0.,.5,vv)*(1.-.4*kn);g+=vec3(kn-.5,vv-.5,0.)*.8;}else if(uTop==3){float c1=fb(p*vec3(11.,15.,11.)+2.),c2=fb(p*vec3(13.,17.,13.)+9.);vec3 k1=A*.45,k2=mix(A,vec3(.09,.075,.045),.6),k3=vec3(.02,.022,.016);A=mix(A,k1,smoothstep(.5,.53,c1));A=mix(A,k2,smoothstep(.56,.59,c2));A=mix(A,k3,smoothstep(.62,.65,c1*.5+c2*.5+.06));}else{A*=.86+.28*v3(p*vec3(60.,9.,60.));float zs=smoothstep(.0035,.001,abs(p.x))*step(.02,p.z)*step(p.y,1.46);A=mix(A,vec3(.16,.15,.13),zs*.7);}if(uTop!=2){/* seams, yoke, chest pockets, hem */vec3 q=vec3(abs(p.x),p.y,p.z);float sm=smoothstep(.0028,.0008,abs(q.x-.172-.02*(1.44-q.y)))*step(1.2,q.y);sm=max(sm,smoothstep(.0028,.0008,abs(q.y-1.4+.1*q.x))*step(q.x,.17));sm=max(sm,smoothstep(.003,.001,abs(q.y-1.0))*step(q.x,.2));if(p.z>.03&&q.x<.16){vec2 b=abs(vec2(q.x-.085,q.y-1.285))-vec2(.038,.045);float bx=abs(max(b.x,b.y));sm=max(sm,smoothstep(.0028,.0008,bx));sm=max(sm,smoothstep(.0028,.0008,abs(q.y-1.308))*step(b.x,0.));float bt=smoothstep(.0065,.005,length(vec2(q.x-.085,q.y-1.297)));A=mix(A,vec3(.14,.13,.11),bt);}A*=1.-.62*sm;}g+=(vec3(v3(p*vec3(26,17,26)),v3(p*vec3(20,24,20)+4.),v3(p*vec3(26,17,26)+8.))-.5)*.75;float dt=smoothstep(.5,.7,fb(p*8.+9.));A=mix(A,vec3(.05,.038,.026),dt*.5);}
  else if(M==2){float tw=sin((p.x+p.y)*1400.)*.5+.5;A*=.65+.6*f;A*=.9+.15*tw;g=(vec3(v3(p*vec3(22,13,22)),v3(p*vec3(16,22,16)+4.),v3(p*vec3(22,13,22)+8.))-.5)*.7;float mu=smoothstep(.75,.12,p.y+.25*(f-.5));A=mix(A,vec3(.055,.04,.028),mu*.75);}
  else if(M==3||M==9){A*=.6+.8*f;R=.55;sp=.06;A=mix(A,vec3(.05,.038,.026),.5*f);}
  else if(M==5||M==4){float kn=sin(p.x*420.+sin(p.y*500.))*.5+.5;A*=(.6+.5*kn)*(.8+.4*f);g=vec3(kn-.5)*.3;}
  else if(M==6){float s=v3(p*vec3(260.,40.,260.));A*=.4+1.1*s;R=.5;sp=.08;g=(vec3(s,0,v3(p*vec3(260.,40.,260.)+5.))-.5)*.7;}
  else if(M==7){A=abs(A);A*=.7+.4*f;if(p.y>1.54){vec2 q=vec2(atan(p.x,p.z)*.09,p.y)*62.;vec2 c=fract(q+vec2(step(1.,mod(q.y,2.))*.5,0.))-.5;A=mix(A,vec3(.5,.47,.42),smoothstep(.2,.14,length(c))*.75);g=(vec3(v3(p*vec3(38.,70.,38.)),v3(p*vec3(30.,60.,30.)+4.),v3(p*45.+8.))-.5)*.8;}}
  else if(M==11){A=vec3(.025,.02,.016);R=.3;sp=.2;}
  else if(M==8){float d=length(p.xy-vec2(p.x>0.?.0315:-.0315,1.699));A=mix(vec3(.62,.58,.54),vec3(.09,.06,.035),smoothstep(.0068,.006,d));A=mix(A,vec3(.005),smoothstep(.0033,.0026,d));R=.08;sp=.35;}
  else if(M==13){float ax=abs(p.x);vec2 h=fract(vec2(ax*42.,p.y*42.+step(1.,mod(ax*42.,2.))*.5))-.5;float ho=smoothstep(.22,.16,length(h))*min(1.,step(1.725,p.y)*step(.012,ax)+step(p.y,1.672)*step(.01,ax))*step(ax,.052)*step(.02,p.z);A=mix(A,vec3(.01),ho);A*=.6+.55*fb(p*30.);A=mix(A,A*vec3(.45,.36,.25),smoothstep(.45,.68,fb(p*16.+5.))*.8);float sl=smoothstep(.0045,.0015,abs(ax-.05-(p.y-1.66)*.25))*step(p.y,1.70)*step(1.63,p.y);A=mix(A,vec3(.05,.045,.04),sl*.8);R=.42;sp=.09;}
  else if(M==14){if(uPal[14].x>.1){float wv=sin(p.x*900.)*sin(p.y*900.);A*=.6+.5*f;A*=.85+.2*wv;g+=(vec3(v3(p*vec3(34,20,34)),v3(p*vec3(26,30,26)+4.),v3(p*30.+8.))-.5)*.9;A=mix(A,A*.4,smoothstep(.55,.72,fb(p*13.)));R=.95;}else{A*=.7+.5*f;R=.48;sp=.08;}}
  else if(M==15){A*=.7+.5*f;R=.35;sp=.16;A=mix(A,vec3(.09,.06,.035),smoothstep(.55,.7,fb(p*24.))*.6);}
  else if(M==12){A=vec3(.012,.013,.015);R=.07;sp=.75;g=vec3(0);}}
 if(gore){N=-N;gN=N;float f=fb(p*60.);A=mix(vec3(.055,.004,.004),vec3(.15,.025,.018),f);A=mix(A,vec3(.34,.27,.2),smoothstep(.026,.018,length(p.xz+vec2(0,.05))));R=.2;sp=.15;g=vec3(f-.5);}
 float bl=smoothstep(.98-uBlood*.5,1.04-uBlood*.42,fb(p*8.+3.)*.8+fb(p*31.)*.22)*step(.01,uBlood);if(M!=8){A=mix(A,vec3(.040,.0028,.0022)*(.6+.8*v3(p*30.)),bl*.94);R=mix(R,.38,bl);sp=mix(sp,.06,bl);}
 g-=N*dot(g,N);N=normalize(N+g*.6);
 o=vec4(lit(vP,N,gN,A,R,ao,tr,sp)+em,1.);
#endif
}`;
const IVS=`layout(location=0)in vec2 aP;layout(location=4)in vec4 iP;layout(location=5)in vec4 iQ;uniform mat4 uVP;uniform vec3 uCam;uniform vec4 uIm[16];uniform float uTime,uFarT;out vec2 vU;out vec3 vP;flat out vec3 vR,vF;flat out float vH;
void main(){int k=int(iQ.x);vec4 m=uIm[k];vec3 f=normalize(vec3(uCam.x-iP.x,0.,uCam.z-iP.z));vec3 r=vec3(f.z,0.,-f.x)*(iQ.y>.5?1.:-1.);float s=iP.w;vec3 P=iP.xyz+r*aP.x*m.x*s+vec3(0,m.y+(m.z-m.y)*aP.y,0)*s;if(uFarT>0.&&distance(iP.xz,uCam.xz)<uFarT)P=vec3(0,-999,0);vP=P+f*.8*s;vR=r;vF=f;vU=vec2((float(k%8)+aP.x*.5+.5)/8.,(float(k/8)+aP.y)/2.);vH=iQ.z;gl_Position=uVP*vec4(P,1.);}`;
const IFS=`in vec2 vU;in vec3 vP;flat in vec3 vR,vF;flat in float vH;uniform sampler2D uIA,uIN;out vec4 o;${LIT}
void main(){vec4 A=texture(uIA,vU);vec2 sz=vec2(textureSize(uIA,0));vec2 dx=dFdx(vU)*sz,dy=dFdy(vU)*sz;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float al=A.a*(1.+lod*.3);
#ifdef A2C
 al=clamp((al-.4)/max(fwidth(al),.02)+.5,0.,1.);if(al<.02)discard;
#else
 if(al<.4)discard;al=1.;
#endif
 vec3 n=texture(uIN,vU).xyz*2.-1.;vec3 N=normalize(vR*n.x+vec3(0,n.y,0)+vF*n.z);o=vec4(lit(vP,N,N,A.rgb*A.rgb/max(A.a*A.a,.1)*vH,.9,1.,.6,.0),al);}`;
const SKY=`uniform vec3 uSD,uMD;uniform float uDk,uDawn;vec3 skyG(vec3 d){float y=max(d.y,-.04),c=max(dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(uSD.x,0,uSD.z))),0.);float h=exp(-max(y,0.)*7.);vec3 day=mix(vec3(.055,.075,.15),vec3(.20,.115,.125),h);day+=vec3(1.15,.33,.065)*pow(c,5.)*exp(-max(y,0.)*9.)+vec3(.5,.11,.035)*pow(c,1.5)*exp(-max(y,0.)*15.);vec3 ni=mix(vec3(.0022,.0036,.008),vec3(.0042,.0065,.0115),exp(-max(y,0.)*4.));ni+=vec3(.009,.013,.02)*pow(max(dot(d,uMD),0.),10.);return mix(day,ni,uDk);}`;
const SKF=`in vec2 v;out vec4 o;uniform mat4 uIV;uniform float uTime,uSunR;uniform sampler2D uNo;${GLN}${SKY}
void main(){vec4 a=uIV*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w);vec3 c=skyG(d);
 if(d.y>.0){vec2 p=d.xz/(d.y+.10);float f=texture(uNo,p*.028+uTime*.0005).r*.6+texture(uNo,p*.083-uTime*.0008).g*.28+texture(uNo,p*.31).b*.14;float k=smoothstep(.5,.72,f)*smoothstep(.0,.16,d.y);float s=max(dot(d,uSD),0.);vec3 cd=mix(vec3(.11,.075,.10),vec3(1.5,.42,.13),pow(s,6.)*.9+.12);cd*=.45+smoothstep(.75,.5,f)*1.1;float m=max(dot(d,uMD),0.);vec3 cn=vec3(.006,.009,.014)+vec3(.06,.07,.085)*pow(m,24.)+vec3(.014,.018,.025)*pow(m,3.);
  vec3 q=d*170.;vec3 ce=floor(q);float h=h1(ce.xy+ce.z*17.3);vec3 fr=fract(q)-.5;float st=step(.992,h)*smoothstep(.28,.0,length(fr))*(.4+2.5*fract(h*917.));st*=.75+.25*sin(uTime*3.+h*900.);c+=vec3(.75,.85,1.)*st*uDk*(1.-k)*smoothstep(.02,.25,d.y)*.28;
  float md=acos(min(dot(d,uMD),1.));float disc=smoothstep(.0235,.0222,md);vec2 mp=(d.xz-uMD.xz)*22.;vec3 mc=vec3(1.5,1.55,1.5)*(.55+.6*texture(uNo,mp*.35+.2).r)*(1.-.5*smoothstep(.5,.6,texture(uNo,mp*.2+.6).g));c=mix(c,mc,disc*uDk);c+=vec3(.05,.06,.075)*exp(-md*22.)*uDk;c=mix(c,mix(cd,cn,uDk),k*.88);}
 float sd=acos(clamp(dot(d,uSD),-1.,1.));float r=uSunR;c+=(vec3(11.,2.1,.22)*smoothstep(r,r*.95,sd)+vec3(1.5,.30,.04)*exp(-sd*18.)+vec3(.6,.13,.02)*exp(-sd*5.))*(1.-uDk);o=vec4(c,1.);}`;
const CMF=`in vec2 v;out vec4 o;uniform sampler2D uC,uD,uNo;uniform mat4 uIV;uniform vec3 uCam,uFC,uMC;uniform vec2 uRim;uniform float uTime,uFd,uFy,uAO;uniform int uNL;uniform vec4 uLP[8],uLD[8];uniform vec3 uLC[8];uniform vec2 uPx;uniform vec2 uNF;${SKY}
float lz(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){vec3 c=texture(uC,v).rgb;float d=texture(uD,v).r;vec4 a=uIV*vec4(v*2.-1.,d*2.-1.,1.);vec3 P=a.xyz/a.w;vec3 r=P-uCam;float L=length(r);r/=L;float jit=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 if(uAO>0.&&d<1.){float z=lz(d);if(z<45.){float k=0.,R=min(.09,.42/z);for(int i=0;i<8;i++){float an=(float(i)+jit)*2.4,ra=(float(i)+.5+jit*.5)/8.5;vec2 q=vec2(cos(an)*uPx.x/uPx.y,sin(an))*ra*R;float e=z-lz(texture(uD,v+q).r);float rr=ra*.42;k+=smoothstep(.02+z*.004,.12+z*.004,e)*smoothstep(1.1,.3,e);}c*=1.-uAO*k/8.*smoothstep(45.,25.,z);}}
 bool sky=d>=1.;float F=sky?500.:L;float y0=uCam.y-uFy,hs=16.;float ry=abs(r.y)<1e-3?1e-3:r.y;float op=uFd*exp(-clamp(y0/hs,-2.5,6.))*(1.-exp(-clamp(F*ry/hs,-30.,30.)))/(ry/hs);op=clamp(op,0.,6.);if(sky)op*=.16;
 vec2 np=(uCam+r*min(F,16.)).xz*.02;float no=texture(uNo,np+uTime*.0012).r;op*=.55+.9*no;float T=exp(-op);vec3 fc=sky?uFC:mix(skyG(normalize(vec3(r.x,max(r.y,0.)*.4+.03,r.z))),uFC,.35);c=c*T+fc*(1.-T);
 /* mist banks drifting far below the rim, over the chasm */
 for(int k=1;k>=0;k--){float yp=uRim.y-float(k)*48.;if(r.y<-.0005){float t=(yp-uCam.y)/r.y;if(t>0.&&t<(sky?1e5:L)){vec3 H=uCam+r*t;float rr=length(H.xz)-uRim.x;if(rr>-8.){
  float n=texture(uNo,H.xz*.0019+uTime*vec2(.0009,.0006)+float(k)*.37).r*.62+texture(uNo,H.xz*.0071-uTime*vec2(.0013,.0004)).g*.38;
  float a=smoothstep(.28,.72,n)*smoothstep(-8.,70.,rr)*(k==0?.55:.85)*(1.-exp(-t*.004))*smoothstep(.004,.06,-r.y);c=mix(c,uMC*(.45+.7*n),a);}}}}
 vec3 s=vec3(0);for(int i=0;i<uNL;i++){vec3 q=uCam-uLP[i].xyz;float b=dot(r,q);float m=dot(q,q)-b*b;float h=sqrt(max(m,.0)+.22);if(uLD[i].w>-1.){float tt=min(F,26.),ac=0.;for(int j=0;j<10;j++){float t=tt*(float(j)+jit)/10.;vec3 w=uCam+r*t-uLP[i].xyz;float dd=dot(w,w);float cs=dot(w,uLD[i].xyz)/sqrt(dd);ac+=smoothstep(uLD[i].w,1.,cs)/(dd+1.5);}s+=uLC[i]*ac*tt/10.*.35;}
  else{float I=(atan((F+b)/h)-atan(b/h))/h;s+=uLC[i]*I*exp(-h*.22);}}
 vec3 sc=s*(.0011+.013*uFd)*(.7+.6*no);c+=sc/(1.+14.*dot(sc,vec3(.4,.5,.1)));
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
const FNF=`in vec2 v;out vec4 o;uniform sampler2D uC,uB,uM,uNo;uniform float uTime,uEx,uMon,uBld,uSense,uHurt,uFade,uDk,uDz,uNv,uPow,uTir;uniform vec2 uRes;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=v;vec2 q=v-.5;float r=length(q*vec2(1.,.82));vec2 ca=q*r*r*(.006+.03*uBld+.01*uHurt);if(uBld>0.){u+=.004*uBld*vec2(sin(v.y*14.+uTime*3.),cos(v.x*12.+uTime*2.6));}
 vec3 c=vec3(texture(uC,u+ca).r,texture(uC,u).g,texture(uC,u-ca).b);if(uDz>0.){vec2 w=vec2(sin(uTime*1.3),cos(uTime*1.7))*.022*uDz;c=c*.4+texture(uC,u+w).rgb*.32+texture(uC,u-w*1.3).rgb*.28;c=mix(c,texture(uB,u).rgb,.30*uDz);}c=mix(c,texture(uB,u).rgb,.075+.05*uBld);c*=uEx;
 if(uMon>0.){float l=dot(c,vec3(.3,.5,.2));vec3 m=mix(c,vec3(l)*vec3(.85,1.0,1.02),.35);c=mix(c,m*1.5,uMon);}if(uPow>0.){float l=dot(c,vec3(.34,.4,.26));/* night eyes: dark is readable, flames do not blind it */l=pow(log(1.+l*1500.)/8.2,1.45);c=mix(c,vec3(.018+.92*l,l*l*.15,l*l*.08),uPow);}if(uNv>0.){float l=dot(c,vec3(.33,.4,.27));l=1.-exp(-l*55.);c=mix(c,vec3(.12,.95,.22)*l*.75,uNv);}
 
 c=aces(c);c=pow(c,vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5)-.5;c+=g*(.035+.02*uDk)*(1.-.6*dot(c,vec3(.33)));c=mix(c,c*c*(3.-2.*c),.25);c*=1.-smoothstep(.32,.85,r)*.62;if(uTir>0.){float b=.5+.5*sin(uTime*5.2);c*=1.-uTir*smoothstep(.22,.75,r)*(.35+.4*b);float l=dot(c,vec3(.33));c=mix(c,vec3(l),uTir*.3);}if(uHurt>0.){float l=dot(c,vec3(.33,.45,.22));c=mix(c,vec3(l),uHurt*.55);}if(uNv>0.)c*=1.-uNv*smoothstep(.36,.47,r);
 if(uSense>0.){vec2 e=1.5/uRes;float m=texture(uM,v).r,k=0.;for(int i=0;i<8;i++){float a=float(i)*.785;k=max(k,texture(uM,v+vec2(cos(a),sin(a))*e*2.2).r);}float gl=0.;for(int i=0;i<8;i++){float a=float(i)*.785+.3;gl+=texture(uM,v+vec2(cos(a),sin(a))*e*8.).r;}c+=vec3(1.,.06,.03)*((k-m)*1.3+gl*.04+m*.10)*uSense;}
 if(uBld>0.||uHurt>0.){float b=max(uBld,uHurt*.75);float n=texture(uNo,v*vec2(1.5,1.)+vec2(0,uTime*.012)).r,n2=texture(uNo,v*4.+.3).g;float k=smoothstep(1.02-b*.75,1.3-b*.55,r*1.15+n*.62+n2*.16);c=mix(c,vec3(.30,.008,.006)*(.4+n2),clamp(k,0.,1.)*.94);c=mix(c,c*vec3(1.3,.5,.45),b*.6);}
 o=vec4(c*uFade,1.);}`;
const BDF=`in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;uniform float uK;void main(){vec3 s=vec3(0);s+=texture(uC,v+uPx*vec2(-1,-1)).rgb+texture(uC,v+uPx*vec2(1,-1)).rgb+texture(uC,v+uPx*vec2(-1,1)).rgb+texture(uC,v+uPx*vec2(1,1)).rgb;s+=4.*texture(uC,v).rgb+texture(uC,v+uPx*vec2(2,0)).rgb+texture(uC,v-uPx*vec2(2,0)).rgb+texture(uC,v+uPx*vec2(0,2)).rgb+texture(uC,v-uPx*vec2(0,2)).rgb;o=vec4(min(s/12.,vec3(30.))*uK,1.);}`;

const QUAL={low:{tex:512,ms:0,sh:1024,tsh:1024,l0:18,l1:46,R:256,ug:38,far:1,ao:.6,nl:6,res:.0225,sc:.75,tgrid:32},med:{tex:512,ms:2,sh:1536,tsh:1024,l0:28,l1:72,R:256,ug:38,far:1,ao:.75,nl:7,res:.018,sc:.85,tgrid:64},high:{tex:1024,ms:4,sh:2048,tsh:2048,l0:46,l1:110,R:256,ug:38,far:1,ao:.8,nl:8,res:.0155,sc:1,tgrid:64}};
let Q=QUAL.high,PR={},MS={},RTs=null,IMP=null,SH={},canvas,hdrOK=true,dynScale=1,FARM=null,FART=null;
const env={dk:0,dawn:0,sunD:[-1,.05,0],moonD:norm([.52,.62,.42]),sunR:.034,fd:.004,ex:1};
const CAMN=.07,CAMF=2600;
function initGL(c){canvas=c;gl=c.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__T});if(!gl)return false;const a=gl.getExtension('EXT_color_buffer_float'),b=gl.getExtension('EXT_color_buffer_half_float');hdrOK=!!(a||b);gl.getExtension('OES_texture_float_linear');ANI=gl.getExtension('EXT_texture_filter_anisotropic');emptyVAO=gl.createVertexArray();return hdrOK}
async function buildAssets(tick){
 await bakeTextures(Q.tex,tick);await tick('Compiling light and fog',0);
 const A=Q.ms?'A2C':'';PR={st:prog(SVS,SFS,A),stD:prog(SVS,SFS,'DEPTH'),stB:prog(SVS,SFS,'BAKE'),te:prog(TVS,TFS),teD:prog(TVS,TFS,'DEPTH'),ch:prog(CVS,CFS),chD:prog(CVS,CFS,'DEPTH'),chM:prog(CVS,CFS,'MASK'),im:prog(IVS,IFS,A),sky:prog(FSV,SKF),cm:prog(FSV,CMF),pa:prog(PVS,PFS),fn:prog(FSV,FNF),bd:prog(FSV,BDF)};
 await tick('Growing trees',.3);
 const O=TREES;/*,w:3.3,a0:-.05,st:.8,stub:20},{H:19,r:.28,lo:.13,w:3.5,a0:-.12,st:.62,stub:8}];
 */
 MS.tree=O.map(o=>[0,1].map(q=>(o.f||conifer)(o.seed,q,o).build()));MS.tree0=[/*[conifer(11,0,O[0]).build(),conifer(11,1,O[0]).build()],[conifer(23,0,O[1]).build(),conifer(23,1,O[1]).build()],[bareTree(5,0,{H:15,r:.33}).build(),bareTree(5,1,{H:15,r:.33}).build()],[bareTree(88,0,{H:18,r:.42}).build(),*/];
 await tick('Breaking rocks',.45);
 MS.rock=[0,1,2].map(i=>[rockMesh(i*7+3,Q===QUAL.high?4:3).build(),rockMesh(i*7+3,2).build()]);const s=stumpMesh().build();MS.rock.push([s,s]);MS.log=[logMesh(3,0).build(),logMesh(3,1).build()];
 MS.ug=[[fernMesh(0).build(),fernMesh(1).build()],[grassMesh(0).build(),grassMesh(1).build()],[bushMesh(0).build(),bushMesh(1).build()],[stickMesh().build()],[MS.rock[0][1]],[conifer(SAPS[0].seed,0,SAPS[0]).build(),conifer(SAPS[0].seed,1,SAPS[0]).build()]];MS.ug.push([mushMesh().build()],[brambleMesh(0).build(),brambleMesh(1).build()],[conifer(SAPS[1].seed,0,SAPS[1]).build(),conifer(SAPS[1].seed,1,SAPS[1]).build()]);MS.ug[6][1]=MS.ug[6][0];MS.ug[3][1]=MS.ug[3][0];MS.ug[4][1]=MS.ug[4][0];
 MS.barn=barnMesh().build();MS.wreck=carMesh(Q===QUAL.low).build();MS.lamp=lampMesh().build();MS.camp=campMesh().build();
 MS.fork=forkMesh().build();MS.torch=torchMesh().build();MS.flash=flashMesh().build();MS.bar=barMesh().build();MS.cabin=cabinMesh().build();MS.stick=clubMesh().build();MS.revolver=revolverMesh().build();MS.shotgun=shotgunMesh().build();MS.axe=axeMesh().build();MS.tq=tqMesh().build();MS.nvg=nvgMesh().build();MS.helm=helmMesh().build();MS.rock1=MS.rock[1][1];MS.limb=limbMesh().build();buildPropMeshes();buildBranchMeshes();PR.wa=prog(WVS,WFS);sbInit();
 await tick('Waking people',.6);MS.human=skinMesh(humanBody(),Q.res,1.05);await tick('Waking people',.75);headCache.clear();
 await tick('Waking something else',.85);MS.mon=skinMesh(monsterBody(),Q.res*1.5);MS.monH=skinMesh(monsterHead(),Q===QUAL.high?.0085:.0105);
 const q=gl.createVertexArray();gl.bindVertexArray(q);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,0,1,0,-1,1,-1,1,1,0,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(let k=4;k<7;k++){gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1)}MS.quad={va:q,n:6};
 const q2=gl.createVertexArray();gl.bindVertexArray(q2);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);for(let k=4;k<7;k++){gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1)}MS.bill={va:q2,n:6};gl.bindVertexArray(null);
 instB=gl.createBuffer();
 SH.sun=tex2(Q.sh,Q.sh,gl.DEPTH_COMPONENT24,{cmp:1});SH.sunF=fbo([],SH.sun);SH.tor=tex2(Q.tsh,Q.tsh,gl.DEPTH_COMPONENT24,{cmp:1});SH.torF=fbo([],SH.tor);
 await tick('Baking the far forest',.95);bakeImpostors()}
let instB;const IF=12;let iA=new Float32Array(60000*IF),iN=0;
function drawI(m,off,cnt){if(!cnt)return;gl.bindVertexArray(m.va);gl.bindBuffer(gl.ARRAY_BUFFER,instB);for(let k=0;k<3;k++)gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,IF*4,(off*IF+k*4)*4);m.t?gl.drawElementsInstanced(gl.TRIANGLES,m.n,m.t,0,cnt):gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,cnt);ST.tri+=m.n/3*cnt;ST.dc++}
const ST={tri:0,dc:0};
function push(x,y,z,s,q,sx,sy,sz,sd){const o=iN*IF;if(o+IF>iA.length){const n=new Float32Array(iA.length*2);n.set(iA);iA=n}iA[o]=x;iA[o+1]=y;iA[o+2]=z;iA[o+3]=s;iA[o+4]=q[0];iA[o+5]=q[1];iA[o+6]=q[2];iA[o+7]=q[3];iA[o+8]=sx;iA[o+9]=sy;iA[o+10]=sz;iA[o+11]=sd;return iN++}
function bakeImpostors(){const W=Q.tex>600?512:320,H=W*2,N=MS.tree.length,C=8;IMP={};const A=tex2(W*C,H*2,gl.RGBA8,{mips:8}),B=tex2(W*C,H*2,gl.RGBA8,{mips:8});const D=tex2(W*C,H*2,gl.DEPTH_COMPONENT24,{near:1}),F=fbo([A,B],D);gl.viewport(0,0,W*C,H*2);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);
 iN=0;push(0,0,0,1,[0,0,0,1],1,1,1,.3);gl.bindBuffer(gl.ARRAY_BUFFER,instB);gl.bufferData(gl.ARRAY_BUFFER,iA.subarray(0,12),gl.DYNAMIC_DRAW);IMP.m=[];gl.useProgram(PR.stB.p);
 MS.tree.forEach((t,i)=>{const m=t[0],hw=m.r*1.02,y0=0,y1=m.ymax*1.01;gl.viewport(W*(i%C),H*floor(i/C),W,H);const P=M4.ortho(hw,(y1-y0)/2,.1,200),V=M4.look([0,(y0+y1)/2,80],[0,(y0+y1)/2,0],[0,1,0]);setU(PR.stB,{uVP:M4.mul(P,V),uTime:0,uFR:0,uTreeS:0,uBend:0,uMoss:.6,uA:T(TA,0,gl.TEXTURE_2D_ARRAY),uN:T(TN,1,gl.TEXTURE_2D_ARRAY),uNo:T(TNoise,2),uFl:1});drawI(m,0,1);IMP.m.push(hw,y0,y1,1)});
 for(const t of[A,B]){gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D)}IMP.A=A;IMP.B=B;gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
function buildFar(){/* distant hills for the sunset */const n=96,S=2900,w=n+1,f=new Float32Array(w*w*4),b=new Int8Array(f.buffer),st=S/n;for(let j=0;j<w;j++)for(let i=0;i<w;i++){const x=(i-n/2)*st,z=(j-n/2)*st,k=j*w+i,y=baseH(x,z);f[k*4]=x;f[k*4+1]=y;f[k*4+2]=z;const N=norm([baseH(x-9,z)-baseH(x+9,z),18,baseH(x,z-9)-baseH(x,z+9)]);for(let q=0;q<3;q++)b[k*16+12+q]=N[q]*127}const ix=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*w+i;ix.push(k,k+w,k+1,k+1,k+w,k+w+1)}
 if(FARM){gl.deleteVertexArray(FARM.va)}const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,16,12);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);gl.bindVertexArray(null);FARM={va,n:ix.length};
 const a=[];const C=8.5;for(let i=-150;i<0;i++)for(let j=-100;j<=100;j++){const x=(i+hsh(i,j,70))*C,z=(j+hsh(i,j,71))*C,d=hypot(x,z);if(d<Q.R-20||abs(z)>-x*.85||d>1300||rimDist(x,z)>-30)continue;const h=baseH(x,z);a.push(x,h-1,z,(.85+.5*hsh(i,j,72))*1.1,[0,10,4,14,7,1,5,10,9,3,2,11][floor(hsh(i,j,73)*12)],hsh(i,j,75),.6+.6*hsh(i,j,76),0,0,0,0,0)}
 const bf=FART?FART.b:gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);FART={b:bf,n:a.length/12};buildWater();sbReset()}
function resize(){const dpr=min(window.devicePixelRatio||1,2),s=Q.sc*dynScale,mx=Q===QUAL.low?1280:Q===QUAL.med?1700:2560;let w=canvas.clientWidth*dpr*s,h=canvas.clientHeight*dpr*s;const k=min(1,mx/max(w,h));w=max(64,w*k|0);h=max(64,h*k|0);if(RTs&&RTs.w==w&&RTs.h==h)return;canvas.width=w;canvas.height=h;
 if(RTs){for(const t of RTs.tx)gl.deleteTexture(t);for(const t of RTs.fb)gl.deleteFramebuffer(t);for(const t of RTs.rb)gl.deleteRenderbuffer(t)}const R=RTs={w,h,tx:[],fb:[],rb:[],bl:[]};const t=(a,b,f,o)=>{const x=tex2(a,b,f,o);R.tx.push(x);return x},fb=(c,d)=>{const x=fbo(c,d);R.fb.push(x);return x};
 R.c=t(w,h,gl.RGBA16F);R.d=t(w,h,gl.DEPTH_COMPONENT24,{near:1});R.f=fb([R.c],R.d);R.c2=t(w,h,gl.RGBA16F);R.f2=fb([R.c2]);
 if(Q.ms){const n=min(Q.ms,...[...gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES),0].slice(0,1));R.m=gl.createFramebuffer();R.fb.push(R.m);gl.bindFramebuffer(gl.FRAMEBUFFER,R.m);for(const[a,f]of[[gl.COLOR_ATTACHMENT0,gl.RGBA16F],[gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24]]){const b=gl.createRenderbuffer();R.rb.push(b);gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,f,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,b)}}
 let a=w,b=h;for(let i=0;i<5;i++){a=max(2,a>>1);b=max(2,b>>1);const x=t(a,b,gl.RGBA16F);R.bl.push({x,f:fb([x]),w:a,h:b})}R.mk=t(w>>1,h>>1,gl.RGBA8);R.mkf=fb([R.mk]);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
const qY=a=>[0,sin(a/2),0,cos(a/2)];
const qTree=t=>{const a=sin(t.a/2),b=cos(t.a/2);const x=t.tl/2,z=t.tm/2;return t.q||(t.q=m3q(rotYXZ(t.a,t.tl,t.tm)))};
let frameNo=0,sunVP=null,sunC=[0,-1e9,0];
/* ---- one frame ---- */
function renderScene(S){/* S:{cam,dir/right/up,view,proj,ents,lights,props,parts,post} */
 frameNo++;ST.tri=ST.dc=0;chunkClock=frameNo;resize();const cam=S.cam,VP=M4.mul(S.proj,S.view),fr=M4.planes(VP),R=RTs;
 const cr=ceil(Q.R/CH),ccx=floor(cam[0]/CH),ccz=floor(cam[2]/CH);let budget=S.warm?1e3:1;const vis=[],near=[];
 const tmp=[];for(let j=-cr;j<=cr;j++)for(let i=-cr;i<=cr;i++){const X=(ccx+i+.5)*CH,Z=(ccz+j+.5)*CH,d=hypot(X-cam[0],Z-cam[2]);if(d<Q.R+20)tmp.push([d,ccx+i,ccz+j])}tmp.sort((a,b)=>a[0]-b[0]);
 for(const[d,x,z]of tmp){if(!chunks.has(x*4096+z)){if(budget<=0)continue;budget--}const c=chunk(x,z);const want=d<105?Q.tgrid:d<200?Q.tgrid/2:16;if(c.lod!=want&&(!c.gl||budget>0)&&(budget>0||!c.gl&&d<120)){terrainMesh(c,want);budget-=.6}if(!c.gl)continue;c.d=d;const lo=min(c.lo,c.ymin)-2,hi=max(c.hi,c.ymax)+2,rr=hypot(CH*.72,(hi-lo)/2);c.v=inFr(fr,x*CH+32,(lo+hi)/2,z*CH+32,rr);if(c.v)vis.push(c);if(d<115)near.push(c)}
 if(frameNo%60==0){for(const[k,c]of chunks)if(frameNo-c.use>900){if(c.gl){gl.deleteVertexArray(c.gl.va);gl.deleteBuffer(c.gl.vb)}chunks.delete(k)}for(const[k,t]of tiles)if(frameNo-t.use>600)tiles.delete(k)}
 const bk=env.lightD===env.moonD;bakeTick(cam,S.warm);
 /* batches */
 iN=0;const B=[];const list=(m,f,o={})=>{const a=iN;f();if(iN>a)B.push({m,o:a,n:iN-a,...o})};
 const N4=()=>SP.map(()=>[]),t0=N4(),t1=N4(),ts=N4(),im=[],l0=Q.l0*Q.l0,l1=Q.l1*Q.l1;const tp=S.tLight?S.tLight.p:null,tr=N4();
 for(const c of vis)for(const t of c.trees){const dx=t.x-cam[0],dz=t.z-cam[2],d=dx*dx+dz*dz;if(d>l1)im.push(t);else{if(!inFr(fr,t.x,t.y+t.H*.5,t.z,t.H*.55+1))continue;(d<l0?t0:t1)[t.sp].push(t)}}
 for(const c of near)for(const t of c.trees){if(!bk&&hypot(t.x-sunFoc[0],t.z-sunFoc[2])<62)ts[t.sp].push(t);if(tp&&hypot(t.x-tp[0],t.z-tp[2])<(S.tLight.d?36:27))tr[t.sp].push(t)}
 const pt=a=>()=>{for(const t of a)push(t.x,t.y,t.z,1,qTree(t),t.s,t.s,t.s,frac(t.a*3.1))};
 for(let s=0;s<SP.length;s++){list(MS.tree[s][0],pt(t0[s]),{tree:1});list(MS.tree[s][1],pt(t1[s]),{tree:1});list(MS.tree[s][1],pt(ts[s]),{sh:1,tree:1});list(MS.tree[s][1],pt(tr[s]),{ts:1,tree:1})}
 const rk=[],rs=[],lg=[],ls=[],rt=[],lt=[];for(const c of vis)if(c.d<170){for(const r of c.rocks){const d=hypot(r.x-cam[0],r.z-cam[2]),m=max(...r.k);if(d<40+m*70&&inFr(fr,r.x,r.y,r.z,m*1.3))(rk[r.v*2+(d>14+m*9?1:0)]||(rk[r.v*2+(d>14+m*9?1:0)]=[])).push(r)}for(const l of c.logs)if(inFr(fr,l.x,(l.a[1]+l.b[1])/2,l.z,l.l*.6))lg.push(l)}
 for(const c of near){for(const r of c.rocks){if(!bk&&hypot(r.x-sunFoc[0],r.z-sunFoc[2])<45&&r.k[0]>.4)(rs[r.v]||(rs[r.v]=[])).push(r);if(tp&&hypot(r.x-tp[0],r.z-tp[2])<20)(rt[r.v]||(rt[r.v]=[])).push(r)}for(const l of c.logs){if(!bk&&hypot(l.x-sunFoc[0],l.z-sunFoc[2])<45)ls.push(l);if(tp&&hypot(l.x-tp[0],l.z-tp[2])<20)lt.push(l)}}
 const pr=a=>()=>{for(const r of a)push(r.x,r.y,r.z,1,qY(r.yaw),r.k[0],r.k[1],r.k[2],frac(r.x))},pl=a=>()=>{for(const l of a){const q=l.q||(l.q=m3q((()=>{const d=norm(sub(l.b,l.a)),x=norm(cross([0,1,0],d)),y=cross(d,x);return[...x,...y,...d]})()));push((l.a[0]+l.b[0])/2,(l.a[1]+l.b[1])/2,(l.a[2]+l.b[2])/2,1,q,l.r,l.r,l.l,frac(l.x))}};
 rk.forEach((a,i)=>a&&list(MS.rock[i>>1][i&1],pr(a)));rs.forEach((a,i)=>a&&list(MS.rock[i][1],pr(a),{sh:1}));rt.forEach((a,i)=>a&&list(MS.rock[i][1],pr(a),{ts:1}));list(MS.log[0],pl(lg));list(MS.log[1],pl(ls),{sh:1});list(MS.log[1],pl(lt),{ts:1});
 const lb=[],lbT=[];for(const c of vis)if(c.d<130)for(const b of c.limbs)if(hypot(b.x-cam[0],b.z-cam[2])<75)lb.push(b);if(tp)for(const c of near)for(const b of c.limbs)if(hypot(b.x-tp[0],b.z-tp[2])<14)lbT.push(b);const pb=a=>()=>{for(const b of a)push(b.x,b.y,b.z,1,qY(b.a-PI/2),b.l,2.1,b.l,frac(b.x))};list(MS.limb,pb(lb));list(MS.limb,pb(lbT),{ts:1});
 /* structures & items */
 for(const r of REGL)if(r.S){const d=hypot(r.x-cam[0],r.z-cam[2]);if(d<Q.R&&inFr(fr,r.x,r.h+3,r.z,10))list(MS[r.t],()=>push(r.x,r.h,r.z,1,qY(r.yaw),1,1,1,.2));if(!bk&&hypot(r.x-sunFoc[0],r.z-sunFoc[2])<55)list(MS[r.t],()=>push(r.x,r.h,r.z,1,qY(r.yaw),1,1,1,.2),{sh:1});if(tp&&hypot(r.x-tp[0],r.z-tp[2])<36)list(MS[r.t],()=>push(r.x,r.h,r.z,1,qY(r.yaw),1,1,1,.2),{ts:1})}
 for(const p of S.props){if(dist2(p.p,S.focus)<30)list(MS[p.m],()=>push(p.p[0],p.p[1],p.p[2],1,p.q,...(p.s||[1,1,1]),.4),{sh:1});if(inFr(fr,p.p[0],p.p[1],p.p[2],1.6)){list(MS[p.m],()=>push(p.p[0],p.p[1],p.p[2],1,p.q,...(p.s||[1,1,1]),.4));if(tp&&p.ts&&dist(p.p,tp)<12)list(MS[p.m],()=>push(p.p[0],p.p[1],p.p[2],1,p.q,...(p.s||[1,1,1]),.4),{ts:1})}}
 worldBatches(S,cam,fr,vis,near,list,bk,tp);
 /* undergrowth */
 const ub=[];const tl=ceil(Q.ug/TL),tx=floor(cam[0]/TL),tz=floor(cam[2]/TL);let tb=S.warm?999:3;for(let j=-tl;j<=tl;j++)for(let i=-tl;i<=tl;i++){const X=(tx+i+.5)*TL,Z=(tz+j+.5)*TL,d=hypot(X-cam[0],Z-cam[2]);if(d>Q.ug+12)continue;if(!tiles.has((tx+i)*8192+tz+j)){if(tb--<=0&&d>14)continue}const t=tile(tx+i,tz+j);if(!t.o.length||!inFr(fr,X,t.o[0][2],Z,15))continue;for(const o of t.o){const e=hypot(o[1]-cam[0],o[3]-cam[2]);if(e>Q.ug||!inFr(fr,o[1],o[2]+.4,o[3],1.1))continue;const k=o[0]*2+(e>(Q===QUAL.high?18:Q===QUAL.med?11:5)?1:0);(ub[k]||(ub[k]=[])).push(o)}}
 ub.forEach((a,k)=>a&&list(MS.ug[k>>1][k&1],()=>{for(const o of a)push(o[1],o[2],o[3],1,o[5],o[4],o[4],o[4],o[6])},{ug:1}));
 const imO=iN;for(const t of im)push(t.x,t.y-.1,t.z,t.s,[t.sp,frac(t.a),1,0],0,0,0,0);const imN=iN-imO;const paO=iN;for(const p of S.parts)push(p.p[0],p.p[1],p.p[2],p.s,p.c,p.t,p.a||1,p.r||0,p.sd||0);const paN=iN-paO;
 gl.bindBuffer(gl.ARRAY_BUFFER,instB);gl.bufferData(gl.ARRAY_BUFFER,iA.subarray(0,iN*IF),gl.DYNAMIC_DRAW);
 const tA=T(TA,0,gl.TEXTURE_2D_ARRAY),tN=T(TN,1,gl.TEXTURE_2D_ARRAY),tNo=T(TNoise,2);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
 const chars=(P,vp,f,LU)=>{gl.useProgram(P.p);if(LU)setU(P,LU);setU(P,{uVP:vp,uNo:tNo,uSh:0});for(const e of S.ents){if(f&&!f(e))continue;setU(P,{uFat:e.mon?0:(e.ap||AP0).b,uB:e.rig.B,uMon:e.mon?1:0,uCut:e.cut||[0,0,0,0],uOnly:e.only??-1});const part=(m,c)=>{setU(P,{uClip:c});gl.bindVertexArray(m.va);gl.drawElements(gl.TRIANGLES,m.n,m.t,0);ST.dc++;ST.tri+=m.n/3};charParts(e,part,P,LU,cam)}};
 /* shadows */
 gl.disable(gl.CULL_FACE);const sunDir=env.lightD,sunOn=env.lightI>.001;
 if(sunOn){const d2=hypot(S.focus[0]-sunC[0],S.focus[2]-sunC[2]);if(frameNo%(Q===QUAL.high?2:3)==1||d2>4||S.warm){sunC=S.focus;sunFoc=S.focus;const ext=34,tx_=ext*2/Q.sh;const V=M4.look(add(S.focus,mul(sunDir,70)),S.focus,[0,1,.01]);const P_=M4.ortho(ext,ext,1,150);V[12]=round(V[12]/tx_)*tx_;V[13]=round(V[13]/tx_)*tx_;sunVP=M4.mul(P_,V);gl.bindFramebuffer(gl.FRAMEBUFFER,SH.sunF);gl.viewport(0,0,Q.sh,Q.sh);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(PR.stD.p);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);setU(PR.stD,{uVP:sunVP,uTime:S.time,uFR:0,uTreeS:0,uBend:0,uA:tA});for(const b of B)if(b.sh)drawI(b.m,b.o,b.n);chars(PR.chD,sunVP,e=>dist2(e.pos,S.focus)<30);gl.disable(gl.POLYGON_OFFSET_FILL)}}
 let uTM=sunVP||new Float32Array(16),tl_=-1,ts_=0;if(S.tLight){const L_=S.tLight;tl_=L_.i;gl.bindFramebuffer(gl.FRAMEBUFFER,SH.torF);gl.viewport(0,0,Q.tsh,Q.tsh);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);const H=Q.tsh/2;const pass=(vp,f)=>{const pf_=M4.planes(vp);gl.useProgram(PR.stD.p);setU(PR.stD,{uVP:vp,uTime:S.time,uFR:0,uTreeS:0,uBend:0,uA:tA});for(const b of B)if(b.ts)drawI(b.m,b.o,b.n);chars(PR.chD,vp,e=>dist(e.pos,L_.p)<24&&!(L_.d&&e===S.me)&&inFr(pf_,e.pos[0],e.pos[1]+1,e.pos[2],1.8))};
  if(L_.d){ts_=1;const u=abs(L_.d[1])>.95?[1,0,0]:[0,1,0];uTM=M4.mul(M4.persp(.62,.62,.35,60),M4.look(L_.p,add(L_.p,L_.d),u));pass(uTM)}
  else for(let f=0;f<4;f++){const D=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]][f],o=[[0,0],[1,0],[0,1],[1,1]][f];gl.viewport(o[0]*H,o[1]*H,H,H);pass(M4.mul(M4.persp(1.03,2.4,.2,34),M4.look(L_.p,add(L_.p,D),[0,1,0])))}gl.disable(gl.POLYGON_OFFSET_FILL)}
 /* main */
 const LU={uCam:cam,uSunD:sunDir,uSunC:bk?env.lightC.map(v=>v*3):env.lightC,uAmU:env.amU,uAmD:env.amD,uNL:S.L.n,uLP:S.L.p,uLC:S.L.c,uLD:S.L.d,uTL:tl_,uTS:ts_,uSM:sunVP||uTM,uTM,uShT:T(SH.sun,3),uToT:T(SH.tor,4),uTime:S.time,uSunS:sunOn?1:0,...sbUniforms(bk),uMk:T(MASKTEX,8),uMW:MASK_W,uA:tA,uN:tN,uNo:tNo,uVP:VP,uFl:S.flick};
 gl.bindFramebuffer(gl.FRAMEBUFFER,Q.ms?R.m:R.f);gl.viewport(0,0,R.w,R.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 chars(PR.ch,VP,e=>inFr(fr,e.pos[0],e.pos[1]+(e.mon?1.6:.9),e.pos[2],e.mon?3.2:2),LU);
 const use=P=>{gl.useProgram(P.p);setU(P,LU)};
 use(PR.te);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);setU(PR.te,{uFar:0,uBl:S.blood,uPth:S.open});for(const c of vis){gl.bindVertexArray(c.gl.va);gl.drawElements(gl.TRIANGLES,c.gl.n,gl.UNSIGNED_SHORT,0);ST.dc++}
 if(FARM){setU(PR.te,{uFar:Q.R-50});gl.bindVertexArray(FARM.va);gl.drawElements(gl.TRIANGLES,FARM.n,gl.UNSIGNED_SHORT,0)}gl.disable(gl.CULL_FACE);
 drawWater(LU);
 use(PR.st);const a2c=v=>Q.ms&&(v?gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE):gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE));a2c(1);setU(PR.st,{uMoss:1,uCh:S.bend});for(const b of B)if(!b.sh&&!b.ts){setU(PR.st,{uMoss:b.ug?.3:1,uFR:b.ug?Q.ug:0,uTreeS:b.tree?1:0,uBend:b.ug?1:0});drawI(b.m,b.o,b.n)}
 use(PR.im);setU(PR.im,{uIA:T(IMP.A,5),uIN:T(IMP.B,6),uIm:IMP.m,uFarT:0});drawI(MS.quad,imO,imN);if(FART&&env.dk<.97){const s=instB;instB=FART.b;setU(PR.im,{uFarT:Q.R-30});drawI(MS.quad,0,FART.n);instB=s}a2c(0);
 /* sky behind everything */const iv=M4.inv(VP);gl.depthFunc(gl.LEQUAL);const SU={uIV:iv,uSD:env.sunD,uMD:env.moonD,uDk:env.dk,uSunR:env.sunR,uTime:S.time,uNo:tNo,uDawn:0};gl.depthMask(false);gl.enable(gl.DEPTH_TEST);SKYP=SKYP||prog(FSV.replace('0.,1.)','1.,1.)'),SKF2);fsq(SKYP,SU);gl.depthMask(true);gl.disable(gl.DEPTH_TEST);
 if(Q.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.m);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.f);gl.blitFramebuffer(0,0,R.w,R.h,0,0,R.w,R.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.blitFramebuffer(0,0,R.w,R.h,0,0,R.w,R.h,gl.DEPTH_BUFFER_BIT,gl.NEAREST)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,R.f2);gl.viewport(0,0,R.w,R.h);fsq(PR.cm,{...SU,uC:T(R.c,3),uD:T(R.d,4),uNo:tNo,uCam:cam,uFC:env.fogC,uMC:mistC(),uRim:[WORLD_R-10,-34],uFd:env.fd,uFy:S.fogY,uAO:Q.ao,uNL:S.L.n,uLP:S.L.p,uLC:S.L.c,uLD:S.L.d,uPx:[1/R.w*1,1/R.h],uNF:[CAMN,CAMF]});
 if(paN){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(PR.pa.p);setU(PR.pa,{uVP:VP,uCam:cam,uRt:S.right,uUp:S.up,uD:T(R.d,4),uNo:tNo,uRes:[R.w,R.h],uNF:[CAMN,CAMF],uTime:S.time});drawI(MS.bill,paO,paN);gl.disable(gl.BLEND)}
 let src=R.c2,pw=R.w,ph=R.h;for(const b of R.bl){gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);fsq(PR.bd,{uC:T(src,3),uPx:[1/pw,1/ph],uK:1});src=b.x;pw=b.w;ph=b.h}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=3;i>=0;i--){const b=R.bl[i],s=R.bl[i+1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);fsq(PR.bd,{uC:T(s.x,3),uPx:[1/s.w,1/s.h],uK:.9})}gl.disable(gl.BLEND);
 if(0){gl.bindFramebuffer(gl.FRAMEBUFFER,R.mkf);gl.viewport(0,0,R.w>>1,R.h>>1);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);chars(PR.chM,VP,e=>!e.mon&&e.state!='dead'&&(e.moveVis||0)>.1&&dist(e.pos,cam)<42)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,R.w,R.h);fsq(PR.fn,{uC:T(R.c2,3),uB:T(R.bl[0].x,4),uM:T(R.mk,5),uNo:tNo,uTime:S.time%100,uEx:env.ex,uMon:S.post.mon,uBld:S.post.blood,uSense:0,uHurt:S.post.hurt,uDz:S.post.dz,uTir:S.post.tir||0,uNv:S.post.nv,uPow:S.post.sense,uFade:S.post.fade,uDk:env.dk,uRes:[R.w,R.h]});
 gl.activeTexture(gl.TEXTURE0);}
let SKYP=null,sunFoc=[0,0,0];
