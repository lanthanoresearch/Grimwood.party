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
 lKn(P);for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;float at=lAt(i,d2,r);
  if(uLD[i].w>-1.){float c=dot(-L,uLD[i].xyz);float w=uLD[i].w;float h=smoothstep(w,w+.05,c);h=h*(.45+.55*smoothstep(w+.04,1.,c))+.02*smoothstep(0.,w,c);at*=h;if(h<=0.)continue;}
  float tl=dot(T,L),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)),c=-tl*tv+sl*sv;
  o+=uLC[i]*at*(A*pow(max(0.,c*.9+.1),40.)*.9+vec3(pow(max(0.,c),120.)*.003))*max(0.,dot(Nn,L))*ao;}
 {vec3 L=uSunD;float tl=dot(T,L),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)),c=-tl*tv+sl*sv,nl=dot(Nn,L);
  if(nl>0.&&uSunS>0.)o+=uSunC*(wxMoon(P)+4.5*uWf.z)*A*pow(max(0.,c*.9+.1),40.)*.6*nl*ao*shSun(P,Nn);}
 return o;}
/* the hide's relief height at a rest-space point: long folds and a leathery net of creases, fine wrinkles and pores.
   kf: how much of the fine detail this pixel can resolve (0 far .. 1 close); fu: the coat here (no wrinkles under it) */
uniform float uMonQ;/* the relief's quality: 0 low (no relief from the fine terms), 1 med, 2 high */
float mHgt(vec3 p,vec2 kf,float bone,float fu){vec3 hq=(p-vec3(0.,2.02,.16))/${MON_HSG};
 float c1=abs(fb(vec3(p.x*30.,p.y*72.,p.z*30.)+fb(p*18.)*1.7)-.5);float h=-.005*pow(smoothstep(.13,.0,c1),1.6)*(1.-.6*bone);
 if(kf.x>0.){float c2=abs(v3(p*140.+fb(p*36.)*1.6)-.5);h-=.0012*pow(smoothstep(.12,.0,c2),1.5)*kf.x;}
 if(kf.y>0.){float c3=abs(v3(vec3(p.x*380.,p.y*520.,p.z*380.)+v3(p*90.)*2.)-.5);h-=(.0005*smoothstep(.09,.0,c3)-.0003*v3(p*900.))*kf.y;}
 /* the face: a few deep snarl folds across the muzzle behind where the nose was, and wrinkles fanning back from the gape */
 float fold=smoothstep(.11,.14,hq.z)*smoothstep(.215,.18,hq.z)*smoothstep(-.005,.03,hq.y)*smoothstep(-.1,.9,sin(hq.z*170.+fb(p*14.)*2.5));
 float wr=smoothstep(.055,.09,hq.z)*smoothstep(.16,.11,hq.z)*smoothstep(-.035,.0,hq.y)*smoothstep(.06,.02,hq.y)*smoothstep(-.1,.9,sin(atan(hq.y+.005,hq.z-.085)*16.+fb(p*20.)*2.));
 float brw=smoothstep(.025,.0,abs(hq.y-.09+.012*sin(hq.x*40.)))*smoothstep(.02,.07,hq.z)*smoothstep(-.2,.8,sin(hq.y*240.+fb(p*16.)*2.));/* two or three furrows across the brow */
 h-=.0035*(fold+wr+brw*.6)*(1.-fu);
 /* veins: raised, wandering, only where the hide is bare */
 h+=.0025*smoothstep(.03,.0,abs(fb(p*vec3(15.,5.5,15.)+4.)-.5))*(1.-smoothstep(.3,.7,fu))*(1.-bone);
 return h;}
/* the relief as a rest-space normal offset: the height's slope by finite differences one pixel apart in object space
   (screen-space derivatives of it came out in 2x2 blocks: slats and stair-steps across the snout) */
