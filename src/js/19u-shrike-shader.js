/* ===== The Shrike: its surface and its wings' (docs/work/shrike-body.md) =====
   The body uses the Skinwalker's vertex shader (19x skinVS: the same vertices) with a surface of its own: black wet skin drawn
   tight over bone and cord, scarred, gone in places down to raw flesh; the head mostly bare skull; horn at beak and claws with old
   blood on it, scales on fingers and feet, a cold point of light in each eye pit. The wings are one
   changing mesh in the world (19v) with a small program: skin thin enough that a light behind it comes through red, with the
   veins and the finger bones dark in it, worn through in places, torn along the edge. */
const shrFS = () => `in vec3 vP,vN,vR,vX,vY,vA;in vec4 vG,vU,vK;in float vAO,vHd;out vec4 o;
uniform float uCard,uBlood,uRw,uTint,uFine;uniform sampler2D uHairT;uniform vec4 uSee[3];
#define EDGE_K 2.6
${LIT}${GLN}${SKIN_NOISE}
vec3 nz3(vec3 p){return vec3(v3(p),v3(p+3.1),v3(p+7.7))-.5;}
/* the skin's relief in metres: fine folds across the limbs, wrinkles, pores. kf: how much of the finer nets a pixel can hold */
float hH(vec3 p,vec2 kf){float w=fb(p*7.),r=abs(v3(vec3(p.x*17.,p.y*46.,p.z*17.)+w*4.)-.5),h=(w-.5)*.005-.0006*smoothstep(.12,.0,r);
 {float s=1.-abs(v3(vec3(p.x*46.,p.y*8.,p.z*46.)+w*2.)*2.-1.);h+=.0017*(s*s-.33);}
 if(kf.x>0.){float k=1.-abs(v3(p*vec3(95.,130.,95.)+w*6.)*2.-1.);h-=(.0008*k*k*k+.0007*v3(p*88.))*kf.x;}if(kf.y>0.)h+=.0005*v3(p*340.)*kf.y;return h;}
vec3 hN(vec3 p,vec3 n,vec2 kf,float e,out float h0){vec3 a=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(n,a);h0=hH(p,kf);return -((hH(p+a*e,kf)-h0)*a+(hH(p+b*e,kf)-h0)*b)/e;}
vec3 toW(vec3 v){return vX*v.x+vY*v.y+cross(vX,vY)*v.z;}
void main(){vec3 p=vR;
 for(int i=0;i<3;i++){if(uSee[i].w<=0.)continue;float e=(1.-dot(normalize(vP-uCam),uSee[i].xyz))/uSee[i].w;if(e<1.){float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));if(n>mix(.2,1.,smoothstep(.3,1.,e)))discard;}}
 float hA=1.,rid=0.,str=0.;
 if(uCard>.5){vec2 uv=vec2((floor(vU.z*3.+.5)+clamp(vU.x,.01,.99))*.25,vU.y);vec4 t=texture(uHairT,uv);vec2 dx=dFdx(uv*512.),dy=dFdy(uv*512.);float lod=.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6);
  hA=t.a*(1.+max(0.,lod)*.35);if(vU.y>.62+.42*fract(t.g*3.1+vU.w*7.7))hA=0.;
#ifdef A2C
  if(hA<.12)discard;
#else
  if(hA<.45)discard;
#endif
  hA=clamp((hA-.12)/.5,0.,1.);rid=t.g;str=t.r;}
#ifdef DEPTH
#elif defined(MASK)
 o=vec4(1);
#else
 vec3 Ng=normalize(vN),V=normalize(uCam-vP),A,em=vec3(0),d=vec3(0);float ao=mix(.22,1.,vAO),R=.6,sp=.045,tr=0.;
 if(uCard>.5){A=mix(vec3(.0035,.0035,.004),vec3(.015,.014,.0145),fract(rid*7.3+vU.w))*(.45+.8*str)*mix(.6,1.1,vU.y);Ng=normalize(Ng+V*.45);
  o=vec4(lit(vP,Ng,Ng,A*(1.-.3*uRw),.6,ao*mix(.6,1.,vU.y),.2,.03),hA);return;}
 if(!gl_FrontFacing)Ng=-Ng;vec3 N=Ng,nr=normalize(vec3(dot(Ng,vX),dot(Ng,vY),dot(Ng,cross(vX,vY))));
 float px=length(fwidth(p))*.7,cord=smoothstep(.35,.8,vG.x),bon=smoothstep(.0,1.,vG.y),cav=smoothstep(.25,.75,vG.z),gum=smoothstep(.3,.7,vK.x)*(1.-cav),eye=smoothstep(.45,.6,vK.y),ker=smoothstep(.4,.6,vK.z),q=fb(p*13.+5.),f=fb(p*4.5+11.);
 vec3 hp=p-vec3(0.,${SHRJ.hea[1].toFixed(4)},${SHRJ.hea[2].toFixed(4)});float bk=vHd*smoothstep(.115,.150,hp.z);/* how far out along the beak */
 float scl=smoothstep(.62,.50,p.y);scl*=1.-smoothstep(.30,.36,abs(p.x))*smoothstep(.52,.60,p.y);/* fingers and feet */
 if(ker>.5){/* beak, teeth, claws: horn. Nearly black at the root, the colour of old bone where it is worn, cracked along it */
  bool tooth=vG.y>.5;float g=fb(vHd>.5?p*vec3(120.,120.,26.):p*vec3(130.,30.,130.)),wn=vHd>.5?smoothstep(.43,.20,hp.z+.12*(q-.5)):smoothstep(.45,.75,g);
  A=mix(vec3(.020,.017,.016),vHd>.5?vec3(.215,.180,.125):vec3(.150,.122,.083),wn*(.50+.50*smoothstep(.3,.65,g)));A*=.62+.55*g;
  float ck=smoothstep(.80,1.,1.-abs(v3(vHd>.5?vec3(p.x*230.,p.y*230.,p.z*17.):vec3(p.x*190.,p.y*20.,p.z*190.))*2.-1.));A*=1.-.16*ck*uFine;R=.38;sp=.06;
  if(tooth){A=mix(vec3(.085,.040,.022),vec3(.330,.270,.170),smoothstep(.30,.62,fb(p*vec3(60.,22.,60.)+4.)))*(.7+.5*g);R=.22;sp=.09;}
  /* old blood, dried black and thick at the hook, along the edge it tears with and at the roots of the teeth; on the claws from their points up */
  {float w=vHd>.5?max(smoothstep(.34,.45,hp.z),smoothstep(-.012,-.050,hp.y)*.9)+.55*(fb(p*vec3(34.,13.,34.)+2.)-.5)*2.:.35+1.5*(fb(p*23.+2.)-.5),b=smoothstep(.40,.70,w)*(tooth?.55:.88);A=mix(A,mix(vec3(.0085,.0042,.0036),vec3(.030,.0058,.0044),smoothstep(.50,.80,fb(p*55.+9.))),b);R=mix(R,.30,b);}
  d=nz3(vHd>.5?p*vec3(190.,190.,40.):p*vec3(210.,46.,210.))*(tooth?.15:.55);d*=uFine;ao=mix(ao,1.,.15);}
 else if(eye>.5){/* a wet black ball, and in the middle of it, wherever one stands, a point of cold light */float fa=max(dot(N,V),0.);A=vec3(.0015,.0018,.0022);em=vec3(.60,.84,1.)*(.0015+.012*pow(fa,9.)+3.0*pow(fa,110.));R=.30;sp=.025;ao=.5;}
 else{
  vec2 kf=vec2(smoothstep(.0050,.0016,px),smoothstep(.0014,.0005,px))*uFine;float h;d=hN(p,nr,kf,max(px,.0012),h);
  /* black and wet, dead grey where the blood has sunk out of it, paler where bone pushes from under it */
  float wt=v3(p*11.+17.);A=mix(vec3(.0036,.0034,.0038),vec3(.0125,.0112,.0115),smoothstep(.32,.72,f));A=mix(A,vec3(.027,.0225,.0205),smoothstep(.55,.76,q)*.55);/* (a torch close by makes three times as much of this: any lighter and it is a thing of wood and leather) */A*=.55+.75*q;A*=mix(1.,.30,smoothstep(-.0010,-.0042,h));A*=mix(.30,1.,smoothstep(.15,.85,vAO));R=mix(.66,.42,smoothstep(.35,.65,wt));sp=mix(.012,.034,smoothstep(.35,.65,wt));
  /* veins standing up under it, black. (Here and below: what would not be seen is not worked out. Noise is what a slow graphics card spends its time on) */
  if(bon<.95){float w=fb(p*9.+40.),v=1.-abs(v3(vec3(p.x*21.,p.y*7.,p.z*21.)+w*3.)*2.-1.);v=smoothstep(.86,.985,v)*smoothstep(.38,.58,v3(p*5.+8.));A=mix(A,vec3(.0030,.0018,.0026),v*.6*(1.-bon));}
  /* where the skin has gone: raw flesh, in strings along the limb */
  float raw=0.;if(vHd<.99&&scl<.99)raw=.85*smoothstep(.635,.685,fb(p*vec3(8.5,5.,8.5)+31.)+.030*v3(p*60.))*(1.-vHd)*(1.-scl);if(raw>.005){vec3 F=mix(vec3(.0040,.0012,.0011),vec3(.0165,.0036,.0028),smoothstep(.30,.75,v3(vec3(p.x*120.,p.y*17.,p.z*120.)+q*3.)));A=mix(A,F,raw*(1.-.5*bon));R=mix(R,.28,raw);sp=mix(sp,.055,raw);}
  /* scars: long pale seams, healed badly */
  if(vHd<.99){float s1=abs(v3(vec3(p.x*5.+p.y*8.,p.y*2.6-p.x*3.,p.z*5.)+q*.5)-.5),s2=abs(v3(vec3(p.y*9.-p.x*4.,p.z*6.+p.y*2.,p.x*4.)+27.+q*.5)-.5),s=max(smoothstep(.020,.006,s1)*smoothstep(.50,.66,v3(p*3.3+2.)),smoothstep(.018,.006,s2)*smoothstep(.52,.68,v3(p*3.1+9.)));A=mix(A,vec3(.062,.046,.040)*(.5+.8*v3(p*130.)),s*.6*(1.-raw)*(1.-vHd));}
  if(cord>.01){float s=v3(vec3(p.x*90.,p.y*12.,p.z*90.)+q*2.);A=mix(A,mix(vec3(.0045,.0021,.0020),vec3(.0175,.0070,.0056),smoothstep(.35,.8,s)),cord*.72);d+=nz3(vec3(p.x*105.,p.y*15.,p.z*105.))*.55*cord*uFine;R=mix(R,.34,cord);}
  if(bon>.01){/* bone: the skin over it stretched thin and pale, and worn through to it here and there. The skull is bare but for some black rags of skin behind */
   float bn=bon;bon*=smoothstep(.10,.62,bn+.55*(fb(p*26.)-.5));float wr=0.;if(vHd<.99)wr=.72*smoothstep(.55,.68,fb(p*15.+21.));if(vHd>.01)wr=mix(wr,smoothstep(.40,.50,fb(p*21.+5.)+.46*smoothstep(-.060,.060,hp.z)-.10),vHd);
   vec3 B=vec3(0);if(wr>.01&&bon>.01){B=mix(vec3(.185,.155,.108),vec3(.048,.033,.022),smoothstep(.36,.66,.5*fb(p*24.+3.)+.5*fb(p*vec3(60.,60.,22.)+8.)))*(.70+.45*v3(p*170.));B*=mix(.16,1.,smoothstep(.25,.95,vAO));B*=mix(.62,1.,vHd);{/* the seams of the skull, and cracks */float s=abs(v3(p*vec3(38.,38.,24.)+q*3.)-.5);B*=mix(.30,1.,smoothstep(.004,.020,s+.02*(1.-vHd)));B*=.72+.40*smoothstep(.30,.60,v3(p*95.));}B=mix(B,vec3(.030,.0070,.0052),smoothstep(.54,.68,fb(p*vec3(15.,9.,15.)+13.))*.65);}
   A=mix(A,mix(mix(vec3(.022,.018,.0165),vec3(.042,.035,.032),vHd)*(.45+.75*q),B,wr),bon*.9);d*=1.-.35*bon;R=mix(R,mix(.46,.56,wr),bon);sp=mix(sp,mix(.018,.040,wr),bon);raw*=1.-bon;}
  /* in between its ribs, where the flesh has gone: dark and wet all the way in */
  if(vHd<.99){float y=p.y-1.28,rc=mix(.110,.142,clamp(y/.27,0.,1.))-length(vec2(p.x*.91,p.z+.08)),k=smoothstep(.006,.022,rc)*step(0.,y)*step(y,.30)*(1.-vHd)*(1.-bon);if(k>.005){A=mix(A,vec3(.0085,.0018,.0016)*(.4+1.2*v3(p*40.)),k);R=mix(R,.22,k);ao*=mix(1.,.45,k);}}
  if(scl>.01){/* scales, ringed round the fingers and toes */vec3 c=vor(vec2(atan(nr.x,nr.z)*3.2,p.y*62.+p.z*34.),vec2(997.));float e=mix(.62,smoothstep(.02,.16,c.y-c.x),smoothstep(.006,.0018,px));A=mix(A,mix(vec3(.004,.004,.0045),vec3(.021,.019,.0175)*(.35+.9*c.z),e),scl*(1.-bon*.5)*.9);d+=nr*0.+(e-.5)*.0*nr;R=mix(R,.48,scl*e);ao*=mix(1.,.6+.4*e,scl);}
  if(cav>.01){A=mix(A,vec3(.0050,.0026,.0026),cav);ao*=mix(1.,.20,cav);R=mix(R,.9,cav);}
  if(gum>.01){/* the inside of its mouth: raw and wet */A=mix(A,vec3(.040,.0060,.0060)*(.35+v3(p*80.))*mix(.25,1.,smoothstep(.02,.16,hp.z)),gum);R=mix(R,.28,gum);sp=mix(sp,.10,gum);ao*=mix(1.,.6,gum);tr=.2*gum;}
  /* the horn of the beak runs out into the skin */if(vHd>.5){float t=hp.z<.075?0.:smoothstep(.105,.165,hp.z+.05*(fb(p*24.)-.5));if(t>.005)A=mix(A,mix(vec3(.020,.018,.018),vec3(.195,.162,.112),fb(p*vec3(120.,120.,26.)))*(.6+.7*q),t*.9);R=mix(R,.42,t);}
  /* the soft hollow round the eyes, black */if(vHd>.5){float r=length(vec3(abs(hp.x),hp.yz)-vec3(${SHR_EYE.map(v => v.toFixed(4)).join()}));A*=mix(.06,1.,smoothstep(.026,.050,r+.014*(q-.5)));}
 }
 A*=uTint*mix(.72,1.,max(vHd,max(ker,bon)));
 if(uBlood>=.01){float bl=smoothstep(.98-uBlood*.5,1.04-uBlood*.42,fb(p*8.+3.)*.8+fb(p*31.)*.22);A=mix(A,vec3(.036,.0032,.0024)*(.6+.8*v3(p*30.)),bl*.92*(1.-eye));R=mix(R,.40,bl);sp=mix(sp,.05,bl);}
 {vec3 w=toW(d);w-=Ng*dot(w,Ng);float l=length(w);w*=min(1.,1.0/max(l,1e-4));N=normalize(Ng+w*.95);}
 if(uRw>.004){float k=smoothstep(0.,.3,uRw*1.35-.3*(1.-clamp(N.y*.5+.5,0.,1.))-.28*fb(p*5.+2.));A*=1.-.32*k*(1.-eye);R=mix(R,min(R,.36),k);sp=mix(sp,max(sp,.09),k);}
 if(uRw<-.004){float k=smoothstep(.62,.86,N.y*.62+fb(p*7.+3.)*.5+(-uRw-.5)*.42)*smoothstep(0.,.25,-uRw)*(1.-eye);A=mix(A,vec3(.24,.26,.29),k);R=mix(R,.8,k);}
 float ri=pow(1.-abs(dot(Ng,V)),3.2);em+=vec3(.42,.46,.55)*uAmU*ri*.22*ao*(1.-cav);
 o=vec4(lit(vP,N,Ng,A,R,ao,tr,sp)+em,1.);
#endif
}`;

