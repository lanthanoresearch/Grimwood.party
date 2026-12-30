/* ===== The Skinwalker: its surface (docs/work/skinwalker-body.md) =====
   A program of its own for the true form, and the people's programs (13-charshader, 19p) made once more with SKW for the
   person it goes about as. SKIN_HIDE is what both are made of: grey-brown hide that dried on the bone and split. Everything is
   painted from the rest pose, so nothing swims while it moves.
   uFm: how far the true form's hide has come apart in the change (0 whole .. 1 gone), from the belly round to the back; the
   back goes last, and is the first to come again: it bursts out of its own back. */
const SKIN_HIDE = `
/* the relief of the hide in metres at p: split open in long tears, crazed like old leather, pores. kf: how much of the two finer
   nets a pixel can hold */
float skH(vec3 p,vec2 kf){float w=fb(p*5.),c=abs(fb(vec3(p.x*10.,p.y*5.5,p.z*10.)+w*2.4)-.5);float m=smoothstep(.50,.66,fb(p*3.1+17.))*smoothstep(.36,.58,v3(p*12.+31.)),h=-.0085*smoothstep(.055*m,.0,c-.001)*m+.0030*smoothstep(.10,.05,c)*m;
 h+=(w-.5)*.006;if(kf.x>0.){vec3 q=p*vec3(120.,15.,120.)+vec3(2.6,.8,2.6)*(v3(p*21.)*2.-1.);float k=1.-abs(v3(q)*2.-1.),br=smoothstep(.30,.62,v3(p*14.+9.));h-=(.0013*k*k*k*k*br+.0009*v3(p*vec3(74.,60.,74.)+5.))*kf.x;}
 if(kf.y>0.)h+=(.0006*v3(p*330.)-.0006*smoothstep(.62,.80,v3(p*150.+3.)))*kf.y;return h;}
vec3 skN(vec3 p,vec3 n,vec2 kf,float e,out float h0){vec3 a=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(n,a);h0=skH(p,kf);return -((skH(p+a*e,kf)-h0)*a+(skH(p+b*e,kf)-h0)*b)/e;}
/* its colour: ash grey, brown where it is thick, nearly black where it has sunk in and in the tears, whose dried edges curl up pale */
vec3 skA(vec3 p,float h,float ao){float f=fb(p*4.+11.),q=fb(p*15.+5.);vec3 A=mix(vec3(.040,.031,.025),vec3(.108,.093,.077),smoothstep(.30,.68,f));A=mix(A,vec3(.105,.068,.045),smoothstep(.52,.72,q)*.6);
 A*=.52+.66*q;A=mix(A,vec3(.185,.185,.155),smoothstep(.0024,.0052,h)*.55);A*=mix(1.,.16,smoothstep(-.0022,-.0062,h));return A*mix(.45,1.,smoothstep(.25,.85,ao));}
`;
const SKIN_NOISE = `float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fb(vec3 p){return v3(p)*.55+v3(p*2.1+3.)*.28+v3(p*4.3+7.)*.17;}`;
const SKIN_GONE = `
/* where the hide has come apart: below 0 it is gone */
float skGone(vec3 p){return .36*v3(p*6.5)+.26*v3(p*19.+4.)+.10*v3(p*55.)+.42*smoothstep(.34,-.30,p.z)*(1.-.75*smoothstep(-.40,-.58,p.z))+.02-uFm*1.24;}`;
const skinVS = nb => `
layout(location=0)in vec3 cP;layout(location=1)in vec4 cN;layout(location=2)in vec4 cM;layout(location=5)in vec4 cU;layout(location=7)in vec4 cW;layout(location=8)in uvec4 cI;layout(location=9)in vec4 cA;
uniform mat4 uVP,uB[${nb}];uniform float uTime,uCard,uTwist,uFm;uniform vec4 uSway;
out vec3 vP,vN,vR,vX,vY,vA;out vec4 vG,vU,vK;out float vAO,vHd;
void main(){float hd=0.;mat4 m=mat4(0);
 for(int k=0;k<4;k++){uint b=cI[k];float w=cW[k];if(b==4u||b==17u)hd+=w;m+=uB[b]*w;}
 vec3 p=cP;
 /* in the change bones push and slide about under the hide */
 if(uTwist>0.)p+=cN.xyz*uTwist*(.030*sin(cP.y*17.+uTime*9.)*sin(cP.x*13.-uTime*7.3+cP.z*9.)+.012*sin(cP.y*41.-uTime*23.));
 vec4 P=m*vec4(p,1.);if(uFm>0.)P.y-=uFm*uFm*(.10+.16*sin(cP.x*23.+cP.y*31.)*sin(cP.z*27.+4.));/* what is left of the hide slips off it */vec3 a=m[0].xyz,b=m[1].xyz,c=m[2].xyz,n=cN.xyz;
 vN=normalize(cross(b,c)*n.x+cross(c,a)*n.y+cross(a,b)*n.z);/* (the bones are drawn in unevenly in the change) */vX=normalize(a);vY=normalize(b);
 int t=int(cM.z*255.+.5),M=int(cM.x*255.+.5);vG=vec4(t==1,t==2,t==3,t==5);vK=vec4(M==${MON_GUM},M==${MON_EYE},M==11,cM.y);
 if(uCard>.5){vK=cM*255.;float s=cU.w;P.xyz+=uSway.xyz*s*s*.6+vec3(sin(uTime*1.7+cP.y*29.+cP.x*13.),0.,cos(uTime*1.5+cP.z*23.))*uSway.w*.006*s*s;vA=normalize(mat3(m)*cA.xyz);vU=vec4(cU.xyz,cA.w);}
 vP=P.xyz;vR=cP;vAO=cN.w;vHd=hd;gl_Position=uVP*P;}`;