vec3 mRelief(vec3 p,vec3 n,vec2 kf,float bone,float fu,float e,out float h0){
 vec3 t1=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),t2=cross(n,t1);
 h0=mHgt(p,kf,bone,fu);float hx=mHgt(p+t1*e,kf,bone,fu),hy=mHgt(p+t2*e,kf,bone,fu);
 return -((hx-h0)*t1+(hy-h0)*t2)/e;}`;

/* fragment: coat, hide, teeth and claws, gums, eyes.
   The hide is dark, cold and leathery: a net of creases and folds with dirt in them, pores and veins, mottled and
   bruised; it is never glossy (R stays high: a low roughness glitters as a white line along every wet edge). The
   eyes are small and sunk under the brows: a dim animal eyeshine toward a light, and a red glow with a black slit
   only while its night sight is on (uEye). */
const MON_FS = `
 float fur=vM.y;int tg=int(vM.z*255.+.5);vec3 tint=uPal[0]/vec3(.135,.112,.098);vec3 V=normalize(uCam-vP);
 vec3 red=vec3(1.,.07,.025);float eon=smoothstep(.02,.25,uEye);float px=length(fwidth(vR));
 vec3 hq=(p-vec3(0.,2.02,.16))/${MON_HSG};
 if(uSh>0.){/* the coat: fine strands lying down the body. Each strand is a column through the shells, looked up where
   it rooted; toward their tips the strands lean in to the middle of their lock, so the coat parts into loose matted
   locks with dark gaps at the roots. What reads is the strands (one shade each, long and thin, ending at their own
   lengths) and the shade deepening toward the roots: no lock has an edge, a shade or a facet of its own (locks shaded
   one by one, with ragged ends cut at one height, read as rows of wood shavings or shingles under a torch) */
  float h=uSh;vec3 an=abs(nr);vec2 u=an.y>.8?vR.xz:an.x>an.z?vR.zy:vR.xy;
  /* the hair wanders: it parts and swirls a little instead of running in straight grooves */
  u+=vec2(fb(vR*7.)-.5,fb(vR*7.+5.)-.5)*.05+vec2(fb(vR*23.+2.)-.5,0.)*.012;
  /* where the coat ends it thins out in ragged patches (no hard cuff round a wrist or ankle) */
  float dens=fur+(fb(vR*6.)-.5)*.4+(fb(vR*vec3(2.5,1.2,2.5)+8.)-.5)*.35;if(dens<.42+h*.25)discard;
  vec2 CS=vec2(75.,12.);vec4 cl=mcell(u*CS);float lockL=.72+.28*fract(cl.w*7.31);
  float hj=clamp(h+(v3(vR*vec3(900.,260.,900.))-.5)*.2,0.,1.);
  vec2 su=u-(cl.xy/CS)*hj*.6;
  /* strands (fibres of a few hairs, a few mm across): a line along the hair in each cell, its own offset, shade and
     length; many end short, few run the lock's whole length, so the coat thins to wisps toward its surface */
  vec2 FS=vec2(260.,40.);vec2 sc=su*FS,sf=fract(sc)-.5,sh=fract(sin(vec2(dot(floor(sc),vec2(127.1,311.7)),dot(floor(sc),vec2(269.5,183.3))))*43758.5);
  float sL=lockL*(.28+.72*sh.y);if(h>sL)discard;
  float k=smoothstep(1.,.4,length(fwidth(sc)));
  float th=mix(.5,.42*(1.-.55*h/sL),k)*(uMonQ<.5?1.25:1.);/* (fewer shells on low: fuller strands, no black grain between them) */if(abs(sf.x-(sh.x-.5)*.2)>th)discard;
  /* near-black at the roots, dark brown-grey toward the tips; a few locks greyed or rust-brown, every strand its own shade */
  float t=smoothstep(0.,1.,h/max(sL,.3));
  vec3 root=vec3(.005,.0043,.004),tip=cl.w>.93?vec3(.03,.029,.028):cl.w<.07?vec3(.026,.018,.012):vec3(.018,.0165,.0155);
  A=mix(root,tip,t)*(.75+.5*fract(cl.w*3.7))*(.8+.4*v3(vec3(su*vec2(110.,7.),3.)))*mix(1.,.55+.9*fract(sh.x*13.7),k)*tint;
  /* (almost no surface glint: the sheen along the strands is mSheen's) */
  R=.72;sp=.008;ao=mix(.2,1.,h*h)*mix(.45,1.,vE.x);tr=.3;gore=false;
  vec3 T=normalize(qrot(vQ,normalize(vec3(0.,-1.,0.)-nr*(-nr.y)+vec3(0.,0.,.001))));
  xs+=mSheen(vP,T,Ng,A,ao);}
 else if(M==0){
  /* relief: long folds round the joints, a leathery net of creases, fine wrinkles and pores, raised veins on bare hide;
     detail finer than a pixel or two fades out (no shimmer), and the fine terms only on medium quality and up */
  float bone=tg==2?1.:0.,sinew=tg==1?1.:0.,bare=1.-smoothstep(.3,.7,fur);
  vec2 kf=vec2(smoothstep(.005,.0018,px)*step(.5,uMonQ),smoothstep(.0018,.0007,px)*step(1.5,uMonQ))*bare;
  float hgt;dn+=mRelief(p,nr,kf,bone,fur,max(px*.8,.0006),hgt)*bare*.8;
  if(sinew>0.)dn+=normalize(vec3(260.,-90.,260.))*cos(dot(p,vec3(260.,-90.,260.))+fb(p*30.)*4.)*.15;/* tendons: cords along the limb */
  float face=smoothstep(-.02,.04,hq.z)*smoothstep(.14,.08,hq.y)*smoothstep(-.09,-.05,hq.y);
  /* colour: cold dark grey-brown, mottled and bruised, a little raw round the joints, grimy in the creases */
  float m1=fb(p*6.),m2=fb(p*19.+3.),m3=fb(p*55.);
  vec3 hide=mix(vec3(.022,.019,.018),vec3(.042,.036,.033),m1);
  hide=mix(hide,vec3(.017,.014,.013),smoothstep(.5,.72,m2)*.7);                         /* dark blotches */
  hide=mix(hide,vec3(.04,.029,.034),smoothstep(.58,.8,fb(p*4.+11.))*.45);             /* bruised, purplish */
  hide=mix(hide,vec3(.05,.026,.022),smoothstep(.62,.82,fb(p*3.5+9.))*.4);              /* inflamed patches */
  hide*=(.85+.3*m3)*(.72+.56*fb(p*28.+6.));
  float ext=max(smoothstep(.75,.5,p.y)*smoothstep(.6,.78,abs(p.x)),smoothstep(.34,.12,p.y));
  hide=mix(hide,vec3(.019,.016,.014)*(.8+.4*m3),ext*.6);                                /* filthy hands and feet */
  /* under the coat: near black, its edge ragged like the coat's own (no cuff line round a wrist) */
  hide=mix(hide,vec3(.009,.0078,.007),smoothstep(.25,.7,fur+(fb(p*vec3(2.5,1.2,2.5)+8.)-.5)*.35));
  hide=mix(hide,hide*1.2+vec3(.006,.0055,.0045),bone*.5*(1.-ext*.5));                      /* stretched pale over bone */
  float cav=smoothstep(.0,-.005,hgt);hide*=1.-cav*.32*bare;                            /* dirt in the creases */
  hide*=mix(.5,1.,vE.x);
  /* a dull sheen broken up by the creases: skin, not clay */
  A=hide*tint;R=.6-.06*bone;sp=(.045+.012*bone)*(1.-.6*cav);tr=.25;
  /* the face: dark sockets (the eyes shine out of shadow), darker in the mouth's corners and in the folds */
  float sock=smoothstep(.04,.016,length(vec3(abs(hq.x)-.05,hq.y-.05,(hq.z-.092)*.7)));A*=1.-sock*.85;
  float lipc=smoothstep(.03,.0,length(vec3(abs(hq.x)-.045,hq.y+.015,hq.z-.1)));A*=1.-lipc*.6;
  A*=1.-face*.3;
  if(tg==3){/* the rotted nose: a black hole, dry and rough at its edges */A=vec3(.012,.008,.007);R=.85;sp=.02;}
  if(tg==4){/* an old wound: a dark crusted gash, healed badly, a little moist in its depth (creepy, not bloody) */
   float w=fb(p*90.);A=mix(vec3(.028,.012,.01),vec3(.05,.024,.02),w);A=mix(A,vec3(.016,.01,.008),smoothstep(.5,.75,fb(p*40.+3.))*.8);
   R=.6;sp=.06;tr=.2;dn+=nz3(p*300.)*.5*kf.x;}
  if(tg==5){A=mix(A,vec3(.1,.085,.075),.6);R=.78;}
  /* damp round the mouth: a dull film on the muzzle's edge over the gums and on the chin (no bright line) */
  float wet=smoothstep(.02,.0,abs(hq.y+.004))*smoothstep(.07,.11,hq.z)*smoothstep(.4,.7,fb(p*45.));
  wet=max(wet,smoothstep(.02,.0,abs(hq.y+.05))*smoothstep(.14,.18,hq.z)*smoothstep(.45,.75,fb(p*40.+2.))*.8);
  R=mix(R,.55,wet);sp=mix(sp,.07,wet);A*=1.-.3*wet;
  /* the lids: dark and wet round each eye (a red rim read as glowing eyes with its night sight off); while it sees in the dark the eyes light them red */
  float rd=length(vec3(abs(hq.x)-.05,hq.y-.05,(hq.z-.092)*.9)),rim=smoothstep(.026,.018,rd);
  A=mix(A,vec3(.012,.008,.007),rim*.85);R=mix(R,.38,rim);sp=mix(sp,.12,rim);
  em+=red*eon*(.3+uEye)*.022*smoothstep(.031,.018,rd);/* (hardly: only the eyes themselves glow, owner msg 168) */}
 else if(M==13){/* drool: thin, dark and wet: a glint here and there, never a glowing ribbon */A=vec3(.03,.024,.02);R=.38;sp=.25;}
 else if(M==11){if(tg==6){/* claws and spurs: black horn, ridged along their length, worn paler at the edges */
   float f=fb(p*60.);A=vec3(.02,.016,.013)*(.7+.6*f);A=mix(A,vec3(.1,.085,.065),smoothstep(.65,.85,fb(p*30.+5.))*.35);
   dn+=vec3(sin(p.x*700.+p.z*700.)*.2,0.,cos(p.x*700.)*.15);R=.5;sp=.08;}
  else{/* teeth: yellowed and brown-stained toward the gums, chipped */
   float f=v3(p*80.),ti=fract(sin(dot(floor(p*90.),vec3(12.9,78.2,37.7)))*4375.5);A=mix(vec3(.07,.058,.04),vec3(.045,.033,.02),ti*ti)*(.65+.5*f);float rt=hq.y>-.02?smoothstep(-.02,-.005,hq.y):smoothstep(-.03,-.04,hq.y);
   A=mix(A,vec3(.035,.022,.012),max(rt*.75,smoothstep(.55,.85,fb(p*35.))*.5));A*=.35+.65*smoothstep(.08,.2,hq.z);/* in the mouth's shade further back */R=.5;sp=.1;dn+=nz3(p*400.)*.3;}}
 else if(M==${MON_GUM}){/* gums, palate, tongue: dark, swollen, damp flesh, lumpy */
  float f=fb(p*70.);A=vec3(.016,.006,.0065)*(.55+f);A=mix(A,vec3(.026,.011,.011),smoothstep(.55,.85,fb(p*25.)));A=mix(A,vec3(.016,.006,.007),smoothstep(.6,.85,fb(p*18.+4.))*.6);
  R=.5;sp=.09;dn+=nz3(p*220.)*.8;tr=.3;}
 else if(M==${MON_EYE}){/* eyes: far back in the sockets, a slit pupil */
  float fa=max(dot(N,V),0.);vec2 e2=hq.xy-vec2(sign(p.x)*.05,.05);
  float ir=smoothstep(.0125,.009,length(e2)),pu=smoothstep(.0024,.0012,abs(e2.x)*(1.+9.*abs(e2.y)/.01))*ir;
  A=mix(vec3(.004,.003,.0025),mix(vec3(.04,.028,.01),vec3(.001),pu),ir);
  /* off: a dim yellow-green animal eyeshine toward whoever looks straight in. On: the iris burns red round a black
     slit and the whole eye glows (seen from far off, in the dark) */
  vec3 shine=vec3(.45,.4,.16)*(.015+.2*pow(fa,6.));
  em=mix(shine*ir*(1.-pu),red*(.9+1.3*uEye)*(.5+.5*fa)*ir*(1.-pu*.8)+red*eon*.35*(1.-ir),eon);
  R=.2;sp=.25;/* (a small wet sphere: one point of light) */}
 {/* rim: the coat's edges catch the sky and the lamps behind it, so its shape reads in the dark */
  float ri=pow(1.-abs(dot(Ng,V)),3.);em+=vec3(.42,.46,.55)*(uAmU+uMonSelf*vec3(.008,.01,.014))*ri*(uSh>0.?.55*uSh:M==0?.2*smoothstep(.3,.8,fur):0.)*ao;}`;

/* hair cards (material 30): the mane stirs in the wind far more than a person's hair */
const MON_VS_CARD = `P+=vec3(sin(uTime*1.3+cP.y*7.+cP.x*5.),.2*sin(uTime*2.1+cP.z*9.),cos(uTime*1.1+cP.z*6.+cP.x*3.))*(.012+.02*uSway.w)*s*s*uK;`;
/* fragment, hair cards: near-black brown locks, some greyed and dirty, a few rust-brown */
const MON_CARD_FS = `float k=fract(vA.w*3.7+.5);hc=k<.7?vec3(.012,.01,.0088):k<.94?vec3(.018,.0155,.0135):vec3(.021,.016,.012);/* (as dark as the coat's tips: lighter locks hanging over it read as pale shavings) */hc*=uPal[0]/vec3(.135,.112,.098);`;
