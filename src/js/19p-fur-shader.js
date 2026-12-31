/* ===== The shader of everything furred: the monster, hair, beards and brows =====
   The people's own shader (13-charshader) draws bodies and clothes. This one draws what grows on them, and the whole
   second monster, the Pale One, so neither has to carry the other's code. uKind:
     0 short hair as shells over the skin (beard, moustache, brows, a buzz cut: 17-hair headShells)
     2 the Pale One (19m-monster-shader.js: hide, eyes, mouth); the first monster has a shader of its own (19a)
     3 hair cards (17-hair.js; the monster's mane and tufts are the same thing, material 30)
   Bones come as dual quaternions (uQ: two vec4 each, uK: the rig's scale), so the monster's joints keep their volume;
   shells are moved exactly as the people's shader moves the skin under them (a weighted sum of the bones).
   One program per pass: lit, depth, mask and heat (furOf). */
const furVS = () => `
layout(location=0)in vec3 cP;layout(location=1)in vec4 cN;layout(location=2)in vec4 cM;layout(location=5)in vec4 cU;
layout(location=7)in vec4 cW;layout(location=8)in uvec4 cI;layout(location=9)in vec4 cA;
uniform mat4 uVP;uniform vec4 uQ[${BN * 2}];uniform float uK;uniform int uKind;uniform float uSh,uTime,uTorn;
uniform vec4 uSway,uBreath,uShL,uLand;uniform float uHs;/* the head's own size (39c headScale) */
out vec3 vP,vN,vR,vNr;out vec4 vQ,vM,vA,vL,vU;out vec2 vE;
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){
 vec3 p=cP,n=cN.xyz;
 if(uKind==2){${MON_VS_DEFORM}}
 vec4 L=vec4(0);float hd=0.;vec4 qr=vec4(0),qd=vec4(0),q0=uQ[int(cI.x)*2];vec3 S=vec3(0);float hs=0.;
 for(int k=0;k<4;k++){uint b=cI[k];float w=cW[k];if(w<=0.)continue;
  if(b==5u||b==6u||b==7u||(b>=18u&&b<33u))L.x+=w;else if(b==8u||b==9u||b==10u||b>=33u)L.y+=w;else if(b>=11u&&b<=13u)L.z+=w;else if(b>=14u&&b<=16u)L.w+=w;
  if(b==4u||b==17u)hd+=w;else if(b==3u)hd+=.35*w;
  vec4 r=uQ[int(b)*2],d=uQ[int(b)*2+1];float bs=b==4u||b==17u?uHs:1.;hs+=w*bs;
  if(uKind==0)S+=w*(qrot(r,p*bs)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz)));
  if(dot(r,q0)<0.)w=-w;qr+=r*w;qd+=d*w;}
 float ql=max(length(qr),1e-6);qr/=ql;qd/=ql;
 vec3 P=uK*(uKind==0?S:qrot(qr,p*hs)+2.*(qr.w*qd.xyz-qd.w*qr.xyz+cross(qr.xyz,qd.xyz)));
 vN=qrot(qr,n);vec3 P0=P;
 if(uKind==3){/* tips trail behind the head's motion and stir in the wind */float s=cU.w;P+=uSway.xyz*s*s;
  P+=vec3(sin(uTime*1.9+cP.y*31.+cP.x*17.),0.,cos(uTime*1.6+cP.z*23.))*uSway.w*.006*s*s;
  if(abs(cM.x*255.-30.)<.5){${MON_VS_CARD}}}
 if(uKind==0){/* how long the hair is here: uShL beard, scalp, brows, moustache; cA the fields of where each grows */
  float F_=127.*${HUMF.toFixed(4)},x_=abs(p.x),bw=.004*smoothstep(.03,.068,x_);
  float l=uShL.x*smoothstep(-.001,.008,cA.y*F_)*mix(.25,1.,smoothstep(1.45,.95,atan(x_,p.z-uLand.w)))*smoothstep(uLand.y-.115,uLand.y-.09,p.y)+uShL.y*smoothstep(-.003,.008,cA.x*F_)+uShL.z*smoothstep(-.0015+bw,.003+bw,cA.z*F_)+uShL.w*smoothstep(.5,.6,cU.y)*mix(1.,.35,smoothstep(.010,.028,x_));
  P+=vN*l*uSh*uK;P.y-=l*uSh*uSh*.35*uK;}
 {vec3 D_=P-P0;float q_=dot(D_,D_);if(badF(q_)||q_>.25)P=P0;}/* (no lock of hair ends far from its root: as 13-charshader) */

 vP=P;vR=p;vNr=n;vQ=qr;vM=cM;vA=cA;vL=L;vU=cU;vE=vec2(cN.w,hd);
 gl_Position=uVP*vec4(P,1.);}`;