const skinFS = () => `in vec3 vP,vN,vR,vX,vY,vA;in vec4 vG,vU,vK;in float vAO,vHd;out vec4 o;
uniform float uCard,uFm,uBlood,uRw,uLess,uTint,uFine;uniform sampler2D uNo,uHairT;uniform vec4 uSee[3];
#define EDGE_K 2.6
${LIT}${GLN}${SKIN_NOISE}
vec3 nz3(vec3 p){return vec3(v3(p),v3(p+3.1),v3(p+7.7))-.5;}
${SKIN_HIDE}${SKIN_GONE}
vec3 toW(vec3 v){return vX*v.x+vY*v.y+cross(vX,vY)*v.z;}
void main(){vec3 p=vR;float gone=1.;if(uFm>0.){gone=skGone(p);if(gone<0.)discard;}
 for(int i=0;i<3;i++){if(uSee[i].w<=0.)continue;float e=(1.-dot(normalize(vP-uCam),uSee[i].xyz))/uSee[i].w;if(e<1.){float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));if(n>mix(.2,1.,smoothstep(.3,1.,e)))discard;}}
 float hA=1.,rid=0.,str=0.;bool leaf=uCard>.5&&vK.x>30.5;
 if(uCard>.5){
  if(leaf){/* a dead leaf: its outline */vec2 q=vec2(vU.x*2.-1.,vU.y*2.-1.);float r=length(q*vec2(1.25+.5*vU.y,1.))+.14*sin(atan(q.y,q.x)*7.+vU.w*9.);if(r>.92)discard;}
  else{vec2 uv=vec2((floor(vU.z*3.+.5)+clamp(vU.x,.01,.99))*.25,vU.y);vec4 t=texture(uHairT,uv);vec2 dx=dFdx(uv*512.),dy=dFdy(uv*512.);float lod=.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6);
   hA=t.a*(1.+max(0.,lod)*.35);if(vU.y>.62+.42*fract(t.g*3.1+vU.w*7.7))hA=0.;hA*=smoothstep(0.,.03+.2*fract(t.g*7.13+vU.w*5.3),vU.y);
#ifdef A2C
   if(hA<.12)discard;
#else
   if(hA<.45)discard;
#endif
   hA=clamp((hA-.12)/.5,0.,1.);rid=t.g;str=t.r;}}
#ifdef DEPTH
#elif defined(MASK)
 o=vec4(1);
#else
 vec3 Ng=normalize(vN),V=normalize(uCam-vP),A,em=vec3(0),d=vec3(0);float ao=mix(.22,1.,vAO),R=.9,sp=.03,tr=0.;
 if(uCard>.5){
  if(leaf){if(dot(Ng,V)<0.)Ng=-Ng;A=mix(vec3(.105,.058,.026),vec3(.060,.042,.026),fract(vU.w*5.3+.5))*(.6+.6*v3(vec3(vU.xy*9.,vU.w*50.)));A*=1.-.4*smoothstep(.07,.02,abs(vU.x-.5));R=.85;tr=.35;}
  else{/* matted hair: earth in it, no shine */A=mix(vec3(.030,.024,.020),vec3(.075,.062,.050),fract(rid*7.3+vU.w))*(.45+.8*str)*mix(.55,1.15,vU.y);A=mix(A,vec3(.060,.045,.030),smoothstep(.55,.75,v3(p*31.))*.6);vec3 T=normalize(vA);Ng=normalize(Ng+V*.45);R=.8;sp=.012;tr=.25;
   vec3 H=normalize(V+uSunD);A*=1.;em=vec3(0);ao*=mix(.6,1.,vU.y);}
  o=vec4(lit(vP,Ng,Ng,A*uTint*(1.-.4*uRw),R,ao,tr,sp),hA);return;}
 if(!gl_FrontFacing)Ng=-Ng;vec3 N=Ng,nr=normalize(vec3(dot(Ng,vX),dot(Ng,vY),dot(Ng,cross(vX,vY))));
 float px=length(fwidth(p))*.7,sin_=smoothstep(.35,.8,vG.x),bon=smoothstep(.30,.80,vG.y),cav=smoothstep(.25,.75,vG.z),roo=smoothstep(.4,.7,vG.w),gum=smoothstep(.3,.7,vK.x)*(1.-cav),eye=smoothstep(.45,.6,vK.y),ker=smoothstep(.4,.6,vK.z);
 if(ker>.5){/* claws and teeth: horn and bone, stained at the root, chipped */
  bool tooth=vHd>.5;float g=fb(p*vec3(130.,34.,130.));A=tooth?mix(vec3(.235,.190,.115),vec3(.110,.074,.040),smoothstep(.35,.75,fb(p*42.))):mix(vec3(.052,.045,.038),vec3(.150,.128,.098),smoothstep(.48,.72,g));A*=.6+.7*g;d=nz3(p*vec3(210.,50.,210.))*.5;R=tooth?.42:.55;sp=.05;ao*=tooth?mix(.45,1.,vAO):1.;}
 else if(eye>.5){/* small, clouded, dry: a light only just comes back out of them */vec3 c=vec3(sign(p.x)*${(.058*SKIN_HS).toFixed(4)},${(SKINJ.hea[1]+.049*SKIN_HS).toFixed(4)},${(SKINJ.hea[2]+.124*SKIN_HS).toFixed(4)}),q=normalize(p-c);float an=acos(clamp(dot(q,normalize(vec3(sign(p.x)*.35,.05,1.))),-1.,1.));
  A=mix(vec3(.036,.030,.023),vec3(.040,.041,.036),smoothstep(.75,.45,an));A=mix(A,vec3(.010),smoothstep(.34,.18,an)*.8);A*=.75+.5*v3(p*420.);float fa=max(dot(N,V),0.);em=vec3(.55,.60,.50)*pow(fa,16.)*.018;R=.38;sp=.05;ao*=.7;}
 else{
  vec2 kf=vec2(smoothstep(.0055,.0018,px),smoothstep(.0014,.0005,px))*(uFine>.5?1.:0.);float h;d=skN(p,nr,kf,max(px,.0012),h);float dep=1.-vAO;
  A=skA(p,h,vAO);R=.88+.1*v3(p*40.);
  if(sin_>.01){/* dried sinew: dark cords */float s=v3(vec3(p.x*95.,p.y*13.,p.z*95.)+fb(p*9.)*2.);vec3 S=mix(vec3(.034,.021,.016),vec3(.112,.074,.050),smoothstep(.35,.8,s));A=mix(A,S,sin_*.85);d+=nz3(vec3(p.x*110.,p.y*16.,p.z*110.))*.7*sin_;R=mix(R,.68,sin_);}
  if(bon>.01){/* bone: where the hide over it is worn through it is bare, brown at the edges; never everywhere */float wr=smoothstep(.43,.56,fb(p*13.+21.)+.10*vHd+.10*bon-.12*dep),ck=smoothstep(.86,1.,1.-abs(v3(mix(vec3(p.x*70.,p.y*11.,p.z*70.),vec3(p.x*70.,p.y*70.,p.z*11.),step(.5,vHd))+v3(p*16.)*1.6)*2.-1.))*smoothstep(.45,.7,v3(p*19.+2.)),b=bon*wr;vec3 B=mix(vec3(.245,.212,.155),vec3(.130,.094,.058),smoothstep(.35,.70,fb(p*22.+3.)))*(1.-.55*ck)*(.75+.4*v3(p*170.));A=mix(A,mix(vec3(.060,.040,.028),B,smoothstep(.15,.6,b)),smoothstep(.02,.35,b));d*=1.-.6*b;R=mix(R,.62,b);sp=mix(sp,.045,b);}
  if(cav>.01){/* inside: nothing but the dark, a little dried stuff on the walls */float s=fb(p*vec3(18.,9.,18.));A=mix(A,vec3(.0105,.0075,.0065)*(.5+1.2*s),cav);ao*=mix(1.,.30,cav);R=mix(R,.95,cav);sp*=1.-.8*cav;}
  if(gum>.01){A=mix(A,vec3(.040,.022,.017)*(.5+v3(p*80.)),gum);R=mix(R,.62,gum);ao*=mix(1.,.6,gum);}
  if(roo>.01){float s=v3(vec3(p.x*70.,p.y*24.,p.z*70.));A=mix(A,mix(vec3(.040,.029,.018),vec3(.098,.076,.050),s),roo);d=mix(d,nz3(p*90.)*.8,roo);R=mix(R,.92,roo);}
  /* earth and rotten leaves dried onto its hands and feet, and on what is up when it goes on all fours; dull moss up there */
  {float lo=smoothstep(.75,.15,p.y+.35*(fb(p*7.)-.5)),upw=smoothstep(.25,.8,-nr.z)*smoothstep(1.2,1.7,p.y),e=clamp(max(lo*.85,upw*smoothstep(.42,.62,fb(p*6.+31.))),0.,1.)*(1.-cav)*(1.-.5*ker);A=mix(A,vec3(.046,.034,.023)*(.6+.8*v3(p*60.)),e*.8);
   float ms=upw*smoothstep(.56,.68,fb(p*8.+51.))*(1.-cav);A=mix(A,vec3(.030,.031,.017)*(.5+v3(p*190.)),ms*.8);d+=nz3(p*160.)*.9*ms*kf.x;}
  if(uFm>0.){/* the edge where the hide comes apart: thin as paper, dark, curling */float ed=smoothstep(.13,.0,gone);A=mix(A,vec3(.020,.012,.009),ed*.9);A=mix(A,vec3(.17,.14,.105),smoothstep(.018,.008,gone)*.7);}
 }
 A*=uTint;
 float bl=smoothstep(.98-uBlood*.5,1.04-uBlood*.42,fb(p*8.+3.)*.8+fb(p*31.)*.22)*step(.01,uBlood);A=mix(A,vec3(.036,.0032,.0024)*(.6+.8*v3(p*30.)),bl*.92*(1.-eye));R=mix(R,.45,bl);sp=mix(sp,.05,bl);
 {vec3 w=toW(d);w-=Ng*dot(w,Ng);float l=length(w);w*=min(1.,1.1/max(l,1e-4));N=normalize(Ng+w*.95);}
 if(uRw>.004){float k=smoothstep(0.,.3,uRw*1.35-.3*(1.-clamp(N.y*.5+.5,0.,1.))-.28*fb(p*5.+2.)),wv=fb(vec3(p.x*42.,p.y*6.+uTime*.35*uWf.y,p.z*42.)),dr=smoothstep(.56,.68,wv)*k;A*=1.-.48*k;R=mix(R,min(R,.66),k);sp=mix(sp,max(sp,.045),k);R=mix(R,.42,dr*.6);sp=mix(sp,.12,dr*.6);/* (dead hide drinks the rain: darker, hardly a shine) */}
 if(uRw<-.004){float k=smoothstep(.62,.86,N.y*.62+fb(p*7.+3.)*.5+(-uRw-.5)*.42)*smoothstep(0.,.25,-uRw);A=mix(A,vec3(.24,.26,.29),k);R=mix(R,.8,k);}
 float ri=pow(1.-abs(dot(Ng,V)),3.2);em+=vec3(.42,.46,.55)*uAmU*ri*.16*ao*(1.-cav);
 o=vec4(lit(vP,N,Ng,A,R,ao,tr,sp)+em,1.);
#endif
}`;
/* through the heat sight and the heat goggles (35-heat): hardly warmer than the wood round it (uHeat.w, heatVec) */
const skinHeatFS = () => `in vec3 vP,vN,vR,vX,vY,vA;in vec4 vG,vU,vK;in float vAO,vHd;out vec4 o;
uniform vec4 uHeat;uniform vec3 uCam;uniform sampler2D uDp;uniform vec2 uRs,uNF;uniform float uFm;
${SKIN_NOISE}${SKIN_GONE}
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){if(uFm>0.&&skGone(vR)<0.)discard;float zf=lin(gl_FragCoord.z);if(zf>lin(texture(uDp,gl_FragCoord.xy/uRs).r)+.16+zf*.004)discard;
 float head=clamp(vHd,0.,1.),h=(.5+.08*head)*(.70+.30*abs(dot(normalize(vN),normalize(uCam-vP))))*(.75+.5*v3(vR*5.));o=vec4(h*mix(uHeat.y,uHeat.x,head)*uHeat.w,0.,0.,1.);}`;