/* ---------- the wings. wP: where (the world), wN: which way it faces; wQ: its place on the skin laid flat, in metres;
   wM: how far to the edge (1 = .3 m), 0 skin .5 finger 1 its claw, how near a finger, how much light gets to it ---------- */
const SHRWV = 28;
const shrWingVS = `layout(location=0)in vec3 wP;layout(location=1)in vec4 wN;layout(location=2)in vec2 wQ;layout(location=3)in vec4 wM;uniform mat4 uVP;out vec3 vP,vN;out vec2 vQ;out vec4 vM;
void main(){vP=wP;vN=wN.xyz;vQ=wQ;vM=wM;gl_Position=uVP*vec4(wP,1.);}`;
const SHR_WORN = `
/* where the skin is gone: below 0. Ragged along the edge, slit from it up between the fingers, worn through in a few places */
float worn(vec2 q,vec4 m){if(m.y>.25)return 1.;float e=m.x*.30,n=v3(vec3(q*8.,3.)),a=e-.085*n*n-.020*v3(vec3(q*37.,1.));float s=abs(v3(vec3(q.x*11.,q.y*1.3,7.))-.5)+.030-.100*smoothstep(.34*v3(vec3(q.x*4.,2.,9.))+.05,.0,e);a=min(a,s*.35);
 float h=fb(vec3(q*5.5,21.))+.35*m.z*m.z*m.z;a=min(a,(h-.285)*.25);h=fb(vec3(q*17.,4.))+.2*m.z;return min(a,(h-.150)*.12);}`;
