/* ===== The Pale One: its surface rules in the fur shader (19p-fur-shader.js, uKind 2) =====
   The sculpt (19s-monster-sculpt.js) gives every vertex how much hair roots there (vM.y) and a skin tag
   (vM.z*255: 1 sinew, 2 bone under tight skin, 6 claw). Positions are rest space at
   the sculpt's scale; the head joint is at (0, 2.02, .16) and the head is sculpted MON_HS times its first size,
   so face positions are (p - head joint) / MON_HS; in front of z .1 the face is pulled in by MON_ZC. */
const MON_HS = 1.16, MON_HSG = MON_HS.toFixed(3), MON_ZC = .78;
/* the monster's material ids. Materials are interpolated across a triangle, so ids that meet on the mesh must be
   neighbours: hide 0, gum 1, eye 2 (a hide-eye edge passes through 1: a thin dark wet lid round each eye). With
   the gums at 12 every lip had a bright line of 'tooth' (11) and 'eye' (8) where the ids passed through them. Teeth,
   claws (11) and drool (13) are meshes of their own and never mix. */
const MON_GUM = 1, MON_EYE = 2;


/* vertex: breathing, a snarl twitching one side of the muzzle, its ears turning after sounds (uBreath.w, one before the other) */
const MON_VS_DEFORM = `
 float br=uBreath.x*smoothstep(1.15,1.45,p.y)*smoothstep(1.95,1.6,p.y)*(.45+.55*smoothstep(-.1,.15,p.z));p+=n*br*.02;
 vec3 hp=(p-vec3(0.,2.02,.16))/${MON_HSG};
 float sn=smoothstep(.045,.0,length((hp-vec3(.03,.012,.19))*vec3(1.,1.5,.55)))*step(0.,p.x);p.y+=sn*uBreath.z*.009;p.z-=sn*uBreath.z*.004;
 float ew=smoothstep(.13,.3,hp.y)*smoothstep(.06,.085,abs(p.x)),es=sign(p.x);p+=vec3(es*(.35+.65*uBreath.w*es),-.25*abs(uBreath.w),.9*uBreath.w*es)*ew*.045;`;

