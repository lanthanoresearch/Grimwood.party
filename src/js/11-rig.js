class Rig{constructor(mon){this.mon=mon;this.J=mon?MJ:HJ;const J=this.J;this.B=new Float32Array(BN*16);this.ph=random();this.sp=0;this.st=0;this.first=1;this.lean=0;this.roll=0;this.hy=null;this.down=0;this.held=0;this.crouch=0;this.quad=0;this.clk=random()*50;this.P={};
  this.ft=[0,1].map(()=>({p:[0,0,0],f:[0,0,0],s:-1,pit:0,yaw:0,y0:0}));this.hd=[0,1].map(()=>({p:[0,0,0],f:[0,0,0],s:-1}));
  const l=(a,b)=>dist(J[a],J[b]);this.l=[l('shL','elL'),l('elL','wrL'),l('hiL','knL'),l('knL','anL')];this.rb={};
  for(const k in LIMB){const[a,b]=LIMB[k];this.rb[k]=m3t(basis(sub(J[b],J[a]),k>=13&&(k-11)%3==2?[0,1,0]:[0,0,1]))}
  this.hb=m3t(basis(mon?[0,0,1]:HGRIP.L,sub(J.haL,J.wrL)));this.hbR=m3t(basis(mon?[0,0,1]:HGRIP.R,sub(J.haR,J.wrR)));this.fc=[.3,.3];this.ah=sub(J.anL,J.baL);this.offU=[0,0,0];this.offL=[0,0,0]}
 set(i,R,j,p){const b=this.B,o=i*16;b[o]=R[0];b[o+1]=R[1];b[o+2]=R[2];b[o+3]=0;b[o+4]=R[3];b[o+5]=R[4];b[o+6]=R[5];b[o+7]=0;b[o+8]=R[6];b[o+9]=R[7];b[o+10]=R[8];b[o+11]=0;const t=m3v(R,j);b[o+12]=p[0]-t[0];b[o+13]=p[1]-t[1];b[o+14]=p[2]-t[2];b[o+15]=1}
 update(e,dt,G){const k=this.k=this.mon?MK:(e.ap&&e.ap.h)||1;if(k==1){this.pose(e,dt,G);this.W=this.P;return}const i=1/k;const v=Object.create(e);v.pos=mul(e.pos,i);v.vel=mul(e.vel,i);if(e.tr)v.tr=e.tr*i;if(e.kp)v.kp=mul(e.kp,i);if(e.an){v.an={};for(const q in e.an)v.an[q]=mul(e.an[q],i)}if(e.hd2)v.hd2=mul(e.hd2,i);if(e.useP)v.useP=mul(e.useP,i);
  this.pose(v,dt,(x,z,y)=>G(x*k,z*k,y*k)*i);const b=this.B;for(let q=0;q<BN*16;q++)if(q%16!=15)b[q]*=k;const P=this.P,W={};for(const q in P)W[q]=Array.isArray(P[q])&&P[q].length==3&&!/^(fw|lf|gr|up|fx)/.test(q)?mul(P[q],k):P[q];this.W=W}
 get w(){return this.W||this.P}
 pose(e,dt,G){this.pose0(e,dt,G);this.face(e,dt);this.fingers(e,dt)}
 pose0(e,dt,G){const dnR=e.state=='dead'||e.state=='down'||e.state=='held'||e.state=='pinned';if(dnR&&!this.rag&&this.P.pel&&!this.first)this.ragStart(e);if(this.rag){if(dnR){this.ragStep(e,dt,G);return}/* back on their own muscles: blend out of the fall */this.rag=null;this.mixB=new Float32Array(this.B);/* the joint positions blend too (what hands hold, where the eyes are) */this.mixP={};for(const q in this.P){const v=this.P[q];if(Array.isArray(v)&&v.length==3)this.mixP[q]=[...v]}this.mix=1;this.down=1;const c=this.P.Rc;e.deadDir=c&&c[7]>.25?-1:1;if(e.real)e.real.deadDir=e.deadDir;this.hy=null}
  this.pose2(e,dt,G);if(this.mix>0){this.mix-=dt/.6;const k=smooth(0,1,max(0,this.mix)),A=this.mixB,B=this.B;for(let i=0;i<BN*16;i++)B[i]=lerp(B[i],A[i],k);const MP=this.mixP;if(MP)for(const q in MP){const v=this.P[q];if(v&&v.length==3)this.P[q]=mix3(v,MP[q],k)}}}
 pose2(e,dt,G){
  const J=this.J,M=this.mon,P=this.P;this.clk+=dt;const c=this.clk;const[x,y,z]=e.pos;const tele=this.first||hypot(x-(this.lx??x),z-(this.lz??z))>6;this.lx=x;this.lz=z;
  const yaw=e.yaw,fw=[sin(yaw),0,cos(yaw)],lf=[cos(yaw),0,-sin(yaw)];const v=hypot(e.vel[0],e.vel[2]);this.sp=damp(this.sp,v,14,dt);const sp=this.sp;
  /* a brief drop (off a curb, a root, a stair) is walked through; only real airtime takes the legs off the ground */const air0=!e.ground&&e.state!='tree';this.airT=air0?(this.airT||0)+dt:0;const air=air0&&(e.vel[1]>.8||this.airT>(e.offEdge?.13:.05)),tree=e.state=='tree';this.air=damp(this.air||0,air?1:0,12,dt);/* stepped off an edge: the reaction starts as the foot finds nothing, before the legs leave the ground */const oe=this.spr('oe',!M&&air0&&e.offEdge?smooth(.03,.2,this.airT):0,16,dt);
  const crawl=e.state=='crawl'||!!e.prone,dn=e.state=='down'||e.state=='dead'||crawl||e.state=='pinned';this.down=e.state=='dead'?min(1,this.down+dt*1.7):damp(this.down,dn?1:0,dn?5:2.6,dt);const dw=smooth(0,1,this.down);
  this.crouch=damp(this.crouch,e.crouch?1:0,9,dt);this.quad=damp(this.quad,M&&!air&&!tree&&!dn&&e.state!='kill'&&!(e.anim&&(e.anim.n=='claw'||e.anim.n=='throw'))&&!(e.roarT>0)&&!e.carryBig?1:0,e.anim?11:5,dt);const qd=this.quad,qr=M?smooth(2.4,5,v):0;
  if(this.hy==null||tele)this.hy=y;this.hy=air||tree?damp(this.hy,y,30,dt):damp(this.hy,y,11,dt);
  const held=e.state=='held';this.held=damp(this.held,held?1:0,10,dt);
  /* gait */
  const f=(M?.72*pow(max(sp,.5)/1.8,.5):1.07*pow(max(sp,.5)/1.4,.36)),duty=M?lerp(.6,.36,smooth(3,7,sp)):lerp(.63,.35,smooth(2.2,4.6,sp)),mv=v>.2&&!air&&!tree&&dw<.3&&!held;if(mv)this.ph=frac(this.ph+dt*f);const ph=this.ph;
  const side=(M?.25:.095)*(1-.45*smooth(1,5,sp));const gy=(a,b)=>G(a,b,y+.5);
  const lift=(M?.22:.075)+(M?.28:.2)*smooth(2,6,sp);let minHip=9;
  for(let i=0;i<2;i++){const F=this.ft[i],sg=i?-1:1,ph2=frac(ph+i*(M?lerp(.5,.14,qr):.5));const home=[x+lf[0]*side*sg+fw[0]*(M?.02:.03),0,z+lf[2]*side*sg+fw[2]*(M?.02:.03)];F.pit0=F.pit;
   /* in the air the legs take their own pose (below); the feet are not teleported, and on landing each foot is planted where it came down */
   if(air&&!tele&&!tree&&!held&&dw<=.3){/* a foot left behind goes with the body into the air; it is not pinned where it last stood */if(!F.air)F.ra=[F.p[0]-x,F.p[1]-y,F.p[2]-z];else if(F.ra)F.p=[x+F.ra[0],y+F.ra[1],z+F.ra[2]];F.s=-1;F.cu=0;F.air=1;F.pit=damp(F.pit,.7,8,dt);F.yaw=dampA(F.yaw,yaw,10,dt);continue}
   if(tele||tree||held||dw>.3){F.s=-1;F.cu=0;F.air=0;F.p=[home[0],max(gy(home[0],home[2]),held?y-.05:-1e9),home[2]];F.pit=damp(F.pit,0,8,dt);F.yaw=yaw;continue}
   if(F.air){F.air=0;F.ra=null;if(F.v){/* planted where it came down, unless that is up on the ledge the body dropped past: then a little nearer the body */let px=F.v[0],pz=F.v[2],g=gy(px,pz);for(let k=1;k<=4&&g>y+(M?.35:.25);k++){px=lerp(F.v[0],x,k/4);pz=lerp(F.v[2],z,k/4);g=gy(px,pz)}F.p=[px,g,pz]}}
   if(mv&&F.cu&&F.s>=0){F.s+=dt/(M?.3:.24);const s=min(1,F.s),u=smooth(0,1,s),tx=home[0]+e.vel[0]*.12,tz=home[2]+e.vel[2]*.12,g=gy(tx,tz);F.p=[lerp(F.f[0],tx,u),max(lerp(F.f[1],g,u),gy(lerp(F.f[0],tx,u),lerp(F.f[2],tz,u)))+sin(s*PI)*lift,lerp(F.f[2],tz,u)];F.yaw=dampA(F.yaw,yaw,16,dt);F.pit=sin(s*PI)*.5;if(s>=1){F.cu=0;F.s=-1}}
   else if(mv){F.cu=0;const sw=ph2>=duty,s0=(ph2-duty)/(1-duty);/* a swing that would start half done (setting off, landing) waits for the next stride; one caught early is stretched over what is left of it */if(!sw)F.skip=0;else if((F.s<0||!F.mvs)&&s0>.7)F.skip=1;if(sw&&!F.skip){/* a step taken while standing (F.mvs 0) is picked up from where the foot is, not restarted from its old origin */if(F.s<0||!F.mvs){F.f=[...F.p];F.s=0;F.tg=null;F.y0=F.yaw;F.ty=F.gs=F.f[1];F.gv=0;F.s0=s0;F.mvs=1}const s=clamp((s0-F.s0)/(1-F.s0));F.s=max(F.s,s);const rem=(1-s)*(1-duty)/f+duty*.5/f;/* where the foot is headed follows a sudden change of speed (a shove, a stop) smoothly */const tx0=home[0]+e.vel[0]*rem,tz0=home[2]+e.vel[2]*rem;F.tg=F.tg?[damp(F.tg[0],tx0,16,dt),damp(F.tg[1],tz0,16,dt)]:[tx0,tz0];const tx=F.tg[0],tz=F.tg[1],q=smooth(0,1,s)*.6+.4*s;const X=lerp(F.f[0],tx,q),Z=lerp(F.f[2],tz,q),g=gy(X,Z);const a=sin(PI*pow(s,.8));
      /* the swinging foot eases toward the height it will land at, and lifts over an edge it meets rather than popping onto it *//* a step out over a drop reaches down only as far as a leg goes, it does not plant on the ground far below */const lo=y-(M?.62:.55);F.ty=damp(F.ty,max(gy(tx,tz),lo),14,dt);{/* clearance: the highest ground on the rest of the foot's way, so it starts lifting as soon as there is an edge or a log to step over; the height follows a spring, not a jump */const lx=tx-X,lz=tz-Z;let gt=g;for(let k=1;k<=3;k++)gt=max(gt,gy(X+lx*k/3,Z+lz*k/3));const w=M?13:16;F.gv=(F.gv||0)+((gt-F.gs)*w*w-2*w*(F.gv||0))*dt;F.gs=max(F.gs+F.gv*dt,g-.06)}{/* the lift is kept well under the hip, so a foot never comes up level with it (the leg would fold flat and the knee spin) */const b=max(lerp(F.f[1],F.ty,q),F.gs),hp=P['hi'+(i?'R':'L')],top=(hp&&!this.first?hp[1]:y+J.hiL[1])-(this.l[2]+this.l[3])*.55;F.p=[X,b+min(a*lift,max(.04,top-b)),Z]}F.yaw=dampA(F.yaw,yaw,16,dt);
      const run=smooth(2.2,5,sp);F.pit=s<.35?lerp(.75,.95+run*.5,s/.35):lerp(.95+run*.5,-.28+run*.2,smooth(.35,.95,s))}
     else{if(F.s>=0){F.s=-1;F.mvs=0}/* the planted foot settles onto the ground it came down on */F.p[1]=damp(F.p[1],max(gy(F.p[0],F.p[2]),y-(M?.62:.55)),30,dt);const t=F.skip?.5:ph2/duty;const run=smooth(2.2,5,sp);F.pit=t<.18?lerp(-.28+run*.2,0,t/.18):t>.55?lerp(0,.75,pow((t-.55)/.45,1.5)):0;
      /* left far behind (a lurch, a landing, a shove): a quick catch-up step, out of turn, rather than a slide */if(dist2(F.p,[x,0,z])>(M?1.0:.85)&&!this.ft[1-i].cu){F.cu=1;F.s=0;F.f=[...F.p];F.mvs=0}}}
   else{const O=this.ft[1-i];F.cu=0;if(F.s>=0){/* stopped mid-stride: the swinging foot carries on from where it is to a standing place */if(F.mvs){F.mvs=0;F.f=[...F.p];F.s=0}F.s+=dt/(M?.34:.28);const s=min(1,F.s);const g=gy(home[0],home[2]);F.p=[lerp(F.f[0],home[0],s),lerp(F.f[1],g,s)+sin(s*PI)*(M?.13:.07),lerp(F.f[2],home[2],s)];F.yaw=dampA(F.yaw,yaw+sg*.16,14,dt);F.pit=sin(s*PI)*.35;if(s>=1){F.s=-1;F.p[1]=g}}
     else{F.pit=damp(F.pit,0,12,dt);F.p[1]=damp(F.p[1],max(gy(F.p[0],F.p[2]),y-(M?.62:.55)),20,dt);if(O.s<0&&(dist2(F.p,home)>(M?.26:.16)||abs(wrapA(F.yaw-yaw-sg*.16))>.6)){F.s=0;F.f=[...F.p]}}}}
  /* the foot rolls heel to toe; switching gait never flips its angle in one frame */for(const F of this.ft){if(F.pit0!=null)F.pit=lerp(F.pit0,F.pit,1-exp(-26*dt));/* and only partly follows the slope while it swings, easing between the two */F.slk=damp(F.slk??1,F.s>=0?.4:1,14,dt)}
  /* body */
  const w2=ph*TAU,run=smooth(2.2,5,sp),walk=smooth(.2,1.4,sp);
  const ax=(e.vel[0]-(this.vx||0))/max(dt,.004),az=(e.vel[2]-(this.vz||0))/max(dt,.004);this.vx=e.vel[0];this.vz=e.vel[2];const acF=clamp(ax*fw[0]+az*fw[2],-14,14),acS=clamp(ax*lf[0]+az*lf[2],-14,14);
  const fwd=e.vel[0]*fw[0]+e.vel[2]*fw[2];
  this.lean=damp(this.lean,(M?.3+.22*walk:.03)+clamp(fwd,-2,6)*(M?.02:.035)+acF*.012+this.crouch*.55,6,dt);this.roll=damp(this.roll,-acS*.016,5,dt);
  if(crawl)this.cw=(this.cw||0)+v*dt*5.5;const cw=this.cw||0;
  let pitch=lerp(this.lean,lerp(.74+.03*sin(w2*2),1.02+.17*sin(w2+1.2),qr),qd),hipH=J.pel[1]-(M?.06:.022)-this.crouch*(M?.2:.33)-run*(M?.1:.05);
  let bob=M?.03*walk*cos(w2*2):walk*(.0115*(1-run)*cos(w2*2)+.026*run*cos(w2*2+2.6))*(1-.35*this.crouch);if(M)bob=lerp(bob,lerp(.022*cos(w2*2)*walk,.12*sin(w2+.6),qr),qd);if(qd)hipH=lerp(hipH,lerp(.97,.93,qr)-this.crouch*.16,qd);
  const br=sin(c*(M?1.6:1.9)+(e.seed||0))*(M?.012:.006);let sway=-sin(w2+(M?0:.4))*.028*walk*(1-run*.6);
  if(v<.2)sway+=sin(c*.7)*.008;/* standing still, the weight settles onto one leg and later the other, and other people glance about */this.idl=v<.25&&!air&&!tree&&dw<.1&&!e.anim&&!e.act?(this.idl||0)+dt:0;const idw=!M&&this.idl>1.4;if(idw){if(!(this.wsT>0)){this.wsT=3.5+random()*4.5;this.wsG=this.wsG>0?-1:1}this.wsT-=dt;if(e!==G.me&&!(this.glT>0)){this.glT=2.5+random()*5;this.glA=(random()-.5)*1.9}this.glT-=dt}this.ws=damp(this.ws||0,idw?this.wsG:0,1.5,dt);this.gl=damp(this.gl||0,idw&&e!==G.me&&this.glT<1.3?this.glA:0,2.6,dt);sway+=this.ws*.032;
  const stg=this.spr('stg',e.stag||0,M?14:18,dt),hurt=M?0:clamp(1-e.life/62),tie=!M&&e.use&&e.use.k=='self'?1:0,kne=!M&&e.use&&e.use.k=='treat'?1:0;this.sit=damp(this.sit||0,tie,tie?4:3.4,dt);this.kn=damp(this.kn||0,kne||(e.act&&(e.act.k=='take'&&(e.act.y??.2)<.75||e.act.k=='snuff'&&e.act.t<.7))?1:0,e.act?9:6,dt);const sit=smooth(0,1,this.sit),kn=smooth(0,1,this.kn);this.hurt=damp(this.hurt||0,hurt,2,dt);const hu=this.hurt,fl=this.spr('fl',e.fl||0,20,dt),ant=e.jp>0?smooth(.15,0,e.jp):0,bmp=M?0:this.spr('bmp',smooth(0,.8,e.bmp||0),20,dt),stu=M?0:e.stum||0,seat=!M&&e.seat?1:0,bms=e.bms||1;
  this.seatK=damp(this.seatK||0,seat,seat?5:6,dt);const sk=smooth(0,1,this.seatK);if(!M&&sk>0){hipH=lerp(hipH,.10+(e.seat?e.seat[1]-e.pos[1]:.44),sk);pitch=lerp(pitch,.10+.02*sin(c*.6),sk);bob*=1-sk;sway*=1-sk}
  if(!M&&stu>0){pitch+=.62*sin(PI*min(1,stu*1.1));hipH-=.10*stu;sway+=.07*sin(c*13)*stu}
  if(!M){pitch+=hu*.24+fl*-.35+ant*.35;hipH-=ant*.16+hu*.045+(e.land||0)*.2;hipH=lerp(hipH,.52,kn);pitch=lerp(pitch,.62,kn);hipH=lerp(hipH,.17,sit);pitch=lerp(pitch,e.use&&e.use.limb<2?.28:.62,sit);bob*=1-sit;sway=sway*(1-sit)+hu*.03*sin(w2);}
  /* the hips carry the weight of the body: they follow, they never jump */if(tele||this.hh==null)this.hh=hipH;this.hh=damp(this.hh,hipH,M?16:13,dt);hipH=this.hh;
  let pel=[x+lf[0]*sway,this.hy+hipH+bob,z+lf[2]*sway],cy=yaw,cp=pitch,pr=this.roll+(this.ws||0)*.045+sin(w2)*.035*walk+hu*(.05+.07*sin(w2)*walk)+fl*.2*sin(e.seed*9)+bmp*.30*bms;
  let hipY=yaw+sin(w2+.9)*.13*walk*(1-qd);let spin=0;
  const a=e.anim||{},at=a.t||0;
  if(M&&e.state=='kill'){const u=smooth(0,.5,at);cp=lerp(cp,e.kv==2?1.02:.16,u);if(e.kv==2){pel[1]-=.42*smooth(.1,.55,at);cp+=.10*smooth(1.2,1.6,at)+.07*sin(at*12)*smooth(1.5,1.9,at)*smooth(3.9,3.3,at)}else cp+=e.kv==0?.30*smooth(1.85,2.3,at)*smooth(2.95,2.55,at):-.16*smooth(2.0,2.4,at)*smooth(3.3,2.8,at);pr+=.05*sin(at*7)*u}
  if(M&&a.n=='claw'){/* weight goes back, then through the blow, then it has to catch itself */const w0=smooth(0,.22,at)*smooth(.34,.24,at),w1=smooth(.22,.40,at)*smooth(1.0,.52,at),sv=a.v==1?1:a.v==2?-1:0;cp+=(sv?.34:.46)*w1-.16*w0;const b=.34*w1-.16*w0;pel=add(pel,[fw[0]*b,-.16*w1-.05*w0,fw[2]*b]);cy+=sv*(-.62*w0+.78*w1);hipY+=sv*(-.22*w0+.34*w1);pr+=sv*(.10*w0-.14*w1)}
  if(stg>0){cp-=.35*stg;pr+=sin(c*23)*.1*stg}
  /* pulling at a branch: weight back and down, the body shaking with it */
  if(!M&&e.brb&&e.brb.ph>0){const B=e.brb,q=B.ph==2?smooth(0,.3,B.t):0,up=B.ph==1?smooth(0,.4,B.t):1,hy=clamp(B.g[1]-e.pos[1]-1.75,0,.5);
   cp-=.2*q+.12*hy*up;pel=add(pel,[-fw[0]*.07*q,-.08*q+.06*hy*up*(1-q),-fw[2]*.07*q]);pr+=.04*sin(c*9.5)*q}
  /* off balance: the body leans the way it is going over and the hips chase it; a dazed head wanders */
  let flail=max(stu,oe);/* stepped off into nothing: arms go out, the body pitches to look for the ground */cp+=.22*oe;
  if(!M&&e.state=='ok'){
    const b=this.spr('bal',smooth(.05,1,e.bal||0),16,dt),ba=e.balA??yaw,ra=wrapA(ba-yaw),dz=min(1,e.daze||0);
    this.blf=damp(this.blf||0,b*cos(ra),7,dt);this.bls=damp(this.bls||0,b*sin(ra),7,dt);
    cp+=.42*this.blf+dz*.06*sin(c*.9+(e.seed||0));pr-=.34*this.bls-dz*.08*sin(c*.7+1.3);
    pel=add(pel,[sin(ba)*.09*b,-.07*b,cos(ba)*.09*b]);
    flail=max(flail,smooth(.3,.95,e.bal||0));
  }
  /* the creature off balance (a drop it did not expect, a hard turn at speed, rough going): the bulk swings the
     way it is going over and sags onto its haunches, the long arms go out to catch it. A landing goes into its legs */
  if(M){const ok=e.state=='ok'&&!tree;const b=this.spr('mbal',ok?smooth(.03,.9,e.bal||0):0,12,dt),ba=e.balA??yaw,ra=wrapA(ba-yaw),ld=this.spr('mland',ok?e.land||0:0,15,dt);
    this.blf=damp(this.blf||0,b*cos(ra),7,dt);this.bls=damp(this.bls||0,b*sin(ra),7,dt);cp+=.32*this.blf+.16*ld;pr-=.3*this.bls;
    pel=add(pel,[sin(ba)*.12*b,-.1*b-.2*ld,cos(ba)*.12*b]);this.mbal=b}
  if(air&&M)cp=lerp(cp,e.vel[1]>0?.35:.75,this.air);/* the arms go out and come back in over a moment, they do not switch on and off */this.fla=damp(this.fla||0,flail,flail>(this.fla||0)?12:4,dt);flail=smooth(0,1,this.fla);
  /* onto and off a trunk the body moves across, it does not jump; on it, hands and feet climb hand over hand */
  this.trK=damp(this.trK||0,tree?1:0,tree?9:6,dt);
  if(tree||this.trK>.01){const k=smooth(0,1,this.trK);cp=lerp(cp,.12,k);pel=mix3(pel,[x,y+J.pel[1]*.55,z],k)}
  let cgH=null,cgF=null;if(tree){const rs=!this.wasTree;cgH=this.climbGrips('h',pel[1],.5,1.32,.14,dt,rs);cgF=this.climbGrips('f',pel[1],-.98,-.34,.15,dt,rs)}this.wasTree=tree;
  if(held){pel=[x,y+J.pel[1],z];cp=-.25+.15*sin(c*17);pr=sin(c*14)*.16}
  if(dw>0){const g=gy(x,z),H=M?.2:.135;const by=e.deadDir??1;const ly=g+H;pel[1]=held?pel[1]:lerp(pel[1],ly,pow(dw,e.state=='dead'?1.6:1));const hg=gy(x+fw[0]*by*(M?.9:.55),z+fw[2]*by*(M?.9:.55));const sl=atan2(hg-g,M?.9:.55);cp=lerp(cp,by*PI/2-sl*by-(crawl?.22:0),dw);pr=pr*(1-dw)+(crawl?.16*sin(cw):0)}
  pel=add(pel,[0,br*(1-dw),0]);
  /* keep legs reachable: settle pelvis over planted feet on slopes */
  if(!air&&!tree&&dw<.5&&!held&&sit<.3&&sk<.2){let lim=1e9,need=-1e9;for(let i=0;i<2;i++){const F=this.ft[i];const an=this.ankle(F,yaw,gy,0),hx=pel[0]-an[0]+lf[0]*(i?-.09:.09),hz=pel[2]-an[2]+lf[2]*(i?-.09:.09),R=(this.l[2]+this.l[3])*.985,Dm=(this.l[2]+this.l[3])*.62;/* a foot up on something high (a ledge, a log) lifts the hips with it: the leg folds no further than a big step up */need=max(need,(an[1]+sqrt(max(0,Dm*Dm-hx*hx-hz*hz))+(J.pel[1]-J.hiL[1])-pel[1])*smooth(.12,.36,an[1]-this.hy));if(F.s>=0&&mv)continue;lim=min(lim,an[1]+sqrt(max(.01,R*R-hx*hx-hz*hz))+(J.pel[1]-J.hiL[1]))}const up=max(0,need);this.rz=damp(this.rz||0,up,up>(this.rz||0)?14:5,dt);if(up>0)lim=1e9;{const sl=abs(gy(x+fw[0]*.4,z+fw[2]*.4)-gy(x-fw[0]*.4,z-fw[2]*.4));const q=min(max(0,pel[1]-lim),mv&&!M?.065+sl*.6:9);/* knees stay a little bent through the whole stride instead of bobbing with every step */this.drop=damp(this.drop||0,q,q>(this.drop||0)?9:(M?3:.9),dt)}pel[1]+=this.rz-this.drop}else{/* leaving the ground (or sitting, lying) lets the hips back up over a moment, not in a frame */this.drop=tele?0:damp(this.drop||0,0,7,dt);this.rz=damp(this.rz||0,0,6,dt);pel[1]+=this.rz-this.drop}
  const Rp=rotYXZ(hipY,cp*(M?.55:.4)+(dw>0?cp*(M?.45:.6)*dw:0),pr),Rc=rotYXZ(cy-sin(w2+.9)*.16*walk*(1-qd)+(a.tw||0),cp+br*2,-pr*.6),Rs=rotYXZ((hipY+cy)/2,cp*lerp(.75,1,dw),pr*.3);
  const ly=clamp(wrapA((e.look??yaw)-yaw),-1.25,1.25)*(1-dw),lp=clamp(e.pitch||0,-.8,.9);let hp=-lp*.8+(M?.12:0);let hy=ly+sin(c*.9+(e.seed||0))*.05+(this.gl||0)*(1-dw);if(sit>.02){hp=lerp(hp,.62,sit);hy=lerp(hy,e.use&&e.use.limb<2?(e.use.limb?-.75:.75):(e.use&&e.use.limb==3?-.2:.2),sit)}if(kn>.02)hp=lerp(hp,.45,kn);hp+=hu*.22;
  if(M&&e.state=='kill'){const bt=smooth(1.85,2.3,at)*smooth(3.1,2.7,at);hp=e.kv==2?lerp(.55,1.12,smooth(1.0,1.7,at))+.22*sin(at*14)*smooth(1.7,2.1,at):e.kv==0?.12+.45*bt:.05-.25*smooth(2,2.4,at);hy=e.kv==2?.25*sin(at*9)*smooth(1.7,2.1,at):e.kv==0?.35*sin(at*17)*smooth(2.3,2.45,at)*smooth(3,2.7,at):.15*sin(at*5)}
  if(stg>0)hp-=.6*stg;if(held){hp=-.5+.3*sin(c*19);hy=.5*sin(c*13)}
  if(dw>0){hp=lerp(hp,crawl||e.state=='down'?.35:cp*.9,dw);hy=lerp(hy,crawl||e.state=='down'?.2*sin(c*2.1):.75*(e.seed%2>1?1:-1),dw)}
  const Rh=rotYXZ(cy+hy*.9,hp,e.state=='dead'?.2:0),Rn=rotYXZ(cy+hy*.45,lerp(cp*.5,hp,.45),0);
  const rel=(o,R,j,k)=>add(o,m3v(R,sub(J[k],J[j])));
  P.pel=pel;P.spi=rel(pel,Rp,'pel','spi');P.che=rel(P.spi,Rs,'spi','che');P.nec=rel(P.che,Rc,'che','nec');P.hea=rel(P.nec,Rn,'nec','hea');P.Rc=Rc;P.Rh=Rh;P.fw=fw;P.lf=lf;
  this.set(0,Rp,J.pel,P.pel);this.set(1,Rs,J.spi,P.spi);this.set(2,Rc,J.che,P.che);this.set(3,Rn,J.nec,P.nec);this.set(4,Rh,J.hea,P.hea);
  const jaw=!M?this.mouth(e,c):clamp((e.jaw||0)+(e.state=='kill'?(e.kv==2?.25+.3*smooth(1.2,1.6,at)+.3*sin(at*14)*smooth(1.7,2.1,at):e.kv==0?smooth(1.5,2.1,at)*(at<2.38?1.1:.1):.6*smooth(1.6,2.2,at)):0)+.1+.04*sin(c*1.6),0,1);const JP=J.jaw||[0,J.hea[1]-.025,J.hea[2]];this.set(17,m3m(Rh,rotYXZ(0,jaw*(M?.75:.42),0)),JP,add(P.hea,m3v(Rh,sub(JP,J.hea))));
  /* legs */
  for(let i=0;i<2;i++){const s=i?'R':'L',F=this.ft[i],sg=i?-1:1;const hip=rel(pel,Rp,'pel','hi'+s);P['hi'+s]=hip;let an,ba,up=[0,1,0],pole=norm(add(fw,mul(lf,sg*.12)));
   if(sk>.35){const q=add(hip,add(mul(fw,.44),mul(lf,sg*.05)));q[1]=gy(q[0],q[2])+.095;const A0=this.ankle(F,yaw,gy,1),k=smooth(.35,.9,sk);an=mix3(A0.an,q,k);ba=mix3(A0.ba,add(q,add(mul(fw,.13),[0,-.065,0])),k);pole=norm(add(mul(fw,1),[0,.35,0]))}
   else if(sit>.35){const L_=.62+(i?.06:0),q=add(hip,add(mul(fw,L_),mul(lf,sg*.12)));q[1]=gy(q[0],q[2])+.07;const A0=this.ankle(F,yaw,gy,1),k=smooth(.35,.9,sit);an=mix3(A0.an,q,k);ba=mix3(A0.ba,add(q,add(mul(fw,.08),[0,.11,0])),k);pole=norm(add([0,1,0],mul(fw,.3)))}
   else if(dw>.3||tree||held||air){const dwn=dw>.3;
    if(tree){const n=e.tn,r=e.tr/(this.k||1);const t=[-n[1],0,n[0]];const c0=[x-n[0]*(r+HUG),0,z-n[1]*(r+HUG)];const A=1.05;const q=[n[0]*cos(A)+t[0]*sin(A)*-sg,n[1]*cos(A)+t[2]*sin(A)*-sg];const lf_=cgF?cgF.lift[i]:0;ba=[c0[0]+q[0]*(r+.06+.14*lf_),cgF?cgF.y[i]:pel[1]-.62-(i?.16:0),c0[2]+q[1]*(r+.06+.14*lf_)];an=add(ba,[q[0]*.26,-.05,q[1]*.26]);pole=norm([q[0]*1.2,.9,q[1]*1.2]);up=[q[0],0,q[1]]}
    else if(held){const k=sin(c*15+i*2.4);an=add(hip,[fw[0]*k*.28+lf[0]*sg*.08,-.74+.12*abs(k),fw[2]*k*.28+lf[2]*sg*.08]);ba=add(an,add(mul(fw,.11),[0,-.08,0]))}
    else if(dwn){const by=e.deadDir??1;const L_=(this.l[2]+this.l[3])*(i?.93:.8);const d=add(mul(fw,-by),mul(lf,sg*(i?.2:.42)));const q=[hip[0]+d[0]*L_,0,hip[2]+d[2]*L_];q[1]=gy(q[0],q[2])+(M?.09:.07);if(crawl)q[1]+=0;const tw=crawl?0:e.state=='dead'?max(0,1.5-(e.deadT||0))*.12*sin(c*21+i):M?.08*sin(c*5+i):0;an=add(q,[0,tw*.3,0]);const bd=norm(add(mul(d,by>0?.35:.5),[lf[0]*sg*.5,by>0?-.4:.9,lf[2]*sg*.5]));ba=madd(an,bd,len(this.ah));ba[1]=max(ba[1],gy(ba[0],ba[2])+.03);pole=by>0?add(mul(lf,sg),[0,-.4,0]):add(mul(lf,sg*.7),[0,.9,0]);
      if(dw<1&&!air){const A0=this.ankle(F,yaw,gy,1);const k=smooth(.3,1,dw);an=mix3(A0.an,an,k);ba=mix3(A0.ba,ba,k)}}
    else{const k=e.vel[1]>0?0:.3;const tuck=M?.62:.16*(1-oe*.85);an=add(hip,add(mul(fw,(M?-.12:-.12)+(i?.22:-.05)+k*.25),[0,-(this.l[2]+this.l[3])*(1-tuck*.5*(e.vel[1]>0?.3:1)),0]));ba=add(an,add(mul(fw,M?.12:.09),[0,M?-.27:-.1,0]));if(!M&&oe>.01){/* stepped off into nothing: one leg reaches for the ground, the other knee comes up, and they paddle for footing */const pc=c*6.5+i*PI,lu=oe*((i?.2:.02)+.07*sin(pc)),lf_=oe*((i?.12:-.02)+.07*cos(pc));an=add(an,add(mul(fw,lf_),[0,lu,0]));ba=add(ba,add(mul(fw,lf_),[0,lu,0]))}const A0=this.ankle(F,yaw,gy,1),kk=smooth(0,1,this.air);an=mix3(A0.an,an,kk);ba=mix3(A0.ba,ba,kk);/* tucked or reaching, a foot never goes through the ground */const gA=max(gy(an[0],an[2])+J.anL[1]*.75-an[1],gy(ba[0],ba[2])+J.baL[1]-ba[1])*kk;if(gA>0){an[1]+=gA;ba[1]+=gA}}}
   else{const r=this.ankle(F,yaw,gy,1);an=r.an;ba=r.ba;up=r.up;/* a swinging foot crossing a sharp edge (the wall of a hole, a step) never takes its toe or heel through the ground */if(F.s>=0){const gA=max(gy(an[0],an[2])+J.anL[1]*.75-an[1],gy(ba[0],ba[2])+J.baL[1]*.9-ba[1]);if(gA>0){an[1]+=gA;ba[1]+=gA}}}
   /* a leg never pops: a sudden jump of the foot's target (a landing, a step changing its mind) is taken up and let out over a moment */if(e.state=='ok'||M){const a0=an;an=this.absorb('an'+i,an,dt,tele,.06,(x_,z_)=>gy(x_,z_)+J.anL[1]*.8);ba=add(ba,sub(an,a0))}else this.absorb('an'+i,an,dt,1);
   /* a foot up in front of the hip (a high step, a climb) bends the knee up, not out to the side */{const L_=this.l[2]+this.l[3],r=sub(an,hip),hi=smooth(-.8,-.4,r[1]/L_),q=clamp(dot(r,fw)/L_*2.5,0,1)*hi,qb=clamp(-dot(r,fw)/L_*2.5,0,1)*hi;/* and a foot kicked up behind (a gallop) keeps the knee pointing down, never flipping through the line of the leg */if(q>0||qb>0)pole=norm(add(pole,[0,2.2*q-1.6*qb,0]))}pole=this.kneeTurn(i,hip,an,pole,dt,tele||!(e.state=='ok'||M));let[kn,a2]=softIk(hip,an,this.l[2],this.l[3],pole,1);/* the knee too (a change of the knee's direction): aimed where it was heading and solved again, so the bones keep their lengths */if(e.state=='ok'||M){const k2=this.absorb('kn'+i,kn,dt,tele);if(dist(k2,kn)>.003){pole=norm(sub(k2,mix3(hip,a2,.5)));[kn,a2]=softIk(hip,an,this.l[2],this.l[3],pole,1)}}else this.absorb('kn'+i,kn,dt,1);if(dist(a2,an)>.01)ba=add(ba,sub(a2,an));this.kneeSet(i,hip,a2,kn);P['kn'+s]=kn;P['an'+s]=a2;P['ba'+s]=ba;F.v=ba;P['up'+s]=up;
   this.limb(i?14:11,hip,kn,pole);this.limb(i?15:12,kn,a2,pole);this.limb(i?16:13,a2,ba,up)}
  /* arms */
  const CR=(v)=>add(P.che,m3v(Rc,v));
  for(let i=1;i>=0;i--){const s=i?'R':'L',sg=i?-1:1;const sh=rel(P.che,Rc,'che','sh'+s);let t,pole=m3v(Rc,[sg*.55,-.3,-.9]),grip=null,hd=null,hdW=null,gmin=0;
   const sw=sin(w2+(i?0:PI))*walk;
   if(M){const reach=this.l[0]+this.l[1];t=CR([sg*(.62-.1*walk),-.74,.34+sw*.3]);hd=[0,-1,.1];
    /* the hand that takes up something small leaves the ground over a moment */const kc=this.kc||(this.kc=[1,1]);kc[i]=damp(kc[i],e.carry&&i==1&&!e.carryBig?0:1,8,dt);const qh=qd*kc[i];if(qh>.02){/* knuckles: the long arms carry half the weight */const H=this.hd[i],p2=frac(ph+lerp(.75-i*.5,.52+i*.16,qr)),d2=lerp(.62,.4,qr),lead=lerp(.16,.42,qr),WH=.17;const hm=[sh[0]+fw[0]*lead+lf[0]*sg*.05,0,sh[2]+fw[2]*lead+lf[2]*sg*.05];const ev=e.vel;
     if(!H.ok||tele){H.ok=1;H.s=-1;H.cu=0;H.pv=null;H.p=[hm[0],gy(hm[0],hm[2])+WH,hm[2]]}
     else if(!H.cu&&dist2(H.p,hm)>1.1&&(!this.hd[1-i].cu||dist2(H.p,hm)>2.6)){/* left behind (a sharp turn, a lurch): a quick catch-up reach, never a jump */H.cu=1;H.s=0;H.f=[...H.p]}
     if(H.cu){H.m=0;H.s=min(1,H.s+dt/.26);const u=smooth(0,1,H.s),tx=hm[0]+ev[0]*.12,tz=hm[2]+ev[2]*.12,X=lerp(H.f[0],tx,u),Z=lerp(H.f[2],tz,u);H.p=[X,max(lerp(H.f[1],gy(tx,tz)+WH,u),gy(X,Z)+WH)+sin(u*PI)*.25,Z];if(H.s>=1){H.cu=0;H.s=-1}}
     else if(mv){if(p2<d2){H.sk=0;if(H.s>=0){H.s=-1;H.m=0;H.p[1]=gy(H.p[0],H.p[2])+WH}}else{const q=(p2-d2)/(1-d2);/* a reach that would begin half done waits for the next stride */if(!H.sk&&(H.s<0||!H.m)){if(q>.4)H.sk=1;else{H.s=0;H.f=[...H.p];H.q0=q;H.m=1}}
      if(H.sk)H.p[1]=damp(H.p[1],gy(H.p[0],H.p[2])+WH,20,dt);else{const qq=clamp((q-H.q0)/(1-H.q0)),rem=((1-q)*(1-d2)+d2*.5)/f,tx=hm[0]+ev[0]*rem,tz=hm[2]+ev[2]*rem,u=smooth(0,1,qq);const X=lerp(H.f[0],tx,u),Z=lerp(H.f[2],tz,u);H.p=[X,max(lerp(H.f[1],gy(tx,tz)+WH,u),gy(X,Z)+WH)+sin(qq*PI)*lerp(.2,.38,qr),Z]}}}
     else if(H.s>=0){/* a stride reach cut short (stopping, leaving the ground) goes on from where the hand is */if(H.m){H.m=0;H.f=[...H.p];H.s=0}H.s=min(1,H.s+dt/.38);const u=smooth(0,1,H.s);H.p=[lerp(H.f[0],hm[0],u),lerp(H.f[1],gy(hm[0],hm[2])+WH,u)+sin(u*PI)*.14,lerp(H.f[2],hm[2],u)];if(H.s>=1)H.s=-1}else{H.p[1]=gy(H.p[0],H.p[2])+WH;if(dist2(H.p,hm)>.34&&this.hd[1-i].s<0){H.s=0;H.f=[...H.p]}}
     /* a hand can only travel so fast: a reach that would cross metres in a frame (both hands left far behind after a turn at full tilt) is spread over the next frames */if(H.pv&&!tele){const d=sub(H.p,H.pv),l=len(d),cap=(hypot(ev[0],ev[2])*1.25+7)*dt;if(l>cap)H.p=madd(H.pv,d,cap/l)}H.pv=[...H.p];
     t=mix3(t,H.p,qh);pole=mix3(pole,add(mul(lf,sg*.9),mul(fw,-.7)),qh);if(qh>.5)hdW=norm([fw[0],H.s>=0&&mv?-.9:-.38,fw[2]])}
    else if(this.hd)this.hd[i].ok=0;/* off its knuckles (air, a swing, a carry): the hand plants afresh when it comes back down */
    if(a.n=='claw'){const k=smooth(0,.26,at),q=smooth(.26,.42,at),o=smooth(.5,.85,at);const lead=a.v?(a.v==1?i==0:i==1)==false:0;const fin=a.len-.02;const back=smooth(.50,fin,at);
     if(!a.v){/* both hands out to take hold, one a beat after the other */const l=i?.05:0,k1=smooth(l,.24+l,at),q1=smooth(.24+l*.6,.40+l*.5,at);const up=CR([sg*(.74-l),.30+l*2,.18]);const at_=e.atP&&dist(e.atP,sh)<reach*1.15?add(e.atP,add(mul(lf,sg*.19),[0,i?.10:-.04,0])):CR([sg*.20,-.34,1.10]);t=mix3(mix3(mix3(t,up,k1),at_,q1),t,back);hd=[sg*-.25,-.25,1]}
     else if(!lead){/* the swinging arm: up and behind the shoulder, across, and on past */const up=CR([sg*1.02,.46,-.34]),mid=e.atP&&dist(e.atP,sh)<reach*1.2?e.atP:CR([sg*.18,-.18,1.22]),th=CR([-sg*.62,-.52,.62]);const q1=smooth(.24,.38,at),q2=smooth(.37,.54,at);t=mix3(mix3(mix3(mix3(t,up,k),mid,q1),th,q2),t,smooth(.60,fin,at));hd=[-sg*.7,-.2,.8]}
     else{/* the other hand stays low and braces */t=mix3(t,CR([sg*.62,-.82,.48]),k*(1-back))}}
    if(i)this.airA=damp(this.airA||0,air?1:0,6,dt);if(this.airA>.01){/* the long arms swing up into the air and back down as the body lands over a moment, never in one frame */const g=CR([sg*.5,.45,.95]),k=smooth(0,1,this.airA);t=mix3(t,g,k);hd=k>.99||!hd?[0,0,1]:norm(mix3(hd,[0,0,1],k))}
    if(tree){const n=e.tn,r=e.tr/(this.k||1),tt=[-n[1],0,n[0]],c0=[x-n[0]*(r+HUG),0,z-n[1]*(r+HUG)],A=1.5,q=[n[0]*cos(A)-tt[0]*sin(A)*sg,n[1]*cos(A)-tt[2]*sin(A)*sg];const lh=cgH?cgH.lift[i]:0;t=[c0[0]+q[0]*(r+.1+.16*lh),cgH?cgH.y[i]:sh[1]+.3+(i?.22:0),c0[2]+q[1]*(r+.1+.16*lh)];pole=[q[0],-.5,q[1]];hd=null;grip=[0,1,0]}
    if(e.state=='kill'){const k=smooth(0,.35,at);let g;if(e.kv==0)g=CR([sg*(.22+.02*sin(at*21)),-.10+.10*smooth(.4,1.1,at),.98-.22*smooth(1.8,2.3,at)]);else if(e.kv==1){const r=smooth(2.0,2.42,at),j=.03*sin(at*24)*smooth(1.2,1.9,at)*(1-r);g=CR([sg*(.10+.62*r+j),(i?-.30:.20)+(i?-.12:.14)*r,.92-.1*r])}else g=i?[e.kp[0],e.kp[1]+.14,e.kp[2]]:[e.kp[0]+lf[0]*.55-fw[0]*.2,gy(e.kp[0]+lf[0]*.55,e.kp[2]+lf[2]*.55)+.17,e.kp[2]+lf[2]*.55-fw[2]*.2];t=mix3(t,g,k*(1-smooth(a.len-.5,a.len,at)));hd=[0,0,1]}
    if(e.carry){const big=e.carry=='boulder';if(big||i==1)t=mix3(t,CR([sg*(big?.22:.4),big?.3:-.1,.5]),1-qd*.0)}
    if(a.n=='throw'){const q0=smooth(0,.2,at)*(1-smooth(.22,.34,at)),q=smooth(.22,.34,at)*(1-smooth(.5,.85,at));if(e.carryBig||i==1)t=mix3(mix3(t,CR([sg*.3,.95,-.25]),q0),CR([sg*.16,.1,1.0]),q)}
    if(stg>0)t=mix3(t,CR([sg*.35,.3,.35]),stg);
    if(this.mbal>.02)t=mix3(t,CR([sg*.88,-.5,.5+.18*sin(c*8+i*PI)]),smooth(0,.7,this.mbal)*.75);
    if(dw>0){const by=e.deadDir??1,g=[sh[0]+fw[0]*by*.45+lf[0]*sg*.5,0,sh[2]+fw[2]*by*.45+lf[2]*sg*.5];g[1]=gy(g[0],g[2])+.06+.05*max(0,sin(c*4+i*2))*(e.state=='dead'?0:1);t=mix3(t,g,dw)}
   }else{const H=(e.hold||[])[i],role=H&&H.r,k=H&&H.k,fpv=e.fpv?1:0;const atk=a.n=='stab',sl_=a.sl||1,at2=at/sl_;const lk=yaw+clamp(wrapA((e.look??yaw)-yaw),-1.2,1.2),pt_=e.pitch||0,D=norm([sin(lk)*cos(pt_),sin(pt_)+.04,cos(lk)*cos(pt_)]);
    if(role=='light'){const fl=k=='flash';if(fl){t=fpv?CR([sg*(.36+.012*sin(c*1.3)),.1+.008*sin(c*2.1),.5+sw*.035]):CR([sg*(.27+.03*(e.fat||0)+.02*sin(c*1.3)),-.14,.36]);grip=D}else{/* a torch is held up and out to the side, its flame clear of your own eyes (48-torch) */const T=torchHold(this,e,sg,run,sw,c,fpv,dt);/* in your own view the torch is placed by where you face, not by the lean of the chest: leaning into a run must not swing a raised torch down in front of your eyes */t=fpv?add(P.che,add(add(mul(lf,T.t[0]),[0,T.t[1],0]),mul(fw,T.t[2]))):CR(T.t);grip=norm(add([0,T.g[1],0],add(mul(fw,T.g[2]),mul(lf,sg*T.g[0]))));gmin=.98;if(fpv)t=torchFpClear(add(P.hea,[0,.1,0]),D,t,grip,mul(lf,sg),smooth(.75,.15,this.thS??1)*(1-run))}t[1]+=bob*.6;pole=m3v(Rc,[sg*.8,-.75,-.35]);
     if(atk&&a.w==i){const q=smooth(0,.16,at2)*smooth(.5,.28,at2);t=mix3(t,CR([sg*.05,.06,.62]),q);grip=norm(add(grip,mul(fw,q*1.6)))}}
    else if(role=='tool'){const big=k=='fork'||k=='axe'||k=='shotgun',gun=(k=='revolver'||k=='shotgun')&&e.aim;
     if(gun){t=k=='shotgun'?add(P.che,add(mul(D,.16),add(mul(lf,-.13),[0,.1,0]))):add(P.che,add(mul(D,.56),add(mul(lf,sg*.06),[0,.17,0])));const rc=a.n=='shot'?smooth(.25,0,at):0;t=add(t,mul(D,-.09*rc));grip=norm(add(D,[0,rc*.5,0]));pole=m3v(Rc,[sg*.8,-.7,-.3])}
     else{t=fpv?CR(big?[sg*.24,.0,.34+sw*.04]:[sg*.3,-.02,.42+sw*.05]):big?CR([sg*(.23+.04*(e.fat||0)),-.3+.02*run,.2+sw*.06]):k=='rock'?CR([sg*.3,-.18,.22+sw*.1]):CR([sg*.28,-.34,.16+sw*.14]);t[1]+=bob*.5;pole=m3v(Rc,[sg*.6,-.5,-.8]);grip=big?norm(add(mul(fw,1),add([0,k=='shotgun'?-.25:.42+.12*sin(w2*2)*run,0],mul(lf,-sg*.1)))):norm(add(mul(fw,.8),[0,.5,0]))}
     if(atk&&a.w==i){if(k=='fork'){const q0=smooth(0,.2,at2)*(1-smooth(.2,.3,at2)),q=smooth(.2,.32,at2)*(1-smooth(.42,.75,at2));t=mix3(mix3(t,CR([sg*.27,-.06,-.2]),q0),CR([sg*.06,-.02,.6]),q);grip=norm(mix3(grip,D,max(q0,q)))}
       else{const q0=smooth(0,.22,at2)*(1-smooth(.24,.36,at2)),q=smooth(.24,.38,at2)*(1-smooth(.46,.8,at2));t=mix3(mix3(t,CR([sg*.36,.3,-.14]),q0),CR([-sg*.16,-.1,.52]),q);grip=norm(add(mul(norm(grip),max(0,1-q0-q)),add(mul(add([0,1,0],mul(fw,-.5)),q0),mul(add(D,mul(lf,-sg*.5)),q))))}}}
    else t=CR([sg*.2,-.36+.14*run,.1+.12*run+sw*(.24+.16*run)]),grip=m3v(Rc,[0,-.2,1]),pole=m3v(Rc,[sg*.6,-.5,-.8]),t[1]+=bob*.5;
    if(role=='off'&&P.haR){const g=P.grR||fw;const sl=k=='shotgun'?.3:k=='fork'?.42:.34;t=madd(P.wrR,g,sl);grip=g;pole=m3v(Rc,[sg*.8,-.8,-.1])}
    if(a.n=='throw'){const q0=smooth(0,.18,at)*(1-smooth(.2,.3,at)),q=smooth(.2,.3,at)*(1-smooth(.4,.7,at));if(i==(a.w??1)){t=mix3(mix3(t,CR([sg*.34,.34,-.2]),q0),CR([sg*.02,.14,.62]),q)}}
    if(bmp>.02&&!(H&&H.r=='tool'&&(k=='fork'||k=='shotgun'))&&role!='off')t=mix3(t,CR([sg*.3+bms*-.12,.12,.44]),bmp*(role?.3:.75));
    if(flail>.02){/* windmilling: wider and slower circles when the ground has gone from under you */const ow=oe||0,w=c*(11-3*ow)+i*PI,am=1+.9*ow;t=mix3(t,CR([sg*(.42+.12*am*sin(w)),.18+.1*ow+.2*am*cos(w),.30+.15*am*sin(w)]),min(1,flail*1.3)*(role?.6:1))}
    if(sk>.1&&!role){t=mix3(t,add(P['kn'+s]||sh,[0,.07,0]),sk);grip=null}
    if(hu>.25&&!role&&e.limb&&e.limb[i])t=mix3(t,CR([sg*.04,-.2,.2]),smooth(.25,.6,hu)*.9);
    if(e.act){const A=e.act,q=smooth(0,.45,A.t/A.len)*smooth(1,.6,A.t/A.len);if(A.k=='take'&&i==(A.w??1)&&e.useP){t=mix3(t,e.useP,q);grip=null}if((A.k=='give'||A.k=='recv')&&i==(A.w??1)&&A.p){t=mix3(t,mul(A.p,1/(this.k||1)),q);grip=A.k=='give'?grip:null}if(A.k=='snuff'&&i==(A.w??0)){t=mix3(t,[sh[0]+fw[0]*.42,gy(sh[0]+fw[0]*.42,sh[2]+fw[2]*.42)+.42,sh[2]+fw[2]*.42],q);grip=norm(mix3(grip||[0,1,0],add([0,-1,0],mul(fw,.3)),q))}if(A.k=='drop'&&i==(A.w??1))t=mix3(t,CR([sg*.34,-.42,.34]),q)}
    if(e.brb&&e.brb.ph>0&&role!='light'){/* both free hands round the branch; pulling, they work it down and back */
     const B=e.brb,u=B.ph==1?smooth(0,.4,B.t):1,pl=B.ph==2?smooth(0,.25,B.t):0,j=sin(c*7.3+i)*.035+sin(c*3.1)*.05;
     const g=add(B.g,[B.dir[0]*sg*.07-fw[0]*.04*pl,(-.03-.07*pl+j*pl)*(1-.3*i),B.dir[2]*sg*.07-fw[2]*.04*pl]);
     t=mix3(t,g,u);pole=[lf[0]*sg*.6,-.6,lf[2]*sg*.6];grip=null;hd=[0,-1,.2];
     /* open while reaching, then the fingers close hard round the wood */this.fcSet(i,B.ph==1?(B.t<.32?.04:.92):.97,.08)}
    if(e.use&&e.use.k!='self'){const g=e.useP||add(e.pos,add(mul(fw,.5),[0,1,0])),u=smooth(0,.35,e.use.t),wb=sin(c*5.2+i*2.4);const free=role!='light'||e.use.k=='relight'||e.use.k=='lightit';if(e.use.k=='branch'){t=mix3(t,add(g,add(mul(lf,sg*.12),[0,.06*i-.05*abs(sin(c*2.6)),0])),u);grip=null}else if(e.use.k=='relight'||e.use.k=='lightit'){if(role=='light')t=mix3(t,mix3(sh,g,min(1,.52/max(.1,dist(sh,g)))),u)}else if(free||i==1){t=mix3(t,add(g,add(mul(lf,sg*.06+.035*wb),[0,.05+.035*cos(c*5.2+i*2),0])),u);grip=null}}
    if(sit>.02&&e.use){/* hands work the belt round their own stump */const L4=e.use.limb??2;const tg=L4<2?mix3(P['shL'],P['elL'],0):null;let g;if(L4>=2){const S=L4==2?'L':'R';g=mix3(P['hi'+S],P['kn'+S],.5);g=add(g,[0,.05,0])}else{const S=L4==0?'L':'R',q=L4==0?1:-1;g=add(rel(P.che,Rc,'che','sh'+S),m3v(Rc,[q*.05,-.12,.06]))}if(L4!=i){const ph3=c*3.4,pl=max(0,sin(c*1.15));t=mix3(t,add(g,add(mul(lf,(sg*.05+.06*sin(ph3+i*PI))),add([0,.03+.05*cos(ph3+i*PI)+pl*.07,0],mul(fw,.03)))),sit);grip=null;pole=m3v(Rc,[sg*.9,-.2,-.2])}}
    if(this.air>.01&&!held)t=mix3(t,CR([sg*.45,.12,.25]),smooth(0,1,this.air)*.7);
    if(held){t=CR([sg*.35+.1*sin(c*18+i),.1+.25*sin(c*16+i*2),.42]);grip=norm([sin(c*9),1,cos(c*8)])}
    if(dw>0){const by=e.deadDir??1,k2=crawl||e.state=='down'?.3+.24*sin(cw+(i?0:PI)):i?.55:.1,g=[sh[0]+fw[0]*by*k2+lf[0]*sg*(crawl?.2:.36),0,sh[2]+fw[2]*by*k2+lf[2]*sg*(crawl?.2:.36)];g[1]=gy(g[0],g[2])+.05+(crawl?.1*max(0,cos(cw+(i?0:PI))):0);t=mix3(t,g,dw);pole=mix3(pole,[lf[0]*sg,.6,lf[2]*sg],dw);if(grip)grip=norm(mix3(grip,fw,dw))}}
   /* arms have mass: a change of mind never teleports a hand */{const o=sub(t,sh),l=[o[0]*lf[0]+o[2]*lf[2],o[1],o[0]*fw[0]+o[2]*fw[2]];const K=this.ha||(this.ha=[null,null]);const fr=M?1-qd:e.fpv?0:1;if(!K[i]||tele||fr<.02)K[i]=l;else{const r=M?24:a.n?30:17;K[i]=K[i].map((q,j)=>lerp(l[j],damp(q,l[j],r,dt),fr))}const h=K[i];t=add(sh,[lf[0]*h[0]+fw[0]*h[2],h[1],lf[2]*h[0]+fw[2]*h[2]])}
   /* and no hand ever jumps (a knuckle hand re-planting, an arm pose switching): only real pops are taken up, a swing keeps its speed */t=this.absorb('ha'+i,t,dt,tele||!(e.state=='ok'||M),.1);
   if(!tree&&!(e.use||e.act)&&!e.fpv)t=clearOf([...t],M?.10:.05,this.k);
   let[el,wr]=softIk(sh,t,this.l[0],this.l[1],pole);P['sh'+s]=sh;P['el'+s]=el;P['wr'+s]=wr;this.limb(i?8:5,sh,el,m3v(Rc,[0,0,1]));this.limb(i?9:6,el,wr,m3v(Rc,[0,0,1]));
   const fd=norm(sub(wr,el));const rh=sub(J['ha'+s],J['wr'+s]);
   if(grip&&gmin){/* a fist holds a rod across the palm, so the shaft can only come so close to the line of the forearm: a torch held straight up over a raised forearm would need the hand bent flat back like a waiter's tray (the torch seeming to balance on an open palm). The shaft leans off the forearm instead, the way it does in a real raised fist */const gn=norm(grip),c=dot(gn,fd),cm=cos(gmin);if(c>cm){let ax=madd(gn,fd,-c);if(len(ax)<.05)ax=madd(mul(lf,-sg),fd,-dot(mul(lf,-sg),fd));ax=norm(ax);const sn=sqrt(1-cm*cm);grip=add(mul(fd,cm),mul(ax,sn))}}
   if(grip){/* the hand's twist round what it holds follows the forearm, and keeps its last twist when the forearm lines up with the grip (a torch held straight up over a raised arm): there the forearm says nothing about it, and the hand would spin about from frame to frame */const gn=norm(grip),Hg=this.gh||(this.gh=[null,null]),pf=madd(fd,gn,-dot(fd,gn)),ph=Hg[i]&&!tele?madd(Hg[i],gn,-dot(Hg[i],gn)):[0,0,0],hn=add(pf,mul(ph,.25));Hg[i]=len(hn)>1e-4?norm(hn):fd;const R=m3m(basis(grip,Hg[i]),i?this.hbR:this.hb);this.set(i?10:7,R,J['wr'+s],wr);P['ha'+s]=add(wr,m3v(R,[rh[0],rh[1],rh[2]]));P['gr'+s]=grip;P['hR'+s]=R}
   else{const d=hdW?norm(mix3(fd,hdW,.82)):hd?norm(mix3(fd,norm(m3v(Rc,hd)),.45)):fd;const R=m3m(basis(d,m3v(Rc,[0,0,1])),this.rb[i?10:7]);this.set(i?10:7,R,J['wr'+s],wr);P['ha'+s]=add(wr,m3v(R,rh))}}
  if(e.torn&&!this.rag){/* split body: shift lower bones */const o=e.torn,b=this.B;for(const i of[0,11,12,13,14,15,16]){b[i*16+12]+=o[0];b[i*16+13]+=o[1];b[i*16+14]+=o[2]}}
  this.first=0;this.duty=duty;P.mv=mv}
 /* pop absorption for a joint target: motion that keeps its pace passes untouched; a jump bigger than thr (per
    frame at 60 fps) is taken into an offset that carries the joint on as it was moving and then lets it go to
    the target over ~0.2 s. Planted feet do not move, so they never slide from this */
 absorb(key,x,dt,tele,thr=.06,fl=null){const A=this.ab||(this.ab={});let S=A[key];if(!S||tele||!(dt>0)){A[key]={p:[...x],pp:[...x],off:[0,0,0],dt:dt||1/60};return x}
  const k=exp(-15*dt);let o=S.off.map(v=>v*k);const out=add(x,o),r=dt/S.dt,pred=[S.p[0]+(S.p[0]-S.pp[0])*r,S.p[1]+(S.p[1]-S.pp[1])*r,S.p[2]+(S.p[2]-S.pp[2])*r];
  const j=sub(out,pred),jl=len(j),th=thr*(dt*60)**2;if(jl>th){const ex=mul(j,1-th/jl);o=sub(o,ex);for(let q=0;q<3;q++)out[q]-=ex[q]}
  /* a foot is never carried on into the ground under it (fl: the lowest it may be there) */if(fl){const m=min(fl(out[0],out[2]),x[1]);if(out[1]<m){o[1]+=m-out[1];out[1]=m}}
  const ol=len(o);if(ol>.45){const f=.45/ol;o=mul(o,f);const o2=add(x,o);out[0]=o2[0];out[1]=o2[1];out[2]=o2[2]}
  S.pp=S.p;S.p=[...out];S.off=o;S.dt=dt;return out}
 ankle(F,yaw,gy,full){const d=.12,p=F.p;const c=cos(F.yaw),s=sin(F.yaw);const sl=clamp((gy(p[0]+s*d,p[2]+c*d)-gy(p[0]-s*d,p[2]-c*d))/(2*d),-.7,.7)*(F.slk??1);const a=this.ah,q=F.pit-atan2(sl,1);const y=a[1]*cos(q)-a[2]*sin(q),z=a[1]*sin(q)+a[2]*cos(q);const ba=[p[0],p[1]+this.J.baL[1]+(F.pit<0?-F.pit*.1:0),p[2]];const an=[ba[0]+s*z,ba[1]+y,ba[2]+c*z];if(!full)return an;return{an,ba,up:norm([s*sin(q),cos(q),c*sin(q)])}}
 /* a critically damped spring on a reaction signal (a bump, a stumble, stepping off an edge): a sudden
    change becomes a quick but continuous movement, the way a body answers an impulse; never a jump */
 spr(k,x,w,dt){const S=this.SP||(this.SP={});let q=S[k];if(!q||this.first)q=S[k]=[x,0];const n=ceil(w*dt/.4),h=dt/n;for(let i=0;i<n;i++){q[1]+=(w*w*(x-q[0])-2*w*q[1])*h;q[0]+=q[1]*h}return q[0]}
 /* the knee turns round the line of the leg at a limited rate: a foot sweeping past the hip (a gallop after a
    sharp turn, a foot kicked up) swings the pole through half a turn in a frame or two, and the knee would flip
    across with it. The bend direction is carried from the last frame and turned toward the wanted one */
 kneeTurn(i,hip,an,pole,dt,reset){const KB=this.kb||(this.kb=[null,null]),b=KB[i];if(reset||!b||!(dt>0))return pole;const n=sub(an,hip),nl=len(n);if(nl<1e-3)return pole;const u=mul(n,1/nl);
  let w=madd(pole,u,-dot(pole,u)),p0=madd(b,u,-dot(b,u));const wl=len(w),pl=len(p0);if(wl<1e-3||pl<1e-3)return pole;w=mul(w,1/wl);p0=mul(p0,1/pl);
  const c=clamp(dot(p0,w),-1,1),ang=acos(c),mx=(this.mon?11:15)*dt;if(ang<=mx)return pole;
  let side=madd(w,p0,-c);if(len(side)<1e-3)side=cross(u,p0);side=norm(side);return add(mul(p0,cos(mx)),mul(side,sin(mx)))}
 kneeSet(i,hip,an,kn){const KB=this.kb||(this.kb=[null,null]),u=norm(sub(an,hip)),d=sub(kn,hip),p=madd(d,u,-dot(d,u));KB[i]=len(p)>1e-3?norm(p):KB[i]}
 limb(i,a,b,h){const R=m3m(basis(sub(b,a),h),this.rb[i]);this.set(i,R,this.J[LIMB[i][0]],a)}}


/* Soft reach for the limbs. A two-bone chain pulled almost straight is a singularity: the last few
   millimetres of reach swing the knee (or elbow) through centimetres, so a leg at toe-off or an arm at
   full stretch popped from one frame to the next. Past 97% of full length the reach is eased in, so
   the joint straightens smoothly and the foot or hand simply stops a little short (the heel lifts). */
function softIk(a, t, l1, l2, pole, fold) {
  const L = l1 + l2, s0 = L * .97, d = sub(t, a), D = len(d);
  if (D > s0) { const k = L - s0, D2 = s0 + k * (1 - exp(-(D - s0) / k)); t = add(a, mul(d, D2 / D)) }
  /* (legs) folded right up, the knee's direction swings wildly with the foot: keep a little length in the limb */
  else if (fold && D < L * .4 && D > 1e-4) { const k = L * .1, D2 = L * .4 - k * (1 - exp(-(L * .4 - D) / k)); t = add(a, mul(d, D2 / D)) }
  return ik(a, t, l1, l2, pole);
}
