/* ===== The Skinwalker: its surface (docs/work/skinwalker-body.md) =====
   A program of its own for both its bodies. SKIN_HIDE is what they are made of: grey-brown hide that dried on the bone and split.
   Everything is painted from the rest pose, so nothing swims while it moves. The first column of each bone carries in its last
   place how far what hangs on it has gone over to the person (11g, 19wm). uFm: how much of a body is there yet. */
const SKIN_HIDE = `
/* the relief of the hide in metres at p: split open in long tears, crazed like old leather, pores. kf: how much of the two finer
   nets a pixel can hold */
uniform float uMan;vec3 skP;/* (the place on the body; what the relief is made from is finer on the smaller one) */
float skH(vec3 p,vec2 kf){float w=fb(p*5.),c=abs(fb(vec3(p.x*15.,p.y*2.7,p.z*15.)+w*1.5)-.5);float m=smoothstep(.50,.66,fb(p*3.1+17.))*smoothstep(.36,.58,v3(p*12.+31.));if(uMan>.5)m*=.75*smoothstep(1.00,1.26,skP.y+.5*max(0.,abs(skP.x)-.17))*(1.-.6*smoothstep(1.52,1.60,skP.y))+.6*smoothstep(.76,.60,skP.y);/* (as a person its trunk is plain below the waist) */float h=-.0085*smoothstep(.055*m,.0,c-.001)*m+.0030*smoothstep(.10,.05,c)*m;
 h+=(w-.5)*.006;/* what is left of the flesh under it: dry strands along the limbs */{float s=1.-abs(v3(vec3(p.x*34.,p.y*6.5,p.z*34.)+w*2.5)*2.-1.);h+=.0040*(s*s-.33);}if(kf.x>0.){vec3 q=p*vec3(120.,15.,120.)+vec3(2.6,.8,2.6)*(v3(p*21.)*2.-1.);float k=1.-abs(v3(q)*2.-1.),br=smoothstep(.30,.62,v3(p*14.+9.));h-=(.0013*k*k*k*k*br+.0009*v3(p*vec3(74.,60.,74.)+5.))*kf.x;}
 if(kf.y>0.)h+=(.0006*v3(p*330.)-.0006*smoothstep(.62,.80,v3(p*150.+3.)))*kf.y;return h;}
vec3 skN(vec3 p,vec3 n,vec2 kf,float e,out float h0){vec3 a=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(n,a);h0=skH(p,kf);return -((skH(p+a*e,kf)-h0)*a+(skH(p+b*e,kf)-h0)*b)/e;}
/* its colour: ash grey, brown where it is thick, nearly black where it has sunk in and in the tears, whose dried edges curl up pale */
vec3 skA(vec3 p,float h,float ao){float f=fb(p*4.+11.),q=fb(p*15.+5.);vec3 A=mix(vec3(.040,.031,.025),vec3(.108,.093,.077),smoothstep(.30,.68,f));A=mix(A,vec3(.105,.068,.045),smoothstep(.52,.72,q)*.6);
 A*=.52+.66*q;A=mix(A,vec3(.185,.185,.155),smoothstep(.0024,.0052,h)*(uMan>.5?.28:.55));A*=mix(1.,.16,smoothstep(-.0022,-.0062,h));return A*mix(.45,1.,smoothstep(.25,.85,ao));}
`;
const SKIN_NOISE = `float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fb(vec3 p){return v3(p)*.55+v3(p*2.1+3.)*.28+v3(p*4.3+7.)*.17;}`;
const skinVS = nb => `
layout(location=0)in vec3 cP;layout(location=1)in vec4 cN;layout(location=2)in vec4 cM;layout(location=3)in vec3 cT;layout(location=4)in vec4 cTn;layout(location=5)in vec4 cU;layout(location=7)in vec4 cW;layout(location=8)in uvec4 cI;layout(location=9)in vec4 cA;
uniform mat4 uVP,uB[${nb}];uniform float uTime,uCard,uTwist,uSink,uTwP;uniform vec4 uSway;
#define P2(x) ((x)*(x))
out vec3 vP,vN,vR,vX,vY,vA;out vec4 vG,vU,vK;out float vAO,vHd,vGo;
void main(){float hd=0.;mat4 m=mat4(0);
 for(int k=0;k<4;k++){uint b=cI[k];float w=cW[k];if(b==4u||b==17u)hd+=w;m+=uB[b]*w;}
 /* on its way to being the person: the hide tightens in patches, not all at once; at the very end it lies a little deeper than the person does */
 float go=m[0].w;vec3 p=cP,n=cN.xyz;if(go>0.){float w=.5+.25*sin(cP.y*11.+cP.x*7.)+.25*sin(cP.z*13.-cP.x*9.+cP.y*5.);go=clamp(go*1.4-.4*w,0.,1.);go=go*go*(3.-2.*go);p=mix(cP,cT,go);n=normalize(mix(cN.xyz,cTn.xyz,go));p-=n*uSink;}
 /* and bones push and slide about under it */
 if(uTwist>0.){float r=sin(cP.y*31.+cP.x*6.+uTwP)*sin(cP.x*9.-uTwP*.7+cP.z*7.);p+=n*uTwist*(.030*r*abs(r)+.034*exp(-P2(fract(cP.y*.9+cP.x*.3+uTwP*.11)-.5)*90.)-.006);}
 vec4 P=vec4((m*vec4(p,1.)).xyz,1.);vec3 a=m[0].xyz,b=m[1].xyz,c=m[2].xyz;
 vN=normalize(cross(b,c)*n.x+cross(c,a)*n.y+cross(a,b)*n.z);/* (the bones are drawn in unevenly in the change) */vX=normalize(a);vY=normalize(b);
 int t=int(cM.z*255.+.5),M=int(cM.x*255.+.5);vG=vec4(t==1,t==2,t==3,t==5)*(1.-go);vK=vec4(float(M==${MON_GUM})*(1.-go),M==${MON_EYE},M==11,cM.y);
 if(uCard>.5){vK=cM*255.;float s=cU.w;P.xyz+=uSway.xyz*s*s*.6+vec3(sin(uTime*1.7+cP.y*29.+cP.x*13.),0.,cos(uTime*1.5+cP.z*23.))*uSway.w*.006*s*s;vA=normalize(mat3(m)*cA.xyz);vU=vec4(cU.xyz,cA.w);}
 vP=P.xyz;vR=cP;vAO=mix(cN.w,cTn.w,go);vHd=hd;vGo=go;gl_Position=uVP*P;}`;
