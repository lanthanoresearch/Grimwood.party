/* ===== The monster: its surface rules in the character shader (13-charshader.js, uKind 2) =====
   The sculpt (19s-monster-sculpt.js) gives every vertex its coat (vM.y: 0 bare .. 1 thick) and a skin tag
   (vM.z*255: 1 sinew, 2 bone under tight skin, 3 wet, 4 wound, 5 scar, 6 claw). Positions are rest space at
   the sculpt's scale; the head joint is at (0, 2.02, .16) and the head is sculpted MON_HS times its first size,
   so face positions are (p - head joint) / MON_HS; in front of z .1 the face is pulled in by MON_ZC. */
const MON_HS = 1.16, MON_HSG = MON_HS.toFixed(3), MON_ZC = .78;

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
 return vec4(o,d1,id);}`;

/* fragment: coat, hide, teeth and claws, gums, eyes */
const MON_FS = `
 float fur=vM.y;int tg=int(vM.z*255.+.5);vec3 tint=uPal[0]/vec3(.135,.112,.098);vec3 V=normalize(uCam-vP);
 vec3 red=vec3(1.,.07,.025);float eon=smoothstep(.02,.25,uEye);
 if(uSh>0.){/* the coat: single strands gathered into matted clumps that narrow to points toward the tips (each
   strand is looked up where it rooted: further out from its clump's middle the higher it is); patchy where it thins */
  float h=uSh;vec3 an=abs(nr);vec2 u=an.y>.8?vR.xz:an.x>an.z?vR.zy:vR.xy;
  float dens=fur+(fb(vR*6.)-.5)*.4;if(dens<.5+h*.22)discard;
  vec2 CS=an.y>.8?vec2(60.):vec2(60.,17.);vec4 cl=mcell(u*CS);float conv=h*(.15+.2*cl.w);
  /* each clump ends at its own length, each strand in it a little short of that: ragged tips, never one sheet */
  float cL=.5+.5*fract(cl.w*7.31);if(h>cL||cl.z>(.82-.1*cl.w)*(1.-conv))discard;
  vec2 su=u-(cl.xy/CS)*conv/(1.-conv);
  vec2 FS=an.y>.8?vec2(250.):vec2(250.,70.);vec2 sc=su*FS,sf=fract(sc)-.5,sh=fract(sin(vec2(dot(floor(sc),vec2(127.1,311.7)),dot(floor(sc),vec2(269.5,183.3))))*43758.5);vec4 st=vec4(0.,0.,length(sf-(sh-.5)*.3),sh.x);float k=smoothstep(.9,.3,length(fwidth(su*FS)));
  if(k>.05&&(st.z>mix(1.,.38*(1.-.4*h/cL),k)||h>cL*mix(1.,.55+.45*st.w,k)))discard;
  vec3 root=vec3(.011,.0095,.008),tip=mix(vec3(.034,.029,.025),vec3(.05,.046,.042),step(.85,cl.w));
  A=mix(root,tip,smoothstep(0.,1.,h/cL))*(.85+.3*cl.w)*mix(1.,.8+.4*st.w,k)*tint;
  R=.62;sp=.05;ao=mix(.3,1.,h)*mix(.45,1.,vE.x);tr=.3;dn=vec3(0.);gore=false;
  vec3 T=normalize(qrot(vQ,normalize(vec3(0.,-1.,0.)-nr*(-nr.y)+vec3(0.,0.,.001))));
  xs+=hairLit(vP,T,Ng,A,ao,1.)*.4;}
 else if(M==0){/* hide: cold grey-brown, mottled and blotched, dirtier toward the hands and feet, stretched pale over
   bone, creased and pored, veined, wet only round the mouth; old wounds raw and wet, scars pale and ridged */
  float f1=fb(p*7.),f2=fb(p*23.),f3=fb(p*61.);
  vec3 hide=mix(vec3(.068,.057,.049),vec3(.112,.095,.08),f1);
  hide=mix(hide,vec3(.045,.034,.03),smoothstep(.5,.72,f2)*.65);                       /* dark blotches */
  hide=mix(hide,vec3(.105,.058,.048),smoothstep(.6,.8,fb(p*3.5+9.))*.5);               /* inflamed, raw-red patches */
  hide=mix(hide,vec3(.035,.03,.024),smoothstep(.55,.85,fb(p*13.+2.))*.35);             /* grime */
  hide*=.8+.4*f3;
  float ext=max(smoothstep(.75,.5,p.y)*smoothstep(.6,.78,abs(p.x)),smoothstep(.34,.12,p.y));
  hide=mix(hide,vec3(.04,.033,.028)*(.8+.4*f3),ext*.7);
  hide=mix(hide,vec3(.012,.01,.0085),smoothstep(.35,.8,fur));
  float bone=tg==2?1.:0.,sinew=tg==1?1.:0.;
  hide=mix(hide,hide*1.22+vec3(.012,.01,.008),bone*.55*(1.-ext*.5));
  float cr=abs(fb(vec3(p.x*38.,p.y*115.,p.z*38.)+fb(p*24.)*2.2)-.5),crease=smoothstep(.055,.0,cr)*(.55+.45*bone);
  float cr2=abs(v3(vec3(p.x*90.,p.y*260.,p.z*90.)+fb(p*50.)*2.)-.5),fine=smoothstep(.05,.0,cr2);
  hide*=1.-crease*.3-fine*.1;hide*=mix(.6,1.,vE.x);   /* dirt settles in the creases and hollows */
  dn+=vec3(0.,crease*.9+fine*.35,0.)+nz3(p*480.)*.45+nz3(p*140.)*.35+nz3(p*36.)*.25;
  if(sinew>0.){float st=sin(dot(p,vec3(260.,-90.,260.))+f2*4.);hide=mix(hide,hide*1.15+.008,.6);dn+=vec3(st*.25,0.,st*.25);}
  float vn=smoothstep(.028,.0,abs(fb(p*vec3(15.,5.5,15.)+4.)-.5))*(1.-smoothstep(.3,.7,fur))*(1.-bone);
  hide=mix(hide,vec3(.045,.036,.042),vn*.45);dn+=vec3(vn*.3,vn*.2,0.);
  /* a few coarse dark hairs standing in the bare hide */
  float hs=smoothstep(.95,.98,v3(vec3(p.x*300.,p.y*70.,p.z*300.)))*(1.-ext)*smoothstep(.05,.3,fur);hide*=1.-hs*.3;
  A=hide*tint;R=.8-.12*bone;sp=.032+.015*bone;tr=.22;
  /* the face: dark round the sockets, darker in the mouth's corners */
  vec3 hq=(p-vec3(0.,2.02,.16))/${MON_HSG};
  float sock=smoothstep(.04,.018,length(vec3(abs(hq.x)-.05,hq.y-.05,(hq.z-.11)*.7)));A*=1.-sock*.75;
  float lipc=smoothstep(.03,.0,length(vec3(abs(hq.x)-.045,hq.y+.015,hq.z-.1)));A*=1.-lipc*.6;
  /* the face's hide: darker and leathery, drawn into snarl folds across the top of the muzzle behind the nose,
     and in wrinkles fanning back from the corners of the gape */
  float face=smoothstep(-.02,.04,hq.z)*smoothstep(.14,.08,hq.y)*smoothstep(-.09,-.05,hq.y);
  float fold=smoothstep(.13,.155,hq.z)*smoothstep(.205,.18,hq.z)*smoothstep(.005,.03,hq.y);
  float fz=sin(hq.z*620.+fb(p*30.)*3.);fold*=smoothstep(-.2,.9,fz);
  float wr=smoothstep(.06,.1,hq.z)*smoothstep(.15,.11,hq.z)*smoothstep(-.03,.0,hq.y)*smoothstep(.05,.02,hq.y)*smoothstep(-.3,.9,sin(atan(hq.y+.005,hq.z-.09)*40.));
  A*=1.-face*.4;A=mix(A,A*vec3(1.,.86,.78),face*.5);A*=1.-(fold+wr)*.35;dn+=vec3(0.,1.,.6)*(fold+wr)*.8*fz;
  if(tg==3){A=vec3(.02,.012,.012);R=.4;sp=.12;}
  if(tg==4){/* a wound: raw meat in the groove, dark crusts, swollen red edges, wet */
   float w=fb(p*90.);A=mix(vec3(.075,.008,.008),vec3(.16,.035,.03),w);A=mix(A,vec3(.03,.008,.006),smoothstep(.6,.8,fb(p*40.+3.))*.7);
   R=.28;sp=.22;tr=.4;dn+=nz3(p*300.)*.6;}
  if(tg==5){A=mix(A,vec3(.15,.12,.11),.7);dn+=vec3(0.,0.,sin(p.y*900.)*.3);R=.7;}
  /* wet round the mouth: a film on the muzzle's edge over the gums and on the chin */
  float wet=smoothstep(.025,.0,abs(hq.y+.004))*smoothstep(.07,.11,hq.z)*smoothstep(.4,.7,fb(p*45.));
  wet=max(wet,smoothstep(.02,.0,abs(hq.y+.05))*smoothstep(.14,.18,hq.z)*smoothstep(.45,.75,fb(p*40.+2.))*.8);
  R=mix(R,.25,wet);sp=mix(sp,.22,wet);A*=1.-.25*wet;
  /* while it sees in the dark, its eyes light the sockets round them */
  /* the lids: a raw, wet red rim round each eye */
  float rim=smoothstep(.03,.021,length(vec3(abs(hq.x)-.05,hq.y-.05,(hq.z-.098)*.9)));A=mix(A,vec3(.07,.012,.012),rim*.8);R=mix(R,.3,rim);sp=mix(sp,.15,rim);
  em+=red*eon*(.4+uEye)*.3*smoothstep(.036,.016,length(vec3(abs(hq.x)-.05,hq.y-.05,(hq.z-.098)*.8)));}
 else if(M==13){/* drool: clear, stringy, catching the light */A=vec3(.02,.016,.013);R=.06;sp=.7;em+=mix(uAmD,uAmU*2.,.6)*.12;}
 else if(M==11){if(tg==6){/* claws and spurs: black horn, ridged along their length, worn paler at the edges */
   float f=fb(p*60.);A=vec3(.022,.018,.015)*(.7+.6*f);A=mix(A,vec3(.12,.1,.075),smoothstep(.65,.85,fb(p*30.+5.))*.35);
   dn+=vec3(sin(p.x*700.+p.z*700.)*.2,0.,cos(p.x*700.)*.15);R=.38;sp=.12;}
  else{/* teeth: yellowed and brown-stained toward the gums, chipped, wet */
   float f=v3(p*80.),ti=fract(sin(dot(floor(p*90.),vec3(12.9,78.2,37.7)))*4375.5);A=mix(vec3(.27,.23,.16),vec3(.15,.11,.07),ti*ti)*(.65+.5*f);vec3 hq=(p-vec3(0.,2.02,.16))/${MON_HSG};float rt=hq.y>-.02?smoothstep(-.02,-.005,hq.y):smoothstep(-.03,-.04,hq.y);
   A=mix(A,vec3(.1,.06,.03),max(rt*.7,smoothstep(.55,.85,fb(p*35.))*.5));R=.34;sp=.2;dn+=nz3(p*400.)*.3;}}
 else if(M==12){/* gums, palate, tongue: dark wet flesh, lumpy */
  float f=fb(p*70.);A=vec3(.03,.008,.009)*(.55+f);A=mix(A,vec3(.06,.02,.02),smoothstep(.55,.85,fb(p*25.)));A=mix(A,vec3(.02,.004,.006),smoothstep(.6,.85,fb(p*18.+4.))*.6);
  R=.3;sp=.22;dn+=nz3(p*220.)*.8;tr=.3;}
 else if(M==8){/* eyes: small, far back in the sockets, a slit pupil; red glow while it sees in the dark, else a dim animal
   eyeshine toward whoever looks into them */
  float fa=max(dot(N,V),0.);vec3 ec=vec3(sign(p.x)*.05,.05,.104);vec2 e2=(p.xy-vec2(0.,2.02))/${MON_HSG}-ec.xy;
  float ir=smoothstep(.0105,.0075,length(e2)),pu=smoothstep(.0024,.0012,abs(e2.x)*(1.+9.*abs(e2.y)/.009))*ir;
  A=mix(vec3(.008,.005,.004),mix(vec3(.05,.03,.01),vec3(.002),pu),ir);
  vec3 shine=vec3(.6,.42,.14);
  em=mix(shine*(.03+.16*pow(fa,4.)),red*(1.2+3.5*uEye)*(.4+.6*fa),eon)*ir*(1.-pu*.55)+red*eon*.6*(1.-ir)+vec3(.9,.8,.6)*pow(fa,90.)*.2;
  R=.14;sp=.16;}
 {/* rim: the coat's edges catch the sky and the lamps behind it, so its shape reads in the dark */
  float ri=pow(1.-abs(dot(Ng,V)),3.);em+=vec3(.42,.46,.55)*(uAmU+uMonSelf*vec3(.008,.01,.014))*ri*(uSh>0.?.55*uSh:.2)*ao;}`;

/* hair cards (material 30): the mane stirs in the wind far more than a person's hair */
const MON_VS_CARD = `P+=vec3(sin(uTime*1.3+cP.y*7.+cP.x*5.),.2*sin(uTime*2.1+cP.z*9.),cos(uTime*1.1+cP.z*6.+cP.x*3.))*(.012+.02*uSway.w)*s*s*uK;`;
/* fragment, hair cards: near-black brown locks, some greyed and dirty, a few rust-brown */
const MON_CARD_FS = `float k=fract(vA.w*3.7+.5);hc=k<.6?vec3(.022,.018,.015):k<.88?vec3(.038,.033,.028):k<.96?vec3(.06,.056,.05):vec3(.05,.03,.02);hc*=uPal[0]/vec3(.135,.112,.098);`;
