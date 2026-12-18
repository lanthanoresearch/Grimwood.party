/* ===== Character shaders: people (MakeHuman body, kit, hair cards) and the monster =====
   Skinning is dual-quaternion (uQ: two vec4 per bone, uK: the rig's scale), so shoulders and elbows keep
   their volume. uKind picks the surface rules:
     0 the body: skin, eyes, teeth, and every garment, chosen per pixel from the garment edge fields that
       the body build (16-body.js) writes per appearance; fabrics come from FABT (18-textures.js)
     1 kit made from distance-field parts (hats, masks, glasses, scarf)
     2 the monster (skin, fur shells, eyes, mouth)
     3 hair cards (alpha-tested strands, anisotropic highlights)
   They are functions because LIT/GLN (the shared lighting) are defined later in the script. */
const charVS = () => `
layout(location=0)in vec3 cP;layout(location=1)in vec4 cN;layout(location=2)in vec4 cM;
layout(location=3)in vec4 cG;layout(location=4)in vec4 cG2;layout(location=5)in vec4 cU;
layout(location=7)in vec4 cW;layout(location=8)in uvec4 cI;
layout(location=9)in vec4 cA;layout(location=10)in vec4 cB;layout(location=11)in vec4 cC;layout(location=12)in vec4 cD;layout(location=13)in vec3 cK;
uniform mat4 uVP;uniform vec4 uQ[${BN * 2}];uniform float uK;
uniform int uKind;
uniform float uBlink,uBlinkU,uSh,uTime,uTorn,uRag;
uniform vec4 uSway,uBreath,uShL,uLand,uCapA[6],uCapB[6],uClothG;uniform float uCloth;uniform highp sampler2D uClothT;
out vec3 vP,vN,vR,vNr;out vec4 vQ,vM,vG,vX,vA,vC,vL,vU;out vec2 vE;
const float PI_=3.14159265;
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){
 vec3 p=cP,n=cN.xyz;
 if(uKind==0)p+=cK*(uBlinkU*uBlink);
 /* the monster breathes: the chest and belly swell */
 if(uKind==2){float br=uBreath.x*smoothstep(1.15,1.45,p.y)*smoothstep(2.0,1.6,p.y)*(.5+.5*smoothstep(-.1,.2,p.z));p+=n*br*.022;
  /* twitches: a lip corner curls off the teeth, an ear flicks */
  float lip=smoothstep(.03,.0,length(p-vec3(sign(p.x)*.058,1.975,.285)))*step(0.,p.x);p.y+=lip*uBreath.z*.012;p.x+=lip*uBreath.z*.006;
  float ear=smoothstep(.05,.0,length(p-vec3(sign(p.x)*.1,2.15,.09)))*step(p.x,0.);p+=vec3(-.6,.3,-.5)*ear*uBreath.w*.02;}
 /* the tongue lies low behind the lower teeth (the model's sits up against the lips): down, back, narrower */
 if(uKind==0&&abs(cM.x*255.-3.)<.5){float zt=uLand.w+.06,yb=uLand.y-.05;p.y=yb+(p.y-yb)*.35-.018;p.z=zt+(p.z-zt)*.6-.02;p.x*=.85;}
 /* the teeth's arch: the side teeth turn back into the mouth's shade behind its corners (they showed at the corners as flat grey fangs) */
 if(uKind==0&&abs(cM.x*255.-2.)<.5){float ax=abs(p.x);p.x*=1.-.14*smoothstep(.008,.026,ax);p.z-=.006*smoothstep(.01,.028,ax);}
 /* the upper teeth sit just behind the lip line, where they show as soon as the mouth opens */
 if(uKind==0&&abs(cM.x*255.-2.)<.5&&p.y>uLand.y-.031){float op=clamp(2.*acos(min(1.,abs(dot(uQ[34],uQ[8]))))/.38,0.,1.);p.y-=.003+.009*op;p.z+=.002+.009*op;}
 vec4 L=vec4(0);float hd=0.;vec4 qr=vec4(0),qd=vec4(0);
 uint b0=cI.x;if(uTorn>.5){if(cP.y<${HUMSPLIT.toFixed(3)}){if(b0==1u||b0==2u)b0=0u;}else if(b0==0u)b0=1u;}
 /* a limp body: worn things (no cloth simulation of their own) follow the torso, not the flailing limbs */
 bool rg=uRag>.5&&uKind==1;if(rg){if(b0>=5u&&b0<=10u||b0>=18u)b0=2u;else if(b0>=11u&&b0<=16u)b0=0u;}
 vec4 q0=uQ[int(b0)*2];
 for(int k=0;k<4;k++){uint b=cI[k];float w=cW[k];
  if(uTorn>.5){if(cP.y<${HUMSPLIT.toFixed(3)}){if(b==1u||b==2u)b=0u;}else if(b==0u)b=1u;}
  if(rg){if(b>=5u&&b<=10u||b>=18u)b=2u;else if(b>=11u&&b<=16u)b=0u;}
  if(b==5u||b==6u||b==7u||(b>=18u&&b<33u))L.x+=w;else if(b==8u||b==9u||b==10u||b>=33u)L.y+=w;else if(b>=11u&&b<=13u)L.z+=w;else if(b>=14u&&b<=16u)L.w+=w;
  if(b==4u||b==17u)hd+=w;else if(b==3u)hd+=.35*w;
  /* a shirt's or jacket's skirt below the waist swings with the hips, not with each thigh (cG2.w, 16-body.js drapeTorso) */
  if(uKind==0&&cG2.w>0.&&(b==11u||b==14u)){float wk=w*cG2.w/127.;vec4 r0=uQ[0];w-=wk;if(dot(r0,q0)<0.)wk=-wk;qr+=r0*wk;qd+=uQ[1]*wk;}
  vec4 r=uQ[int(b)*2],d=uQ[int(b)*2+1];if(dot(r,q0)<0.)w=-w;qr+=r*w;qd+=d*w;}
 float ql=length(qr);qr/=ql;qd/=ql;
 vec3 P=uK*(qrot(qr,p)+2.*(qr.w*qd.xyz-qd.w*qr.xyz+cross(qr.xyz,qd.xyz)));
 vN=qrot(qr,n);
 /* the poncho is pushed out by the limbs under it (capsules round the upper arms, forearms and thighs, ponchoCaps in
    16w-wear.js): a forearm brought forward lifts the cloth over it instead of coming through. A smooth max, so
    the cloth bends round the arm without a crease; the lining stays just inside the outer face */
 if(uKind==1&&abs(cU.z)>2.5&&uCloth<1.)for(int k=0;k<6;k++){vec3 a=uCapA[k].xyz,ab=uCapB[k].xyz-a;float t=clamp(dot(P-a,ab)/max(dot(ab,ab),1e-6),0.,1.);
  vec3 d=P-a-ab*t;float l=length(d),R=uCapA[k].w+(cU.z>0.?.013:.008)*uK,sk=.03*uK,h=max(sk-abs(l-R),0.)/sk,nl=max(l,R)+h*h*sk*.25;
  if(nl>l+1e-5)P+=(l>1e-5?d/l:normalize(vN))*(nl-l);}
 /* a fallen body's poncho is real cloth (16y-cloth.js): a coarse simulated grid in uClothT (positions, then normals),
    each vertex placed bilinearly by its cloth coordinates (cU.x row, cU.y angle) plus its own fold detail (cU.w) */
 if(uKind==1&&abs(cU.z)>2.5&&uCloth>0.){int NU=int(uClothG.x),NV=int(uClothG.y);
  float u=(cU.y+PI_)/(2.*PI_)*uClothG.x,v=clamp(cU.x,0.,1.)*(uClothG.y-1.);int i0=int(floor(u)),j0=min(int(floor(v)),NV-2);float fu=u-floor(u),fv=v-float(j0);
  int ia=(i0%NU+NU)%NU,ib=(ia+1)%NU;
  vec3 cp=mix(mix(texelFetch(uClothT,ivec2(ia,j0),0).xyz,texelFetch(uClothT,ivec2(ib,j0),0).xyz,fu),mix(texelFetch(uClothT,ivec2(ia,j0+1),0).xyz,texelFetch(uClothT,ivec2(ib,j0+1),0).xyz,fu),fv);
  vec3 cn=normalize(mix(mix(texelFetch(uClothT,ivec2(ia,j0+NV),0).xyz,texelFetch(uClothT,ivec2(ib,j0+NV),0).xyz,fu),mix(texelFetch(uClothT,ivec2(ia,j0+1+NV),0).xyz,texelFetch(uClothT,ivec2(ib,j0+1+NV),0).xyz,fu),fv)+1e-5);
  cp+=cn*(cU.w*uK-(cU.z<0.?.005*uK:0.));
  /* (the normal keeps the mesh's own sense, whichever way its layer was wound: outward or in, as at rest) */
  float sd=dot(n.xz,vec2(sin(cU.y),cos(cU.y)))<0.?-1.:1.;
  P=mix(P,cp,uCloth);vN=normalize(mix(vN,cn*sd,uCloth));}
 if(uKind==3||cU.w>0.&&abs(cU.z)<2.5){/* hair (and the monster's drool, the scarf's ends): tips trail behind the head's motion and stir in the wind */float s=cU.w;vec3 sw=uSway.xyz*s*s;
  /* worn cloth never swings into the body: cU.z gives the side (+1 the outer face) */
  if(uKind==1&&abs(cU.z)>.5){vec3 no=vN*(cU.z<0.?-1.:1.);sw-=no*min(0.,dot(sw,no));}P+=sw;
  P+=vec3(sin(uTime*1.9+cP.y*31.+cP.x*17.),0.,cos(uTime*1.6+cP.z*23.))*uSway.w*.006*s*s;}
 if(uKind==0&&uSh>0.){/* short hair as shells: beard, moustache, brows, the scalp under a buzz cut (lengths in uShL) */
  float FU_=${HUMF};float l=uShL.x*smoothstep(-.002,.007,cA.y*FU_)*smoothstep(uLand.y-.115,uLand.y-.09,p.y)+uShL.y*smoothstep(-.003,.008,cA.x*FU_)+uShL.z*smoothstep(-.0015+.004*smoothstep(.03,.068,abs(p.x)),.003+.004*smoothstep(.03,.068,abs(p.x)),cA.z*FU_)+uShL.w*smoothstep(.5,.6,cC.z);
  l*=smoothstep(.002,-.008,cG2.y*FU_);/* never through a collar or scarf */
  P+=vN*l*uSh*uK;P.y-=l*uSh*uSh*.35*uK;}
 else if(uSh>0.){/* monster fur shells: out along the normal, sagging, swaying with motion and wind */
  float l=.09*smoothstep(.10,.5,cP.y)*(1.-smoothstep(.79,.86,abs(cP.x))*.8);float fh=smoothstep(1.85,1.95,cP.y);
  l*=1.-.75*smoothstep(.16,.24,cP.z)*fh*(1.-smoothstep(2.13,2.2,cP.y)*.7);l*=1.-.4*fh;float s=uSh;
  P+=vN*l*s*1.05;P.y-=l*.7*s*s;P+=uSway.xyz*s*s*l*9.;
  P.xz+=vec2(sin(uTime*1.7+cP.y*5.+cP.x*3.),cos(uTime*1.3+cP.y*4.))*l*s*s*(.12+.25*uSway.w);}
 vP=P;vR=p;vNr=n;vQ=qr;vM=cM;vG=cG;vX=vec4(cG2.xy,cB.x,cD.x);vA=cA;vC=cC;vL=L;vU=cU;vE=vec2(cN.w,hd);
 gl_Position=uVP*vec4(P,1.);}`;