const shrWingFS = () => `in vec3 vP,vN;in vec2 vQ;in vec4 vM;out vec4 o;uniform float uBlood,uRw,uTint,uFine;uniform vec4 uSee[3];
#define EDGE_K 2.
${LIT}${SKIN_NOISE}${SHR_WORN}
void main(){float w=worn(vQ,vM),aw=1.;
#ifdef A2C
 aw=clamp(w/max(fwidth(w),1e-5)+.5,0.,1.);if(aw<.1)discard;
#else
 if(w<0.)discard;
#endif
 for(int i=0;i<3;i++){if(uSee[i].w<=0.)continue;float e=(1.-dot(normalize(vP-uCam),uSee[i].xyz))/uSee[i].w;if(e<1.){float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));if(n>mix(.2,1.,smoothstep(.3,1.,e)))discard;}}
#ifdef DEPTH
#elif defined(MASK)
 o=vec4(1);
#else
 vec2 q=vQ;vec3 V=normalize(uCam-vP),N=normalize(vN),A;if(dot(N,V)<0.)N=-N;float ao=mix(.3,1.,vM.w),R,sp,thin=0.,px=length(fwidth(q)),fin=vM.y;vec3 Ng=N;
 if(fin>.75){A=mix(vec3(.022,.017,.015),vec3(.14,.115,.080),v3(vec3(q*90.,3.)));R=.42;sp=.06;}
 else if(fin>.25){float g=v3(vec3(q.x*300.,q.y*24.,3.)),j=v3(vec3(q*vec2(20.,60.),1.));A=mix(vec3(.009,.0065,.006),mix(vec3(.030,.021,.018),vec3(.170,.140,.096),smoothstep(.42,.58,fb(vec3(q*vec2(9.,5.),33.)))),g*.55+.45*j);/* (bare bone in places, the rest dried cord) */R=.5;sp=.05;N=normalize(N+(g-.5)*.25*uFine);
  /* thinner than a dot of the screen it would be a row of bright specks: there it is as dark as the skin */{float k=smoothstep(.005,.014,px);A=mix(A,vec3(.030,.025,.027),k);sp*=1.-k;R=mix(R,.8,k);ao*=1.-.4*k;}}
 else{
  float f=fb(vec3(q*3.2,5.)),g=fb(vec3(q*14.,8.)),k1=smoothstep(.012,.003,px);
  /* veins: thick ones run out from the arm and part, finer ones make a net between them */
  vec2 u=q+.05*(vec2(v3(vec3(q*6.,1.)),v3(vec3(q*6.,9.)))-.5);float v1=1.-abs(v3(vec3(u.x*13.,u.y*1.7,2.))*2.-1.),v2=1.-abs(v3(vec3(u*17.+3.,4.))*2.-1.),v=max(smoothstep(.88,.99,v1)*.9,smoothstep(.90,.99,v2)*.65*k1);
#ifndef LOWQ
  {float v0=1.-abs(v3(vec3(u*46.+3.,6.))*2.-1.);v=max(v,smoothstep(.88,.99,v0)*.35*k1*uFine);}
#endif
  A=mix(vec3(.0016,.0013,.0014),vec3(.0062,.0043,.0040),smoothstep(.3,.7,f))*(.60+.7*g);A=mix(A,vec3(.0155,.0048,.0044),v*.45);{float r=smoothstep(.57,.64,fb(vec3(q*4.3,51.)));A=mix(A,vec3(.0125,.0066,.0054)*(.4+g),r*.6);}float ed=smoothstep(.020,.0,w);A*=1.-.55*ed;R=mix(.74,.50,g);sp=.011;
  /* fine folds between the fingers */if(k1>0.){float e=.004;vec3 a=normalize(dFdx(vP)),b=normalize(cross(N,a));float h0=v3(vec3(q.x*60.,q.y*13.,2.)),h1=v3(vec3((q.x+e)*60.,q.y*13.,2.));N=normalize(N+a*(h0-h1)*1.1*k1+b*(g-.5)*.12);}
  thin=(1.-.80*v)*(.45+.75*smoothstep(.35,.7,f))*(1.-.45*vM.z*vM.z*vM.z)*(1.-.35*ed);}
 A*=uTint*.75;float bl=smoothstep(.98-uBlood*.5,1.04-uBlood*.42,fb(vec3(q*6.,3.)))*step(.01,uBlood);A=mix(A,vec3(.036,.0032,.0024),bl*.9);thin*=1.-.7*bl;
 if(uRw>.004){A*=1.-.25*uRw;R=mix(R,.30,uRw);sp=mix(sp,.10,uRw);}if(uRw<-.004){float k=smoothstep(.55,.9,vN.y*.5+fb(vec3(q*7.,3.))*.6)*smoothstep(0.,.25,-uRw);A=mix(A,vec3(.24,.26,.29),k);thin*=1.-.8*k;}
 vec3 C=lit(vP,N,Ng,A,R,ao,0.,sp);
 /* what comes through from behind it: red and orange, darker where it is thick. (lKn has been set by lit) */
 if(thin>0.){vec3 T=vec3(.205,.046,.027)*thin*smoothstep(.45,1.,vM.w),S=vec3(0);float b=-dot(Ng,uSunD);if(b>0.)S+=uSunC*shSun(vP,-Ng)*(wxMoon(vP)+7.*uWf.z)*b*(.16+.60*pow(max(dot(-V,uSunD),0.),3.));
  for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-vP;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;L*=inversesqrt(d2);float nb=-dot(Ng,L);if(nb<=0.)continue;float at=lAt(i,d2,r);if(uLD[i].w>-1.){float c=dot(-L,uLD[i].xyz),w=uLD[i].w;at*=smoothstep(w,w+.05,c)*(.45+.55*smoothstep(w+.04,1.,c));}S+=uLC[i]*at*sqrt(nb);}
  S/=1.+.30*max(S.r,max(S.g,S.b));/* (a torch right behind it does not wash the veins out) */C+=T*S*.27;C+=T*vec3(.5,.7,1.)*(N.y<0.?uAmU:uAmD)*.06;}
 float ri=pow(1.-abs(dot(Ng,V)),3.);C+=vec3(.42,.46,.55)*uAmU*ri*.12*ao;
 o=vec4(C,aw);
#endif
}`;
/* through the heat sight: a body hotter than a person's round the heart and the great muscles of the chest, its wings hardly there */
const shrHeatFS = () => `in vec3 vP,vN,vR,vX,vY,vA;in vec4 vG,vU,vK;in float vAO,vHd;out vec4 o;uniform vec4 uHeat;uniform vec3 uCam;uniform sampler2D uDp;uniform vec2 uRs,uNF;
${SKIN_NOISE}float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){float zf=lin(gl_FragCoord.z);if(zf>lin(texture(uDp,gl_FragCoord.xy/uRs).r)+.16+zf*.004)discard;
 float ch=smoothstep(.55,.05,length((vR-vec3(0.,1.45,0.))*vec3(1.2,1.,1.))),h=(.55+.45*ch)*(.70+.30*abs(dot(normalize(vN),normalize(uCam-vP))))*(.8+.4*v3(vR*5.));o=vec4(h*mix(uHeat.y,uHeat.x,max(ch,vHd*.6))*uHeat.w,0.,0.,1.);if(uHeat.w<0.)o=${echoOut('-uHeat.w', 'normalize(vN)')};}`;
