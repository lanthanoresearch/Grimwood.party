/* ===== The monster: its surface rules in the character shader (13-charshader.js, uKind 2) =====
   The sculpt (19s-monster-sculpt.js) gives every vertex its coat (vM.y: 0 bare .. 1 thick) and a skin tag
   (vM.z*255: 1 sinew, 2 bone under tight skin, 3 wet, 4 wound, 5 scar, 6 claw). Positions are rest space at
   the sculpt's scale; the head joint is at (0, 2.02, .16) and the head is sculpted MON_HS times its first size,
   so face positions are (p - head joint) / MON_HS; in front of z .1 the face is pulled in by MON_ZC. */
const MON_HS = 1.16, MON_HSG = MON_HS.toFixed(3), MON_ZC = .78;
/* the monster's material ids. Materials are interpolated across a triangle, so ids that meet on the mesh must be
   neighbours: hide 0, gum 1, eye 2 (a hide-eye edge passes through 1: a thin dark wet lid round each eye). With
   the gums at 12 every lip had a bright line of 'tooth' (11) and 'eye' (8) where the ids passed through them. Teeth,
   claws (11) and drool (13) are meshes of their own and never mix. */
const MON_GUM = 1, MON_EYE = 2;


/* vertex: breathing, a snarl twitching one side of the muzzle, an ear flicking back */
const MON_VS_DEFORM = `
 float br=uBreath.x*smoothstep(1.15,1.45,p.y)*smoothstep(1.95,1.6,p.y)*(.45+.55*smoothstep(-.1,.15,p.z));p+=n*br*.02;
 vec3 hp=(p-vec3(0.,2.02,.16))/${MON_HSG};
 float sn=smoothstep(.045,.0,length((hp-vec3(.03,.012,.19))*vec3(1.,1.5,.55)))*step(0.,p.x);p.y+=sn*uBreath.z*.009;p.z-=sn*uBreath.z*.004;
 vec3 e0=vec3(-.072,.105,-.02),ea=vec3(-.078,.07,-.11);float et=clamp(dot(hp-e0,ea)/dot(ea,ea),0.,1.);
 float ew=et*et*smoothstep(.045,.02,length(hp-e0-ea*et))*step(p.x,-.05);p+=vec3(-.25,.3,-.45)*ew*uBreath.w*.04;`;

/* vertex: fur shells stand out by the coat's length here, sag, trail behind its motion and stir in the wind */
const MON_VS_SHELL = `
 float fur=cM.y,l=.045*smoothstep(.4,.95,fur);
 l*=1.-.55*smoothstep(2.0,2.06,cP.y)*smoothstep(.1,.2,cP.z);
 float s=uSh;P+=vN*l*s;P.y-=l*.8*s*s;P+=uSway.xyz*s*s*l*9.;
 P.xz+=vec2(sin(uTime*1.7+cP.y*5.+cP.x*3.),cos(uTime*1.3+cP.y*4.))*l*s*s*(.12+.25*uSway.w);`;

/* fragment helpers: cells for the matted clumps of the coat */
const MON_FS_FN = `
uniform float uMonSelf;/* 1 while this is the player's own monster: a little more moonlit rim, so it can read its own shape */
vec4 mcell(vec2 u){vec2 i=floor(u),f=fract(u);float d1=9.,id=0.;vec2 o=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=i+g;vec2 h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);
  vec2 dv=g+.1+h*.8-f;float d=length(dv);if(d<d1){d1=d;o=dv;id=fract(h.x*17.3+h.y*3.1);}}
 return vec4(o,d1,id);}
/* the coat's sheen: matted dark fur gives back a dull glint tinted by the hair along its strands, never the white
   sheet of a person's clean hair (a torch held at the eye lit every strand of the old coat into tan paint) */
vec3 mSheen(vec3 P,vec3 T,vec3 Nn,vec3 A,float ao){vec3 V=normalize(uCam-P),o=vec3(0.);
 for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;float at=1./(d2+1.5)*pow(1.-d2/(r*r),2.);
  if(uLD[i].w>-1.){float c=dot(-L,uLD[i].xyz);float w=uLD[i].w;float h=smoothstep(w,w+.05,c);h=h*(.45+.55*smoothstep(w+.04,1.,c))+.02*smoothstep(0.,w,c);at*=h;if(h<=0.)continue;}
  float tl=dot(T,L),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)),c=-tl*tv+sl*sv;
  o+=uLC[i]*at*(A*pow(max(0.,c*.9+.1),40.)*.6+vec3(pow(max(0.,c),120.)*.002))*max(0.,dot(Nn,L))*ao;}
 {vec3 L=uSunD;float tl=dot(T,L),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)),c=-tl*tv+sl*sv,nl=dot(Nn,L);
  if(nl>0.&&uSunS>0.)o+=uSunC*A*pow(max(0.,c*.9+.1),40.)*.6*nl*ao*shSun(P,Nn);}
 return o;}
/* a height field's slope at this pixel as a rest-space normal offset (from screen-space derivatives) */
vec3 mBump(vec3 p,vec3 n,float h){vec3 dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);
 return -(dFdx(h)*r1+dFdy(h)*r2)*sign(det)/max(abs(det),1e-12);}`;