const charFS = () => `in vec3 vP,vN,vR,vNr;in vec4 vQ,vM,vG,vX,vA,vC,vL,vU;in vec2 vE;out vec4 o;
uniform vec3 uPal[16];uniform int uKind;uniform vec4 uShL,uCut,uPart,uLook,uSty,uSty2,uSty3,uLand,uTag,uTagC,uTagU,uTagV,uEyeL,uEyeR;
uniform float uOnly,uSh,uBlood,uEye,uHide,uFem,uAge,uWet,uMud,uTagA;uniform vec3 uIris;
uniform highp sampler2DArray uFab;uniform sampler2D uHairT,uTagT;
${LIT}${GLN}
const float FU=${HUMF.toFixed(4)},PI=3.14159265;
float v3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(vec4(n,n+1.,n+57.,n+58.))*43758.5),b=fract(sin(vec4(n+113.,n+114.,n+170.,n+171.))*43758.5);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}
float fb(vec3 p){return v3(p)*.55+v3(p*2.1+3.)*.28+v3(p*4.3+7.)*.17;}
vec3 nz3(vec3 p){return vec3(v3(p),v3(p+3.1),v3(p+7.7))-.5;}
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float sat(float x){return clamp(x,0.,1.);}
/* eyebrow coverage (0..1) at a rest-space point: an arch over the eye from just off the nose to past the
   eye's outer corner, tallest at the inner end; fBr (the baked brow field) keeps it on the brow ridge */
float browShape(vec3 p,float fBr,float eyeY,float eyeX){float x=abs(p.x),t=sat((x-.011)/(eyeX+.04-.011));
 float yc=eyeY+.019+.0055*sin(PI*min(1.,t*1.25))-.004*smoothstep(.75,1.,t),th=mix(.0047,.0012,smoothstep(.05,.95,t))*(1.35-.35*uFem);
 float inner=smoothstep(-.06,.05,t),outer=smoothstep(1.,.92,t);
 return smoothstep(th,th*.55,abs(p.y-yc))*inner*outer*smoothstep(-.008,-.003,fBr);}
/* the monster's mange: 0 furred .. 1 bare raw hide. Patches over the body, a bare strip down the
   sternum and belly, bare forearms and hands, and a bare face */
float mange(vec3 p){float m=smoothstep(.56,.68,fb(p*vec3(2.6,1.5,2.6)+11.))*.85+smoothstep(.66,.72,fb(p*7.+3.))*.4;
 m=max(m,smoothstep(.1,.04,abs(p.x)+.04*fb(p*6.))*smoothstep(1.22,1.34,p.y)*smoothstep(1.7,1.56,p.y)*smoothstep(.14,.22,p.z)*(.6+.4*fb(p*9.)));
 m=max(m,smoothstep(.66,.76,abs(p.x))*smoothstep(1.3,1.0,p.y));
 m=max(m,smoothstep(1.92,1.98,p.y)*smoothstep(2.17,2.1,p.y)*smoothstep(.2,.26,p.z));
 return sat(m);}
/* a fabric (or skin) layer mapped over the body in rest space: returns height, fibre brightness;
   adds its normal to dn (rest space). tile: metres per repeat */
const float FABN[11]=float[11](64.,72.,14.,56.,40.,28.,22.,24.,46.,80.,110.);
vec2 fab(float layer,float tile,vec3 p,vec3 n,inout vec3 dn,float k){
 vec3 q=p/tile,w=abs(n);w=w*w;w=w*w;w/=w.x+w.y+w.z;
 /* threads and stitches finer than about two pixels fade to the cloth's average (no moire, no crawling chevrons) */
 float fw=length(fwidth(q))*FABN[int(layer+.5)],kd=smoothstep(.75,.3,fw);vec4 mn=textureLod(uFab,vec3(.5,.5,layer),12.);
 vec4 a=texture(uFab,vec3(q.zy,layer)),c=texture(uFab,vec3(q.xy,layer));
#ifndef LOWQ
 vec4 b=texture(uFab,vec3(q.xz,layer));
#else
 vec4 b=vec4(.5,.5,a.z,a.w);
#endif
 vec2 na=a.xy*2.-1.,nb=b.xy*2.-1.,nc=c.xy*2.-1.;float sx=n.x<0.?-1.:1.,sz=n.z<0.?-1.:1.;
 dn+=k*kd*(w.x*vec3(0.,na.y,na.x*sx)+w.y*vec3(nb.x,0.,nb.y)+w.z*vec3(nc.x*sz,nc.y,0.));
 return mix(mn.zw,vec2(a.z*w.x+b.z*w.y+c.z*w.z,a.w*w.x+b.w*w.y+c.w*w.z),kd);}
/* the fibres of a woven pattern: stripes and plaid read in rest space */
float band(float x,float w){return smoothstep(w+.002,w-.002,abs(fract(x)-.5));}
/* one thread colour of a plaid sett: ground, a broad block of the second colour with a dark stripe through it, a fine light line */
vec3 sett(float x,vec3 a,vec3 b){float s=fract(x);vec3 c=a;float e=.012;
 c=mix(c,b,smoothstep(.46-e,.46+e,s)*smoothstep(.94+e,.94-e,s));c=mix(c,b*.28,smoothstep(.64-e,.64+e,s)*smoothstep(.76+e,.76-e,s));
 c=mix(c,a*1.7+.03,smoothstep(.016,.008,abs(s-.2)));return c;}
/* knitting: x = how raised (0 in the gaps .. 1 on a stitch), y = fibre brightness; adds the bump to dn
   (rest space) using the screen-space frame of the cloth coordinates. uv in metres: x along the scarf
   (rows of stitches), y across it (columns). yarn: twisted plies instead of stitches */
float knitH(vec2 uv,bool yarn){
 if(yarn){float t=fract(uv.x*260.+uv.y*55.);return .55+.45*sin(t*6.2832);}
 float cw=.0064,rh=.0046;float col=floor(uv.y/cw);vec2 f=vec2(fract(uv.y/cw)-.5,fract(uv.x/rh));
 bool purl=mod(col,4.)>1.5;
 if(purl){/* purl columns sit back: little horizontal bumps */float b=1.-smoothstep(.15,.55,length(vec2(f.x*.8,(f.y-.5)*1.6)));return .12+.3*b;}
 /* a knit stitch: two legs leaning in to make a V */
 float s=f.x<0.?-1.:1.;vec2 q=vec2(f.x-s*(.26-(f.y-.5)*.22),f.y-.5);
 float leg=1.-smoothstep(.1,.5,length(q*vec2(2.5,1.08)));return .3+.7*leg;}
vec2 knit(vec2 uv,bool yarn,vec3 n,out vec3 dn){
 vec3 dp1=dFdx(vR),dp2=dFdy(vR);vec2 du1=dFdx(uv),du2=dFdy(uv);
 vec3 p2=cross(dp2,n),p1=cross(n,dp1);vec3 Tu=p2*du1.x+p1*du2.x,Tv=p2*du1.y+p1*du2.y;float im=inversesqrt(max(max(dot(Tu,Tu),dot(Tv,Tv)),1e-12));
 /* fade the stitches out before they alias (far away) */
 float fw=max(length(du1),length(du2)),k=smoothstep(.006,.0018,fw);
 float e=.0006,h=knitH(uv,yarn),hu=knitH(uv+vec2(e,0.),yarn),hv=knitH(uv+vec2(0.,e),yarn);
 dn=-(Tu*im*(hu-h)+Tv*im*(hv-h))*k*1.6;
 float fz=v3(vec3(uv*vec2(1400.,900.),1.));
 return vec2(mix(.62,h,k),mix(.5,fz,k));}
/* (the diffuse term leans only a little on the strand's direction: hair cards running different ways must not
   light as a patchwork of light and dark cards) */
vec3 hairLit(vec3 P,vec3 T,vec3 Nn,vec3 A,float ao,float shd){vec3 V=normalize(uCam-P);vec3 o=A*mix(uAmD,uAmU,.5+.5*Nn.y)*ao*.9;
 vec3 Ls[2];vec3 Cs[2];float Ss[2];Ls[0]=uSunD;Cs[0]=uSunC*uSunS;Ss[0]=Cs[0].x+Cs[0].y+Cs[0].z>0.?shSun(P,Nn):0.;
 for(int i=0;i<1;i++){vec3 L=Ls[i];float tl=dot(T,L),tv=dot(T,V);float sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv));
  /* the light falls off round the head of hair to almost nothing at the side away from it, so where the head's own
     shadow begins there is no line (it cut each head into a lit half and a dark half); highlights only on the lit side */
  float nl=dot(Nn,L),d=mix(.8,1.,sl)*smoothstep(-.3,.85,nl),lit_=smoothstep(-.05,.3,nl);float c=-tl*tv+sl*sv;
  float s1=pow(max(0.,c),60.)*.035*lit_,s2=pow(max(0.,-tl*tv+sl*sv*.9+.1),14.)*.12*lit_;
  float tt=pow(max(0.,-dot(V,L)),6.)*.6;float sh=mix(1.,Ss[i],smoothstep(-.15,.35,nl));
  o+=Cs[i]*sh*(A*d*.9+mix(vec3(s1),A*s1*8.,.4)+A*s2*2.2+A*tt)*ao;}
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;float at=1./(d2+1.5)*pow(1.-d2/(r*r),2.);
  if(uLD[i].w>-1.){float c=dot(-L,uLD[i].xyz);float w=uLD[i].w;float h=smoothstep(w,w+.05,c);h=h*(.45+.55*smoothstep(w+.04,1.,c))+.02*smoothstep(0.,w,c);at*=h;if(h<=0.)continue;}
  float s=i==uTL?shTor(P,Nn,uLP[i].xyz):1.;float tl=dot(T,L),tv=dot(T,V);float sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv));
  float c=-tl*tv+sl*sv;float d=mix(.8,1.,sl)*max(0.,dot(Nn,L)*.5+.5);float sp=pow(max(0.,c),80.)*.06;float s2=pow(max(0.,-tl*tv+sl*sv*.9+.1),18.)*.16;
  o+=uLC[i]*at*s*(A*d+vec3(sp)+A*s2*2.5)*ao;}
 return o;}
void main(){
 vec3 p=vR;float ao=mix(.3,1.,vE.x),hd=vE.y;
 /* cut and severed parts */
 if(uKind==0||uKind==1||uKind==3){float j=(fb(p*45.)-.5)*.16;
  if(uOnly>-.5){if(vL[int(uOnly)]+j<.5)discard;}
  else for(int i=0;i<4;i++)if(uCut[i]>.5&&vL[i]+j>.5)discard;
  if(uPart.x>1.5){if(hd+j<.5)discard;}else if(uPart.x<-1.5){if(hd+j>.5)discard;}
  else if(uPart.x!=0.&&uPart.x*(p.y+uPart.z*(fb(p*40.)-.5)-uPart.y)<0.)discard;
  if(uHide>.5&&hd>.42)discard;}
 int M=int(vM.x*255.+.5);
 float hairA=1.;
 if(uKind==3){/* hair cards: strands from the atlas, alpha-tested (alpha-to-coverage with multisampling) */
  vec2 uv=vec2((floor(vU.z*3.+.5)+clamp(vU.x,.01,.99))*.25,vU.y);vec4 t=texture(uHairT,uv);
  vec2 dx=dFdx(uv*512.),dy=dFdy(uv*512.);float lod=.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6);
  hairA=t.a*(1.+max(0.,lod)*.35);
  /* roots fade in strand by strand over the painted scalp, so the hairline and partings have no square card ends */
  if(M!=21)hairA*=smoothstep(0.,.03+.2*fract(t.g*7.13+vA.w*5.3),vU.y);/* (each strand its own length of fade: one length per card cut a straight ledge across it) */
#ifdef A2C
  if(hairA<.12)discard;
#else
  if(hairA<.45)discard;
#endif
  hairA=clamp((hairA-.12)/.5,0.,1.);
#if !defined(DEPTH)&&!defined(MASK)
  vec3 T=normalize(qrot(vQ,vA.xyz)),Nn=normalize(vN);if(M==21&&!gl_FrontFacing)Nn=-Nn;/* (hair carries the volume's normal: both faces of a card light alike) */
  float rid=t.g,root=vU.y;vec3 hc=uPal[6];
  if(M==21){/* ghillie strips: jute and cloth in the scheme's forest colours, one colour per strip */
   float k=fract(vA.w*3.7+.5),sc=uSty3.w-1.;vec3 c0,c1,c2,c3;
   if(sc<.5){c0=vec3(.035,.045,.02);c1=vec3(.06,.062,.032);c2=vec3(.026,.034,.018);c3=vec3(.075,.062,.038);}
   else if(sc<1.5){c0=vec3(.09,.062,.032);c1=vec3(.12,.085,.045);c2=vec3(.055,.04,.024);c3=vec3(.07,.065,.035);}
   else{c0=vec3(.035,.04,.022);c1=vec3(.055,.06,.03);c2=vec3(.025,.028,.02);c3=vec3(.07,.06,.04);}
   hc=k<.3?c0:k<.55?c1:k<.8?c2:c3;}
  vec3 A=hc*(.55+.75*t.r)*(.85+.3*rid);A=mix(A,A*vec3(1.08,1.03,.95)+.004,smoothstep(.3,1.,root)*.35);A*=mix(M==21?.6:.88,1.,smoothstep(0.,.25,root));
  if(M!=21)A=mix(A,vec3(.33,.32,.31)*(.7+.5*t.r),step(1.-smoothstep(.35,1.,uAge)*.85,fract(rid*13.7))*.9);else A*=.8+.4*fract(rid*7.3);
  float occ=M==21?ao*mix(.3,1.,smoothstep(0.,.45,root))*(1.-t.b*.25)*mix(.55,1.,vU.w):ao*(1.-t.b*.22)*mix(.92,1.,smoothstep(0.,.3,root));/* (cards lie over each other like shingles: a dark root on each would show as rows of dark dashes) */ /* (roots sit in the shade of the hair over them: no starburst of highlights at a parting) */
  /* highlights follow the head of hair's overall fall (down round its volume), not each card's own direction:
     cards that run a little differently must not each catch their own glint (a patchwork of light dashes) */
  if(M!=21){vec3 tf=vec3(0.,-1.,0.)-Nn*(-Nn.y);if(dot(T,tf)<0.)T=-T;T=normalize(T*.15+tf);}/* (each card's own run shaded it as a block of its own: the stair-steps on a bob or a ponytail) */
  vec3 c=hairLit(vP,T,Nn,A,occ,1.);
  o=vec4(c,hairA);
#elif defined(MASK)
  o=vec4(1);
#endif
  return;}
 if(uKind==0&&uSh>0.){/* short hair as shells (beard, moustache, stubble, brows, a buzzed scalp): strands are cells
  stretched along the way the hair grows, packed tight at the root and thinning toward their own tips, never smaller
  than a pixel (so they never break up into noise at a distance); the field's edge thins out instead of stopping */
  if(M!=0)discard;
  float FU_=${HUMF};float fBe=vA.y*FU_,fS=vA.x*FU_,fBr=vA.z*FU_,mo=vC.z,lp=vC.x,fCo=vX.y*FU_;
  float co=smoothstep(.002,-.008,fCo);
  float cB=step(1e-4,uShL.x)*smoothstep(-.004,.014,fBe+(v3(p*300.)-.5)*.008)*(1.-smoothstep(.2,.5,lp))*smoothstep(uLand.y-.115,uLand.y-.09,p.y)*co;
  if(uSty3.x>4.5)cB*=smoothstep(.034,.026,abs(p.x));
  float cS=step(1e-4,uShL.y)*smoothstep(-.003,.008,fS)*co;
  float cR=step(1e-4,uShL.z)*smoothstep(-.0015+.004*smoothstep(.03,.068,abs(p.x)),.003+.004*smoothstep(.03,.068,abs(p.x)),fBr)*browShape(p,fBr,uLand.z,abs(uEyeL.x));
  float cM=step(1e-4,uShL.w)*smoothstep(.5,.6,mo);
  float c=max(max(cB,cS),max(cR,cM));if(c<.02)discard;
  bool brw=cR>=c*.95,bea=!brw&&(cB>=c||cM>=c),stub=bea&&uSty3.x>3.5&&uSty3.x<4.5;
  /* growth: brows sweep out from the nose, a moustache down and out from the middle, beards down the face */
  vec3 g=brw?normalize(vec3(sign(p.x)*.95,.28,0.)):cM>=c?normalize(vec3(sign(p.x)*.6,-1.,.25)):bea?normalize(vec3(sign(p.x)*.15,-1.,.2)):normalize(vec3(0.,-.3,-1.));
  float px=length(fwidth(vR)),cell=max(brw?.00042:stub?.0005:bea?.00048:.0007,px*1.25),el=brw?3.5:stub?1.6:cS>=c?2.5:7.;/* (beard hairs: fine and long along their growth, not grains) */
  vec3 a=p/cell;float al=dot(a,g);a+=g*(al/el-al);
  float n=v3(a)*.62+v3(a*2.3+5.)*.38,ln=v3(a*.31+11.);
  /* a beard grows in locks: neighbouring hairs share a length and a sheen, so it reads as soft clumps of hair
     falling the same way, not as grains of gravel */
  float cl=bea&&!stub?v3(a*.09+7.):.5;
  float h=uSh,thr=mix(stub?.42:bea?.2:.3,bea?.5:.6,h)+(1.-c)*.45;
  if(n<thr||h>.4+.6*mix(ln,cl,bea?.65:0.))discard;
  vec3 hc=brw?uPal[11]:uPal[6];vec3 A=hc*(bea?(.8+.2*n)*(.72+.56*cl):.5+.7*n)*mix(bea?.84:.45,1.05,h)*(.9+.2*v3(a*.13+3.));
  A=mix(A,vec3(.33,.32,.31)*(.6+.6*n),step(1.-smoothstep(.35,1.,uAge)*.85,fract(ln*31.)));
  vec3 Nn=normalize(vN);vec3 T=normalize(qrot(vQ,g));T=normalize(T-Nn*dot(T,Nn)*.6);
  /* under a head of hair cards the scalp's short hair is in their shade (a parting or whorl never shows pale) */
  float sc=!brw&&!bea&&uSty2.w>1.5?.6:1.;
  o=vec4(hairLit(vP,T,Nn,A*sc,ao*mix(bea?.85:.4,1.,h)*sc,1.),1.);
#if defined(MASK)
  o=vec4(1);
#endif
  return;}
 if(uSh>0.&&M!=0)discard;
 if(uKind==1&&M==13){/* the hockey mask's vents: rows of round holes over the mouth and chin, a few on the cheeks */
  float ax=abs(p.x),ny=uLand.y;vec2 g=vec2(ax/.0105,(p.y-ny)/.0105);vec2 c=floor(g)+.5;vec2 f_=g-c;
  bool zone=(ax<.03&&p.y<ny-.012&&p.y>ny-.075)||(ax>.04&&ax<.058&&p.y>ny-.012&&p.y<ny+.018);
  if(zone&&length(f_)<.3)discard;}
#ifdef DEPTH
#elif defined(MASK)
 o=vec4(1);
#else
 vec3 Ng=normalize(vN);bool gore=!gl_FrontFacing&&uKind!=1;if(uKind==1&&!gl_FrontFacing)Ng=-Ng;vec3 N=Ng,gN=Ng;vec3 nr=normalize(vNr);
 vec3 A=vec3(.1);float R=.8,sp=.045,tr=0.;vec3 em=vec3(0),dn=vec3(0),xs=vec3(0);
 bool skin=false;
 if(uKind==0){
  float fT=vG.x*FU,fJ=vG.y*FU,fP=vG.z*FU,fB=vG.w*FU,fG=vX.x*FU,fCol=vX.y*FU,fE=vX.z*FU,mouth=vX.w;
  float fS=vA.x*FU,fBe=vA.y*FU,fBr=vA.z*FU,fC=vA.w*FU;
  float lips=vC.x,lid=vC.y,mous=vC.z,nail=vC.w,ear=vM.y,face=vM.z,cav=vM.w;
  ao*=mix(.6,1.,cav);
  int top=int(uSty.x+.5),jk=int(uSty.y+.5),pt=int(uSty.z+.5),bt=int(uSty.w+.5),glv=int(uSty2.x+.5),pat=int(uSty2.y+.5),fc=int(uSty2.z+.5),hs=int(uSty2.w+.5);
  if(M==1){/* eye: sclera, iris and pupil around the eye's axis, under a wet cornea */
   bool lf=p.x>0.;vec3 ec=lf?uEyeL.xyz:uEyeR.xyz;vec3 ax=normalize((lf?vec3(${HUMEYE.L.ax.map(v => v.toFixed(4)).join()}):vec3(${HUMEYE.R.ax.map(v => v.toFixed(4)).join()}))+vec3(uLook.x,uLook.y,0.));
   vec3 d=normalize(p-ec);float an=acos(clamp(dot(d,ax),-1.,1.));vec3 t=normalize(cross(ax,vec3(0,1,0))),bb=cross(t,ax);float az=atan(dot(d,bb),dot(d,t));
   float IR=.5,PR=.12+.05*uLook.z;
   /* (far off the eye is a pixel or two: the iris is filtered over the pixel and widened a little, the white dimmed, so a face keeps its dark eyes instead of blank white ones) */
   float fw=min(fwidth(an),1.5),far_=max(smoothstep(.12,.45,fw),smoothstep(.0007,.0022,length(fwidth(vP))));IR+=.12*far_;/* (by the pixel's size on the face too: a few metres off, the eye is a handful of pixels) */
   vec3 scl=vec3(.6,.56,.52)*(1.-.45*smoothstep(.7,1.6,an));scl=mix(scl,vec3(.55,.3,.27),smoothstep(1.1,1.7,an)*smoothstep(.5,.95,abs(cos(az)))*.5);float vein=smoothstep(.62,.8,v3(vec3(az*7.,an*16.,1.))*.6+v3(vec3(az*19.,an*40.,4.))*.4)*smoothstep(1.,1.8,an);scl=mix(scl,vec3(.55,.16,.13),vein*.45);
   float fib=v3(vec3(az*40.,an*3.,3.))*.5+v3(vec3(az*95.,an*9.,7.))*.35+v3(vec3(az*14.,an*30.,9.))*.15;
   vec3 iri=uIris*(.55+.8*fib);float coll=smoothstep(.06,.0,abs(an-(PR+.12)));iri=mix(iri,uIris*1.5+vec3(.05,.035,.0),coll*.4+smoothstep(PR+.16,PR,an)*.25);
   /* (a warm, darker ring round the pupil, as real grey and blue eyes have: they read as eyes, not polished steel) */iri=mix(iri,vec3(.075,.05,.025)*(.7+.6*fib),smoothstep(PR+.13,PR+.03,an)*.4);
   iri*=1.-.75*smoothstep(IR-.1,IR,an);/* the dark limbal ring */
   scl*=1.-.35*far_;A=mix(scl,iri,smoothstep(IR+.03+fw*.5,IR-.02-fw*.5,an));A=mix(A,vec3(.003),smoothstep(PR+.02+fw*.5,PR-.01-fw*.5,an));
   R=.35;sp=.25;ao=mix(.4,1.,vE.x)*(fc==2?.5:1.);
   /* cornea: a clear dome over the iris; a sharp wet highlight and a reflection of the sky */
   vec3 cn=normalize(Ng+qrot(vQ,ax)*smoothstep(IR+.1,0.,an)*.5);vec3 V=normalize(uCam-vP);float fr=.04+.96*pow(1.-max(dot(cn,V),0.),5.);
   vec3 Rf=reflect(-V,cn);em+=mix(uAmD,uAmU*2.2,smoothstep(-.2,.6,Rf.y))*fr*.9*ao*(1.-.6*far_);
   xs+=lit(vP,cn,gN,vec3(0),.025,ao,0.,.6)*(1.-.85*far_);}/* (far off, a highlight filling the whole eye read as a blank white eye) */
  else if(M==2){/* teeth: ivory enamel, a little translucent at the biting edge, dark gaps between the teeth, pink gums at the
   roots, darker toward the back of the mouth */
   float ml=uLand.y-.0321,up=step(ml,p.y),ax=abs(p.x);float root=up>.5?p.y-(ml+.0115):(ml-.0115)-p.y;
   float tw=ax<.009?.0085:ax<.016?.0068:.0075;float g=abs(fract(ax/tw+(ax<.009?.5:0.))-.5);
   A=vec3(.46,.42,.35)*(.9+.1*v3(p*500.));A=mix(A,vec3(.42,.43,.44),smoothstep(.004,.0,abs(p.y-ml)-.001)*.35);
   A*=1.-.45*smoothstep(.05,.0,g);A=mix(A,vec3(.2,.06,.06),smoothstep(-.0015,.0015,root));
   A*=1.-.93*smoothstep(.007,.017,ax);ao*=mix(.35,1.,smoothstep(.0,-.007,root))*(1.-.9*smoothstep(.007,.016,ax));/* (the side teeth are in the mouth's shade: no sheen) */R=.32;sp=.2*(1.-smoothstep(.007,.015,ax));tr=.3*(1.-smoothstep(.007,.015,ax));
   float dp=smoothstep(uLand.w+.112,uLand.w+.08,p.z);ao*=1.-.85*dp;A*=1.-.7*dp;}
  else if(M==3){/* the tongue: moist, papillae, in the shadow of the mouth */A=vec3(.13,.04,.042)*(.75+.25*v3(p*300.))*(.85+.3*smoothstep(.55,.75,v3(p*1500.)));R=.42;sp=.1;
   ao*=.1+.4*smoothstep(uLand.w+.07,uLand.w+.115,p.z);}
  else if(M==4){/* lashes: separate curved hairs fanning from the lid, thinning to their tips */
   vec3 ec=p.x>0.?uEyeL.xyz:uEyeR.xyz;vec2 d=p.xy-ec.xy;float an=atan(d.y,abs(d.x)),t=nail;
   float w=fract(an*(d.y>0.?95.:60.)+v3(p*800.)*.7)-.5;if(abs(w)>.32*(1.-t)+.03||t>.35+.6*v3(p*2000.)||d.y<0.&&(t>.3||v3(p*900.)<.65))discard;
   A=uPal[11]*.3+vec3(.003);R=.6;sp=.03;}
  else{
   /* which surface: the outermost garment that covers this point, else skin */
   float ns=(v3(p*60.)-.5)*.0012;int surf=0;
   bool scf=uSty3.z>.5,col=fCol>(scf?-.007:-.001)&&(scf||jk>0||top==0||top==1||top==3||top==7);
   if(glv>0&&fG+ns>0.)surf=8;
   else if(fB+ns>0.)surf=3;
   else if(col&&fCol+ns+(scf?.006:0.)>0.)surf=9;
   else if(jk>0&&fJ+ns>0.)surf=10;
   else if(fT+ns*.5>0.)surf=1;
   else if(fP+ns*.5>0.)surf=2;
   vec3 q=vec3(abs(p.x),p.y,p.z);
   /* the edge of a garment over whatever is under it (a hem over the trousers, a cuff over the wrist, trousers over
      the boots) throws a soft contact shadow just below it */
   if(p.y<uLand.x-.15){float es=0.;
    if(surf!=1&&surf!=10&&surf!=9)es=max(es,smoothstep(-.012,0.,fT)*step(fT,0.));
    if(jk>0&&surf!=10)es=max(es,smoothstep(-.014,0.,fJ)*step(fJ,0.));
    if(surf==3||surf==0&&vL.z+vL.w>.5)es=max(es,smoothstep(-.01,0.,fP)*step(fP,0.));
    ao*=1.-.42*es;}
   if(surf==0){/* skin: pores, colour under the surface, age */skin=true;A=uPal[0]*.8;
    vec2 fs=fab(8.,.022,p,nr,dn,1.+1.2*face);A*=.9+.2*fs.y;
    /* blotches: a little red and brown unevenness at a few centimetres, freckles on fair skin */
    A*=mix(vec3(1.),vec3(1.06,.93,.9),smoothstep(.45,.75,fb(p*26.+9.)));A=mix(A,A*vec3(.78,.62,.5),smoothstep(.72,.8,v3(p*420.))*smoothstep(.3,.45,dot(uPal[0],vec3(.3)))*.5*face);
    A*=.9+.2*fb(p*38.);A*=.96+.08*v3(p*240.);
    float red=clamp(face*.55*smoothstep(.45,.85,fb(p*18.+3.))+ear*.6+smoothstep(.025,0.,length(p-vec3(0.,uLand.y,.15)))*.5+nail*0.,0.,1.);
    float knuck=smoothstep(.4,1.,vL.x+vL.y)*smoothstep(.6,.9,fb(p*60.))*.4;
    A=mix(A,A*vec3(1.2,.78,.72),red*.38+knuck*.3);
    /* the face's own colour zones (not wax): flushed cheeks and nose tip, a cooler shadow under the eyes, darker temples and jaw */
    {float ex=abs(q.x);float chk=face*smoothstep(.03,.0,length(vec2(ex-.045,(p.y-uLand.z+.04)*.8)));float nt=face*smoothstep(.02,.0,length(vec2(ex,p.y-uLand.y-.01)))*smoothstep(uLand.w+.07,uLand.w+.1,p.z);
     float ue=face*smoothstep(.009,.0,abs(p.y-uLand.z+.016+ex*.1))*smoothstep(.026,.01,abs(ex-.032));float tm=face*smoothstep(.05,.07,ex)*smoothstep(uLand.z-.02,uLand.z+.02,p.y);
     A*=mix(vec3(1.),vec3(1.1,.84,.8),chk*.55+nt*.45);A*=mix(vec3(1.),vec3(.84,.8,.84),ue*.6);A*=1.-.1*tm;}A=mix(A,A*vec3(1.05,1.0,.82),face*smoothstep(uLand.z+.02,uLand.z+.07,p.y)*.25);
    A=mix(A,A*mix(vec3(.84,.62,.6),vec3(.92,.74,.7),0.),smoothstep(.0,1.,lips)*.55);if(lips>.1){float ll=sin(abs(p.x)*2300.+fb(p*300.)*4.);dn+=vec3(ll*.08*lips,0.,0.);A*=1.-.05*lips*smoothstep(.3,1.,ll);A*=1.-.35*lips*smoothstep(.004,.0,abs(p.y-uLand.y+${(HUMLAND.noseY - HUMLAND.mouthY).toFixed(4)}));}A=mix(A,A*vec3(.8,.66,.66),lid*.3);
    float mdp=smoothstep(uLand.w+.112,uLand.w+.06,p.z);A=mix(A,mix(vec3(.13,.035,.035),vec3(.018,.004,.004),mdp),mouth);ao*=1.-mouth*(.55+.43*mdp);/* inside the mouth: wet red at the lips, dark deeper in: little light gets in */
    if(fc==2){/* under a hockey mask the face is in the shell's shadow (seen through the vents and eye holes) */float mz=face*smoothstep(uLand.z+.09,uLand.z+.07,p.y)*smoothstep(-.02,.03,p.z-uLand.w+.06);ao*=1.-.7*mz;A*=1.-.86*mz;}
    A=mix(A,mix(A,vec3(.66,.52,.48),.5),nail);
    /* age: fine lines on the forehead, round the eyes and the mouth */
    if(uAge>.05){float fh=face*smoothstep(uLand.z+.035,uLand.z+.05,p.y)*smoothstep(uLand.z+.1,uLand.z+.07,p.y);float l1=sin(p.y*700.+fb(p*30.)*4.);
     float cf=face*smoothstep(.06,.04,abs(q.x-.065))*smoothstep(.03,.0,abs(p.y-uLand.z))*sin(atan(p.y-uLand.z,q.x-.05)*28.);
     float nl=face*smoothstep(.012,.0,abs(q.x-.032-(uLand.y-p.y)*.35))*smoothstep(uLand.y+.01,uLand.y-.01,p.y)*smoothstep(uLand.y-.07,uLand.y-.04,p.y);
     float bag=face*smoothstep(.014,.0,abs(p.y-uLand.z+.017))*smoothstep(.03,.012,abs(q.x-.034));
     dn+=(vec3(0.,l1*fh,0.)*.5+vec3(cf*.12,0.,0.)+vec3(nl*.6,bag*.4,0.))*uAge*1.8;A*=1.-(nl*.28+bag*.18+fh*.04)*uAge;
     A=mix(A,A*vec3(.85,.76,.66),smoothstep(.76,.82,v3(p*260.))*smoothstep(.5,1.,uAge)*.5);A=mix(A,A*vec3(.97,.93,.86),uAge*.4);}
    if(hs<2&&fS>0.){/* shaved or buzzed: stubble and hair roots on the scalp */float st=smoothstep(.55,.8,v3(p*1100.))*smoothstep(-.003,.01,fS);A=mix(A,uPal[6]*.55,st*(hs==1?.9:.5));if(hs==1){vec3 dummy=vec3(0);float hb=fab(4.,.012,p,nr,dummy,0.).y;A=mix(A,uPal[6]*(.5+.4*hb),smoothstep(-.002,.008,fS)*.75);R=.62;}}
    else if(hs>=2&&fS>0.){/* under hair cards: the scalp is painted as the hair lying on it (fine strands combed back and down,
     in the hair's own colour, a little in its shade), so a gap between cards reads as more hair, never as a dark hole */
     float r_=smoothstep(-.004,.006,fS);vec3 sq=vec3(p.x*1500.,p.y*260.+p.z*160.,p.z*700.);float st=v3(sq)*.65+v3(sq*2.1+3.)*.35;
     A=mix(A,uPal[6]*(.6+.42*st),r_);ao*=1.-.1*r_;R=mix(R,.85,r_);if(r_>.5)skin=false;}/* (lit as hair, not as skin: the skin's scattering tint turned brown hair lavender at a parting) */
    bool stb=uSty3.x>3.5&&uSty3.x<4.5;
    if(uSty3.x>1.5&&!stb&&fBe>-.002&&lips<.5){/* under a beard: its dense base, streaked along the growth, so the strands never show bare skin */float r_=smoothstep(-.002,.008,fBe)*smoothstep(uLand.y-.115,uLand.y-.09,p.y);if(uSty3.x>4.5)r_*=smoothstep(.034,.026,abs(p.x));float st=v3(vec3(p.x*1500.,p.y*300.,p.z*1500.))*.6+v3(vec3(p.x*600.,p.y*120.,p.z*600.))*.4;A=mix(A,uPal[6]*(.46+.3*st),r_*.95);ao*=1.-.25*r_;R=mix(R,.7,r_);}
    else if(stb&&fBe>-.004&&lips<.5){/* stubble: a shadow of cut hairs in the skin */float eg=fBe+(v3(p*110.)-.5)*.012;float r_=smoothstep(-.012,.012,eg)*smoothstep(uLand.y-.125,uLand.y-.085,p.y);float d_=smoothstep(.5,.72,v3(p*2600.))*smoothstep(.2,.8,r_);vec3 hn=uPal[6]/max(.05,max(uPal[6].r,max(uPal[6].g,uPal[6].b)));A*=mix(vec3(1.),vec3(.78,.76,.78)*mix(vec3(1.),hn,.3),r_);A=mix(A,A*.62,r_*d_*.5);R=mix(R,.7,r_*.6);}/* (the shadow thins out unevenly up the cheeks: no ruled edge) *//* (a grey shadow of cut hairs in the skin, darker than any hair colour: blond stubble still shows) */
    else if(uFem<.5&&fBe>-.004&&lips<.5){/* the beard shadow of a shaven face */float st=smoothstep(-.004,.006,fBe)*(.55+.45*smoothstep(.45,.7,v3(p*1300.)));A=mix(A,A*mix(vec3(.7,.66,.63),uPal[6]/max(.02,length(uPal[6]))*.5,.3),st*.4);}
    float bsh=browShape(p,fBr,uLand.z,abs(uEyeL.x));if(bsh>.01){/* eyebrows: fine hairs angled out from the nose */float bx=abs(p.x);vec3 q2=vec3(bx*1400.+p.y*900.,p.y*1800.-bx*500.,p.z*1200.);float hs_=v3(q2)*.6+v3(q2*2.3)*.4;
     float cv=bsh*(.25+.75*smoothstep(.42,.66,hs_));A=mix(A,uPal[11]*.72+.003,cv*.7);dn+=vec3(0.,cv*.25,0.);R=mix(R,.55,cv);}
    /* (skin is never plastic: a low, broad sheen, a little oilier on the T-zone, broken up by the pores) */
    R=mix(.52,.44,face*smoothstep(.4,.75,fb(p*30.)))-lips*.04;sp=(.06-lips*.025+nail*.18+face*.03*smoothstep(uLand.y-.01,uLand.y+.06,p.y))*(.35+.65*smoothstep(.2,.7,fs.x))*(.75+.5*fb(p*140.));tr=.5;
    R=mix(R,.3,mouth*(1.-mdp));sp=mix(sp,.3*(1.-mdp),mouth);
    if(uSty3.w>.5&&lips<.5){/* under a ghillie hood: camouflage cream in broad streaks, dark olive and loam */float cp=fb(vec3(p.x*30.,p.y*16.+p.x*9.,p.z*30.)+3.);vec3 pc=cp<.42?vec3(.022,.03,.014):cp<.6?vec3(.05,.045,.025):A*.45;float gp=smoothstep(uLand.x-.16,uLand.x-.1,p.y)*.92;A=mix(A,pc,gp);tr*=1.-.8*gp;sp*=1.-.5*gp;}}
   else{/* cloth */
    int lay=0;float tile=.03,fk=1.;vec3 base=uPal[1];float hm=fT;int kind=top;
    if(surf==1||surf==9&&jk==0){base=uPal[1];hm=fT;kind=top;}
    if(surf==10||surf==9&&jk>0){base=uPal[10];hm=fJ;kind=10+jk;}
    if(surf==9&&scf){base=uPal[7];hm=fCol;kind=52;}
    if(surf==2){base=uPal[2];hm=fP;kind=20+pt;}
    if(surf==3){base=uPal[3];hm=fB;kind=30+bt;}
    if(surf==8){base=uPal[4];hm=fG;kind=40+glv;}
    if(surf==6){base=uPal[7];hm=fC;kind=50;}
    if(surf==7){base=uPal[5]*1.1;hm=-fE;kind=51;}
    /* fabric per garment */
    if(kind==0){lay=0;tile=.035;}else if(kind==1){lay=3;tile=.028;}else if(kind==2){lay=2;tile=.045;}else if(kind==3){lay=9;tile=.03;}
    else if(kind==4||kind==6){lay=4;tile=.02;}else if(kind==5){lay=4;tile=.026;fk=1.3;}else if(kind==7){lay=7;tile=.05;}
    else if(kind==11){lay=1;tile=.03;}else if(kind==12){lay=10;tile=.025;}else if(kind==13){lay=6;tile=.07;}else if(kind==14){lay=10;tile=.02;}else if(kind==15){lay=9;tile=.035;}
    else if(kind==20){lay=0;tile=.03;}else if(kind==21){lay=1;tile=.03;}else if(kind==22){lay=9;tile=.032;}else if(kind==23){lay=4;tile=.024;}else if(kind==24){lay=9;tile=.03;}
    else if(kind>=30&&kind<40){lay=kind==32?10:6;tile=kind==32?.04:.06;}
    else if(kind==41){lay=6;tile=.05;}else if(kind==42||kind==43){lay=5;tile=.02;}
    else if(kind==50){lay=4;tile=.02;}else if(kind==51||kind==52){lay=5;tile=.025;}
    if(surf==9)lay=(kind>=10&&kind!=12)?lay:lay;
    /* ribbed cuffs and hems on knits */
    bool ribbed=(kind==2||kind==5||kind==23||kind==42||kind==12)&&hm<.03;if(ribbed)lay=5;
    vec2 fs=fab(float(lay),tile,p,nr,dn,fk);float h=fs.x,fib=fs.y;
    A=base;
    /* patterns on the top */
    if(surf==1){vec2 pq=vec2(abs(nr.x)>abs(nr.z)?p.z:p.x,p.y);
     if(pat==1){/* plaid: warp and weft each carry the sett; the twill weave shows them both, half and half */
      float k=9.;vec3 W=sett(pq.x*k,A,uPal[8]),F=sett(pq.y*k+.13,A,uPal[8]);float tw=step(.5,fract((pq.x+pq.y)*240.));
      A=mix(W,F,.5+.3*(tw-.5))*(.85+.25*fib);}
     else if(pat==2){float s=band(p.y*14.,.2);A=mix(A,uPal[8],s*(.8+.2*fib));}
     else if(pat==3){float c1=fb(p*vec3(11.,15.,11.)+2.),c2=fb(p*vec3(13.,17.,13.)+9.);vec3 k1=A*.45,k2=mix(A,vec3(.09,.075,.045),.6),k3=vec3(.02,.022,.016);A=mix(A,k1,smoothstep(.5,.53,c1));A=mix(A,k2,smoothstep(.56,.59,c2));A=mix(A,k3,smoothstep(.62,.65,c1*.5+c2*.5+.06));}
     else if(pat==4){float s1=band(pq.x*30.,.25),s2=band(pq.y*30.,.25);A=mix(A,uPal[8],(s1+s2)*.3);A=mix(A,uPal[8]*.6,s1*s2*.5);}}
    if(lay==1){/* denim: indigo warp over a white weft, worn lighter on the thighs and knees */vec3 wf=vec3(.36,.35,.32);A=mix(wf*.5,A*1.1,.25+.75*fib);float fade=smoothstep(.5,.8,fb(p*vec3(9.,3.,9.)))*(surf==2?smoothstep(.25,.0,abs(p.y-.55))*.5+.25:.2);A=mix(A,A*1.6+.02,fade*.5);}
    else A*=.62+.5*fib;
    if(kind==1)A*=.9+.15*fb(p*90.);
    if(lay==6){/* leather: darker in the creases, worn lighter on the edges; a waxed sheen, never a mirror */A*=mix(.6,1.,h);R=.6-.1*h;sp=.06;}
    else if(lay==10){/* coated nylon: a soft, broad sheen broken up by crinkles */R=.55+.1*fib;sp=.055;}else{R=.86;sp=.035;tr=.12;}
    if(kind==13){R=.56+.12*fb(p*70.);sp=.065;A*=.85+.3*fb(p*23.);}
    /* seams, hems and topstitching */
    float sm=0.,ts=0.;vec3 tsc=kind==21||kind==11?vec3(.3,.22,.11):A*1.5+.02;
    sm=max(sm,smoothstep(.0025,.0008,abs(hm-.006)));ts=max(ts,smoothstep(.0012,.0004,abs(hm-.011)));
    if(surf==1||surf==10||surf==9){float side=smoothstep(.03,.012,abs(nr.z))*step(.7,abs(nr.x))*step(abs(vL.x+vL.y),.3);sm=max(sm,side*.8);/* the side seams (a line where the front panel meets the back) */
     if(vL.x+vL.y<.3&&p.y>uLand.x-.13&&p.z<uLand.w-.06&&(surf!=1||kind==0||kind==1||kind==3))sm=max(sm,smoothstep(.003,.001,abs(p.y-uLand.x+.11+q.x*.25))*step(q.x,.2));}
    if(surf==2){float side=smoothstep(.03,.012,abs(nr.z))*step(.5,nr.x*sign(p.x));sm=max(sm,side*.7);ts=max(ts,side*.3);
     float inner=smoothstep(.05,.02,abs(nr.z))*step(nr.x*sign(p.x),-.5);sm=max(sm,inner*.7);
     if(kind==21||kind==20||kind==24){/* back pockets and the yoke */vec2 bp=vec2(q.x-.07,p.y-${(HUMLAND.waist - .12).toFixed(3)});float bk=step(p.z,-.03);vec2 bq=abs(bp)-vec2(.055,.06);float pk=abs(max(bq.x,bq.y));sm=max(sm,smoothstep(.003,.001,pk)*bk);ts=max(ts,smoothstep(.0015,.0005,abs(pk-.006))*bk);
      float fr=step(.03,p.z);vec2 fp=vec2(q.x-.1,p.y-${(HUMLAND.waist - .05).toFixed(3)});float pc=length(fp/vec2(.06,.05));sm=max(sm,smoothstep(.04,.0,abs(pc-1.)*.06)*fr*step(fp.y,0.)*step(-.0,fp.x+.06));}
     if(kind==22){/* cargo pockets on the thighs */vec2 cp=vec2(p.z,p.y-${(HUMLAND.waist - .32).toFixed(3)});float sd=smoothstep(.3,.6,abs(nr.x));vec2 cq=abs(cp)-vec2(.065,.075);float pk=abs(max(cq.x,cq.y));sm=max(sm,smoothstep(.003,.001,pk)*sd);ts=max(ts,smoothstep(.0015,.0005,abs(pk-.007))*sd);sm=max(sm,smoothstep(.003,.001,abs(cp.y-.05))*step(abs(cp.x),.065)*sd);}}
    if(surf==10||surf==1&&(kind==0||kind==3||kind==7)){/* zips and plackets down the front */float zx=abs(p.x),fr=step(.0,p.z-.02);
     if(kind==1||kind==11||kind==13){/* buttons */}
     float zip=smoothstep(.004,.0015,zx)*fr*step(p.y,uLand.x-.02);A=mix(A,vec3(.08,.075,.07),zip*.8);R=mix(R,.3,zip);sp=mix(sp,.4,zip);dn+=vec3(0.,sin(p.y*1600.)*zip*.4,0.);}
    if(surf==1&&kind==1||surf==10&&kind==11){/* a button placket */float pl=smoothstep(.018,.016,abs(p.x-.004))*step(.02,p.z);sm=max(sm,smoothstep(.0025,.001,abs(abs(p.x-.004)-.017))*step(.02,p.z));
     float by=fract((p.y-.9)/.085);float bt_=smoothstep(.0065,.0055,length(vec2(p.x-.004,(by-.5)*.085)))*step(.02,p.z)*step(p.y,uLand.x-.03);A=mix(A,vec3(.55,.5,.42)*.6,bt_);dn+=vec3(0.,0.,0.)+bt_*vec3(.0,.0,.0);R=mix(R,.35,bt_);sp=mix(sp,.25,bt_);}
    if(surf==1&&(kind==0||kind==3)||surf==10&&(kind==11||kind==15)){/* chest pockets with flaps and buttons */vec2 b=abs(vec2(q.x-.085,p.y-uLand.x+.27))-vec2(.042,.05);float bx=abs(max(b.x,b.y));float fr=step(.03,p.z);sm=max(sm,smoothstep(.0028,.0009,bx)*fr);ts=max(ts,smoothstep(.0014,.0005,abs(bx-.005))*fr);
     sm=max(sm,smoothstep(.0028,.0009,abs(p.y-uLand.x+.235))*step(b.x,0.)*fr);float bt_=smoothstep(.0062,.005,length(vec2(q.x-.085,p.y-uLand.x+.245)))*fr;A=mix(A,vec3(.14,.13,.11),bt_);}
    if(surf==1&&kind==5){/* hoodie: the kangaroo pocket */vec2 kp=vec2(q.x,p.y-uLand.x+.47);float fr=step(.04,p.z);float inside=step(q.x,.13-max(0.,kp.y)*.35)*step(-.07,kp.y)*step(kp.y,.07);float e_=smoothstep(.004,.001,abs(q.x-.13+max(0.,kp.y)*.35))*step(-.07,kp.y)*step(kp.y,.07);sm=max(sm,e_*fr+smoothstep(.003,.001,abs(kp.y-.07))*step(q.x,.11)*fr);}
    if(kind==12&&surf==10){/* down vest: quilted baffles */float bf=abs(fract(p.y*9.5)-.5);sm=max(sm,smoothstep(.06,.0,bf)*.8);dn+=vec3(0.,(fract(p.y*9.5)-.5)*1.2,0.);}
    A*=1.-.5*sm;A=mix(A,tsc,ts*.85);dn+=vec3(0.,0.,0.);
    /* folds: at the elbows, the inner knee, the waist and where trousers stack on the boots */
    float arm=vL.x+vL.y,leg=vL.z+vL.w,fw=fb(p*vec3(14.,4.,14.));
    float elb=smoothstep(.08,.0,abs(p.y-${HJ.elL[1].toFixed(3)}))*arm*(.35+.65*smoothstep(-.3,.6,nr.z)),
     cuff=surf!=2&&surf!=3?smoothstep(.07,.01,hm)*arm:0.,
     knee=smoothstep(.07,.0,abs(p.y-${(HJ.knL[1] + .03).toFixed(3)}))*leg*(.3+.7*smoothstep(.2,-.6,nr.z)),
     stack=surf==2?smoothstep(.12,.0,p.y-${(HUMLAND.boot).toFixed(3)}):0.;
    /* creases: a few sharp ridges with soft valleys, wandering a little round the limb */
    float cr=sin(p.y*(52.+fw*20.)+fw*9.+atan(nr.x,nr.z)*1.5);float fl=(cr*abs(cr))*(elb*.55+cuff*.45+knee*.5+stack*.8);
    dn+=vec3(0.,fl*.5,0.);ao*=1.-max(0.,-fl)*.18;
    /* wear and dirt: lighter on raised edges, mud low on the legs, dust on boots */
    float wear=smoothstep(.75,1.,h)*.15;A=mix(A,A*1.4+.01,wear);
    float mh=.55+.9*uMud,mud=smoothstep(mh,.08,p.y+.25*(fb(p*10.)-.5))*(surf==2||surf==3?1.:.3+.7*uMud);A=mix(A,mix(vec3(.05,.038,.026),vec3(.1,.075,.045),uMud*fb(p*23.)),mud*(.55+.4*uMud)*smoothstep(.4-.25*uMud,.6,fb(p*7.+1.)));
    /* soaked cloth: darker and with a faint wet sheen */
    if(uWet>.01){float wt=uWet*(.8+.2*fb(p*3.));A=mix(A,A*A*1.6,wt*.5)*(1.-.42*wt);R=mix(R,.35,wt*.7);sp=mix(sp,.09,wt);}
    if(surf==3){/* boots: laces and eyelets up the front, a lug sole */float so=smoothstep(.026,.018,p.y);A=mix(A,uPal[9],so);R=mix(R,.8,so);sp=mix(sp,.02,so);
     if(bt<2){float dz=p.z-${HUMLAND.ankZ.toFixed(3)};float fr=step(.02,dz)*step(dz,.12)*step(p.y,${(HUMLAND.boot - .01).toFixed(3)})*step(.06,p.y)*step(.3,nr.y+nr.z);float lc=abs(abs(p.x)-${HUMLAND.ankX.toFixed(3)}-dz*.12);
      float row=fract(p.y*80.);float lace=step(lc,.015)*fr*smoothstep(.3,.1,abs(row-.5)-abs(lc*28.-.2));A=mix(A,bt==1?vec3(.12,.035,.02):vec3(.035,.03,.026),lace*.85);ao*=1.-.3*lace;
      float eye_=smoothstep(.0035,.002,length(vec2(lc-.016,(row-.5)/80.)))*fr;A=mix(A,vec3(.3,.28,.24),eye_);sp=mix(sp,.6,eye_);R=mix(R,.25,eye_);}
     if(bt==3){/* trainers: a white midsole and mesh */float ms=smoothstep(.05,.04,p.y)*(1.-so);A=mix(A,vec3(.5,.48,.45),ms);}
     if(bt==2){R=.42+.1*fb(p*60.);sp=.07;}}
    if(surf==8){/* gloves: leather work gloves, or soft wool with fine ribs and fuzz */if(glv==1){A*=mix(.7,1.,h);R=.5;sp=.08;}
     if(glv==2){float rb=.5+.5*sin(dot(p,vec3(1400.,0.,700.))),fz=fb(p*900.);float fw=smoothstep(.0012,.0004,length(fwidth(p)));A*=mix(.86,mix(.62,1.08,rb*.6+fz*.4),fw);R=.97;sp=.012;ao*=.9+.1*rb;}nail=0.;}
    /* hems roll, cuffs and collars get a darker edge */
    ao*=1.-.25*smoothstep(.006,.0,hm);
    skin=false;}
  }
 }
 else if(uKind==1){/* kit: hats, masks, glasses, scarf */
  A=M<16?uPal[M]:vec3(.1);float f=fb(p*14.);
  if((M==7||M==22)&&abs(vU.z)>.5){/* hand knit from the cloth coordinates: 2x2 rib of V stitches (or twisted yarn on the fringe); 22: in the hat colour (beanie, balaclava) */
   vec3 nd=vec3(0);vec2 kn=knit(vU.xy,abs(vU.z)>1.5,nr,nd);dn+=nd;
   A=(M==22?uPal[5]*1.15:uPal[7])*(.42+.75*kn.x)*(.9+.2*fb(p*90.));A=mix(A,A*vec3(1.08,1.02,.94),kn.y*.3);ao*=mix(.62,1.,kn.x);R=.95;sp=.02;tr=.22;
   /* fuzz: loose fibres catch light at grazing angles */
   vec3 V=normalize(uCam-vP);em+=A*mix(uAmD,uAmU,.6)*pow(1.-abs(dot(Ng,V)),3.)*1.4*ao;}
  else if(M==1||M==7){vec2 fs=fab(5.,.022,p,nr,dn,1.);A*=.6+.5*fs.y;R=.92;tr=.15;}
  else if(M==5){/* hats: cotton twill (felt for the wide brim), panel seams and rows of stitching from the cloth coordinates */
   bool felt=uSty3.y>3.5&&uSty3.y<4.5;vec2 fs=fab(felt?7.:0.,felt?.06:.022,p,nr,dn,felt?.5:1.);A*=.6+.5*fs.y;R=felt?.95:.9;
   if(abs(vU.z)>.5){int ht=int(uSty3.y+.5);float sm=0.,ts=0.;
    if(ht==2||ht==8){/* six panels meeting at the button; stitching along each seam and round the band */float pa=fract(vU.x/(PI/3.)+.5);float dd=abs(pa-.5)*PI/3.*.09*max(.2,cos(vU.y));sm=smoothstep(.0016,.0005,dd)*step(vU.y,1.45);ts=smoothstep(.0007,.0002,abs(dd-.0032))*step(.5,fract(vU.y*180.));}
    else if(ht==4){/* the hat band: a darker ribbon round the base of the crown */float b=vU.y;float bd=step(0.,b)*step(b,.024);A=mix(A,A*.35+vec3(.012,.009,.007),bd);dn*=1.-.6*bd;}
    else if(ht==7){/* rows of stitching round the brim and the band */float b=vU.y;ts=step(b,-.012)*smoothstep(.0009,.0002,abs(fract(b*110.)-.5)/110.)*step(.45,fract(vU.x*120.));}
    else if(ht==5){/* the padded crown: soft quilted channels */float qc=sin(vU.y*34.);dn+=vec3(0.,qc*.22,0.);ao*=.92+.08*qc;}
    A*=1.-.45*sm;A=mix(A,A*1.6+.02,ts*.7);}}
  else if(M==22){vec2 fs=fab(5.,.02,p,nr,dn,1.);A=uPal[5]*1.15*(.6+.5*fs.y);R=.95;tr=.2;}
  else if(M==24){/* moulded rubber: near black, a satin sheen, fine mould texture and grime */A=vec3(.02,.021,.019)*(.85+.3*fb(p*60.));dn+=nz3(p*700.)*.25;R=.42+.15*fb(p*30.);sp=.09;A=mix(A,vec3(.045,.038,.03),smoothstep(.6,.8,fb(p*20.+5.))*.5);}
  else if(M==25){/* rims and frames: black painted metal, edges worn bright */A=vec3(.018);R=.3;sp=.3;A=mix(A,vec3(.12,.11,.1),smoothstep(.7,.85,fb(p*80.))*.4);}
  else if(M==26){/* the filter canister: olive drab paint on pressed steel, ribbed, chipped */A=vec3(.03,.035,.021)*(.8+.4*fb(p*40.));float rb=sin(vU.x*620.);dn+=vec3(0.,rb*.35,0.);
   float ch=smoothstep(.72,.8,fb(p*70.+2.));A=mix(A,vec3(.1,.1,.1),ch*.6);R=mix(.5,.3,ch);sp=.12+ch*.2;}
  else if(M==27){/* faux fur: dense pile in clumps */float cl=fb(p*vec3(90.,140.,90.));A=vec3(.16,.14,.115)*(.45+.9*cl)*(.8+.4*v3(p*900.));dn+=nz3(p*400.)*1.2;R=.97;sp=.02;tr=.3;ao*=.7+.3*cl;}
  else if(M==3||M==9){A*=.6+.8*f;R=.55;sp=.06;A=mix(A,vec3(.05,.038,.026),.5*f);}
  else if(M==4){vec2 fs=fab(6.,.05,p,nr,dn,1.);A*=.6+.5*fs.x;R=.5;}
  else if(M==6){A=uPal[6]*(.5+.5*fb(p*vec3(200.,40.,200.)));R=.5;sp=.03;}
  else if(M==11){A=vec3(.025,.02,.016);R=.3;sp=.2;}
  else if(M==13){/* moulded fibreglass: off-white, a soft sheen, scuffed and grimy, the rims of the vents dark */
   float ax=abs(p.x),ny=uLand.y;vec2 g=vec2(ax/.0105,(p.y-ny)/.0105);float hr=length(g-floor(g)-.5);
   bool zone=(ax<.03&&p.y<ny-.012&&p.y>ny-.075)||(ax>.04&&ax<.058&&p.y>ny-.012&&p.y<ny+.018);
   A=vec3(.46,.44,.4)*(.9+.12*fb(p*40.));float sc=smoothstep(.6,.75,fb(vec3(p.x*120.,p.y*30.,p.z*120.)));A*=1.-.25*sc;
   A=mix(A,A*vec3(.55,.48,.38),smoothstep(.45,.75,fb(p*18.+3.))*.6);A*=mix(.55,1.,ao);
   if(zone)A*=mix(.35,1.,smoothstep(.3,.42,hr));
   R=.34+.2*sc;sp=.1;tr=.05;}
  else if(M==14){if(uSty2.z>8.5){/* burlap: a coarse plain weave of jute, about 3 mm a thread, dark gaps between the threads,
     uneven slubs, stained and darker in the folds; the weave fades to its average before it can shimmer */
    vec3 wn=abs(nr);vec2 bq=(wn.x>wn.y&&wn.x>wn.z?p.zy:wn.y>wn.z?p.xz:p.xy)/.0031;bq+=vec2(fb(p*35.),fb(p*35.+7.))*.9;
    vec2 cc=floor(bq),fq=fract(bq)-.5;float ov=mod(cc.x+cc.y,2.);
    float ta=smoothstep(.5,.18,abs(fq.y))*(.65+.35*ov),tb=smoothstep(.5,.18,abs(fq.x))*(1.-.35*ov),th=max(ta,tb);
    float slub=.8+.4*v3(vec3(cc*.23,3.));float fw=length(fwidth(bq)),k=smoothstep(.9,.35,fw);
    float wv=mix(.62,(.3+.8*th)*slub,k);A*=wv*(.9+.2*fb(p*90.));ao*=mix(1.,.65+.35*th,k);
    dn+=vec3(fq.x*tb-fq.x*ta,fq.y*ta,0.)*.9*k;
    A=mix(A,A*vec3(.45,.42,.38),smoothstep(.55,.75,fb(p*11.+4.))*.55);A=mix(A,A*1.25,smoothstep(.6,.8,fb(p*7.))*.3);
    R=.97;sp=.015;tr=.08;}else{A*=.7+.5*f;R=.48;sp=.08;}}
  else if(M==15){A*=.7+.5*f;R=.35;sp=.16;A=mix(A,vec3(.09,.06,.035),smoothstep(.55,.7,fb(p*24.))*.6);}
  else if(M==12){A=vec3(.012,.013,.015);R=.06;sp=.9;vec3 V=normalize(uCam-vP);float fr=.04+.96*pow(1.-max(dot(Ng,V),0.),5.);em+=mix(uAmD,uAmU*2.,.6)*fr*.6;}
  else if(M==0){skin=true;A=uPal[0];R=.5;sp=.06;tr=.4;}
  else if(M==19){/* bandana: cotton twill, faded, with the classic print of small light motifs and a border */
   A=uPal[7]*1.15;vec2 fs=fab(0.,.014,p,nr,dn,1.);A*=.72+.4*fs.y;vec2 g=vec2(p.x*90.,p.y*90.+p.z*30.);vec2 f_=fract(g)-.5;
   float mot=smoothstep(.16,.1,length(f_*vec2(1.,1.6)+vec2(.08*sin(floor(g.x)*2.1),0.)))*.6+smoothstep(.06,.0,abs(length(f_)-.32))*.3;
   A=mix(A,vec3(.42,.4,.36),mot*.55);A=mix(A,A*vec3(.85,.86,.9),smoothstep(.5,.8,fb(p*20.))*.4);R=.9;sp=.03;tr=.15;}
  else if(M==17){/* thermal poncho: olive ripstop nylon, a soft sheen, creased where it was folded */A=vec3(.042,.05,.03);vec2 fs=fab(9.,.03,p,nr,dn,1.2);A*=.75+.4*fs.y;
   /* (faint, wandering storage creases in a grid, and the crinkle of a thin quilted cloth) */float wv=(fb(p*6.)-.5)*.12,cr=abs(fract(p.y*3.1+.3+wv)-.5),cv=abs(fract(atan(p.x,p.z)*1.3+wv)-.5);float ck=max(smoothstep(.03,.0,cr),smoothstep(.025,.0,cv)*.7)*(.4+.6*fb(p*11.));
   dn+=vec3(0.,ck*.35,0.)+nz3(p*70.)*.12;A*=1.-.07*ck;R=.55;sp=.06;
   A=mix(A,vec3(.05,.038,.026),smoothstep(.62,.12,p.y)*.4*smoothstep(.4,.6,fb(p*7.)));}
  else if(M==18){/* the space-blanket lining: crinkled, dulled foil laminated to fleece, in the poncho's shade */A=vec3(.075,.075,.072)*(.8+.4*fb(p*60.));dn+=nz3(p*120.)*.6;R=.45;sp=.12;}
  else if(M==16){/* hood and hoodie cloth: the top's colour, heathered cotton fleece; the hood's centre seam with
    a row of topstitching either side (cloth coordinates: azimuth, elevation round the head) */
   A=uPal[1];vec2 fs=fab(4.,.026,p,nr,dn,1.2);A*=(.62+.5*fs.y)*(.88+.24*fb(p*vec3(160.,60.,160.)))*(.9+.2*fb(p*12.));R=.9;tr=.1;sp=.03;
   if(abs(vU.z)>.5){float d=abs(sin(vU.x))*.11*cos(vU.y);float on=step(.15,vU.y)+step(abs(vU.x),2.)*0.+step(2.,abs(vU.x));on=min(on,1.)*step(-.35,vU.y);
    float sm=smoothstep(.0018,.0006,d)*on,ts=smoothstep(.0007,.0002,abs(d-.0045))*step(.45,fract(vU.y*90.))*on;A*=1.-.45*sm;A=mix(A,A*1.5+.01,ts*.6);dn+=vec3(0.,0.,0.);ao*=1.-.3*sm;}}}
 else{/* the monster */
  float f=fb(p*9.),f2=fb(p*34.);
  if(uSh>0.){/* fur shells: fine strands in clumps; matted where the clumps meet */
   vec3 q=vR*vec3(320.,95.,320.);q.x+=sin(vR.y*40.)*1.5;float cl=fb(vR*vec3(26.,9.,26.));float n=v3(q)*.7+v3(q*1.9)*.3;n=n*.75+cl*.35;
   float mg=mange(vR);if(n<.36+uSh*.6+mg*1.1)discard;
   A=mix(vec3(.020,.015,.011),vec3(.095,.07,.05),uSh)*(.55+.9*cl);A=mix(A,vec3(.13,.115,.1),smoothstep(.62,.82,fb(vR*5.))*.35*uSh);
   R=.6;sp=.05;ao=mix(.2,1.,uSh)*mix(.45,1.,vE.x);tr=.35;dn=nz3(q)*.7;gore=false;
   xs+=hairLit(vP,normalize(vN+vec3(0.,-.6,0.)),Ng,A,ao,1.)*.25;}
  else if(M==0){/* skin and the flesh under thin fur: raw, stretched, veined, creased; greasy in patches */
   A=uPal[0]*.22;float vn=abs(fb(p*vec3(13.,6.,13.)+2.)-.5),vn2=abs(fb(p*vec3(31.,14.,31.)+7.)-.5);
   A=mix(A*.55,A*1.3,f);A=mix(A,vec3(.17,.06,.065),smoothstep(.04,.0,vn)*.55+smoothstep(.025,.0,vn2)*.3);A*=.65+.6*f2;
   A=mix(A,vec3(.06,.025,.022),smoothstep(.55,.9,1.-vE.x)*.8);
   vec2 fs=fab(8.,.05,p,nr,dn,1.2);A*=.85+.25*fs.y;
   /* the face: bare, leathery hide in deep creases, darker round the eyes; mottled and scabbed */
   float fh=smoothstep(1.9,1.96,p.y)*smoothstep(.17,.24,p.z);
   if(fh>0.){float cr=abs(fb(vec3(p.x*24.,p.y*70.+fb(p*20.)*3.,p.z*24.))-.5);float cr2=abs(v3(vec3(p.x*60.,p.y*160.,p.z*60.)+fb(p*40.)*2.)-.5);
    float crease=smoothstep(.05,.0,cr)*.8+smoothstep(.04,.0,cr2)*.4;
    vec3 hide=mix(vec3(.05,.04,.037),vec3(.105,.08,.07),fb(p*14.))*(.6+.6*v3(p*90.));
    hide=mix(hide,vec3(.13,.05,.045),smoothstep(.6,.85,fb(p*9.+4.))*.45);/* raw patches */
    hide=mix(hide,vec3(.035,.02,.018),smoothstep(.62,.8,fb(p*33.+1.))*.6);/* scabs */
    /* stretched skin: fine folds across the snout and brow, pitted pores, veins under the skin */
    float fold=sin(p.y*420.+fb(p*30.)*5.)*smoothstep(.4,.9,fb(p*11.+2.));float pit=smoothstep(.62,.8,v3(p*520.));
    float vein=smoothstep(.03,.0,abs(fb(p*vec3(22.,9.,22.)+6.)-.5));hide=mix(hide,vec3(.09,.035,.05),vein*.5);
    hide*=1.-crease*.7-pit*.25;A=mix(A,hide,fh);dn+=(vec3(0.,crease,0.)*1.6+vec3(0.,fold*.5,0.)+nz3(p*140.)*.7+nz3(p*520.)*pit*.8)*fh;}
   float bare=smoothstep(.75,.4,p.y)*.3;A=mix(A,vec3(.15,.09,.08)*(.6+.6*f),bare*.6);
   /* mange: stretched grey-pink hide, scabbed and veined, glistening where it weeps */
   float mg=mange(p)*(1.-fh);if(mg>.01){vec3 raw=mix(vec3(.075,.055,.042),vec3(.13,.075,.058),f2)*(.7+.5*fb(p*40.));/* (warm grey-brown hide, blotched raw red: under the moon a pink hide read as lavender rubber) */raw=mix(raw,vec3(.12,.04,.03),smoothstep(.55,.8,fb(p*11.+3.))*.5);
    float vv=smoothstep(.035,.0,abs(fb(p*vec3(18.,7.,18.)+5.)-.5));raw=mix(raw,vec3(.09,.03,.05),vv*.7);
    raw=mix(raw,vec3(.05,.025,.02),smoothstep(.6,.78,fb(p*25.+2.))*.7);
    float rib=smoothstep(.16,.07,abs(p.x))*smoothstep(1.2,1.32,p.y)*smoothstep(1.75,1.6,p.y);dn+=vec3(0.,sin(p.y*58.)*rib*.9,0.);
    A=mix(A,raw,mg);dn+=nz3(p*90.)*.5*mg+vec3(0.,vv*.6,0.);}
   R=.5+.3*f2;sp=.05;tr=.22;dn+=nz3(p*60.)*.35+nz3(p*21.)*.4;
   /* wet only round the mouth and nose; greasy in matted patches */
   /* (only a film on the lips and the nostrils' rims, broken up: the snout is hide, not a rubber nose; the bare
      hide on the arms is dry and matt, never a sheen) */
   float wet=smoothstep(1.93,1.955,p.y)*smoothstep(.29,.315,p.z)*(1.-smoothstep(2.0,2.03,p.y))*smoothstep(.35,.65,fb(p*45.));float gr=smoothstep(.6,.85,fb(p*4.+7.));
   R=mix(R-.1*gr,.2,wet);sp=mix(sp+.03*gr,.3,wet);A*=1.-.2*wet;R=mix(R,.66,mg*.8);sp=mix(sp,.035,mg*.8);
   if(fh>0.){R=mix(R,.72,fh*(1.-wet));sp=mix(sp,.03,fh*(1.-wet));}}
  else if(M==13){/* drool: clear, stringy, catching every light */A=vec3(.03,.025,.02);R=.04;sp=1.;vec3 V=normalize(uCam-vP);em+=mix(uAmD,uAmU*2.,.6)*.5;}
  else if(M==11){/* teeth and claws: yellowed, stained at the root, wet */A=vec3(.42,.36,.24)*(.6+.6*v3(p*60.));A=mix(A,vec3(.12,.07,.03),smoothstep(.5,.85,fb(p*30.))*.6);R=.22;sp=.45;}
  else if(M==12){/* gums, lips, inside the mouth: dark wet flesh */A=vec3(.07,.012,.014)*(.5+v3(p*70.));A=mix(A,vec3(.16,.035,.04),smoothstep(.5,.8,fb(p*25.)));R=.12;sp=.6;}
  else if(M==8){/* eyes: deep-set, wet, a slit pupil; red glow while it sees in the dark, else a dim animal eyeshine */
   vec3 V=normalize(uCam-vP);float fa=max(dot(N,V),0.);vec3 ec=vec3(sign(p.x)*.058,2.082,.269);vec2 e2=p.xy-ec.xy;
   float ir=smoothstep(.0085,.0062,length(e2)),pu=smoothstep(.0022,.0012,abs(e2.x)*(1.+10.*abs(e2.y)/.008))*ir;
   A=mix(vec3(.02,.012,.008),mix(vec3(.09,.06,.02),vec3(.003),pu),ir);
   vec3 red=vec3(1.,.07,.025),shine=vec3(.55,.42,.16);float on=smoothstep(.02,.25,uEye);
   em=mix(shine*(.04+.14*fa*fa),red*(1.+3.*uEye)*(.35+.65*fa),on)*ir*(1.-pu*.6)+red*on*.03*(1.-ir)+vec3(.9,.8,.6)*pow(fa,80.)*.6;
   R=.05;sp=.9;}
  {/* rim: fur edges catch the sky and lamps behind */vec3 V=normalize(uCam-vP);float ri=pow(1.-abs(dot(Ng,V)),3.);em+=vec3(.42,.46,.55)*uAmU*ri*(uSh>0.?.45*uSh:.18)*ao;}}
 if(gore){N=-Ng;gN=N;float f=fb(p*60.);A=mix(vec3(.055,.004,.004),vec3(.15,.025,.018),f);A=mix(A,vec3(.34,.27,.2),smoothstep(.026,.018,length(p.xz+vec2(0,.05))));R=.2;sp=.15;dn=vec3(f-.5);skin=false;tr=0.;}
 /* the name tag: a stitched patch on the left of the chest, part of whatever is worn there */
 if(uKind==0&&uTagA>.01&&M==0&&!gore){vec3 d=p-uTagC.xyz;vec2 tq=vec2(dot(d,uTagU.xyz),dot(d,uTagV.xyz));float dz=abs(dot(d,cross(uTagU.xyz,uTagV.xyz)));
  vec2 hs_=vec2(.047,.017);vec2 bq=abs(tq)-hs_;float sd=max(bq.x,bq.y);
  if(sd<0.&&dz<.03){float a=uTagA*.85;vec3 pc=mix(A*.78,vec3(.2,.19,.17),.25);/* a patch of near-matching cloth: subtle; the stitched name is what reads */vec3 d2=vec3(0);vec2 fs=fab(0.,.012,p,nr,d2,1.);vec3 pa_=pc*(.75+.35*fs.y);
   vec2 tu=tq/hs_*.5+.5;vec2 uv=vec2(mix(uTag.x,uTag.z,tu.x),mix(uTag.w,uTag.y,tu.y));float tx=texture(uTagT,uv).a;
   float e=.0007;float tx1=texture(uTagT,uv+vec2(e*6.,0.)).a,tx2=texture(uTagT,uv+vec2(0.,e*24.)).a;
   vec3 thread=mix(vec3(.42,.4,.35),A*2.2+.04,.35);float th=sin((tu.x*120.+tu.y*30.))*.5+.5;
   vec3 tA=mix(pa_,thread*(.7+.4*th),tx);
   float st=smoothstep(.0012,.0005,abs(sd+.0035))*step(.4,fract((tq.x+tq.y)*260.));tA=mix(tA,thread*1.2,st);tA*=1.-.35*smoothstep(-.0015,0.,sd);
   A=mix(A,tA,a);R=mix(R,.8,a);sp=mix(sp,.04,a);skin=skin&&a<.5;dn=mix(dn,vec3(tx-tx1,tx-tx2,0.)*2.5+d2*.5,a);}}
 float bl=smoothstep(.98-uBlood*.5,1.04-uBlood*.42,fb(p*8.+3.)*.8+fb(p*31.)*.22)*step(.01,uBlood);if(!(uKind==0&&M==1)){A=mix(A,vec3(.040,.0028,.0022)*(.6+.8*v3(p*30.)),bl*.94);R=mix(R,.3,bl);sp=mix(sp,.08,bl);skin=skin&&bl<.5;}
 /* rest-space detail normal, carried into the world by the bone rotation */
 if(!gore){vec3 wd=qrot(vQ,dn);wd-=Ng*dot(wd,Ng);N=normalize(Ng+wd*.6);}
 vec3 c;
 if(skin){/* skin: light scatters under the surface, so red light wraps further and ignores pores */
  c=lit(vP,N,gN,A*vec3(.68,.78,.82),R,ao,.18,sp)
#ifndef LOWQ
   +lit(vP,normalize(Ng+N*.3),gN,A*vec3(.32,.22,.18),.95,ao,.6,0.);/* (less of the soft wrapped layer: it flattened every face into wax) */
#else
   +A*vec3(.4,.28,.23)*(uAmU*ao*2.);
#endif
 }else c=lit(vP,N,gN,A,R,ao,uKind==1?tr*.15:tr,sp);/* (worn things lie over a head or a body: light from the far side never comes through them. A torch held in front lit the back of a balaclava through its own eye slot: a ghost face) */
 o=vec4(c+xs+em,1.);
#endif
}`;
