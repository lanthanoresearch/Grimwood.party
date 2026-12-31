/* Character shaders: skinned people (MakeHuman body + kit). The monster, hair and beards: 19p-fur-shader.js.
   One vertex layout for everything (see HUMV in 12-human.js). uKind picks the surface rules:
   0 the human body (clothes, hair, beards and masks are drawn from per-vertex region fields),
   1 human kit built from distance-field parts (hats, masks, scarf).
   They are functions because LIT/GLN (the shared lighting) are defined later in the script. */
const charVS = nb => `
layout(location=0)in vec3 cP;layout(location=1)in vec4 cN;layout(location=2)in vec4 cM;
layout(location=7)in vec4 cW;layout(location=8)in uvec4 cI;
layout(location=9)in vec4 cA;layout(location=10)in vec4 cB;layout(location=11)in vec4 cC;layout(location=14)in vec4 cD;
layout(location=3)in vec3 m0;layout(location=4)in vec3 m1;layout(location=5)in vec3 m2;layout(location=6)in vec3 m3;layout(location=13)in vec3 m4;
layout(location=12)in vec2 cV;/* under clothes (14d-cover): x drawn in under the cloth, y held behind it */
uniform mat4 uVP,uB[${nb}];
uniform int uKind;
/* a direction of no length stays one with no length: 0/0 is no number, and a point that is no number draws a line from
   the body to the end of the world (a hood's lining at the nostrils, owner message 375) */
vec3 nrm0(vec3 v){float l=dot(v,v);return l>1e-20?v*inversesqrt(l):vec3(0.);}
#define normalize nrm0
layout(location=15)in vec4 cF;/* near people (16b-face): where on the face's skin map, and how much of it is there */
uniform vec4 uMorph,uHair,uCover,uEx;uniform float uFace,uBr;
uniform float uBlink,uTime,uTorn;uniform vec4 uSway;
out vec3 vP,vN,vR,vT,vNr;out vec4 vA,vB,vC,vD,vM,vL;out vec4 vF;out float vAO,vHd;
${hangGLSL()}
void main(){
 /* body shape: feminine, heavy or thin, muscular; and the blink. A near person's shape is all in m0, and the others are
    what the face feels: fear, strain, lips forward */
 /* (uMorph.z: something is worn on the face, which keeps its own size from the jaw up) */
 float by=uMorph.y*(1.-uMorph.z*smoothstep(1.535,1.56,cP.y));
 vec4 mw_=uFace>.5?vec4(1.,uEx.xyz):vec4(uMorph.x,max(by,0.),max(-by,0.),uMorph.w);
 vec3 p=cP+(m0*mw_.x+m1*mw_.y+m2*mw_.z+m3*mw_.w+m4*uBlink)*1e-4;vF=cF;
 /* lids drawn together press the eye back a little (its bulge came through the lower one), and the upper lashes of a closed
    lid lie on the skin under it instead of in it */
 if(uKind==0){float Me=cM.x*255.;if(Me>.5&&Me<1.5)p.z-=.0022*smoothstep(.15,.8,max(uBlink*.8,uFace>.5?uEx.y:0.));
  else if(Me>3.5&&Me<4.5)p.z+=(.0006+.0055*clamp(cF.y,0.,1.))*smoothstep(.55,1.,uBlink);}
 /* a breath: the ribs widen and rise, under everything worn alike (16c-breath) */
 if(uBr>0.){float bw=smoothstep(1.02,1.2,cP.y)*smoothstep(1.46,1.33,cP.y)*smoothstep(.23,.16,abs(cP.x))*uBr;p+=vec3(cP.x*5.,.3,.25+.75*smoothstep(-.03,.09,cP.z))*bw;}
 vec3 n=cN.xyz;
 /* a belly turns towards the ground below its middle and up above it (12b-build-shape) */
 if(uMorph.y>0.&&uKind<2&&uFace<.5/* (a near person's own shape brings its own normals, 16b) */){float v=(cP.y-${BELLY.y.toFixed(3)})/${BELLY.s.toFixed(3)};n.y+=uMorph.y*${BELLY_TIP.toFixed(3)}*v*exp(-v*v)*max(n.z,0.)*smoothstep(.215,.05,abs(cP.x))*(uKind==1?cM.w:1.);n=normalize(n);}
 if(uKind==0&&cM.x*255.<4.5){
  /* hair, beards and coverings sit on the skin: push the surface out where they are */
  float FU=${HUMF.toFixed(4)};
  float d=uHair.x*smoothstep(-.003,.012,cA.w*FU)+uHair.y*smoothstep(-.002,.008,cB.x*FU)*(1.-cC.x)+uHair.z*cC.z;
  d+=uCover.x*.0045*smoothstep(-.004,.004,cB.z*FU)+uCover.y*.0028*step(${HUMNECK.toFixed(3)},cP.y)*smoothstep(.0,-.006,cB.w*FU);
  p+=n*d;
 }
 p-=n*cV.x*${COV_T.toFixed(3)};
 /* limbs (for cuts and severed parts) and how much of this is head */
 vec4 L=vec4(0);float hd=0.;mat4 m=mat4(0);
 for(int k=0;k<4;k++){uint b=cI[k];float w=cW[k];
  /* which limb, by the bone it really hangs on (the halves of a torn body part their arms by this) */
  if(b==5u||b==6u||b==7u||(b>=18u&&b<33u))L.x+=w;else if(b==8u||b==9u||b==10u||b>=33u)L.y+=w;else if(b>=11u&&b<=13u)L.z+=w;else if(b>=14u&&b<=16u)L.w+=w;
  if(b==4u||b==17u)hd+=w;else if(b==3u)hd+=.35*w;
  /* torn in two: each half is drawn with its own bones only, right up to the tear (a triangle across it, cloth above all,
     would be stretched from one half to the other) */
  if(uTorn>.5){if(b==0u||(b>=11u&&b<=16u))b=1u;}else if(uTorn<-.5){if(b>0u&&(b<11u||b>16u))b=0u;}
  m+=uB[b]*w;}
 vec4 P=m*vec4(p,1.);vN=normalize(mat3(m)*n);
 /* cloth that hangs falls from where it is held (13b-hang) */
 if(uKind==1&&cA.w!=0.){int Mk=int(cM.x*255.+.5);P.xyz=hangs(P.xyz,m,vec4((cA.xyz+cC.xyz)*${HANG.unit.toFixed(4)},cA.w/127.),Mk==17,Mk==22||Mk==23,${HANG.capes.map(m => 'Mk==' + m).join('||')},vN);}
 /* loose cloth (14b-outfit: ghillie strips, scarf ends, hems; cM.y = how loose) lifts and flutters with movement */
 if(uKind==1&&cM.y>0.){float t=cM.y*cM.y,ph=dot(cP,vec3(31.,17.,23.));int Mk=int(cM.x*255.+.5);vec3 od=normalize(mat3(m)*(Mk==22?vec3(0.,-.2,1.):n));
  P.xyz+=od*t*(.003+.03*uSway.w)*(.7+.3*sin(uTime*(7.+3.*uSway.w)+ph))-uSway.xyz*t*.004+vec3(sin(uTime*2.1+ph),0.,cos(uTime*1.7+ph*1.3))*t*.003;}
 /* nothing that swells, hangs or flutters ends far from where the bones put it; whatever does (or is no number) lies there */
 {vec3 P0=(m*vec4(cP,1.)).xyz,D_=P.xyz-P0;float q_=dot(D_,D_);if(badF(q_)||q_>4.)P.xyz=P0;}
 vec3 tr_=uKind==0?(cB.x>cA.w?normalize(vec3(sign(cP.x)*.3,-1.,.2)):normalize(cP-vec3(0.,${(HUMLAND.top-.03).toFixed(3)},${HUMLAND.zc.toFixed(3)}))):normalize(vec3(0.,-1.,-.3));if(uKind==0&&cM.x*255.>1.5&&cM.x*255.<3.5)tr_=vec3(0.,0.,1.);/* (in the mouth: which way the face looks) */vT=mat3(m)*tr_;vNr=n;
 vP=P.xyz;vR=cP;vAO=cN.w;vM=cM;vA=cA;vB=cB;vC=cC;vD=cD;vL=L;vHd=hd;gl_Position=uVP*P;
 /* depth only: a covered part of the body counts as a little further away than it is, and the scarf a little nearer,
    so where two layers meet while someone moves, the outer one is always the one seen */
 float back=cV.y*${COV_B.toFixed(3)};if(uKind==1&&cM.x*255.>21.5&&cM.x*255.<23.5)back=-.032*(1.-.9*cC.w);
 if(back!=0.&&gl_Position.w>.15){vec4 Q=uVP*vec4(P.xyz+vec3(uVP[0][3],uVP[1][3],uVP[2][3])*back,1.);gl_Position.z=Q.z/Q.w*gl_Position.w;}}`;