const furFS = () => `in vec3 vP,vN,vR,vNr;in vec4 vQ,vM,vA,vL,vU;in vec2 vE;out vec4 o;
uniform vec3 uPal[16];uniform int uKind;uniform vec4 uShL,uCut,uPart,uLand,uSee[3];uniform vec2 uMth;/* the lips' height and half their width */
uniform float uOnly,uSh,uBlood,uEye,uHide,uFem,uAge,uBeard,uUnder,uEyeX,uRw,uLess,uChr/* singed (54e) */;/* (uRw: how rain-soaked) */uniform sampler2D uHairT;
#define EDGE_K 2.6/* (as in the people's shader) */
${LIT}${GLN}
 const float PI=3.14159265;
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fb(vec3 p){return v3(p)*.55+v3(p*2.1+3.)*.28+v3(p*4.3+7.)*.17;}
vec3 nz3(vec3 p){return vec3(v3(p),v3(p+3.1),v3(p+7.7))-.5;}
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float sat(float x){return clamp(x,0.,1.);}
/* eyebrow coverage (0..1) at a rest-space point: an arch over the eye from just off the nose to past the
   eye's outer corner, tallest at the inner end; fBr (the baked brow field) keeps it on the brow ridge */
float browShape(vec3 p,float fBr,float eyeY,float eyeX){float x=abs(p.x),t=sat((x-.011)/(eyeX+.03-.011));
 float yc=eyeY+.019+.0055*sin(PI*min(1.,t*1.25))-.004*smoothstep(.75,1.,t),th=mix(.0040,.0010,smoothstep(.05,.95,t))*(1.35-.35*uFem);
 float inner=smoothstep(0.,.14,t),outer=smoothstep(1.,.8,t);
 return smoothstep(th,th*.55,abs(p.y-yc))*inner*outer*smoothstep(-.008,-.003,fBr);}
${MON_FS_FN}
/* (the diffuse term leans only a little on the strand's direction: hair cards running different ways must not
   light as a patchwork of light and dark cards) */
vec3 hairLit(vec3 P,vec3 T,vec3 Nn,vec3 A,float ao,float shd/* the white glint's strength */){vec3 V=normalize(uCam-P);vec3 o=A*mix(uAmD,uAmU,.5+.5*Nn.y)*ao*.9;
 vec3 Ls[2];vec3 Cs[2];float Ss[2];Ls[0]=uSunD;Cs[0]=uSunC*uSunS*(wxMoon(P)+7.*uWf.z);/* only as much moon as gets through the clouds; lightning */Ss[0]=Cs[0].x+Cs[0].y+Cs[0].z>0.?shSun(P,Nn):0.;
 for(int i=0;i<1;i++){vec3 L=Ls[i];float tl=dot(T,L),tv=dot(T,V);float sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv));
  /* the light falls off round the head of hair to almost nothing at the side away from it, so where the head's own
     shadow begins there is no line (it cut each head into a lit half and a dark half); highlights only on the lit side */
  float nl=dot(Nn,L),d=mix(.8,1.,sl)*smoothstep(-.3,.85,nl),lit_=smoothstep(-.05,.3,nl);float c=-tl*tv+sl*sv;
  float s1=pow(max(0.,c),60.)*.035*lit_*shd,s2=pow(max(0.,-tl*tv+sl*sv*.9+.1),14.)*.12*lit_;
  float tt=pow(max(0.,-dot(V,L)),6.)*.6;float sh=mix(1.,Ss[i],smoothstep(-.15,.35,nl));
  o+=Cs[i]*sh*(A*d*.9+mix(vec3(s1),A*s1*8.,.4)+A*s2*2.2+A*tt)*ao;}
 lKn(P);for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;float at=lAt(i,d2,r);
  if(uLD[i].w>-1.){float c=dot(-L,uLD[i].xyz);float w=uLD[i].w;float h=smoothstep(w,w+.05,c);h=h*(.45+.55*smoothstep(w+.04,1.,c))+.02*smoothstep(0.,w,c);at*=h;if(h<=0.)continue;}
  float s=i==uTL?shTor(P,Nn,uLP[i].xyz):1.;float tl=dot(T,L),tv=dot(T,V);float sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv));
  float c=-tl*tv+sl*sv;float d=mix(.8,1.,sl)*max(0.,dot(Nn,L)*.5+.5);float sp=pow(max(0.,c),80.)*.06*shd;float s2=pow(max(0.,-tl*tv+sl*sv*.9+.1),18.)*.16;
  o+=uLC[i]*at*s*(A*d+vec3(sp)+A*s2*2.5)*ao;}
 if(uEdg.y>0.)o+=edgeLit(P,Nn,V,A,ao,.3);
 return o;}
void main(){
 vec3 p=vR;float ao=mix(.3,1.,vE.x),hd=vE.y;
 /* cut and severed parts, as in the people's shader */
 if(uKind!=2){float j=(fb(p*45.)-.5)*.16;
  if(uOnly>-.5){if(vL[int(uOnly)]+j<.5)discard;}
  else for(int i=0;i<4;i++)if(uCut[i]>.5&&vL[i]+j>.5)discard;
  if(uPart.x>1.5){if(hd+j<.5)discard;}else if(uPart.x<-1.5){if(hd+j>.5)discard;}
  else if(uPart.x!=0.&&uPart.x*(p.y+uPart.z*(fb(p*40.)-.5)-uPart.y)<0.)discard;
  if(uHide>.5&&hd>.42)discard;}
 /* your own creature, see-through where it would hide what you aim at (87-aim-dot seeThrough): dithered, soft edged */
 else for(int i=0;i<3;i++){if(uSee[i].w<=0.)continue;float e=(1.-dot(normalize(vP-uCam),uSee[i].xyz))/uSee[i].w;if(e<1.){float n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));if(n>mix(.2,1.,smoothstep(.3,1.,e)))discard;}}
 int M=int(vM.x*255.+.5);
 float hairA=1.;
 if(uKind==3){/* hair cards: strands from the atlas, alpha-tested (alpha-to-coverage with multisampling) */
  vec2 uv=vec2((floor(vU.z*3.+.5)+clamp(vU.x,.01,.99))*.25,vU.y);vec4 t=texture(uHairT,uv);
  vec2 dx=dFdx(uv*512.),dy=dFdy(uv*512.);float lod=.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6);
  hairA=t.a*(1.+max(0.,lod)*.35);
  /* strands end at their own lengths: no card ends in a cut edge */
  if(vU.y>.62+.42*fract(t.g*3.1+vA.w*7.7))hairA=0.;
  /* roots fade in strand by strand over the painted scalp, so the hairline and partings have no square card ends */
  hairA*=smoothstep(0.,.03+.2*fract(t.g*7.13+vA.w*5.3),vU.y);/* (each strand its own length of fade: one length per card cut a straight ledge across it) */
#ifdef A2C
  if(hairA<.12)discard;
#else
  if(hairA<.45)discard;
#endif
  hairA=clamp((hairA-.12)/.5,0.,1.);
#if !defined(DEPTH)&&!defined(MASK)
  vec3 T=normalize(qrot(vQ,vA.xyz)),Nn=normalize(vN);/* (hair carries the volume's normal: both faces of a card light alike) */
  float rid=t.g,root=vU.y;vec3 hc=uPal[6];
  if(M==30){${MON_CARD_FS}}
  vec3 A=hc*(M==30?(.55+.75*t.r)*(.85+.3*rid):(.70+.42*t.r)*(.84+.32*fract(rid*5.7+vA.w*.7)));A=mix(A,A*vec3(1.08,1.03,.95)+.004,smoothstep(.3,1.,root)*.35);A*=mix(.88,1.,smoothstep(0.,.25,root));
  if(M!=30)A=mix(A,vec3(.33,.32,.31)*(.7+.5*t.r),step(1.-smoothstep(.35,1.,uAge)*.85,fract(rid*13.7))*.9);else A*=.8+.4*fract(rid*7.3);
  float occ=ao*(1.-t.b*.22)*mix(.92,1.,smoothstep(0.,.3,root));/* (cards lie over each other like shingles: a dark root on each would show as rows of dark dashes) */ /* (roots sit in the shade of the hair over them: no starburst of highlights at a parting) */
  /* highlights follow the head of hair's overall fall (down round its volume), not each card's own direction:
     cards that run a little differently must not each catch their own glint (a patchwork of light dashes) */
  {vec3 tf=vec3(0.,-1.,0.)-Nn*(-Nn.y);float td=dot(T,tf);if(td<0.)T=-T;T=normalize(T*(M==30?.15:.30*smoothstep(.05,.45,abs(td)))+tf);/* (hair running level is neither up nor down: its sign flipped from card to card) */
   /* every hair catches the light a little higher or lower than the next: the shine is broken up along the strands, never one
      polished band right round the head */
   if(M!=30)T=normalize(T+Nn*((rid-.5)*.62+(t.r-.6)*.5));}/* (each card's own run shaded it as a block of its own: the stair-steps on a bob or a ponytail) */
  /* (the monster's matted locks: a dull sheen tinted by the hair, 19m-monster-shader.js; a clean head of hair's white glint lit them into tan shavings under a torch) */
  A*=1.-.93*smoothstep(.12,.8,uChr);if(uRw>.004){/* soaked by the rain: strands stick together, dark, with a wet gleam */A*=1.-.5*uRw;}
  vec3 c=M==30?lit(vP,normalize(Nn+normalize(uCam-vP)*.7),Nn,A,.75,occ,.3,.02)+mSheen(vP,T,Nn,A,occ):hairLit(vP,T,Nn,A,occ,(M==21?.12:.62)*(1.+1.2*uRw));/* (locks lit half toward the eye: thin hair lets light through, a lock turned from a torch went black as a hole) */
  o=vec4(c,hairA);
#elif defined(MASK)
  o=vec4(1);
#endif
  return;}
 if(uKind==0&&uSh>0.){/* short hair as shells (beard, moustache, stubble, brows, a buzzed scalp): strands are cells
  stretched along the way the hair grows, packed tight at the root and thinning toward their own tips, never smaller
  than a pixel (so they never break up into noise at a distance); the field's edge thins out instead of stopping */
  float FU_=${HUMF};float fBe=vA.y*127.*FU_,fS=vA.x*127.*FU_,fBr=vA.z*127.*FU_,mo=vU.y,lp=vU.x;
  float cB=step(1e-4,uShL.x)*smoothstep(-.002,.010,fBe+(v3(p*300.)-.5)*.006)*max(1.-smoothstep(.5,.85,lp),smoothstep(.96,1.12,length(vec2(p.x/(uMth.y-.0015),(p.y-uMth.x)/(p.y>uMth.x?.0060:.0074)))+(v3(p*900.)-.5)*.22))*smoothstep(uLand.y-.115,uLand.y-.09,p.y)*smoothstep(.012,.04,p.z-uLand.w+p.y-uLand.y+.084)*smoothstep(1.36,1.12,atan(abs(p.x),p.z-uLand.w)+(v3(p*260.)-.5)*.2);
  if(uBeard>4.5)cB*=smoothstep(.034,.026,abs(p.x));
  float cS=step(1e-4,uShL.y)*smoothstep(-.003,.008,fS);
  float cR=step(1e-4,uShL.z)*smoothstep(-.0015+.004*smoothstep(.03,.068,abs(p.x)),.003+.004*smoothstep(.03,.068,abs(p.x)),fBr)*browShape(p,fBr,uLand.z,uEyeX);
  float cM=step(1e-4,uShL.w)*smoothstep(.5+.3*smoothstep(.012,.024,abs(p.x)),.64+.36*smoothstep(.004,.022,abs(p.x)),mo+(v3(p*420.)-.5)*.3);
  float c=max(max(cB,cS),max(cR,cM));if(c<.02)discard;
  bool brw=cR>=c*.95,bea=!brw&&(cB>=c||cM>=c),stub=bea&&uBeard>3.5&&uBeard<4.5;
  /* growth: brows sweep out from the nose, a moustache down and out from the middle, beards down the face */
  vec3 g=brw?normalize(vec3(sign(p.x)*.95,.28,0.)):cM>=c?normalize(vec3(sign(p.x)*.6,-1.,.25)):bea?normalize(vec3(sign(p.x)*.15,-1.,.2)):normalize(vec3(0.,-.3,-1.));
  float px=length(fwidth(vR)),cell=max(brw?.00042:stub?.0005:bea?.00048:.0007,px*1.25),el=brw?3.5:stub?1.6:cS>=c?2.5:7.;/* (beard hairs: fine and long along their growth, not grains) */
  vec3 a=p/cell;float al=dot(a,g);a+=g*(al/el-al);
  float n=v3(a)*.62+v3(a*2.3+5.)*.38,ln=v3(a*.31+11.);
  /* a beard grows in locks: neighbouring hairs share a length and a sheen, so it reads as soft clumps of hair
     falling the same way, not as grains of gravel */
  float cl=bea&&!stub?v3(a*.09+7.):.5;
  float h=uSh,thr=mix(stub?.42:bea?.2:.3,bea?.5:.6,h)+(1.-c)*.45;
  float hA=1.,tipH=.4+.6*mix(ln,cl,bea?.65:0.);
#ifdef A2C
  hA=clamp(min((n-thr)/(fwidth(n)*1.2+.02),(tipH-h)/.08)+.5,0.,1.);if(hA<.12)discard;/* (soft single hairs, not pixels) */
#else
  if(n<thr||h>tipH)discard;
#endif
  vec3 hc=brw?uPal[6]*.8:uPal[6];vec3 A=hc*(bea?(.8+.2*n)*(.72+.56*cl):.5+.7*n)*mix(bea?.84:.45,1.05,h)*(.9+.2*v3(a*.13+3.));
  A=mix(A,vec3(.33,.32,.31)*(.6+.6*n),step(1.-smoothstep(.35,1.,uAge)*.85,fract(ln*31.)));
  A*=(1.-.45*uRw)*(1.-.93*smoothstep(.12,.8,uChr));
  vec3 Nn=normalize(vN);vec3 T=normalize(qrot(vQ,g));T=normalize(T-Nn*dot(T,Nn)*.6);
  /* every hair a little its own way: one shared direction lit a whole half moustache in one flat band of a lamp's colour */
  T=normalize(T+qrot(vQ,(vec3(v3(a*.5),v3(a*.5+4.),v3(a*.5+9.))-.5)*.9*smoothstep(.0013,.0004,px)));
  /* under a head of hair cards the scalp's short hair is in their shade (a parting or whorl never shows pale) */
  float sc=!brw&&!bea&&uUnder>.5?.6:1.;
  o=vec4(hairLit(vP,T,Nn,A*sc,ao*mix(bea?.85:.4,1.,h)*sc,bea?.12:.6),hA);/* (coarse beard hair is dull: its white glint in the moon's or a lamp's colour lay across half a moustache as one band) */
#if defined(MASK)
  o=vec4(1);
#endif
  return;}
 if(uSh>0.&&M!=0)discard;
#ifdef DEPTH
#elif defined(MASK)
 o=vec4(1);
#else
 /* the monster */
 vec3 Ng=normalize(vN);/* (it is never cut open: the inside of a deep fold is its hide too) */if(!gl_FrontFacing)Ng=-Ng;vec3 N=Ng,gN=Ng,nr=normalize(vNr);
 vec3 A=vec3(.1);float R=.8,sp=.045,tr=0.;vec3 em=vec3(0),dn=vec3(0),xs=vec3(0);
${MON_FS}
 float bl=smoothstep(.98-uBlood*.5,1.04-uBlood*.42,fb(p*8.+3.)*.8+fb(p*31.)*.22)*step(.01,uBlood);A=mix(A,vec3(.040,.0028,.0022)*(.6+.8*v3(p*30.)),bl*.94);R=mix(R,.3,bl);sp=mix(sp,.08,bl);
 /* rest-space detail normal, carried into the world by the bone rotation */
 {vec3 wd=qrot(vQ,dn);wd-=Ng*dot(wd,Ng);N=normalize(Ng+wd*.6);}
 if(uRw>.004){/* rain: the coat and the hide go darker and run with water */float k=smoothstep(0.,.3,uRw*1.35-.3*(1.-clamp(N.y*.5+.5,0.,1.))-.28*fb(p*5.+2.)),wv=fb(vec3(p.x*42.,p.y*6.+uTime*.35*uWf.y,p.z*42.)),dr=smoothstep(.56,.68,wv)*k;
  A*=1.-.45*k;xs*=1.-.2*k;if(uSh<=0.){R=mix(R,min(R,.42),k);sp=mix(sp,max(sp,.12),k);R=mix(R,.2,dr*.7);sp=mix(sp,.4,dr*.7);}}
 o=vec4(lit(vP,N,gN,A,R,ao,tr,sp)+xs+em,1.);
#endif
}`;
/* the creature in the heat pass (35-heat): warm-blooded, not as hot as a person; hair is not drawn there */
const furHeatFS = () => `in vec3 vP,vN,vR,vNr;in vec4 vQ,vM,vA,vL,vU;in vec2 vE;out vec4 o;
uniform vec4 uHeat;uniform vec3 uCam;uniform sampler2D uDp;uniform float uThru;uniform vec2 uRs,uNF;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
void main(){float zf=lin(gl_FragCoord.z);float zs=lin(texture(uDp,gl_FragCoord.xy/uRs).r);if(zs>uThru&&zf>zs+.22+zf*.012)discard;
 float head=clamp(vE.y,0.,1.),h=(.5+.08*head)*(.78+.22*abs(dot(normalize(vN),normalize(uCam-vP))));
 o=vec4(vec3(h*mix(uHeat.y,uHeat.x,head)*uHeat.w),1.);if(uHeat.w<0.)o=vec4(-uHeat.w,-uHeat.w*abs(dot(normalize(vN),normalize(uCam-vP))),0.,1.);}`;