/* fragment helpers */
const MON_FS_FN = `
uniform float uMonSelf;/* 1 while this is the player's own monster: a little more moonlit rim, so it can read its own shape */
/* the sheen of its hair: a dull glint tinted by the hair along its strands, never the white sheet of a person's clean hair */
vec3 mSheen(vec3 P,vec3 T,vec3 Nn,vec3 A,float ao){vec3 V=normalize(uCam-P),o=vec3(0.);
 lKn(P);for(int i=0;i<uNL;i++){vec3 L=uLP[i].xyz-P;float d2=dot(L,L),r=uLP[i].w;if(d2>r*r)continue;float d1=sqrt(d2);L/=d1;float at=lAt(i,d2,r);
  if(uLD[i].w>-1.){float c=dot(-L,uLD[i].xyz);float w=uLD[i].w;float h=smoothstep(w,w+.05,c);h=h*(.45+.55*smoothstep(w+.04,1.,c))+.02*smoothstep(0.,w,c);at*=h;if(h<=0.)continue;}
  float tl=dot(T,L),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)),c=-tl*tv+sl*sv;
  o+=uLC[i]*at*(A*pow(max(0.,c*.9+.1),40.)*.9+vec3(pow(max(0.,c),120.)*.003))*max(0.,dot(Nn,L))*ao;}
 {vec3 L=uSunD;float tl=dot(T,L),tv=dot(T,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)),c=-tl*tv+sl*sv,nl=dot(Nn,L);
  if(nl>0.&&uSunS>0.)o+=uSunC*(wxMoon(P)+7.*uWf.z)*A*pow(max(0.,c*.9+.1),40.)*.6*nl*ao*shSun(P,Nn);}
 return o;}
/* the hide's relief height at a rest-space point: long folds and a leathery net of creases, fine wrinkles and pores.
   kf: how much of the fine detail this pixel can resolve (0 far .. 1 close); fu: how much hair is rooted here (fewer wrinkles) */
uniform float uMonQ;/* the relief's quality: 0 low (no relief from the fine terms), 1 med, 2 high */
float mHgt(vec3 p,vec2 kf,float bone,float fu){vec3 hq=(p-vec3(0.,2.02,.16))/${MON_HSG};
 float c1=abs(fb(vec3(p.x*30.,p.y*72.,p.z*30.)+fb(p*18.)*1.7)-.5);float h=-.0022*pow(smoothstep(.13,.0,c1),1.6)*(1.-.6*bone);
 if(kf.x>0.){float c2=abs(v3(p*140.+fb(p*36.)*1.6)-.5);h-=.0012*pow(smoothstep(.12,.0,c2),1.5)*kf.x;}
 if(kf.y>0.){float c3=abs(v3(vec3(p.x*380.,p.y*520.,p.z*380.)+v3(p*90.)*2.)-.5);h-=(.0005*smoothstep(.09,.0,c3)-.0003*v3(p*900.))*kf.y;}
 /* the face: a few deep snarl folds across the muzzle behind where the nose was, and wrinkles fanning back from the gape */
 float fold=smoothstep(.11,.14,hq.z)*smoothstep(.215,.18,hq.z)*smoothstep(-.005,.03,hq.y)*smoothstep(-.1,.9,sin(hq.z*170.+fb(p*14.)*2.5));
 float wr=smoothstep(.055,.09,hq.z)*smoothstep(.16,.11,hq.z)*smoothstep(-.035,.0,hq.y)*smoothstep(.06,.02,hq.y)*smoothstep(-.1,.9,sin(atan(hq.y+.005,hq.z-.085)*16.+fb(p*20.)*2.));
 float brw=smoothstep(.025,.0,abs(hq.y-.09+.012*sin(hq.x*40.)))*smoothstep(.02,.07,hq.z)*smoothstep(-.2,.8,sin(hq.y*240.+fb(p*16.)*2.));/* two or three furrows across the brow */
 h-=.0035*(fold+wr+brw*.6)*(1.-fu);
 /* veins: raised, wandering, only where the hide is bare */
 h+=.0016*smoothstep(.05,.0,abs(v3(p*vec3(13.,4.5,13.)+v3(p*31.)*.5+4.)-.5))*(1.-bone)*smoothstep(.42,.62,fb(p*5.+20.));
 return h;}
/* the relief as a rest-space normal offset: the height's slope by finite differences one pixel apart in object space
   (screen-space derivatives of it came out in 2x2 blocks: slats and stair-steps across the snout) */
vec3 mRelief(vec3 p,vec3 n,vec2 kf,float bone,float fu,float e,out float h0){
 vec3 t1=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),t2=cross(n,t1);
 h0=mHgt(p,kf,bone,fu);float hx=mHgt(p+t1*e,kf,bone,fu),hy=mHgt(p+t2*e,kf,bone,fu);
 return -((hx-h0)*t1+(hy-h0)*t2)/e;}`;

/* fragment: hide, teeth and claws, gums, eyes.
   The hide is white and cold: a net of creases and folds with dirt in them, pores, veins and bruises; it is never glossy
   (R stays high: a low roughness glitters as a white line along every wet edge). The eyes are small, white and sunk under
   the brows: a dim eyeshine toward a light, and a white glow only while its sound sight is on (uEye). */