const skinFS = () => `in vec3 vP,vN,vR,vX,vY,vA;in vec4 vG,vU,vK;in float vAO,vHd,vGo;out vec4 o;
uniform float uCard,uFm,uBlood,uRw,uLess,uTint,uFine;uniform sampler2D uNo,uHairT;uniform vec4 uSee[3];uniform vec3 uEye;
#define EDGE_K 2.6
${LIT}${GLN}${SKIN_NOISE}
vec3 nz3(vec3 p){return vec3(v3(p),v3(p+3.1),v3(p+7.7))-.5;}
${SKIN_HIDE}
vec3 toW(vec3 v){return vX*v.x+vY*v.y+cross(vX,vY)*v.z;}
void main(){vec3 p=vR;if(uFm<1.&&.6*v3(p*9.)+.4*v3(p*31.+4.)>uFm*1.1)discard;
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
 if(vGo>.4?dot(Ng,V)<-.05:!gl_FrontFacing)Ng=-Ng;/* (on its way what lay inside is turned out) */vec3 N=Ng,nr=normalize(vec3(dot(Ng,vX),dot(Ng,vY),dot(Ng,cross(vX,vY))));
 float px=length(fwidth(p))*.7,sin_=smoothstep(.35,.8,vG.x),bon=smoothstep(.30,.80,vG.y),cav=smoothstep(.25,.75,vG.z),roo=smoothstep(.4,.7,vG.w),gum=smoothstep(.3,.7,vK.x)*(1.-cav),eye=smoothstep(.45,.6,vK.y),ker=smoothstep(.4,.6,vK.z);
 if(ker>.5){/* claws and teeth: horn and bone, stained at the root, chipped */
  bool tooth=vHd>.5;float g=fb(p*vec3(130.,34.,130.));A=tooth?mix(vec3(.235,.190,.115),vec3(.110,.074,.040),smoothstep(.35,.75,fb(p*42.))):mix(vec3(.052,.045,.038),vec3(.150,.128,.098),smoothstep(.48,.72,g));A*=.6+.7*g;d=nz3(p*vec3(210.,50.,210.))*.5;R=tooth?.42:.55;sp=.05;ao*=tooth?mix(.45,1.,vAO):1.;}
 else if(eye>.5){/* small, clouded, dry: a light only just comes back out of them */vec3 c=vec3(sign(p.x)*uEye.x,uEye.yz),q=normalize(p-c);float an=acos(clamp(dot(q,normalize(vec3(sign(p.x)*.35,.05,1.))),-1.,1.));
  A=mix(vec3(.036,.030,.023),vec3(.040,.041,.036),smoothstep(.75,.45,an));A=mix(A,vec3(.010),smoothstep(.34,.18,an)*.8);A*=.75+.5*v3(p*420.);float fa=max(dot(N,V),0.);em=vec3(.55,.60,.50)*pow(fa,16.)*.018;R=.38;sp=.05;ao*=.7;}
 else{
  vec2 kf=vec2(smoothstep(.0055,.0018,px),smoothstep(.0014,.0005,px))*(uFine>.5?vec2(1.):vec2(uMan,0.));float h;skP=p;vec3 pq=uMan>.5?p*1.6+5.:p;d=skN(pq,nr,kf,max(px,.0012),h);float dep=1.-vAO;
  A=skA(pq,h,vAO);if(uMan>.5)A*=mix(.68,1.,max(smoothstep(1.00,1.22,p.y),smoothstep(.72,.45,p.y)));A=mix(vec3(dot(A,vec3(.34))),A,.72)*vec3(.74,.755,.72);/* ashen: no warmth of living skin, its skull stands out against it */R=.88+.1*v3(p*40.);
  if(uMan>.5)sin_*=.75*smoothstep(.34,.60,fb(p*19.));
  if(sin_>.01){/* dried sinew: dark cords */float s=v3(vec3(p.x*95.,p.y*13.,p.z*95.)+fb(p*9.)*2.);vec3 S=mix(vec3(.034,.021,.016),vec3(.112,.074,.050),smoothstep(.35,.8,s));A=mix(A,S,sin_*.85);if(uMan>.5)A*=mix(1.,.62,sin_);d+=nz3(vec3(p.x*110.,p.y*16.,p.z*110.))*.7*sin_;R=mix(R,.68,sin_);}
  if(bon>.01){/* bone: where the hide over it is worn through it is bare, brown at the edges; never everywhere */float wr=smoothstep(.43,.56,fb(p*13.+21.)+.10*vHd+.10*bon-.12*dep),ck=smoothstep(.86,1.,1.-abs(v3(mix(vec3(p.x*70.,p.y*11.,p.z*70.),vec3(p.x*70.,p.y*70.,p.z*11.),step(.5,vHd))+v3(p*16.)*1.6)*2.-1.))*smoothstep(.45,.7,v3(p*19.+2.)),b=bon*wr;vec3 B=mix(vec3(.245,.212,.155),vec3(.130,.094,.058),smoothstep(.35,.70,fb(p*22.+3.)))*(1.-.55*ck)*(.75+.4*v3(p*170.));A=mix(A,mix(vec3(.060,.040,.028),B,smoothstep(.15,.6,b)),smoothstep(.02,.35,b));d*=1.-.6*b;R=mix(R,.62,b);sp=mix(sp,.045,b);}
  if(cav>.01){/* inside: nothing but the dark, a little dried stuff on the walls */float s=fb(p*vec3(18.,9.,18.));A=mix(A,vec3(.0105,.0075,.0065)*(.5+1.2*s),cav);ao*=mix(1.,.30,cav);R=mix(R,.95,cav);sp*=1.-.8*cav;}
  if(gum>.01){A=mix(A,vec3(.040,.022,.017)*(.5+v3(p*80.)),gum);R=mix(R,.62,gum);ao*=mix(1.,.6,gum);}
  if(roo>.01){float s=v3(vec3(p.x*70.,p.y*24.,p.z*70.));A=mix(A,mix(vec3(.040,.029,.018),vec3(.098,.076,.050),s),roo);d=mix(d,nz3(p*90.)*.8,roo);R=mix(R,.92,roo);}
  /* earth and rotten leaves dried onto its hands and feet, and on what is up when it goes on all fours; dull moss up there */
  {float lo=smoothstep(.75,.15,p.y+.35*(fb(p*7.)-.5)),upw=smoothstep(.25,.8,-nr.z)*smoothstep(1.2,1.7,p.y),e=clamp(max(lo*.85,upw*smoothstep(.42,.62,fb(p*6.+31.))),0.,1.)*(1.-cav)*(1.-.5*ker);A=mix(A,vec3(.046,.034,.023)*(.6+.8*v3(p*60.)),e*.8);
   float ms=upw*smoothstep(.56,.68,fb(p*8.+51.))*(1.-cav);A=mix(A,vec3(.030,.031,.017)*(.5+v3(p*190.)),ms*.8);d+=nz3(p*160.)*.9*ms*kf.x;}
  if(uMan>.5&&p.y>1.55&&p.z>.06){/* what is left of a face: dark where it sank in, and one crooked seam, grown together in places */
   float s=smoothstep(.0235,.007,length(vec2(abs(p.x)-.0315,(p.y-1.6650)*1.1))+.007*(v3(p*70.)-.5)),my=p.y-1.5985-.0022*sin(p.x*95.+1.)+abs(p.x)*.13-.0030-.0022*(v3(vec3(p.x*230.,1.,4.))-.5),ln=smoothstep(.0019+px,.0004,abs(my))*smoothstep(.049,.040,abs(p.x-.004))*mix(.35,1.,smoothstep(.30,.42,v3(vec3(p.x*150.,2.,7.))));
   A*=(1.-.95*s)*(1.-.93*ln)*(1.-.40*smoothstep(.012,.0,abs(my))*smoothstep(.052,.036,abs(p.x)));ao*=1.-.5*s;}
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
${SKIN_NOISE}
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){if(uFm<1.&&v3(vR*9.)>uFm)discard;float zf=lin(gl_FragCoord.z);if(zf>lin(texture(uDp,gl_FragCoord.xy/uRs).r)+.16+zf*.004)discard;
 float head=clamp(vHd,0.,1.),h=(.5+.08*head)*(.70+.30*abs(dot(normalize(vN),normalize(uCam-vP))))*(.75+.5*v3(vR*5.));o=vec4(h*mix(uHeat.y,uHeat.x,head)*uHeat.w,0.,0.,1.);if(uHeat.w<0.)o=${echoOut('-uHeat.w', 'normalize(vN)')};}`;

/* the programs: SKNP pass -> the program.
   step 1 hands them to the driver, step 2 waits for them: what lies between is time it can use */
const SKNP = new Map(), SKNQ = {};
function skinPrograms(step) {
  const low = Q === QUAL.low ? 'LOWQ' : '', a2c = Q.ms ? 'A2C' : '';
  if (step == 1) { SKNP.clear(); const vs = skinVS(CHNB), fs = skinFS(); SKNQ.ch = progStart(vs, fs, [low, a2c].filter(Boolean).join()); SKNQ.chD = progStart(vs, fs, 'DEPTH'); return }
  SKNP.set(PR.ch, progDone(SKNQ.ch)); SKNP.set(PR.chD, progDone(SKNQ.chD));
}
function skinOf(P) { let F = SKNP.get(P); if (!F && P === PR.chH) SKNP.set(P, F = prog(skinVS(CHNB), skinHeatFS())); if (!F && P === PR.chM) SKNP.set(P, F = prog(skinVS(CHNB), skinFS(), 'MASK')); return F }