const shrWingHeatFS = () => `in vec3 vP,vN;in vec2 vQ;in vec4 vM;out vec4 o;uniform vec4 uHeat;uniform vec3 uCam;uniform sampler2D uDp;uniform vec2 uRs,uNF;
${SKIN_NOISE}${SHR_WORN}float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){if(worn(vQ,vM)<0.)discard;float zf=lin(gl_FragCoord.z);if(zf>lin(texture(uDp,gl_FragCoord.xy/uRs).r)+.16+zf*.004)discard;o=vec4(uHeat.y*uHeat.w*(vM.y>.25?.42:.26+.12*vM.z),0.,0.,1.);if(uHeat.w<0.)o=${echoOut('-uHeat.w', 'normalize(vN)')};}`;

/* the programs, by the pass they stand in for: [body, wings]. step 1 hands them to the driver, step 2 waits for them */
const SHRP = new Map(), SHRQ = {};
function shrPrograms(step) {
  const low = Q === QUAL.low ? 'LOWQ' : '', a2c = Q.ms ? 'A2C' : '', df = [low, a2c].filter(Boolean).join();
  if (step == 1) { SHRP.clear(); const vs = skinVS(CHNB), fs = shrFS(), wf = shrWingFS(); SHRQ.b = progStart(vs, fs, df); SHRQ.bD = progStart(vs, fs, 'DEPTH'); SHRQ.w = progStart(shrWingVS, wf, df); SHRQ.wD = progStart(shrWingVS, wf, 'DEPTH'); return }
  SHRP.set(PR.ch, [progDone(SHRQ.b), progDone(SHRQ.w)]); SHRP.set(PR.chD, [progDone(SHRQ.bD), progDone(SHRQ.wD)]);
}
function shrOf(P) {
  let F = SHRP.get(P); if (F) return F;
  if (P === PR.chH) F = [prog(skinVS(CHNB), shrHeatFS()), prog(shrWingVS, shrWingHeatFS())]; else if (P === PR.chM) F = [prog(skinVS(CHNB), shrFS(), 'MASK'), prog(shrWingVS, shrWingFS(), 'MASK')]; else return null;
  SHRP.set(P, F); return F;
}