/* ---------- the person it goes about as: the people's shaders with these lines in them ----------
   uWr: how wrong it looks (skinWrong, 11g). uHid: how much of it is its own hide still or already, in the change.
   The head is made over from the rest pose, so whatever lies on it (hair, hats) is moved with it. */
/* where along a finger (rest pose, they point this way) its joints are: too many */
const SKIN_KNUCK = `
#define SKNUCK(p) pow(.5+.5*cos(dot(vec3(abs(p.x),p.yz),vec3(.15,-.76,.63))*430.),3.)
`;
const SKIN_WARP = () => {
  const E = HUMEYE.L.c.split(',').map(Number), L = HUMLAND, n = v => v.toFixed(4);
  return `uniform float uWr;
vec3 skHead(vec3 p){float w=uWr*uWr*smoothstep(${n(L.chinY - .075)},${n(L.chinY + .005)},p.y);if(w<=0.)return p;float s=p.x<0.?-1.:1.,ax=abs(p.x),fr=smoothstep(-.01,.06,p.z-${n(L.zc)});vec3 q=p;
 vec3 e=vec3(ax-${n(E[0])},p.y-${n(E[1])},p.z-${n(E[2])});float g=exp(-dot(e.xy,e.xy)/.00050)*fr;q.x+=s*.0125*g*w;q.y+=.0030*g*w;q.z-=.0075*g*w;/* the eyes: too far apart, and far in */
 float br=exp(-P2((p.y-${n(E[1] + .024)})/.010))*fr*smoothstep(.075,.045,ax);q.z+=.0050*br*w;
 float m=exp(-P2((p.y-${n(L.mouthY)})/.011))*fr*smoothstep(.064,.02,ax);q.x+=s*ax*.62*m*w;q.z-=.010*m*w*smoothstep(.018,.045,ax);/* the mouth: too wide */
 float ch=exp(-(P2((ax-.046)/.017)+P2((p.y-${n(L.mouthY + .024)})/.020)))*fr;q.x-=s*.0125*ch*w;q.z-=.0125*ch*w;/* no cheeks */
 float cb=exp(-(P2((ax-.056)/.014)+P2((p.y-${n(E[1] - .024)})/.010)))*fr;q.x+=s*.0050*cb*w;q.z+=.0040*cb*w;
 float te=exp(-(P2((ax-.066)/.016)+P2((p.y-${n(E[1] + .022)})/.024)))*smoothstep(-.03,.03,p.z-${n(L.zc)});q.x-=s*.0085*te*w;
 float dn=smoothstep(${n(E[1] - .02)},${n(L.chinY)},p.y);q.y-=.022*dn*w;q.x*=1.-.10*dn*w;q.z+=.006*dn*fr*w;/* a long jaw */
 float up=smoothstep(${n(E[1] + .02)},${n(L.top)},p.y);q.y+=.020*up*w;q.x*=1.-.045*up*w;return q;}`;
};
const skinCharVS = () => { const v = charVS(CHNB), a = 'void main(){', b = 'p-=n*cV.x*' + COV_T.toFixed(3) + ';'; if (!v.includes(b)) throw Error('skin vs'); return v.replace(a, SKIN_KNUCK + SKIN_WARP() + a).replace(b, b + 'if(uWr>0.){p=skHead(p);if(cI.x>=18u&&cI.x<48u)p+=n*(uWr*uWr*(.0030*SKNUCK(p)-.0011));}/* a finger thin as its bone, with twice the joints */') };
const skinCharFS = () => {
  const f = charFS(), a = 'void main(){', b = ' g-=N*dot(g,N);N=normalize(N+g*.6);', L = HUMLAND, E = HUMEYE.L.c.split(',').map(Number), n = v => v.toFixed(4); if (!f.includes(b)) throw Error('skin fs');
  return f.replace(a, `uniform float uWr,uHid;${SKIN_KNUCK}${SKIN_HIDE}` + a).replace(b, `
 if(!gore){bool ey=uKind==0&&M==1;float w2=smoothstep(.12,.55,uWr),w3=smoothstep(.45,1.,uWr),ax=abs(p.x);
  if(ey){/* no white, no colour: wet and black */float k=smoothstep(.25,.85,uWr);A=mix(A,vec3(.0035,.003,.003),k);R=mix(R,.10,k);sp=mix(sp,.55,k);if(uHid>.5){A=vec3(.002);sp=.1;}}
  else{
   if(skin){/* first only grey, and flat: the blood is missing. Then hide, dried on a skull */float l=dot(A,vec3(.3,.55,.15));A=mix(A,vec3(.155,.146,.132)*(.72+.28*smoothstep(.02,.2,l)),w2*.80);tr*=1.-w2;sp*=1.-.5*w2;}
<<<<<<< HEAD
   /* how much of its own hide shows: everywhere there should be skin, and it comes out at the collar and the cuffs over the cloth */
   float cl=smoothstep(.016,.0,length(vec2(ax,p.z+.005))-.079-.05*smoothstep(1.47,1.42,p.y))*smoothstep(1.405,1.45,p.y),cu=smoothstep(${n(HJ.wrL[0] - .075)},${n(HJ.wrL[0] - .035)},ax),nz=fb(p*26.+3.);
   float hd=skin?w3*(.80+.35*smoothstep(.35,.6,nz)):w3*smoothstep(.50,.60,max(cl,cu)*(.42+.62*nz+.16*v3(p*90.))),hw=smoothstep(-.05,.10,uHid*1.25-fb(p*9.+13.)*.72-.28*v3(p*37.)-.02);hd=clamp(max(hd,hw),0.,1.);
=======
   /* how much of its own hide shows: everywhere there should be skin, and it comes out at the cuffs over the cloth */
   float cu=smoothstep(${n(HJ.wrL[0] - .075)},${n(HJ.wrL[0] - .035)},ax),nz=fb(p*26.+3.);
   float hd=skin?w3*(.80+.35*smoothstep(.35,.6,nz)):w3*smoothstep(.50,.60,cu*(.42+.62*nz+.16*v3(p*90.))),hw=smoothstep(-.05,.10,uHid*1.25-fb(p*9.+13.)*.72-.28*v3(p*37.)-.02);hd=clamp(max(hd,hw),0.,1.);
>>>>>>> w336/skbody
   if(!skin){/* clothes that have lain in the ground */float dt=smoothstep(.42,.66,fb(p*7.+9.));A=mix(A,mix(A*.42,vec3(.045,.034,.024),.55),w2*(.35+.6*dt));A*=1.-.25*w3;}
   if(hd>.003){float h;vec2 kf=vec2(smoothstep(.0050,.0016,px),smoothstep(.0012,.0004,px));vec3 q=p*1.35+7.,dn=skN(q,normalize(vNr),kf,max(px*1.35,.0010),h),B=skA(q,h,.95);
    float pal=smoothstep(${n(L.chinY - .06)},${n(L.chinY)},p.y);B=mix(B,B*1.35+vec3(.018,.016,.013),pal*.7*(1.-hw));A=mix(A,B,hd);g=mix(g,vT*0.+dn*1.5,hd*.9);R=mix(R,.80,hd);sp=mix(sp,.030,hd);tr*=1.-hd;skin=skin&&hd<.5;
    if(uKind==0&&ax>.47&&p.y<1.10&&p.y>.9)A*=mix(1.,.45+.75*SKNUCK(p),w3*smoothstep(1.075,1.045,p.y));
    if(pal>.5&&w3>0.&&uKind==0){/* the skull shows: black round the eyes, dark under the cheekbones, lips split back from teeth */vec3 e=vec3(ax-${n(E[0])},p.y-${n(E[1])},p.z-${n(E[2])});float so=smoothstep(.026,.010,length(e.xy*vec2(.85,1.)))*step(0.,p.z-${n(L.zc)});A*=1.-.88*so*w3;ao*=1.-.5*so*w3;
     float ck=exp(-(P2((ax-.046)/.014)+P2((p.y-${n(L.mouthY + .022)})/.022)));A*=1.-.62*ck*w3;
     float my=p.y-${n(L.mouthY)}-.10*ax*ax*20.*.05,mk=smoothstep(.0092,.0066,abs(my)+.0035*(v3(p*210.)-.5))*smoothstep(.052,.044,ax)*step(.02,p.z-${n(L.zc)}),up=step(0.,my),tx=ax*mix(168.,140.,up)+.5+.9*v3(vec3(ax*70.,up*7.,p.x<0.?2.:8.)),tw=fract(tx),tn=v3(vec3(floor(tx)*3.1,up*5.,p.x<0.?1.:9.)),gp=smoothstep(.04,.20,min(tw,1.-tw)-.12*smoothstep(.001,.007,abs(my)))*smoothstep(.0004+.0012*tn,.0012+.0012*tn,abs(my+.0004))*step(.17,tn);
     float lo=smoothstep(.0052+.0030*tn,.0040+.0030*tn,abs(my));vec3 T_=mix(vec3(.19,.15,.092),vec3(.050,.034,.021),clamp(tn*.9+.55*smoothstep(.0020,.0060,abs(my)),0.,1.))*(.55+.45*sin(3.14159*tw))*(.7+.5*v3(vec3(ax*900.,p.y*160.,3.)));A=mix(A,mix(vec3(.006,.004,.003),T_,gp*lo),mk*w3);g*=1.-mk*w3;R=mix(R,.45,mk*w3*gp);}}
  }}
` + b);
};
const skinFurVS = () => { const v = furVS(), a = 'void main(){', b = ' vec4 L=vec4(0);float hd=0.;vec4 qr'; if (!v.includes(b)) throw Error('skin fur vs'); return v.replace(a, SKIN_WARP() + a).replace(b, ' if(uWr>0.)p=skHead(p);' + b) };
/* its hair: dull and thin, full of earth */
const skinFurFS = () => { const f = furFS(), b = 'vec3 hc=uPal[6];', a = 'void main(){'; if (!f.includes(b)) throw Error('skin fur fs'); return f.replace(a, 'uniform float uWr,uHid;' + a).replace(b, b + 'if(uWr>0.||uHid>0.){float w=smoothstep(.2,1.,max(uWr,uHid));hc=mix(hc,vec3(.040,.034,.028),w*.75);if(fract(t.g*17.3+vA.w*3.1)<w*.5)discard;}') };