/* fragment: coat, hide, teeth and claws, gums, eyes.
   The hide is dark, cold and leathery: a net of creases and folds with dirt in them, pores and veins, mottled and
   bruised; it is never glossy (R stays high: a low roughness glitters as a white line along every wet edge). The
   eyes are small and sunk under the brows: a dim animal eyeshine toward a light, and a red glow with a black slit
   only while its night sight is on (uEye). */
const MON_FS = `
 float fur=vM.y;int tg=int(vM.z*255.+.5);vec3 tint=uPal[0]/vec3(.135,.112,.098);vec3 V=normalize(uCam-vP);
 vec3 red=vec3(1.,.07,.025);float eon=smoothstep(.02,.25,uEye);float px=length(fwidth(vR));
 vec3 hq=(p-vec3(0.,2.02,.16))/${MON_HSG};
 if(uSh>0.){/* the coat: single strands gathered into matted clumps that narrow to points toward the tips (each
   strand is looked up where it rooted: further out from its clump's middle the higher it is); patchy where it thins */
  float h=uSh;vec3 an=abs(nr);vec2 u=an.y>.8?vR.xz:an.x>an.z?vR.zy:vR.xy;
  /* the clumps wander: the coat parts and swirls a little instead of running in straight carved grooves */
  u+=vec2(fb(vR*7.)-.5,fb(vR*7.+5.)-.5)*.05+vec2(fb(vR*23.+2.)-.5,0.)*.012;
  float dens=fur+(fb(vR*6.)-.5)*.4;if(dens<.42+h*.2)discard;
  /* (on top of the back the hair runs back along the body: streaks there too, round clumps read as scales) */
  vec2 CS=an.y>.8?vec2(130.,16.):vec2(130.,16.);vec4 cl=mcell(u*CS);
  /* each strand ends at its own height: with only a few shells the clumps' edges would step in rings (petals) */
  float hj=h+(v3(vR*vec3(900.,260.,900.))-.5)*.22;float conv=clamp(hj,0.,1.)*(.45+.3*cl.w);
  /* each clump ends at its own length, each strand in it a little short of that: ragged tips, never one sheet */
  float cL=.55+.45*fract(cl.w*7.31);if(h>cL||cl.z>(.92-.12*cl.w)*(1.-conv))discard;
  vec2 su=u-(cl.xy/CS)*conv/(1.-conv);
  vec2 FS=an.y>.8?vec2(420.,110.):vec2(420.,110.);vec2 sc=su*FS,sf=fract(sc)-.5,sh=fract(sin(vec2(dot(floor(sc),vec2(127.1,311.7)),dot(floor(sc),vec2(269.5,183.3))))*43758.5);vec4 st=vec4(0.,0.,length(sf-(sh-.5)*.3),sh.x);float k=smoothstep(.9,.3,length(fwidth(su*FS)));
  if(k>.05&&(st.z>mix(1.,.42*(1.-.4*h/cL),k)||h>cL*mix(1.,.55+.45*st.w,k)))discard;
  /* near-black at the roots, dark brown-grey toward the tips, a few clumps greyed or rust-brown */
  vec3 root=vec3(.006,.0052,.0047),tip=cl.w>.92?vec3(.036,.035,.034):cl.w<.06?vec3(.032,.02,.014):vec3(.022,.019,.017);
  A=mix(root,tip,smoothstep(0.,1.,h/cL))*(.55+.9*fract(cl.w*3.7))*mix(1.,.75+.5*st.w,k)*tint;
  /* (almost no surface glint: with a torch held at the eye a glossy lobe lit every clump of the coat tan; the sheen
     along the strands is mSheen's) */
  R=.72;sp=.008;ao=mix(.28,1.,h*h)*mix(.45,1.,vE.x);tr=.3;gore=false;
  /* each clump is a cone of hair: its side turns away from the clump's middle, so every clump takes the light its own way */
  vec2 tl=-cl.xy*.8*(.4+h);tl.y*=.1;/* (across the hair only: a tilt along it shaded every clump as a scale) */dn=an.y>.8?vec3(tl.x,0.,tl.y):an.x>an.z?vec3(0.,tl.y,tl.x):vec3(tl.x,tl.y,0.);
  vec3 T=normalize(qrot(vQ,normalize(vec3(0.,-1.,0.)-nr*(-nr.y)+vec3(0.,0.,.001))));
  xs+=mSheen(vP,T,Ng,A,ao);}
 else if(M==0){
  /* relief: long folds across the limbs and round the joints, a leathery net of creases, fine wrinkles and pores;
     detail finer than a pixel or two fades out (no shimmer) */
  float k2=smoothstep(.005,.0018,px),k3=smoothstep(.0018,.0007,px);
  float c1=abs(fb(vec3(p.x*30.,p.y*72.,p.z*30.)+fb(p*18.)*1.7)-.5),c2=abs(v3(p*140.+fb(p*36.)*1.6)-.5),c3=abs(v3(vec3(p.x*380.,p.y*520.,p.z*380.)+v3(p*90.)*2.)-.5);
  float f1=smoothstep(.07,.0,c1),f2=smoothstep(.075,.0,c2)*k2,f3=smoothstep(.09,.0,c3)*k3;
  float bone=tg==2?1.:0.,sinew=tg==1?1.:0.;
  /* the face: leathery snarl folds across the muzzle behind where the nose was, wrinkles fanning back from the gape */
  float face=smoothstep(-.02,.04,hq.z)*smoothstep(.14,.08,hq.y)*smoothstep(-.09,-.05,hq.y);
  float fold=smoothstep(.12,.15,hq.z)*smoothstep(.215,.18,hq.z)*smoothstep(.0,.03,hq.y)*smoothstep(-.3,.8,sin(hq.z*560.+fb(p*30.)*3.));
  float wr=smoothstep(.055,.09,hq.z)*smoothstep(.16,.11,hq.z)*smoothstep(-.035,.0,hq.y)*smoothstep(.06,.02,hq.y)*smoothstep(-.2,.9,sin(atan(hq.y+.005,hq.z-.085)*34.));
  float brw=smoothstep(.03,.0,abs(hq.y-.085))*smoothstep(.0,.06,hq.z)*smoothstep(-.4,.9,sin(hq.y*700.+fb(p*25.)*2.));/* furrows across the brow */
  float hgt=-.0055*f1*(1.-.6*bone)-.001*f2-.0005*f3-.004*(fold+wr+brw*.7)+.0004*v3(p*900.)*k3;
  /* veins: raised, wandering, only where the hide is bare */
  float vn=smoothstep(.03,.0,abs(fb(p*vec3(15.,5.5,15.)+4.)-.5))*(1.-smoothstep(.3,.7,fur))*(1.-bone);
  hgt+=.0025*vn;
  if(sinew>0.)hgt+=.002*sin(dot(p,vec3(260.,-90.,260.))+fb(p*30.)*4.);
  dn+=mBump(p,nr,hgt)*.9;
  /* colour: cold dark grey-brown, mottled and bruised, a little raw round the joints, grimy in every crease */
  float m1=fb(p*6.),m2=fb(p*19.+3.),m3=fb(p*55.);
  vec3 hide=mix(vec3(.031,.027,.025),vec3(.058,.05,.045),m1);
  hide=mix(hide,vec3(.026,.021,.02),smoothstep(.5,.72,m2)*.7);                         /* dark blotches */
  hide=mix(hide,vec3(.055,.04,.046),smoothstep(.58,.8,fb(p*4.+11.))*.45);             /* bruised, purplish */
  hide=mix(hide,vec3(.07,.036,.03),smoothstep(.62,.82,fb(p*3.5+9.))*.4);              /* inflamed patches */
  hide*=.82+.36*m3;
  float ext=max(smoothstep(.75,.5,p.y)*smoothstep(.6,.78,abs(p.x)),smoothstep(.34,.12,p.y));
  hide=mix(hide,vec3(.026,.022,.019)*(.8+.4*m3),ext*.6);                                /* filthy hands and feet */
  hide=mix(hide,vec3(.01,.0085,.0075),smoothstep(.35,.8,fur));                          /* under the coat */
  hide=mix(hide,hide*1.25+vec3(.01,.009,.007),bone*.5*(1.-ext*.5));                      /* stretched pale over bone */
  hide=mix(hide,vec3(.03,.026,.03),vn*.5);
  float cav=max(f1*(1.-.5*bone),f2*.35);hide*=1.-cav*.45-f3*.12;                           /* dirt in the creases */
  hide*=1.+.18*smoothstep(.0,.0025,hgt+.001)*(1.-cav);                                   /* the ridges between catch the light */
  hide*=mix(.5,1.,vE.x);
  /* a few coarse dark hairs standing in the bare hide */
  float hs=smoothstep(.95,.98,v3(vec3(p.x*300.,p.y*70.,p.z*300.)))*(1.-ext)*smoothstep(.05,.3,fur);hide*=1.-hs*.35;
  /* a dull sheen broken up by every crease: skin, not clay (a matt hide read as a latex cast) */
  A=hide*tint;R=.6-.06*bone;sp=.045+.012*bone;tr=.25;
  /* the face: dark round the sockets, darker in the mouth's corners and in the folds */
  float sock=smoothstep(.034,.014,length(vec3(abs(hq.x)-.05,hq.y-.048,(hq.z-.09)*.7)));A*=1.-sock*.8;
  float lipc=smoothstep(.03,.0,length(vec3(abs(hq.x)-.045,hq.y+.015,hq.z-.1)));A*=1.-lipc*.6;
  A*=1.-face*.4;A*=1.-(fold+wr)*.45;
  if(tg==3){/* the rotted nose: a black hole, dry and rough at its edges */A=vec3(.012,.008,.007);R=.85;sp=.02;}
  if(tg==4){/* an old wound: a dark crusted gash, healed badly, a little moist in its depth (creepy, not bloody) */
   float w=fb(p*90.);A=mix(vec3(.028,.012,.01),vec3(.05,.024,.02),w);A=mix(A,vec3(.016,.01,.008),smoothstep(.5,.75,fb(p*40.+3.))*.8);
   R=.6;sp=.06;tr=.2;dn+=nz3(p*300.)*.5;}
  if(tg==5){A=mix(A,vec3(.1,.085,.075),.6);dn+=vec3(0.,0.,sin(p.y*900.)*.3);R=.78;}
  /* damp round the mouth: a dull film on the muzzle's edge over the gums and on the chin (no bright line) */
  float wet=smoothstep(.02,.0,abs(hq.y+.004))*smoothstep(.07,.11,hq.z)*smoothstep(.4,.7,fb(p*45.));
  wet=max(wet,smoothstep(.02,.0,abs(hq.y+.05))*smoothstep(.14,.18,hq.z)*smoothstep(.45,.75,fb(p*40.+2.))*.8);
  R=mix(R,.62,wet);sp=mix(sp,.05,wet);A*=1.-.3*wet;
  /* the lids: dark, raw and moist round each eye; while it sees in the dark the eyes cast a little red on them */
  float rim=smoothstep(.022,.014,length(vec3(abs(hq.x)-.05,hq.y-.048,(hq.z-.087)*.9)));A=mix(A,vec3(.03,.01,.01),rim*.8);R=mix(R,.5,rim);sp=mix(sp,.07,rim);
  em+=red*eon*uEye*.05*smoothstep(.024,.012,length(vec3(abs(hq.x)-.05,hq.y-.048,(hq.z-.087)*.8)));}
 else if(M==13){/* drool: thin, dark and wet: a glint here and there, never a glowing ribbon */A=vec3(.03,.024,.02);R=.38;sp=.25;}
 else if(M==11){if(tg==6){/* claws and spurs: black horn, ridged along their length, worn paler at the edges */
   float f=fb(p*60.);A=vec3(.02,.016,.013)*(.7+.6*f);A=mix(A,vec3(.1,.085,.065),smoothstep(.65,.85,fb(p*30.+5.))*.35);
   dn+=vec3(sin(p.x*700.+p.z*700.)*.2,0.,cos(p.x*700.)*.15);R=.5;sp=.08;}
  else{/* teeth: yellowed and brown-stained toward the gums, chipped */
   float f=v3(p*80.),ti=fract(sin(dot(floor(p*90.),vec3(12.9,78.2,37.7)))*4375.5);A=mix(vec3(.22,.19,.13),vec3(.12,.09,.055),ti*ti)*(.65+.5*f);float rt=hq.y>-.02?smoothstep(-.02,-.005,hq.y):smoothstep(-.03,-.04,hq.y);
   A=mix(A,vec3(.08,.05,.025),max(rt*.75,smoothstep(.55,.85,fb(p*35.))*.5));R=.5;sp=.1;dn+=nz3(p*400.)*.3;}}
 else if(M==${MON_GUM}){/* gums, palate, tongue: dark, swollen, damp flesh, lumpy */
  float f=fb(p*70.);A=vec3(.024,.009,.01)*(.55+f);A=mix(A,vec3(.04,.016,.016),smoothstep(.55,.85,fb(p*25.)));A=mix(A,vec3(.016,.006,.007),smoothstep(.6,.85,fb(p*18.+4.))*.6);
  R=.5;sp=.09;dn+=nz3(p*220.)*.8;tr=.3;}
 else if(M==${MON_EYE}){/* eyes: small, far back in the sockets, a slit pupil */
  float fa=max(dot(N,V),0.);vec2 e2=hq.xy-vec2(sign(p.x)*.05,.048);
  float ir=smoothstep(.0095,.007,length(e2)),pu=smoothstep(.0019,.0009,abs(e2.x)*(1.+9.*abs(e2.y)/.0085))*ir;
  A=mix(vec3(.006,.004,.003),mix(vec3(.04,.026,.01),vec3(.001),pu),ir);
  /* off: a dim yellow-green animal eyeshine, only toward whoever looks straight in. On: the iris burns red round a black slit */
  vec3 shine=vec3(.45,.4,.16)*(.01+.12*pow(fa,6.));
  em=mix(shine*ir*(1.-pu),red*(1.+3.*uEye)*(.5+.5*fa)*ir*(1.-pu*.95)+red*eon*.06*(1.-ir),eon);
  R=.32;sp=.3;/* (a small sphere: one wet point of light, not a line) */}
 {/* rim: the coat's edges catch the sky and the lamps behind it, so its shape reads in the dark */
  float ri=pow(1.-abs(dot(Ng,V)),3.);em+=vec3(.42,.46,.55)*(uAmU+uMonSelf*vec3(.008,.01,.014))*ri*(uSh>0.?.55*uSh:M==0?.2*smoothstep(.3,.8,fur):0.)*ao;}`;

/* hair cards (material 30): the mane stirs in the wind far more than a person's hair */
const MON_VS_CARD = `P+=vec3(sin(uTime*1.3+cP.y*7.+cP.x*5.),.2*sin(uTime*2.1+cP.z*9.),cos(uTime*1.1+cP.z*6.+cP.x*3.))*(.012+.02*uSway.w)*s*s*uK;`;
/* fragment, hair cards: near-black brown locks, some greyed and dirty, a few rust-brown */
const MON_CARD_FS = `float k=fract(vA.w*3.7+.5);hc=k<.7?vec3(.018,.015,.013):k<.94?vec3(.027,.023,.02):vec3(.032,.025,.019);hc*=uPal[0]/vec3(.135,.112,.098);`;