const charFS = () => `in vec3 vP,vN,vR,vT,vNr;in vec4 vA,vB,vC,vD,vM,vL,vF;in float vAO,vHd;out vec4 o;
uniform float uTorn,uChr/* scorched (54e) */;uniform vec3 uPal[16],uOut;uniform int uKind,uTop;uniform vec4 uCut,uPart,uHair,uCover,uLook,uEx;uniform vec4 uBrw;uniform vec3 uWet;/* 15k: wet up to this height, how wet, how dry the blood is */uniform float uBlink,uAged,uCov,uOnly,uBlood,uNose/* a nosebleed, 43b */,uHide,uFem,uRw/* how rain-soaked, 0..1 */,uLess/* less gore (80b-age): no bone, no raw flesh */;uniform vec3 uIris;uniform sampler2D uNo,uHandT,uFaceT;uniform float uHnd;uniform int uGlv;/* the gloves worn (14h) */uniform vec2 uEnds;/* x 1: the body's own boots are left off, the leg ends at the height y (14g-feet) */
/* people and monsters catch the glow from under the world (30-render: edgeLit) more than the rock does: it is what they are seen by there */
#define EDGE_K 2.6
${LIT}${GLN}
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fb(vec3 p){return v3(p)*.55+v3(p*2.1+3.)*.28+v3(p*4.3+7.)*.17;}
/* weaves and knits finer than a few pixels fade to their mean: further off they would beat against the pixels (rings
   like wood grain). FD(f): how much of a pattern of f radians per metre is left; px: metres of cloth per pixel */
float px=0.;
#define FD(f) smoothstep(.42,.16,px*(f)*.1592)
vec3 nz3(vec3 p){return vec3(v3(p),v3(p+3.1),v3(p+7.7))-.5;}
${gloveGLSL()}
const float FU=${HUMF.toFixed(4)};
/* how much eyebrow is at a point: an arch over the eye from just off the nose to past its outer corner, tallest at the
   inner end (the grown brows, 19p, have the same shape) */
float browShape(vec3 p,float fBr){float x=abs(p.x),t=clamp((x-.011)/(${(+HUMEYE.L.c.split(',')[0]).toFixed(4)}+.03-.011),0.,1.);
 float yc=${HUMLAND.eyeY.toFixed(4)}+.019+.0055*sin(3.1416*min(1.,t*1.25))-.004*smoothstep(.75,1.,t),th=mix(.0040,.0010,smoothstep(.05,.95,t))*(1.35-.35*uFem);
 return smoothstep(th,th*.55,abs(p.y-yc))*smoothstep(0.,.14,t)*smoothstep(1.,.8,t)*smoothstep(-.008,-.003,fBr);}
/* the slope of a skin map (metres per map width) as a tilt of the surface, exact however the map is stretched */
vec3 mapG(vec2 u,vec2 sl,vec3 Ng){vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(u),uy=dFdy(u);vec3 r1=cross(dy,Ng),r2=cross(Ng,dx);float dt=dot(dx,r1);
 vec3 g=-((r1*ux.x+r2*uy.x)*sl.x+(r1*ux.y+r2*uy.y)*sl.y)/(abs(dt)<1e-14?1e-14:dt);return g*min(1.,1.2/max(.001,length(g)))*smoothstep(.04,.25,dot(Ng,normalize(uCam-vP)));}/* (nothing at the very rim, where one pixel spans the whole fold) */
/* anisotropic highlight for hair: strands run along T */
vec3 hairSpec(vec3 P,vec3 T,vec3 A,float sh){vec3 V=normalize(uCam-P);vec3 o=vec3(0);
 {vec3 H=normalize(V+uSunD);float th=dot(T,H);float s=pow(max(0.,sqrt(max(0.,1.-th*th))),70.)*.05+pow(max(0.,sqrt(max(0.,1.-P2(dot(T,normalize(H+T*.25)))))),24.)*.06*length(A)*1.4;if(uSunS>.5)o+=uSunC*s*sh*wxMoon(P)*shSun(P,normalize(vN));/* only as much moon as gets through the clouds and the trees */}
 lKn(P);for(int i=0;i<uNL;i++){if(i>3)break;vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;L=normalize(L);float at=lAt(i,d2,r);vec3 H=normalize(V+L);float th=dot(T,H);float s=pow(max(0.,sqrt(max(0.,1.-th*th))),70.)*.10;o+=uLC[i]*at*s*max(0.,dot(normalize(vN),L)+.3);}
 return o;}
void main(){
 vec3 p=vR;
 /* cut and severed parts */
 {float j=(fb(p*45.)-.5)*.16;
  if(uOnly>-.5){if(vL[int(uOnly)]+j<.5)discard;}
  else for(int i=0;i<4;i++)if(uCut[i]>.5&&vL[i]+j>.5)discard;
  if(uPart.x>1.5){if(vHd+j<.5)discard;}else if(uPart.x<-1.5){if(vHd+j>.5)discard;}
  /* torn in two: arms and hands go whole with the chest (by height, the fingers that hang below the waist went with
     the legs: a spare hand lay between the halves) */
  else if(uTorn!=0.&&vL.x+vL.y>.5){if(uTorn<0.)discard;}
  else if(uPart.x!=0.&&uPart.x*(p.y+uPart.z*(fb(p*40.)-.5)-uPart.y)<0.)discard;
  if(uHide>.5&&vHd>.42)discard;}
 if(uKind==0&&uEnds.x>.5&&p.y<uEnds.y&&vL.z+vL.w>.5)discard;
 /* ghillie strips fray to ragged ends; the scarf's fringe is a comb of strands (14b-outfit; in shadows too) */
 if(uKind==1){int Mk=int(vM.x*255.+.5);
  if(Mk==17&&vD.y>0.){float e=abs(vD.x-.5)*2.;if(e>.86-.3*vD.y+.35*(v3(vec3(vD.y*24.,vM.z*60.,vD.x*3.))-.5))discard;}
  if(Mk==23){float k=fract(vD.x*11.);if(k>.62||vD.y>.62+.38*v3(vec3(floor(vD.x*11.)*3.7,2.,1.)))discard;}}
 /* the near hands (15h) take the place of the body's own from the cuff down */
 if(uHnd>.5&&uKind==0&&vM.x*255.<.5&&vA.x*FU+(fb(p*70.)-.5)*.002<=0.&&${handsGLSL()})discard;
#ifdef DEPTH
#elif defined(MASK)
 o=vec4(1);
#else
 px=length(fwidth(vR))*.8;
 vec3 Ng=normalize(vN);bool gore=!gl_FrontFacing;int M=int(vM.x*255.+.5);
 /* clothing is cloth on both sides: its back is never the inside of a wound */
 if(uKind==1&&M>=16){gore=false;if(!gl_FrontFacing)Ng=-Ng;}
 /* looking in at a hem or a cuff past the end of the covered body (14d-cover): dark lining, not a wound */
 bool lin=uKind==0&&uCov>.5&&gore;
 /* (an arm's far side is never looked at from within: held back under a cape, its near side can lie behind it, and one would
    look into the sleeve as into a black pipe) */if(lin&&vL.x+vL.y>.5)discard;
 if(lin){gore=false;Ng=-Ng;}
 /* a whole person has no open wound: an inside seen there (a tiny fold of the far, coarse body) is just more cloth */
 if(gore&&uKind==0&&uPart.x==0.&&uOnly<0.&&dot(uCut,vec4(1.))<.5){gore=false;Ng=-Ng;}
 vec3 N=Ng,gN=Ng;
 vec3 A=vec3(.1);float R=.8,sp=.045,ao=mix(.3,1.,vAO),tr=0.;vec3 em=vec3(0),g=vec3(0),xs=vec3(0);
 bool skin=false;float wet=0.,undR=0.;
 if(uKind==0){
  float fJ=vA.x*FU,fP=vA.y*FU,fB=vA.z*FU,fS=vA.w*FU,fBe=vB.x*FU,fBr=vB.y*FU,fC=vB.z*FU,fE=vB.w*FU;
  float lips=vC.x,lid=vC.y,mous=vC.z,nail=vC.w,ear=vM.y,face=vM.z,cav=vM.w,mouth=vD.x;
  ao*=mix(.55,1.,cav);
  if(M==1){/* eye: sclera, iris, pupil from the direction off the eye's axis */
   bool lf=p.x>0.;vec3 ec=lf?vec3(${HUMEYE.L.c}):vec3(${HUMEYE.R.c});vec3 ax=normalize((lf?vec3(${HUMEYE.L.ax}):vec3(${HUMEYE.R.ax}))+vec3(uLook.x*(lf?1.:1.),uLook.y,0.));
   vec3 d=normalize(p-ec);float an=acos(clamp(dot(d,ax),-1.,1.));vec3 t=normalize(cross(ax,vec3(0,1,0))),b=cross(t,ax);float az=atan(dot(d,b),dot(d,t));
   float IR=.43,PR=.115+.04*uLook.z;
   vec3 scl=vec3(.36,.312,.272)*(1.-.45*smoothstep(.5,1.25,an));{float ic=smoothstep(.0065,.0125,(lf?ec.x-p.x:p.x-ec.x));scl=mix(scl,vec3(.27,.105,.085),ic*.8);}/* (pink in the inner corner) */scl=mix(scl,vec3(.55,.20,.17),smoothstep(.5,.8,v3(vec3(az*9.,an*14.,1.)))*smoothstep(1.,1.7,an)*.5);
   float fib=v3(vec3(az*28.,an*9.,3.))*.6+v3(vec3(az*60.,an*30.,7.))*.4;
   vec3 iri=uIris*(.55+.9*fib);iri=mix(iri,uIris*1.6+vec3(.04,.03,0),smoothstep(.32,.18,an)*.6);iri*=1.-.8*smoothstep(IR-.13,IR+.01,an);
   A=mix(scl,iri,smoothstep(IR+.02,IR-.02,an));A=mix(A,vec3(.004),smoothstep(PR+.02,PR-.01,an));
   /* the lids and the lashes over it keep the top and the corners of the eye in shade; a wet line lies along the lower lid */
   float up=smoothstep(.0015,.0085,p.y-ec.y)*(1.-.45*uEx.x);ao=mix(.35,1.,vAO)*(1.-.66*up);A*=1.-.55*up;A*=1.-.35*smoothstep(-.003,-.0075,p.y-ec.y);
   R=.06;sp=mix(.35,1.,smoothstep(IR+.12,IR-.05,an));}
  else if(M==2||M==3){/* the inside of the mouth. What light gets in comes from in front, past the lips: it is turned that way (from the
       side it lit one half of the teeth blue and the other yellow), and there is as much of it as the mouth is open */
   vec3 fw=normalize(vT);float op=smoothstep(.02,.40,max(uEx.w,uEx.y*.55)),bk=smoothstep(.034,.008,abs(p.x)),in_=mix(.10,1.,op)*bk;Ng=normalize(mix(fw,Ng*(dot(Ng,fw)<0.?-1.:1.),.34));N=gN=Ng;
   if(M==2){/* teeth, one by one: how far along the row, which tooth that is, and how far from its middle */
    bool ut=vM.y>.5;vec2 e=vec2(p.x/.035,(p.z-.0990)/.0480);float th=atan(abs(e.x),max(e.y,1e-3)),s=(.035*th+.00273*th*th*th)*(ut?1.:1.18);
    float a0=0.,a1=.0084,id=0.;if(s>a1){a0=a1;a1=.0150;id=1.;}if(s>a1){a0=a1;a1=.0226;id=2.;}if(s>a1){a0=a1;a1=.0297;id=3.;}if(s>a1){a0=a1;a1=.0367;id=4.;}if(s>a1){a0=a1;a1=.0470;id=5.;}if(s>a1){a0=a1;a1=.0570;id=6.;}
    float w=(a1-a0)*.5,u=(s-a0)/w-1.,ed=ut?${(1.5989 - .0036).toFixed(4)}:${(1.6041 - .0012).toFixed(4)},h=(ut?p.y-ed:ed-p.y)*1000.;/* mm from the biting edge */
    float h1=v3(vec3(id*7.3+(p.x>0.?3.:0.),ut?1.5:9.5,uAged*3.)),au=abs(u),gap=smoothstep(1.,.86,au);
    /* corners rounded at the edge, no two quite as long */
    if(h<(h1*.35+(id==1.?.5:0.))+1.1*smoothstep(.62,1.,au)*(id>2.5?1.6:1.))discard;
    float gumY=(ut?8.6:7.4)+h1*.7-2.3*au*au;/* the gum rises to a point between two teeth */float gum=smoothstep(gumY-.35,gumY+.25,h);
    A=mix(vec3(.56,.505,.405),vec3(.50,.415,.285),clamp(uAged*.8+h1*.35,0.,1.))*(.92+.16*h1);A*=mix(1.,.86,smoothstep(3.,8.,h));A=mix(A,A*vec3(.86,.90,.96),smoothstep(1.7,.4,h)*.5);
    A*=mix(.40,1.,gap);A=mix(A,vec3(.30,.105,.095)*(.85+.3*v3(p*700.)),gum);
    g=normalize(cross(fw,vec3(0.,1.,0.)))*(p.x>0.?-1.:1.)*u*.55*(1.-gum)*(-1.);R=mix(.24,.34,gum);sp=.09;
    /* behind the lip and further back it is dark */
    A*=in_*(ut?mix(.55,1.,smoothstep(11.,3.,h)):mix(.45,1.,smoothstep(7.,1.5,h)));ao*=in_;sp*=in_;}
   else{/* the tongue: soft, a line down its middle, paler towards the tip, dark at the sides and at the root */
    in_=mix(.05,.75,op)*smoothstep(.0185,.0085,abs(p.x))*smoothstep(.078,.128,p.z);
    A=mix(vec3(.23,.070,.062),vec3(.33,.125,.110),smoothstep(.10,.13,p.z))*(.82+.36*v3(p*1300.))*(1.-.35*exp(-P2(p.x/.0014)));A*=in_;ao*=in_;R=.38;sp=.07*in_;g=nz3(p*1500.)*.5;}}
  else if(M==4){bool far_=false;/* lashes: vF.x along the lid (a tenth of a metre), vF.y root to tip; single hairs, drawn together in little points */
   if(vF.y+vF.x<=0.)discard;float q=vF.x*(uFem>.5?290.:230.),id=floor(q),h1=v3(vec3(id*3.71,1.5,.5)),h2=v3(vec3(id*5.13,7.5,.5)),y=vF.y;
   bool low=p.y<${HUMEYE.L.c.split(',')[1]}-.001;/* (further off than single hairs can be told apart they are one soft dark line along the lid, or they broke up into dots) */
   {float fq=fwidth(q),cl=smoothstep(.6,.95,uBlink);
    /* a closed lid: its lashes point down at the cheek and are seen from their ends, a thin soft line that thins out at the corners */
    if(cl>.5){if(low||y>max(.16+.05*v3(vec3(q*.35,3.,1.)),fwidth(y)*.7))discard;A=mix(uPal[6]*.3,uPal[0]*.34,.6);R=.7;sp=.01;ao=.8;far_=true;}
    else if(fq>.55){if(low&&fq>.9||y>max((low?.05:uFem>.5?.30:.20)*(.75+.5*v3(vec3(q*.12,3.,1.))),fwidth(y)*.8))discard;A=uPal[6]*.25+vec3(.008);R=.7;sp=.01;ao=.8;far_=true;}}
   if(!far_){float c=.5+(h1-.5)*.5+(h2-.5)*.9*y,w=(.24-.22*y)*(.6+.6*h2);w=max(w,fwidth(q)*.22*(1.-y));
   if(abs(fract(q)-c)>w||low&&h2<.35||y>(low?.18:uFem>.5?.55:.34)+.3*h1)discard;A=uPal[6]*.2+vec3(.006);R=.55;sp=.02;ao=.8;}}
  else if(M==5){/* a hand from close by (15h-near-hands): vC holds where it is on the skin map, two bytes a coordinate */
   skin=true;ao=vAO;vec2 u=(vC.xz*256.+vC.yw)*(255./65535.);float pal=vM.y,nl=vD.w;
   vec3 h=texture(uHandT,vec2(u.x,u.y*.5)).xyz,k=texture(uHandT,vec2(u.x,u.y*.5+.5)).xyz*2.;
   /* the inside of a hand is paler and pinker, most of all on dark skin; so are the nails */
   vec3 b=uPal[0];float dk=1.-smoothstep(.05,.30,dot(b,vec3(.33)));
   b=mix(b,mix(b,vec3(.40,.235,.165),.22+.28*dk),max(pal*.9,smoothstep(.4,.65,nl)*.8));k=mix(vec3(1.),k,mix(1.,.75,dk));
   /* creases are folds in the shade, not cuts: brown, and no redder than the skin beside them; knuckles only a little redder */
   {float cr=smoothstep(.86,.52,k.g);k=mix(k,vec3(.88,.79,.76),cr*mix(.55,.80,pal));}
   A=b*k*(.93+.14*fb(p*60.));
   /* the slope of the skin, from texture space to the surface (exact however the map is stretched) */
   g=mapG(u,(h.xy*2.-1.)*.256,Ng)*(1.-.3*uFem)*(1./.6);
   g+=nz3(p*1500.)*.10*(1.-nl)*FD(9000.);
   ao*=smoothstep(-.1,.5,h.z);
   R=mix(.52,.30,smoothstep(.45,.7,nl));sp=mix(.045,.12,smoothstep(.45,.7,nl));tr=.5;}
  else{
   float ns=(fb(p*70.)-.5)*.004;int surf=0;
   /* the shirt has a round neck with a knitted band: up to the foot of the neck, with a clean edge (the baked edge ran
      from shoulder to shoulder in a zigzag and left the collarbones bare) */
   float fz=smoothstep(-.005,.035,p.z),n1=length(vec2(p.x,(p.z-.008)*.92))-.0745-1.1*fz*max(0.,p.y-1.468)*smoothstep(.085,.045,abs(p.x)),n2=(mix(1.503,1.43,fz)-p.y)*.9,nk=.5*(n1+n2+sqrt((n1-n2)*(n1-n2)+.0002))-.003;bool top_=p.y>1.36&&p.y<1.55&&abs(p.x)<.2&&nk>0.;
   if(fB+ns>0.)surf=3;else if(top_||fJ+ns*.5>0.&&!(p.y>1.42&&abs(p.x)<.1))surf=1;else if(fP>0.)surf=2;
   else if(uCover.y>.5&&p.y>${HUMNECK.toFixed(3)}&&fE+ns*.5<0.)surf=7;
   else if(uCover.x>.5&&fC+ns>0.)surf=6;
   else if(uHair.w>.5&&fS+(fb(p*vec3(160.,40.,160.))-.5)*.006>0.)surf=4;
   /* a beard thins out hair by hair at its edge (no hard painted outline), and runs up into sideburns to the hairline */
   else if(uHair.y>0.&&(lips<.5||length(vec2(p.x/.0262,(p.y-${HUMLAND.mouthY.toFixed(4)})/(p.y>${HUMLAND.mouthY.toFixed(4)}?.0060:.0074)))>1.)&&fBe+(fb(p*90.)-.5)*.003>(uHair.y<.001?-.002:-.0065))surf=5;
   else if(uHair.z>.001&&mous>.5)surf=5;
   float f=fb(p*14.);bool grown_=surf==4?uHair.x<=0.:surf==5&&uHair.y+uHair.z<.001;
   int und=0;if(grown_){und=surf;surf=0;}   /* skin with hair grown on it (17-hair): the skin first, then what lies flat on it
      (before the rule below, so that nothing can turn cloth back into skin after it) */
   /* the body itself always wears plain, opaque underclothes (a fitted shirt and shorts): between the neck and the knees,
      out to the elbows, nothing is ever drawn as skin, whatever is or is not worn over it */
   if(surf==0&&p.y<${(HUMNECK - .02).toFixed(3)}&&p.y>.5&&abs(p.x)<.38)surf=8;
   if(surf==0&&uGlv>0&&(uGlv==3?vD.w:vD.z)>.5)gloveMat(uGlv,p,.3,vec2(0.),fb(p*14.),A,R,sp,tr,g);/* the hand inside a glove: never skin (14h) */
   else if(surf==0){/* skin */skin=true;A=uPal[0];
    A*=.88+.24*fb(p*38.);A*=.95+.1*v3(p*240.);
    float fm=vF.z,oil=0.;vec3 h=vec3(.5),k=vec3(1.);
    if(fm>.01){/* the face's skin map: pores, lines, lips, brows, and the uneven colour of living skin */
     h=texture(uFaceT,vec2(vF.x,vF.y*.5)).xyz;k=texture(uFaceT,vec2(vF.x,vF.y*.5+.5)).xyz*2.;
     float dk=1.-smoothstep(.05,.30,dot(uPal[0],vec3(.33)));k=mix(vec3(1.),k,(1.-.4*dk)*fm*(1.-.35*lips*(1.-uFem)));}
    if(fm<.99){
    float red=clamp(face*.6*smoothstep(.5,.9,fb(p*20.+3.))+ear*.7+smoothstep(.02,0.,length(p-vec3(0.,${HUMLAND.noseY.toFixed(3)},.16)))*.6,0.,1.);
    A=mix(A,A*vec3(1.18,.78,.72),red*.4*(1.-fm));
    A=mix(A,A*vec3(.92,.52,.52),lips*.8*(1.-fm));A=mix(A,A*vec3(.78,.62,.62),lid*.35*(1.-fm));
    }
    A*=k;A=mix(A,vec3(.020,.0045,.004),mouth);ao*=1.-.75*mouth;
    A=mix(A,mix(A,vec3(.62,.5,.46),.45),nail);
    if(und>0){/* the hair lying on the skin, in its own colour, so a gap shows more hair, never a hole */
     float st=v3(vec3(p.x*1500.,p.y*260.+p.z*160.,p.z*700.))*.65+v3(vec3(p.x*3150.,p.y*546.+p.z*336.,p.z*1470.)+3.)*.35;
     undR=und==4?smoothstep(-.004,.006,fS):smoothstep(-.003,.006,fBe)*smoothstep(${(HUMLAND.zc+.012).toFixed(3)},${(HUMLAND.zc+.04).toFixed(3)},p.z+p.y-${HUMLAND.chinY.toFixed(3)})*.9;undR*=step(.35,undR+st*.6);A=mix(A,uPal[6]*(.78+.5*st),undR);ao*=1.-.12*undR;}
    if(uHair.w<.5&&fS>0.){/* shaved: stubble on the scalp *//* (points of hair, each its own; too far off to tell them apart, the grey they make together: a grid of them beat against the pixels) */
     vec3 sq=vec3(p.x*.80-p.z*.60,p.y*.86+p.x*.36+p.z*.36,p.z*.75+p.x*.56-p.y*.35);float fd=FD(9000.),st=mix(.42,smoothstep(.46,.74,v3(sq*2100.)*.7+v3(sq*3700.)*.3),fd)*smoothstep(-.004,.012,fS+(fb(p*120.)-.5)*.006);A=mix(A,mix(A*.42,uPal[6]*.55,.6),st*.62);}
    if(uFem<.5&&uHair.y==0.&&fBe>-.004&&lips<.5){float st=smoothstep(-.004,.006,fBe)*smoothstep(${(HUMLAND.zc+.012).toFixed(3)},${(HUMLAND.zc+.05).toFixed(3)},p.z+p.y-${HUMLAND.chinY.toFixed(3)})*(.5+.5*smoothstep(.45,.7,v3(p*1100.)));A=mix(A,A*mix(vec3(.62,.6,.62),uPal[6]/max(.02,length(uPal[6]))*.5,.3),st*.45);}
    float ln=clamp(1.-h.z*2.,0.,1.)*fm;/* lines: deeper with age, on the brow with fear, between the brows with strain */
    float br_=clamp(p.y>${HUMLAND.eyeY.toFixed(3)}+.03?uEx.x:p.y>${HUMLAND.eyeY.toFixed(3)}+.004&&abs(p.x)<.018?uEx.y*1.2:uEx.y*.7+uEx.x*.3,0.,1.),dp=clamp(uAged*1.3+br_*.8-.1,0.,1.6);A*=1.-ln*.30*dp;
    if(fm>.5){/* brows: hair by hair on the map; how arched, how thick and how far they reach differs from one person to the next (uBrw), so
       the map is read a little above or below, and closer or wider about the brow's own line */
     float bt=(abs(vF.x-.4995)-.034)/.121,bz=h.z;if(bt>-.25&&bt<1.35&&abs(vF.y-.28)<.07){float b1=clamp(bt,0.,1.),vc=.2765-.0095*sin(3.1416*min(1.,b1*1.05))+.018*smoothstep(.6,1.,b1);
      bz=texture(uFaceT,vec2(vF.x,(vc+(vF.y-vc+uBrw.z*(.0065*sin(3.1416*b1)-.010*(b1-.35)))/uBrw.w)*.5)).z;}
     float bw=clamp(bz*2.-1.,0.,1.),cv=smoothstep(uBrw.x,uBrw.x+.85,bw);A=mix(A,min(uPal[6]*.42+.003,A*.42),cv*uBrw.y);R=mix(R,.7,cv);}
    float bsh=fm>.5?0.:browShape(p,fBr);if(bsh>.01){/* eyebrows: fine hairs angled out from the nose */float bx=abs(p.x);vec3 q2=vec3(bx*1400.+p.y*900.,p.y*1800.-bx*500.,p.z*1200.);
     float cv=bsh*(.25+.75*smoothstep(.42,.66,v3(q2)*.6+v3(q2*2.3)*.4));A=mix(A,uPal[6]*.72+.003,cv*.75);g+=vec3(0.,cv*.25,0.);}
    oil=fm*(smoothstep(.030,.012,abs(p.x))*smoothstep(${(HUMLAND.mouthY+.012).toFixed(3)},${HUMLAND.noseY.toFixed(3)},p.y)+.35*smoothstep(.055,.02,abs(p.x))*smoothstep(${(HUMLAND.eyeY+.03).toFixed(3)},${(HUMLAND.eyeY+.045).toFixed(3)},p.y));
    R=mix(.56,.50,face*smoothstep(.4,.7,fb(p*30.)))-.09*oil*fb(p*50.)*1.6-lips*.05;sp=(.042+lips*.018+nail*.15+oil*.012)*(1.-mouth);tr=.5+.25*ear;
    g=nz3(p*900.)*.16*FD(5000.)+nz3(p*260.)*.12;g*=(1.-nail)*(1.-.35*fm);
    R=mix(R,.85,undR);sp=mix(sp,.02,undR);
    if(fm>.01)g+=mapG(vF.xy,(h.xy*2.-1.)*.256,Ng)*fm*(1.-.25*uFem)*mix(1.,.25+1.9*dp,smoothstep(0.,.3,ln))*(1./.6);}
   else if(surf==4||surf==5){/* hair: strands follow the scalp's flow from the crown */
    vec3 cr=vec3(0.,${(HUMLAND.top - .03).toFixed(3)},${HUMLAND.zc.toFixed(3)});vec3 Tr=surf==5?normalize(vec3(sign(p.x)*.3,-1.,.2)):normalize(p-cr);vec3 nr=normalize(vNr);Tr=normalize(Tr-nr*dot(Tr,nr));
    vec3 ttr=normalize(cross(nr,Tr));float u=dot(p,ttr)*1400.,v=dot(p,Tr)*90.;float s=v3(vec3(u,v,0.))*.6+v3(vec3(u*2.7,v*2.,5.))*.4;
    vec3 T=normalize(vT-Ng*dot(vT,Ng)),tt=cross(Ng,T);
    {A=uPal[6]*(.45+.95*s);A=mix(A,A*.5,smoothstep(.01,-.003,(surf==4?fS:fBe)));
    /* a beard's edge: the hairs thin out over a few millimetres into the skin (strand by strand, never a cut-out edge) */
    float bcv=1.;if(surf==5&&uHair.y>0.){bcv=clamp(smoothstep(-.0065,.004,fBe+(fb(p*90.)-.5)*.003)*(.55+.45*s)*1.25,0.,1.);A=mix(uPal[0]*(.88+.24*fb(p*38.)),A,bcv);}R=.5;sp=.02;g=tt*(s-.5)*.9;ao*=.36+.22*s;/* hair is deep: it holds most of the sky's light among its own strands */xs=hairSpec(vP,T,uPal[6]+.02,1.)*(.5+s);g*=bcv;xs*=bcv;}}
   else if(surf==1){/* jacket, by style */vec3 q=vec3(abs(p.x),p.y,p.z);A=uPal[1];
    float w=sin(p.x*900.)*sin(p.y*900.)*FD(900.);A*=.72+.5*f;A*=.94+.06*w;
    if(uTop==1){float pl=step(.5,fract(p.y*9.+.2))*.5+step(.5,fract((p.x+p.z*.6)*9.))*.5;A=mix(A,A*vec3(.22),pl*.8);float th=mix(.25,step(.5,fract(p.y*36.))*step(.5,fract(p.x*36.)),FD(226.));A*=.92+.12*th;}
    else if(uTop==2){float kx=p.x*62.+(p.z<0.?.5:0.),ky=p.y*62.;float kn=abs(fract(kx)-.5)*2.;float vv=fract(ky+kn*.5),kf=FD(390.);A*=mix(.91,.55+.6*smoothstep(0.,.5,vv)*(1.-.4*kn),kf);g+=vec3(kn-.5,vv-.5,0.)*.8*kf;float rib=smoothstep(.04,.0,fJ)*max(smoothstep(.055,.1,q.x),smoothstep(1.0,1.04,p.y));A*=1.-.25*rib*step(.5,fract(p.x*120.));}
    else if(uTop==3){float c1=fb(p*vec3(11.,15.,11.)+2.),c2=fb(p*vec3(13.,17.,13.)+9.);vec3 k1=A*.45,k2=mix(A,vec3(.09,.075,.045),.6),k3=vec3(.02,.022,.016);A=mix(A,k1,smoothstep(.5,.53,c1));A=mix(A,k2,smoothstep(.56,.59,c2));A=mix(A,k3,smoothstep(.62,.65,c1*.5+c2*.5+.06));}
    else{A*=.86+.28*v3(p*vec3(60.,9.,60.));float zs=smoothstep(.0035,.001,abs(p.x))*step(.02,p.z)*step(p.y,1.47)*step(.93,p.y);A=mix(A,vec3(.16,.15,.13),zs*.7);}
    /* (the hem's lines follow the jacket's edge; between the legs that edge runs up into a point, and they would draw a
       cleft up the middle of the seat: they fade out there) */
    float hm=max(smoothstep(.055,.1,q.x),smoothstep(1.0,1.04,p.y));if(uTop!=2){/* seams, yoke, chest pockets (plain flaps: a pale button on each side of the chest read as something else), cuffs and hem */float sm=smoothstep(.0028,.0008,abs(q.y-1.40+.1*q.x))*step(q.x,.18);sm=max(sm,smoothstep(.003,.001,abs(fJ-.03))*hm*step(p.y,1.34));
     if(p.z>.04&&q.x<.16){vec2 b=abs(vec2(q.x-.088,q.y-1.29))-vec2(.040,.046);float bx=abs(max(b.x,b.y));sm=max(sm,smoothstep(.0028,.0008,bx)*step(-.001,q.y-1.235));sm=max(sm,smoothstep(.0028,.0008,abs(q.y-1.315))*step(b.x,0.));}
     A*=1.-.55*sm;A*=1.-.15*smoothstep(.03,.0,fJ)*hm*step(p.y,1.34);}
    if(top_){float nb=smoothstep(.0135,.0125,nk),az=atan(p.x,p.z)*62.;A=mix(A,uPal[1]*(.62+.25*smoothstep(.2,.8,abs(fract(az)-.5)*2.)*FD(700.)),nb);A*=1.-.5*smoothstep(.0016,.0006,abs(nk-.0132))-.35*smoothstep(.002,.0,nk);g+=vec3(0.,nb*.35,0.);}
    g+=nz3(p*vec3(26.,17.,26.))*.75+vec3(sin(p.y*900.),sin(p.x*900.),0.)*.06*FD(900.);float dt=smoothstep(.5,.7,fb(p*8.+9.));A=mix(A,vec3(.05,.038,.026),dt*.45);R=.85;sp=.03;tr=.12;}
   else if(surf==2){/* trousers: twill, a side seam, mud low on the legs */A=uPal[2];float tw=sin((p.x+p.y)*1400.)*.5*FD(1980.)+.5;A*=.65+.6*f;A*=.9+.15*tw;g=nz3(p*vec3(22.,13.,22.))*.7;
    vec3 nr=normalize(vNr);float ss=smoothstep(.05,.025,abs(nr.z))*step(.4,nr.x*sign(p.x))*step(p.y,.98);A*=1.-.4*ss;g+=vec3(0.,0.,ss*.6);
    /* cloth, not tights: creases behind and over the knees, folds stacked above the boots, wrinkles fanning from the
       crotch, a cargo pocket with its flap on the outside of each thigh, slanted front pockets, a belt line */
    float kn=exp(-P2((p.y-.52)/.055)),cr=sin(p.y*230.+fb(p*28.)*7.)*kn;
    float an=smoothstep(.36,.27,p.y)*smoothstep(.17,.22,p.y),ab=sin(p.y*300.+fb(p*40.)*5.)*an;
    float ct=smoothstep(.9,.8,p.y)*smoothstep(.68,.78,p.y)*smoothstep(.07,.02,abs(abs(p.x)-.05)),cw=sin((p.y-abs(p.x)*1.6)*320.)*ct;
    g+=vec3(0.,cr*.55+ab*.7+cw*.4,0.);A*=1.-.16*max(cr,0.)-.2*max(ab,0.)-.12*max(cw,0.);
    float sd=step(.45,nr.x*sign(p.x));vec2 pq=abs(vec2(p.z-.02,p.y-.655))-vec2(.048,.058);float pk=smoothstep(.0035,.0005,abs(max(pq.x,pq.y)))*sd;
    float fl=smoothstep(.0035,.0005,abs(p.y-.7))*step(abs(p.z-.02),.05)*sd;A*=1.-.42*max(pk,fl);g+=vec3(0.,fl*.8,0.)+nr*pk*.3;A*=1.+.08*step(max(pq.x,pq.y),0.)*sd;
    float fp=smoothstep(.0035,.0005,abs((abs(p.x)-.095)*1.3-(.975-p.y)))*step(.9,p.y)*step(p.y,.985)*step(.3,nr.z);A*=1.-.45*fp;
    float mu=smoothstep(.55,.12,p.y+.25*(f-.5));A=mix(A,vec3(.055,.04,.028),mu*.7);R=.88;sp=.03;tr=.1;}
   else if(surf==3){/* boots: leather, laces up the front, a rubber sole */A=uPal[3];float lth=fb(p*90.);A*=.6+.7*f;A*=.85+.3*lth;g=nz3(p*400.)*.25;R=.42;sp=.14;
    vec3 nb=normalize(vNr);float dz=p.z-${HUMLAND.ankZ.toFixed(3)};float fr=step(.025,dz)*step(dz,.115)*step(p.y,${(HUMLAND.boot - .008).toFixed(3)})*step(.07,p.y)*step(.35,nb.y+nb.z);float lc=abs(abs(p.x)-${HUMLAND.ankX.toFixed(3)}-dz*.12);float lace=step(lc,.017)*fr*smoothstep(.35,.0,abs(fract(p.y*95.)-.5)-abs(lc*30.-.25));A=mix(A,vec3(.05,.045,.035),lace*.8);
    float so=smoothstep(.024,.018,p.y);A=mix(A,uPal[9]*.6+.008,so);R=mix(R,.75,so);sp=mix(sp,.03,so);float sc=smoothstep(.6,.75,fb(p*30.+2.));A=mix(A,A*1.6+.02,sc*.4*(1.-so));}
   else if(surf==6){/* bandana: printed cotton */A=abs(uPal[7]);A*=.7+.4*f;vec2 q=vec2(atan(p.x,p.z-${HUMLAND.zc.toFixed(3)})*.09,p.y)*62.;vec2 c=fract(q+vec2(step(1.,mod(q.y,2.))*.5,0.))-.5;A=mix(A,vec3(.5,.47,.42),smoothstep(.2,.14,length(c))*.75);g=nz3(p*vec3(38.,70.,38.))*.8;R=.9;tr=.15;}
   else if(surf==8){/* underclothes: plain grey cotton */A=vec3(.17,.175,.18)*(.85+.3*f);float w=sin(p.x*1100.)*sin(p.y*1100.);A*=.95+.05*w;g=nz3(p*vec3(26.,17.,26.))*.6;R=.92;sp=.02;tr=.1;}
   else if(surf==7){/* balaclava: knit */A=uPal[5];float kn=sin(p.x*420.+sin(p.y*500.))*.5+.5;A*=(.6+.5*kn)*(.8+.4*f);g=vec3(kn-.5)*.3;R=.95;tr=.1;}
  }
 }
 else if(uKind==1){/* kit: hats, masks, glasses, hair pieces, scarf */
  A=M<16?uPal[M]:vec3(.1);float f=fb(p*14.);
  if(M==6){vec3 nr=normalize(vNr),Tr=normalize(vec3(0.,-1.,-.3));Tr=normalize(Tr-nr*dot(Tr,nr));vec3 ttr=normalize(cross(nr,Tr));vec3 T=normalize(vT-Ng*dot(vT,Ng)),tt=cross(Ng,T);float u=dot(p,ttr)*1300.,v=dot(p,Tr)*80.;float s=v3(vec3(u,v,0.))*.6+v3(vec3(u*2.7,v*2.,5.))*.4;A*=.45+.95*s;R=.5;sp=.02;g=tt*(s-.5)*.9;ao*=.36+.22*s;xs=hairSpec(vP,T,uPal[6]+.02,1.)*(.5+s);}
  else if(M==1){float w=sin(p.x*900.)*sin(p.y*900.)*FD(900.);A*=.72+.5*f;A*=.94+.06*w;g=nz3(p*vec3(26.,17.,26.))*.75;R=.85;}
  else if(M==3||M==9){A*=.6+.8*f;R=.55;sp=.06;A=mix(A,vec3(.05,.038,.026),.5*f);}
  else if(M==5||M==4){float kn=sin(p.x*420.+sin(p.y*500.))*.5+.5;A*=(.6+.5*kn)*(.8+.4*f);g=vec3(kn-.5)*.3;R=.9;}
  else if(M==7){A=abs(A);A*=.7+.4*f;vec2 q=vec2(atan(p.x,p.z)*.09,p.y)*62.;vec2 c=fract(q+vec2(step(1.,mod(q.y,2.))*.5,0.))-.5;A=mix(A,vec3(.5,.47,.42),smoothstep(.2,.14,length(c))*.6*step(1.56,p.y));g=nz3(p*vec3(38.,70.,38.))*.8;R=.9;}
  else if(M==11){A=vec3(.025,.02,.016);R=.3;sp=.2;}
  else if(M==13){float ax=abs(p.x);vec2 h=fract(vec2(ax*42.,p.y*42.+step(1.,mod(ax*42.,2.))*.5))-.5;float ho=smoothstep(.22,.16,length(h))*min(1.,step(1.70,p.y)*step(.012,ax)+step(p.y,1.645)*step(.01,ax))*step(ax,.052)*step(.07,p.z);A=mix(A,vec3(.01),ho);A*=.6+.55*fb(p*30.);A=mix(A,A*vec3(.45,.36,.25),smoothstep(.45,.68,fb(p*16.+5.))*.8);R=.42;sp=.09;}
  else if(M==14){if(uPal[14].x>.1){float wv=sin(p.x*900.)*sin(p.y*900.);A*=.6+.5*f;A*=.85+.2*wv;g=nz3(p*vec3(34.,20.,34.))*.9;A=mix(A,A*.4,smoothstep(.55,.72,fb(p*13.)));R=.95;}else{A*=.7+.5*f;R=.48;sp=.08;}}
  else if(M==15){A*=.7+.5*f;R=.35;sp=.16;A=mix(A,vec3(.09,.06,.035),smoothstep(.55,.7,fb(p*24.))*.6);}
  else if(M==12){A=vec3(.012,.013,.015);R=.07;sp=.75;g=vec3(0);}
  else if(M==0){skin=true;A=uPal[0];R=.5;sp=.06;tr=.4;}
  /* ---- outfits (14b-outfit, 39b-gear) ---- */
  else if(M==16||M==24){/* coated nylon (24 rain poncho, 16 rain shell): matte with a faint sheen, creases; the shell has a zip, cuffs, a chest pocket */
   A=uOut*(.78+.38*f);float cr=fb(p*vec3(30.,9.,30.));g=nz3(p*vec3(40.,12.,40.))*.45+vec3(0.,cr-.5,0.)*.5;R=.58;sp=.07;tr=.06;
   if(M==16){float fr=step(.045,p.z)*step(p.y,1.46)*step(.84,p.y);float zp=smoothstep(.006,.003,abs(p.x))*fr;A=mix(A,A*.28,zp);A=mix(A,vec3(.12,.12,.12),smoothstep(.0015,.0005,abs(p.x))*fr*.6);
    float pk=smoothstep(.003,.001,abs(p.y-1.29-(p.x-.05)*.35))*step(.03,p.x)*step(p.x,.12)*fr;A*=1.-.5*pk;A*=1.-.35*smoothstep(.93,.96,vM.z);}}
  else if(M==17){/* ghillie: jute and burlap in forest colours, every strip its own shade */
   float h=vM.z;vec3 c=h<.3?vec3(.034,.042,.02):h<.55?vec3(.058,.05,.028):h<.8?vec3(.022,.032,.015):vec3(.07,.064,.04);if(vD.y<=0.)c*=.45;
   float fib=v3(vec3(p.x*700.,p.y*110.,p.z*700.));A=c*(.55+.75*fib)*(.75+.5*f);g=nz3(p*320.)*.9;R=.97;sp=.008;tr=.3;ao*=.65+.35*smoothstep(0.,.7,vD.y+step(vD.y,0.)*.5);}
  else if(M==18){/* hunting camo: leaf and bark print over a quilted lining's diamond stitching */
   float c1=fb(p*vec3(9.,13.,9.)+2.),c2=fb(p*vec3(12.,16.,12.)+9.);A=vec3(.075,.064,.04);A=mix(A,vec3(.034,.046,.022),smoothstep(.47,.51,c1));A=mix(A,vec3(.105,.082,.05),smoothstep(.55,.59,c2));A=mix(A,vec3(.015,.016,.011),smoothstep(.6,.64,c1*.5+c2*.5+.05));
   vec2 q=vec2(p.x+p.y,p.x-p.y)*26.;float st=smoothstep(.07,.0,min(abs(fract(q.x)-.5),abs(fract(q.y)-.5)));A*=1.-.3*st;g=nz3(p*vec3(30.,20.,30.))*.5+vec3(0.,st,0.)*.4;R=.86;sp=.03;tr=.1;
   float fr=step(.045,p.z)*step(p.y,1.46)*step(.84,p.y);A=mix(A,vec3(.02,.019,.015),smoothstep(.007,.004,abs(p.x))*fr);/* zip placket, pocket flaps, cuffs */
   vec2 pq=abs(vec2(abs(p.x)-.09,p.y-1.0))-vec2(.045,.012);A*=1.-.45*smoothstep(.003,.0,abs(max(pq.x,pq.y)))*step(.03,p.z);A*=1.-.3*smoothstep(.93,.96,vM.z);}
  else if(M==19){/* wool coat: a heavy twill with a little fuzz; a buttoned front, pockets with flaps, turned-back cuffs */
   float tw=sin((p.x*.7+p.y)*1500.)*.5*FD(1830.)+.5,fz=v3(p*vec3(190.,140.,190.))-.5;A=uOut*(.65+.5*f)*(.89+.17*tw)*(1.+.22*fz*FD(1100.));g=nz3(p*520.)*.45*FD(3200.)+nz3(p*vec3(25.,15.,25.))*.55;R=.97;sp=.012;tr=.15;
   float fr=step(.045,p.z)*step(p.y,1.42)*step(.7,p.y);float ed=smoothstep(.0025,.0008,abs(p.x-.012))*fr;A*=1.-.55*ed;g+=vec3(ed,0.,0.)*.8;
   float by=fract((p.y-1.)*9.+.5)-.5;float bt=smoothstep(.0095,.0075,length(vec2((p.x-.04)*1.,by/9.)))*fr*step(.95,p.y)*step(p.y,1.36);A=mix(A,vec3(.03,.022,.016),bt);sp=mix(sp,.25,bt);R=mix(R,.35,bt);
   vec2 pq=abs(vec2(abs(p.x)-.1,p.y-.96))-vec2(.05,.014);float pf=smoothstep(.003,.0,abs(max(pq.x,pq.y)))*step(.02,p.z);A*=1.-.5*pf;A*=1.-.3*smoothstep(.9,.93,vM.z)+.12*smoothstep(.93,.96,vM.z);}
  else if(M==20){/* hi-vis: fluorescent, with grey retroreflective bands */vec3 fl=vec3(.62,.74,.04);A=fl*(.82+.28*f);
   float b=max(smoothstep(.021,.015,abs(p.y-1.04)),smoothstep(.021,.015,abs(p.y-1.16)));b=max(b,smoothstep(.019,.013,abs(abs(p.x)-.09))*step(1.17,p.y));
   float ed=smoothstep(.0045,.0035,abs(p.x))*step(.03,p.z);   /* a zip down the front */
   A=mix(A,vec3(.42,.42,.4),b);R=mix(.72,.18,b);sp=mix(.05,1.1,b);A=mix(A,vec3(.03,.032,.03),ed);sp=mix(sp,.1,ed);R=mix(R,.5,ed);g=nz3(p*vec3(26.,15.,26.))*.55+nz3(p*vec3(90.,60.,90.))*.2;}
  else if(M==21){/* thermal cloak: olive ripstop outside, crinkled foil inside. In a sharp crease the lining (vM.z 1) can
      cross the outside by a hair: its back, seen from outside, is ripstop too, so no foil glints through */
   if(gl_FrontFacing==(vM.z<.9)){float rs=max(step(.93,fract(p.x*80.+p.z*80.)),step(.93,fract(p.y*80.)));A=vec3(.048,.054,.03)*(.75+.4*f)*(1.-.18*rs);R=.74;sp=.05;g=nz3(p*vec3(40.,15.,40.))*.6;}
   else{float cr=fb(p*60.);A=vec3(.15,.15,.16)*(.7+.4*cr);g=nz3(p*140.)*1.5;R=.12;sp=.8;}}
  ${shoeGLSL()}else if(M==31||M==32)gloveMat(M==31?1:uGlv==3?3:2,p,vM.z,vD.xy,f,A,R,sp,tr,g);
  
  else if(M==22||M==23){/* the scarf: chunky knit in the bandana's colour */
   A=abs(uPal[7])*1.25;float kf=FD(1500.),kn=sin(vD.x*43.98+sin(vD.y*420.)*.9*kf)*.5*FD(420.)+.5,rw=mix(.5,smoothstep(.2,.8,fract(vD.y*140.+vD.x*2.)),kf);
   if(M==23){kn=.5;rw=.5;}A*=(.58+.5*kn)*(.82+.3*rw)*(.8+.4*f);g=vec3(kn-.5,rw-.5,0.)*.55+nz3(p*800.)*.35*FD(5000.);R=.98;sp=.01;tr=.2;}}
 if(lin){A=vec3(.012);R=.95;sp=.01;g=vec3(0);skin=false;tr=0.;xs=vec3(0);}
 if(gore){N=-N;gN=N;float f=fb(p*60.);A=mix(vec3(.055,.004,.004),vec3(.15,.025,.018),f);A=mix(A,vec3(.34,.27,.2),smoothstep(.026,.018,length(p.xz+vec2(0,.05))));R=.2;sp=.15;g=vec3(f-.5);if(uLess>.5){A=mix(vec3(.030,.017,.015),vec3(.058,.031,.027),f);R=.92;sp=.01;g*=.4;}skin=false;tr=0.;}
 float bl=smoothstep(.98-uBlood*.5,1.04-uBlood*.42,fb(p*8.+3.)*.8+fb(p*31.)*.22)*step(.01,uBlood);if(uNose>.01&&uKind==0&&p.z>.08){/* from one nostril over the lips to the chin, and further the worse it is */float ny=${HUMLAND.noseY.toFixed(4)}-.012-p.y,nl=.075*uNose;float w=.0022+.0020*uNose+.0035*smoothstep(${(HUMLAND.noseY-HUMLAND.mouthY-.016).toFixed(4)},${(HUMLAND.noseY-HUMLAND.mouthY-.004).toFixed(4)},ny)*uNose;bl=max(bl,smoothstep(w+.0012,w-.0006,abs(p.x-.0062-.0022*sin(p.y*260.)*smoothstep(0.,.02,ny)))*smoothstep(-.003,.001,ny)*smoothstep(nl+.004,nl-.002,ny));}if(!(uKind==0&&M==1)){/* fresh blood is bright and wet; it dries from its thin edges in, dark brown, dull and cracked */
  float dr=clamp(uWet.z*1.5-.5*smoothstep(.2,1.,bl),0.,1.),ck=smoothstep(.55,.75,v3(p*620.))*dr*FD(3800.);/* flakes come off where the skin bends */
  A=mix(A,mix(vec3(.052,.0030,.0024),vec3(.026,.0065,.0042),dr)*(.6+.8*v3(p*30.)),bl*(.94-.45*ck-.10*dr));R=mix(R,mix(.26,.78,dr),bl);sp=mix(sp,mix(.07,.02,dr),bl);skin=skin&&bl<.5;}
 float wtr=0.;
 /* wet from the water: skin shines in a broken film with drops standing on it, cloth is dark and heavy */
 if(uWet.y>.01&&!gore&&!(uKind==0&&M>=1&&M<=4)){float w=uWet.y*smoothstep(.05,-.05,p.y-uWet.x+(fb(p*14.)-.5)*.12);wtr=w;
  if(skin){float dp_=smoothstep(.70,.80,v3(p*560.))*FD(3400.),f_=smoothstep(.3,.7,fb(p*22.));A*=1.-.12*w;R=mix(R,.40-.12*f_-.08*dp_,w*.85);sp=mix(sp,.045,w);g+=nz3(p*560.)*.45*dp_*w;}
  else{A*=1.-.42*w;R=mix(R,.55,w*.7);sp=mix(sp,.05,w*.6);}}
 g-=N*dot(g,N);N=normalize(N+g*.6);
 /* soaked by the rain (31c wxBody): cloth goes dark and clings, skin and hair shine */
 if(uRw>.004&&!(uKind==0&&M==1)){/* it comes from above: shoulders and hat first, then it creeps down in patches until everything clings */
  float k=smoothstep(0.,.3,uRw*1.35-.3*(1.-clamp(N.y*.5+.5,0.,1.))-.28*fb(p*5.+2.)),wv=fb(vec3(p.x*52.,p.y*6.+uTime*.35*uWf.y,p.z*52.)),dr=smoothstep(.56,.68,wv)*k;
  A*=1.-(skin?.16:.58)*k*(1.-.8*wtr);/* (what the river soaked already gets no darker) */R=mix(R,skin?.24:min(R,.46),k);sp=mix(sp,max(sp,skin?.13:.17),k);
  /* threads of water running down it, and drops standing on it */
  /* (drops too small for the screen even out into a duller shine: kept sharp they made a grid of sparks across a chest) */
  float df=FD(1050.),bd=smoothstep(.72,.82,v3(p*170.))*k*df;dr=max(dr*.8*(skin?1.:.35+.65*df),bd);if(!skin){R=mix(R,max(R,.66),k*(1.-df));sp=mix(sp,min(sp,.07),k*(1.-df));}R=mix(R,.17+.1*(1.-df),dr);sp=mix(sp,.6,dr);N=normalize(N+(nz3(p*170.)*.7*df+vec3(wv-.5)*.8)*k*(skin?.12:.4));}
 if(uRw<-.004&&!(uKind==0&&M==1)){/* snow lying on hat, hair and shoulders (34e snowOn) */float k=smoothstep(.62,.86,N.y*.62+fb(p*7.+3.)*.5+(-uRw-.5)*.42)*smoothstep(0.,.25,-uRw)*(skin?.35:1.);A=mix(A,vec3(.24,.26,.29),k);R=mix(R,.8,k);sp=mix(sp,.05,k);tr*=1.-k;xs*=1.-k;ao=mix(ao,max(ao,.8),k);skin=skin&&k<.3;}
 
 /* burnt: soot and charred cloth in patches from the legs up, skin red and black */
 if(uChr>.01&&!gore&&!(uKind==0&&M==1)){float n=fb(p*9.+5.)*.75+fb(p*37.)*.3,k=smoothstep(1.02-uChr*1.05,1.22-uChr*.95,n+.26*(1.1-p.y)*.6);
  if(skin){A=mix(A,mix(vec3(.20,.035,.022),vec3(.020,.012,.010),smoothstep(.35,.9,k)),k*.92);R=mix(R,.72,k);skin=skin&&k<.6;}else{A=mix(A,vec3(.010,.0085,.0075)*(.7+.9*v3(p*90.)),k*.95);R=mix(R,.97,k);}sp=mix(sp,.01,k);A*=1.-.3*uChr;}
 vec3 c;
 if(skin){/* skin: light scatters under the surface, so red light wraps further and ignores pores */
  c=lit(vP,N,gN,A*vec3(.62,.74,.78),R,ao,.18,sp)
#ifndef LOWQ
   +lit(vP,Ng,gN,A*vec3(.38,.26,.22),.95,ao,min(1.,tr+.2),0.);
#else
   +A*vec3(.38,.26,.22)*(uAmU*ao*2.);
#endif
 }else c=lit(vP,N,gN,A,R,ao,tr,sp);
 c+=xs*ao+em;/* whatever goes wrong in here on some graphics card (a number that is not one spreads through the glow and blacks
    out everyone near), a person is still there to be seen: plain, in the light where they stand (owner msgs 199, 200) */
 if(badF(c.x+c.y+c.z)){c=vec3(.10,.085,.07)*(uAmU+uAmD)*.5;vec3 q=lit(vP,normalize(uCam-vP+vec3(0.,.001,0.)),vec3(0.,1.,0.),vec3(.10,.085,.07),.9,1.,0.,0.);if(!badF(q.x+q.y+q.z))c=q;}
 o=vec4(min(c,vec3(200.)),1.);
#endif
}`;