/* the programs: SKNP pass -> the true form's; SKNV the person's for the lit pass (its hair is found by it as everyone's is, FURP).
   step 1 hands them to the driver, step 2 waits for them: what lies between is time it can use */
const SKNP = new Map(), SKNQ = {};
let SKNV = null;
function skinPrograms(step) {
  const low = Q === QUAL.low ? 'LOWQ' : '', a2c = Q.ms ? 'A2C' : '';
  if (step == 1) { SKNP.clear(); SKNV = null; const vs = skinVS(CHNB), fs = skinFS();
    SKNQ.ch = progStart(vs, fs, [low, a2c].filter(Boolean).join()); SKNQ.chD = progStart(vs, fs, 'DEPTH'); SKNQ.p = progStart(skinCharVS(), skinCharFS(), [low, 'SKW'].filter(Boolean).join()); SKNQ.f = progStart(skinFurVS(), skinFurFS(), [low, a2c].filter(Boolean).join()); return }
  SKNP.set(PR.ch, progDone(SKNQ.ch)); SKNP.set(PR.chD, progDone(SKNQ.chD)); SKNV = progDone(SKNQ.p); FURP.set(SKNV, progDone(SKNQ.f));
}
function skinOf(P) { let F = SKNP.get(P); if (!F && P === PR.chH) SKNP.set(P, F = prog(skinVS(CHNB), skinHeatFS())); if (!F && P === PR.chM) SKNP.set(P, F = prog(skinVS(CHNB), skinFS(), 'MASK')); return F }