/* the fur program that goes with a people's program (lit, depth, mask, heat), made with it */
const FURP = new Map();
const furPrograms = (low, a2c) => { FURP.clear(); for (const [k, d] of [['ch', [low, a2c].filter(Boolean).join()], ['chD', 'DEPTH'], ['chM', 'MASK']]) FURP.set(PR[k], prog(furVS(), furFS(), d)) };
function furOf(P) { let F = FURP.get(P); if (!F && P === PR.chH) FURP.set(P, F = prog(furVS(), furHeatFS())); return F }

/* bone matrices (column-major, scaled by the rig's size) -> dual quaternions in _dq; returns the scale */
const _dq = new Float32Array(BN * 8);
function dqOf(B, n = BN) {
  const s0 = hypot(B[0], B[1], B[2]) || 1, o = _dq;
  for (let i = 0; i < n; i++) {
    const m = i * 16, s = hypot(B[m], B[m + 1], B[m + 2]) || 1;
    const r00 = B[m] / s, r10 = B[m + 1] / s, r20 = B[m + 2] / s, r01 = B[m + 4] / s, r11 = B[m + 5] / s, r21 = B[m + 6] / s, r02 = B[m + 8] / s, r12 = B[m + 9] / s, r22 = B[m + 10] / s;
    const tx = B[m + 12] / s0, ty = B[m + 13] / s0, tz = B[m + 14] / s0;
    let x, y, z, w; const tr = r00 + r11 + r22;
    if (tr > 0) { const S = sqrt(tr + 1) * 2; w = .25 * S; x = (r21 - r12) / S; y = (r02 - r20) / S; z = (r10 - r01) / S }
    else if (r00 > r11 && r00 > r22) { const S = sqrt(1 + r00 - r11 - r22) * 2; w = (r21 - r12) / S; x = .25 * S; y = (r01 + r10) / S; z = (r02 + r20) / S }
    else if (r11 > r22) { const S = sqrt(1 + r11 - r00 - r22) * 2; w = (r02 - r20) / S; x = (r01 + r10) / S; y = .25 * S; z = (r12 + r21) / S }
    else { const S = sqrt(1 + r22 - r00 - r11) * 2; w = (r10 - r01) / S; x = (r02 + r20) / S; y = (r12 + r21) / S; z = .25 * S }
    const l = hypot(x, y, z, w) || 1; x /= l; y /= l; z /= l; w /= l;
    const k = i * 8; o[k] = x; o[k + 1] = y; o[k + 2] = z; o[k + 3] = w;
    /* dual part: half the translation times the rotation */
    o[k + 4] = .5 * (w * tx + ty * z - tz * y); o[k + 5] = .5 * (w * ty + tz * x - tx * z); o[k + 6] = .5 * (w * tz + tx * y - ty * x); o[k + 7] = -.5 * (tx * x + ty * y + tz * z);
  }
  return s0;
}

/* draws with the fur program of P: body(F) sets its uniforms and draws. K: this pass's common uniforms */
function withFur(P, K, e, body, part = e.part || [0, 0, 0, 0]) {
  const F = furOf(P); if (!F) return;
  gl.useProgram(F.p);
  if (K && K.fr !== F) { K.fr = F; if (K.LU) setU(F, K.LU); if (K.heat) setU(F, K.heat); setU(F, {uVP: K.vp, uSh: 0, uHairT: T(HAIRT, 11)}) }
  gl.vertexAttrib4f(5, 0, 0, 0, 0); gl.vertexAttrib4f(9, 0, 0, 0, 0);
  const k = dqOf(e.rig.B, min(BN, e.rig.B.length >> 4));
  setU(F, {uQ: _dq, uK: k, uHide: K.hide || 0, uCut: e.cut || [0, 0, 0, 0], uOnly: e.only ?? -1, uPart: part, uHs: e.rig.hs || 1, uRw: K.LU ? wxBody(e) : 0, uChr: e.chr || 0});
  try { body(F) } finally { gl.useProgram(P.p) }
}