const MON_FS = `
 float fur=vM.y;int tg=int(vM.z*255.+.5);vec3 tint=uPal[0]/vec3(.135,.112,.098);vec3 V=normalize(uCam-vP);
 vec3 glw=vec3(.80,.92,1.);float eon=smoothstep(.02,.25,uEye);float px=length(fwidth(vR));
 vec3 hq=(p-vec3(0.,2.02,.16))/${MON_HSG};
 if(M==0){
  /* relief: long folds round the joints, a leathery net of creases, fine wrinkles and pores, raised veins on bare hide;
     detail finer than a pixel or two fades out (no shimmer), and the fine terms only on medium quality and up */
  float bone=tg==2?1.:0.,sinew=tg==1?1.:0.,bare=1.-.5*smoothstep(.3,.8,fur);
  vec2 kf=vec2(smoothstep(.005,.0018,px)*step(.5,uMonQ),smoothstep(.0018,.0007,px)*step(1.5,uMonQ))*bare;
  float hgt;dn+=mRelief(p,nr,kf,bone,fur,max(px*.8,.0006),hgt)*bare*.8;
  if(sinew>0.)dn+=normalize(vec3(260.,-90.,260.))*cos(dot(p,vec3(260.,-90.,260.))+fb(p*30.)*4.)*.15;/* tendons: cords along the limb */
  float face=smoothstep(-.02,.04,hq.z)*smoothstep(.14,.08,hq.y)*smoothstep(-.09,-.05,hq.y);
  /* colour: bloodless white, blue-grey where the blood has settled, a little raw at the joints and round the holes of the
     face, the net of veins showing through, dirt in the creases, hands and feet black with earth */
  float m1=fb(p*6.),m2=fb(p*19.+3.),m3=fb(p*55.);
  vec3 hide=mix(vec3(.205,.195,.182),vec3(.285,.275,.258),m1);
  hide=mix(hide,vec3(.14,.15,.168),smoothstep(.45,.75,m2)*.55);                         /* settled blood under the skin */
  hide=mix(hide,vec3(.21,.145,.13),smoothstep(.58,.82,fb(p*4.+11.))*.5);              /* raw */
  hide*=(.9+.2*m3)*(.86+.28*fb(p*28.+6.));
  float vn=smoothstep(.022,.0,abs(v3(p*vec3(13.,4.5,13.)+v3(p*31.)*.5+4.)-.5))*(1.-bone)*smoothstep(.42,.62,fb(p*5.+20.));hide=mix(hide,vec3(.10,.118,.15),vn*.6);  /* veins (the same lines that stand up in mHgt) */
  hide=mix(hide,hide*1.12+vec3(.012,.011,.008),bone*.6);                                      /* stretched thin over bone */
  hide=mix(hide,hide*vec3(.9,.6,.55),sinew*.35);
  hide=mix(hide,vec3(.135,.13,.125),smoothstep(.4,.85,fur)*.5);                              /* the scalp, grey with old hair roots */
  float ext=max(smoothstep(.62,.34,p.y)*smoothstep(.44,.54,abs(p.x)),smoothstep(.3,.08,p.y));
  hide=mix(hide,vec3(.05,.042,.034)*(.7+.6*m3),ext*(.55+.4*smoothstep(.35,.65,m2)));                                /* filthy hands and feet */
  hide=mix(hide,vec3(.085,.03,.024),(1.-uLess)*smoothstep(.36,.12,p.y)*smoothstep(.5,.62,abs(p.x))*smoothstep(.42,.62,fb(p*13.+2.))*.8);/* what it has had its hands in */
  float cav=smoothstep(-.0012,-.0045,hgt);hide*=1.-cav*.4;                            /* dirt in the creases */
  hide*=mix(vec3(.34,.33,.36),vec3(1.),vE.x);
  A=hide*tint;R=.62-.08*bone;sp=(.04+.012*bone)*(1.-.6*cav);tr=.35;
  /* the face: dark sockets (the eyes shine out of shadow), a dark mouth, everything round it stained */
  float sock=smoothstep(.046,.014,length(vec3(abs(hq.x)-.05,hq.y-.049,(hq.z-.094)*.7)));A*=mix(vec3(1.),vec3(.10,.075,.085),sock);
  float lipc=smoothstep(.032,.0,length(vec3(abs(hq.x)-.045,hq.y+.015,hq.z-.1)));A*=1.-lipc*.75;
  float stn=smoothstep(.034,.004,abs(hq.y+.022)-.018)*smoothstep(.05,.11,hq.z)*(.45+.55*smoothstep(.35,.6,fb(p*38.)));A=mix(A,vec3(.075,.03,.025)*(.6+.8*m3),stn*mix(.72,.4,uLess));
  {/* the holes where its nose was: dark, dry at their edges */vec3 q0=vec3(abs(hq.x)-.008,hq.y-.038,hq.z-.188),qd=normalize(vec3(-.002,-.016,.028));q0-=qd*clamp(dot(q0,qd),-.017,.017);float ns=smoothstep(.0115,.004,length(q0*vec3(1.25,1.,1.)));A=mix(A,vec3(.02,.010,.010),ns);R=mix(R,.85,ns);sp*=1.-ns*.7;}
  /* the thin sails of its ears let the light through */
  float ear=smoothstep(.15,.2,hq.y)*smoothstep(.07,.09,abs(hq.x));A=mix(A,A*vec3(1.05,.78,.74),ear);tr=mix(tr,.8,ear);
  /* damp round the mouth: a dull film on the muzzle's edge over the gums and on the chin (no bright line) */
  float wet=smoothstep(.02,.0,abs(hq.y+.004))*smoothstep(.07,.11,hq.z)*smoothstep(.4,.7,fb(p*45.));
  wet=max(wet,smoothstep(.02,.0,abs(hq.y+.05))*smoothstep(.14,.18,hq.z)*smoothstep(.45,.75,fb(p*40.+2.))*.8);
  R=mix(R,.55,wet);sp=mix(sp,.07,wet);A*=1.-.3*wet;
  /* the lids: dark and wet round each eye; while it sees sound the eyes light them */
  float rd=length(vec3(abs(hq.x)-.05,hq.y-.05,(hq.z-.092)*.9)),rim=smoothstep(.026,.018,rd);
  A=mix(A,vec3(.02,.012,.012),rim*.9);R=mix(R,.38,rim);sp=mix(sp,.12,rim);
  em+=glw*eon*(.3+uEye)*.02*smoothstep(.031,.018,rd);/* (hardly: only the eyes themselves glow, owner msg 168) */}
 else if(M==13){/* drool: thin, dark and wet: a glint here and there, never a glowing ribbon */A=vec3(.03,.024,.02);R=.38;sp=.25;}
 else if(M==11){if(tg==6){/* claws and spurs: black horn, ridged along their length, worn paler at the edges */
   float f=fb(p*60.);A=vec3(.02,.016,.013)*(.7+.6*f);A=mix(A,vec3(.1,.085,.065),smoothstep(.65,.85,fb(p*30.+5.))*.35);
   dn+=vec3(sin(p.x*700.+p.z*700.)*.2,0.,cos(p.x*700.)*.15);R=.5;sp=.08;}
  else{/* teeth: yellowed and brown-stained toward the gums, chipped */
   float f=v3(p*80.),ti=fract(sin(dot(floor(p*90.),vec3(12.9,78.2,37.7)))*4375.5);A=mix(vec3(.17,.14,.09),vec3(.10,.07,.038),ti*ti)*(.65+.5*f);float rt=hq.y>-.02?smoothstep(-.02,-.005,hq.y):smoothstep(-.03,-.04,hq.y);
   A=mix(A,vec3(.05,.026,.013),max(rt*.8,smoothstep(.55,.85,fb(p*35.))*.5));A*=.35+.65*smoothstep(.08,.2,hq.z);/* in the mouth's shade further back */R=.5;sp=.1;dn+=nz3(p*400.)*.3;}}
 else if(M==${MON_GUM}){/* gums, palate, tongue: dark, swollen, damp flesh, lumpy */
  float f=fb(p*70.);A=vec3(.016,.006,.0065)*(.55+f);A=mix(A,vec3(.026,.011,.011),smoothstep(.55,.85,fb(p*25.)));A=mix(A,vec3(.016,.006,.007),smoothstep(.6,.85,fb(p*18.+4.))*.6);
  R=.5;sp=.09;dn+=nz3(p*220.)*.8;tr=.3;}
 else if(M==${MON_EYE}){/* eyes: far back in the sockets, white all over: a clouded film where the pupil was */
  float fa=max(dot(N,V),0.);vec2 e2=hq.xy-vec2(sign(p.x)*.05,.05);
  float ir=smoothstep(.0125,.008,length(e2)),pu=smoothstep(.0045,.002,length(e2));
  A=mix(vec3(.42,.41,.39),vec3(.30,.33,.36),ir);A=mix(A,vec3(.5,.52,.53),pu*.7);A*=.75+.5*fb(p*160.);A=mix(A,vec3(.25,.07,.06),smoothstep(.62,.8,fb(p*vec3(260.,90.,120.)))*(1.-ir)*.5);
  /* off: a dim cold eyeshine toward whoever looks straight in. On: the whole eye burns white, whitest in the middle (seen
     from far off, in the dark) */
  em=mix(vec3(.30,.34,.38)*(.02+.14*pow(fa,5.)),glw*(.35+1.5*uEye)*(.45+.55*fa)*mix(.55,1.25,ir),eon);
  R=.2;sp=.25;/* (a small wet sphere: one point of light) */}
 {/* rim: its edges catch the sky and the lamps behind it, so its shape reads in the dark */
  float ri=pow(1.-abs(dot(Ng,V)),3.);em+=vec3(.42,.46,.55)*(uAmU+uMonSelf*vec3(.008,.01,.014))*ri*(M==0?.10:0.)*ao;}`;

/* hair cards (material 30): the mane stirs in the wind far more than a person's hair */
const MON_VS_CARD = `P+=vec3(sin(uTime*1.3+cP.y*7.+cP.x*5.),.2*sin(uTime*2.1+cP.z*9.),cos(uTime*1.1+cP.z*6.+cP.x*3.))*(.012+.02*uSway.w)*s*s*uK;`;
/* fragment, hair cards: thin white hair, some of it yellowed, some grey with dirt */
const MON_CARD_FS = `float k=fract(vA.w*3.7+.5);hc=k<.6?vec3(.33,.325,.31):k<.85?vec3(.25,.225,.175):vec3(.15,.145,.14);hc*=uPal[0]/vec3(.135,.112,.098);`;
