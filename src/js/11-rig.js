/* the creature's moves that stand it up on its hind legs (46c-monster-combat) */
const MUP={claw:1,throw:1,bash:1,grab:1,smash:1,barge:1,stomp:1,slam:1,mthrow:1,lift:1};
class Rig{constructor(mon){this.mon=mon;this.J=mon?MJ:HJ;const J=this.J;this.B=new Float32Array(BN*16);this.ph=random();this.sp=0;this.st=0;this.first=1;this.lean=0;this.roll=0;this.hy=null;this.down=0;this.held=0;this.crouch=0;this.quad=0;this.clk=random()*50;this.P={};
  this.ft=[0,1].map(()=>({p:[0,0,0],f:[0,0,0],s:-1,pit:0,yaw:0,y0:0}));this.hd=[0,1].map(()=>({p:[0,0,0],f:[0,0,0],s:-1}));
  const l=(a,b)=>dist(J[a],J[b]);this.l=[l('shL','elL'),l('elL','wrL'),l('hiL','knL'),l('knL','anL')];this.rb={};
  for(const k in LIMB){const[a,b]=LIMB[k];this.rb[k]=m3t(basis(sub(J[b],J[a]),k>=13&&(k-11)%3==2?[0,1,0]:[0,0,1]))}
  this.hb=m3t(basis(mon?[0,0,1]:HGRIP.L,sub(J.haL,J.wrL)));this.hbR=m3t(basis(mon?[0,0,1]:HGRIP.R,sub(J.haR,J.wrR)));this.fc=[.3,.3];this.ah=sub(J.anL,J.baL);this.offU=[0,0,0];this.offL=[0,0,0]}
 set(i,R,j,p){const b=this.B,o=i*16;b[o]=R[0];b[o+1]=R[1];b[o+2]=R[2];b[o+3]=0;b[o+4]=R[3];b[o+5]=R[4];b[o+6]=R[5];b[o+7]=0;b[o+8]=R[6];b[o+9]=R[7];b[o+10]=R[8];b[o+11]=0;const t=m3v(R,j);b[o+12]=p[0]-t[0];b[o+13]=p[1]-t[1];b[o+14]=p[2]-t[2];b[o+15]=1}
 update(e,dt,G){const k=this.k=this.mon?MK:(e.ap&&e.ap.h)||1;/* a new height: what the rig remembers (planted feet, hip height, hands) is kept in the person's own scale, so carry it over to the new one; otherwise the feet sink or float and the hips sit down, then catch up */if(this.k0!=null&&this.k0!==k)this.rescale(this.k0/k);this.k0=k;if(k==1){this.pose(e,dt,G);this.W=this.P;return}const i=1/k;const v=Object.create(e);v.pos=mul(e.pos,i);v.vel=mul(e.vel,i);if(e.tr)v.tr=e.tr*i;if(e.kp)v.kp=mul(e.kp,i);if(e.an){v.an={};for(const q in e.an)v.an[q]=mul(e.an[q],i)}if(e.hd2)v.hd2=mul(e.hd2,i);if(e.useP)v.useP=mul(e.useP,i);
  this.pose(v,dt,(x,z,y)=>G(x*k,z*k,y*k)*i);const b=this.B;for(let q=0;q<BN*16;q++)if(q%16!=15)b[q]*=k;const P=this.P,W={};for(const q in P)W[q]=Array.isArray(P[q])&&P[q].length==3&&!/^(fw|lf|gr|up|fx)/.test(q)?mul(P[q],k):P[q];this.W=W}
 rescale(r){const m=p=>p&&p.length==3?mul(p,r):p;if(this.hy!=null)this.hy*=r;if(this.lx!=null){this.lx*=r;this.lz*=r}for(const F of this.ft){F.p=m(F.p);F.f=m(F.f)}for(const H of this.hd){H.p=m(H.p);H.f=m(H.f)}}
 get w(){return this.W||this.P}
 pose(e,dt,G){this.pose0(e,dt,G);this.face(e,dt);this.fingers(e,dt)}
 pose0(e,dt,G){const dnR=e.state=='dead'||e.state=='down'||e.state=='held'||e.state=='pinned';if(dnR&&!this.rag&&this.P.pel&&!this.first)this.ragStart(e);if(this.rag){if(dnR){this.ragStep(e,dt,G);return}/* back on their own muscles: blend out of the fall */this.rag=null;this.mixB=new Float32Array(this.B);this.mix=1;this.down=1;const c=this.P.Rc;e.deadDir=c&&c[7]>.25?-1:1;if(e.real)e.real.deadDir=e.deadDir;this.hy=null}
  this.pose2(e,dt,G);if(this.mix>0){this.mix-=dt/.6;const k=smooth(0,1,max(0,this.mix)),A=this.mixB,B=this.B;for(let i=0;i<BN*16;i++)B[i]=lerp(B[i],A[i],k)}}
 pose2(e,dt,G){
  const J=this.J,M=this.mon,P=this.P;this.clk+=dt;const c=this.clk;const[x,y,z]=e.pos;const tele=this.first||hypot(x-(this.lx??x),z-(this.lz??z))>6;this.lx=x;this.lz=z;
  const yaw=e.yaw,fw=[sin(yaw),0,cos(yaw)],lf=[cos(yaw),0,-sin(yaw)];const v=hypot(e.vel[0],e.vel[2]);this.sp=damp(this.sp,v,14,dt);const sp=this.sp;
  const air=!e.ground&&e.state!='tree',tree=e.state=='tree';this.air=damp(this.air||0,air?1:0,12,dt);
  const crawl=e.state=='crawl'||!!e.prone,dn=e.state=='down'||e.state=='dead'||crawl||e.state=='pinned';this.down=e.state=='dead'?min(1,this.down+dt*1.7):damp(this.down,dn?1:0,dn?5:2.6,dt);const dw=smooth(0,1,this.down);
  this.crouch=damp(this.crouch,e.crouch?1:0,9,dt);this.quad=damp(this.quad,M&&!air&&!tree&&!dn&&e.state!='kill'&&e.state!='hold'&&!(e.anim&&MUP[e.anim.n])&&!(e.roarT>0)&&!e.carryBig?1:0,e.anim?11:5,dt);const qd=this.quad,qr=M?smooth(2.4,5,v):0;
  if(this.hy==null||tele)this.hy=y;this.hy=air||tree?damp(this.hy,y,30,dt):damp(this.hy,y,11,dt);
  const held=e.state=='held';this.held=damp(this.held,held?1:0,10,dt);/* wading and swimming (48-water-look) */const WA=dn||held||e.state=='kill'?null:this.water(e,dt);
  /* gait */
  const f=(M?.72*pow(max(sp,.5)/1.8,.5):1.07*pow(max(sp,.5)/1.4,.36)),duty=M?lerp(.6,.36,smooth(3,7,sp)):lerp(.63,.35,smooth(2.2,4.6,sp)),mv=v>.2&&!air&&!tree&&dw<.3&&!held;if(mv)this.ph=frac(this.ph+dt*f);const ph=this.ph;
  const side=(M?.25:.095)*(1-.45*smooth(1,5,sp));const gy=(a,b)=>G(a,b,y+.5);
  const lift=(M?.22:.075)+(M?.28:.2)*smooth(2,6,sp)+(WA?WA.lift:0);let minHip=9;
  for(let i=0;i<2;i++){const F=this.ft[i],sg=i?-1:1,ph2=frac(ph+i*(M?lerp(.5,.14,qr):.5));const home=[x+lf[0]*side*sg+fw[0]*(M?.02:.03),0,z+lf[2]*side*sg+fw[2]*(M?.02:.03)];
   if(tele||air||tree||held||dw>.3){F.s=-1;F.p=[home[0],max(gy(home[0],home[2]),air||held?y-.05:-1e9),home[2]];F.pit=damp(F.pit,air?.7:0,8,dt);F.yaw=yaw;continue}
   if(mv){const sw=ph2>=duty,s=(ph2-duty)/(1-duty);/* starting to move with the gait already late in this foot's swing: it sits this swing out rather than jumping most of a stride in one frame */if(sw&&F.s<0&&s>.4)F.sk=1;if(!sw)F.sk=0;if(sw&&F.sk){}else if(sw){if(F.s<0){F.f=[...F.p];F.s=0;F.y0=F.yaw}F.s=max(F.s,s);const rem=(1-s)*(1-duty)/f+duty*.5/f;const tx=home[0]+e.vel[0]*rem,tz=home[2]+e.vel[2]*rem,q=smooth(0,1,s)*.6+.4*s;const X=lerp(F.f[0],tx,q),Z=lerp(F.f[2],tz,q),g=gy(X,Z);const a=sin(PI*pow(s,.8));F.p=[X,max(lerp(F.f[1],gy(tx,tz),q),g)+a*lift,Z];F.yaw=dampA(F.yaw,yaw,16,dt);
      const run=smooth(2.2,5,sp);F.pit=s<.35?lerp(.75,.95+run*.5,s/.35):lerp(.95+run*.5,-.28+run*.2,smooth(.35,.95,s))}
     else{if(F.s>=0){F.s=-1;F.p[1]=gy(F.p[0],F.p[2])}const t=ph2/duty;const run=smooth(2.2,5,sp);F.pit=t<.18?lerp(-.28+run*.2,0,t/.18):t>.55?lerp(0,.75,pow((t-.55)/.45,1.5)):0;
      if(dist2(F.p,[x,0,z])>(M?1.5:1.1)){F.p=[home[0],gy(home[0],home[2]),home[2]]}}}
   else{const O=this.ft[1-i];if(F.s>=0){F.s+=dt/(M?.34:.28);const s=min(1,F.s);const g=gy(home[0],home[2]);F.p=[lerp(F.f[0],home[0],s),lerp(F.f[1],g,s)+sin(s*PI)*(M?.13:.07),lerp(F.f[2],home[2],s)];F.yaw=dampA(F.yaw,yaw+sg*.16,14,dt);F.pit=sin(s*PI)*.35;if(s>=1){F.s=-1;F.p[1]=g}}
     else{F.pit=damp(F.pit,0,12,dt);F.p[1]=damp(F.p[1],gy(F.p[0],F.p[2]),20,dt);if(O.s<0&&(dist2(F.p,home)>(M?.26:.16)||abs(wrapA(F.yaw-yaw-sg*.16))>.6)){F.s=0;F.f=[...F.p]}}}}
  /* body */
  const w2=ph*TAU,run=smooth(2.2,5,sp),walk=smooth(.2,1.4,sp);
  const ax=(e.vel[0]-(this.vx||0))/max(dt,.004),az=(e.vel[2]-(this.vz||0))/max(dt,.004);this.vx=e.vel[0];this.vz=e.vel[2];const acF=clamp(ax*fw[0]+az*fw[2],-14,14),acS=clamp(ax*lf[0]+az*lf[2],-14,14);
  const fwd=e.vel[0]*fw[0]+e.vel[2]*fw[2];
  this.lean=damp(this.lean,(M?.3+.22*walk:.03)+clamp(fwd,-2,6)*(M?.02:.035)+acF*.012+this.crouch*.55,6,dt);this.roll=damp(this.roll,-acS*.016,5,dt);
  if(crawl)this.cw=(this.cw||0)+v*dt*5.5;const cw=this.cw||0;
  let pitch=lerp(this.lean,lerp(.74+.03*sin(w2*2),1.02+.17*sin(w2+1.2),qr),qd),hipH=J.pel[1]-(M?.06:.022)-this.crouch*(M?.2:.33)-run*(M?.1:.05);
  let bob=M?.03*walk*cos(w2*2):walk*(.0115*(1-run)*cos(w2*2)+.026*run*cos(w2*2+2.6))*(1-.35*this.crouch);if(M)bob=lerp(bob,lerp(.022*cos(w2*2)*walk,.12*sin(w2+.6),qr),qd);if(qd)hipH=lerp(hipH,lerp(.97,.93,qr)-this.crouch*.16,qd);
  const br=sin(c*(M?1.6:1.9)+(e.seed||0))*(M?.012:.006);let sway=-sin(w2+(M?0:.4))*.028*walk*(1-run*.6);
  if(v<.2)sway+=sin(c*.7)*.008;
  const stg=e.stag||0,hurt=M?0:clamp(1-e.life/62),tie=!M&&e.use&&e.use.k=='self'?1:0,kne=!M&&e.use&&e.use.k=='treat'?1:0;this.sit=damp(this.sit||0,tie,tie?4:3.4,dt);this.kn=damp(this.kn||0,kne||(e.act&&(e.act.k=='take'&&(e.act.y??.2)<.75||e.act.k=='snuff'&&e.act.t<.7))?1:0,e.act?9:6,dt);const sit=smooth(0,1,this.sit),kn=smooth(0,1,this.kn);this.hurt=damp(this.hurt||0,hurt,2,dt);const hu=this.hurt,fl=e.fl||0,ant=e.jp>0?smooth(.15,0,e.jp):0,bmp=M?0:smooth(0,.8,e.bmp||0),stu=M?0:e.stum||0,seat=!M&&e.seat?1:0,bms=e.bms||1;
  this.seatK=damp(this.seatK||0,seat,seat?5:6,dt);const sk=smooth(0,1,this.seatK);if(!M&&sk>0){hipH=lerp(hipH,.10+(e.seat?e.seat[1]-e.pos[1]:.44),sk);pitch=lerp(pitch,.10+.02*sin(c*.6),sk);bob*=1-sk;sway*=1-sk}
  if(!M&&stu>0){pitch+=.62*sin(PI*min(1,stu*1.1));hipH-=.10*stu;sway+=.07*sin(c*13)*stu}
  if(!M){pitch+=hu*.24+fl*-.35+ant*.35;hipH-=ant*.16+hu*.045+(e.land||0)*.2;hipH=lerp(hipH,.52,kn);pitch=lerp(pitch,.62,kn);hipH=lerp(hipH,.17,sit);pitch=lerp(pitch,e.use&&e.use.limb<2?.28:.62,sit);bob*=1-sit;sway=sway*(1-sit)+hu*.03*sin(w2);}
  /* the hips carry the weight of the body: they follow, they never jump */if(tele||this.hh==null)this.hh=hipH;this.hh=damp(this.hh,hipH,M?16:13,dt);hipH=this.hh;
  let pel=[x+lf[0]*sway,this.hy+hipH+bob,z+lf[2]*sway],cy=yaw,cp=pitch,pr=this.roll+sin(w2)*.035*walk+hu*(.05+.07*sin(w2)*walk)+fl*.2*sin(e.seed*9)+bmp*.30*bms;
  let hipY=yaw+sin(w2+.9)*.13*walk*(1-qd);let spin=0;
  const a=e.anim||{},at=a.t||0;/* one blow running into another (a swipe wound up into a smash, a combo, a stomp): the arms take a moment to get there */if(M){if(e.anim&&e.anim!==this.anO&&(!this.anO||e.anim.n!=this.anO.n||e.anim.v!=this.anO.v))this.anSw=.16;this.anO=e.anim;this.anSw=max(0,(this.anSw||0)-dt)}
  /* what the blows do to the whole body (lean, twist, weight) is measured from here, so that one blow cut short by the next eases over instead of snapping (the trunk, and with it both arms) */const bs0=M?[cy,cp,pr,hipY,...pel]:null;
  if(M&&e.state=='kill'){const u=smooth(0,.5,at);cp=lerp(cp,e.kv==2?1.02:.16,u);if(e.kv==2){pel[1]-=.42*smooth(.1,.55,at);cp+=.10*smooth(1.2,1.6,at)+.07*sin(at*12)*smooth(1.5,1.9,at)*smooth(3.9,3.3,at)}else cp+=e.kv==0?.30*smooth(1.85,2.3,at)*smooth(2.95,2.55,at):-.16*smooth(2.0,2.4,at)*smooth(3.3,2.8,at);pr+=.05*sin(at*7)*u}
  if(M&&(a.n=='claw'||a.n=='grab')){/* weight goes back, then through the blow, then it has to catch itself */const w0=smooth(0,.22,at)*smooth(.34,.24,at),w1=smooth(.22,.40,at)*smooth(a.len||1,.52,at),sv=a.n=='grab'?0:(a.arm?-1:1)*(a.dir||1)*(a.v==3?1.15:1);if(a.n=='grab'&&a.low){cp+=.55*smooth(.1,.45,at)*smooth(a.len,.6,at);pel[1]-=.22*smooth(.1,.45,at)*smooth(a.len,.6,at)}cp+=(sv?.34:.46)*w1-.16*w0;const b=.34*w1-.16*w0;pel=add(pel,[fw[0]*b,-.16*w1-.05*w0,fw[2]*b]);cy+=sv*(-.62*w0+.78*w1);hipY+=sv*(-.22*w0+.34*w1);pr+=sv*(.10*w0-.14*w1)}
  if(M&&a.n=='smash'){/* rears up with both fists over its head, holds it, then the whole body comes down behind them */const R=a.rel??at,up=smooth(0,.3,min(at,R)),dn=a.rel!=null?smooth(a.rel,a.rel+.24,at):0,rc=a.rel!=null?smooth(a.len-.45,a.len,at):0,hold=a.rel==null?.03*sin(at*9):0;cp+=(-.42*up+hold)*(1-dn)+.72*dn*(1-rc);pel=add(pel,[fw[0]*(.34*dn-.12*up*(1-dn))*(1-rc),(.06*up*(1-dn)-.34*dn)*(1-rc),fw[2]*(.34*dn-.12*up*(1-dn))*(1-rc)])}
  if(M&&a.n=='barge'){/* head down, a shoulder first */const q=smooth(0,.1,at)*smooth(a.len,.45,at),sd=a.side||1;cp+=.4*q;cy+=.55*sd*q;hipY+=.25*sd*q;pr+=.12*sd*q;pel=add(pel,[0,-.14*q,0])}
  if(M&&a.n=='stomp'){/* weight back and onto the other leg to lift the foot, then everything comes down onto it */const s_=a.leg?-1:1,up=smooth(0,.3,at)*smooth(.44,.34,at),dn=smooth(.34,.44,at)*smooth(a.len,.72,at);cp+=-.2*up+.3*dn;pel=add(pel,[-lf[0]*s_*.14*up+fw[0]*.12*dn,.04*up-.2*dn,-lf[2]*s_*.14*up+fw[2]*.12*dn]);pr+=-s_*.1*up}
  if(M&&e.state=='hold'){/* upright, the weight of someone held out in front */cp=lerp(cp,.12,.85);pel=add(pel,[-fw[0]*.05,-.04,-fw[2]*.05])}
  if(M&&a.n=='slam'){/* hauls them up over its head and drives them into the ground */const up=smooth(0,.36,at)*smooth(.5,.4,at),dn=smooth(.38,.5,at)*smooth(a.len,.75,at);cp+=-.36*up+.8*dn;pel=add(pel,[fw[0]*.3*dn,.05*up-.36*dn,fw[2]*.3*dn])}
  if(M&&a.n=='mthrow'){/* winds round, then hurls them */const w=smooth(0,.3,at)*smooth(.44,.32,at),r=smooth(.32,.46,at)*smooth(a.len,.62,at);cy+=.7*w-.45*r;cp+=-.12*w+.38*r;hipY+=.3*w-.2*r;pel=add(pel,[fw[0]*.25*r,-.1*r,fw[2]*.25*r])}
  if(M&&a.n=='bash'){/* rears back, then the whole body goes into the blow */const L=a.len/.8,w0=smooth(0,.2*L,at)*smooth(.32*L,.22*L,at),w1=smooth(.22*L,.36*L,at)*smooth(.8*L,.45*L,at);cp+=.42*w1-.22*w0;pel=add(pel,[fw[0]*.3*w1,-.12*w1,fw[2]*.3*w1])}
  if(M){const tg=[cy,cp,pr,hipY,...pel].map((v,j)=>v-bs0[j]),o=this.aBD||tg,w=clamp((this.anSw||0)/.16),d=tg.map((v,j)=>lerp(v,damp(o[j],v,10,dt),w));this.aBD=d;cy=bs0[0]+d[0];cp=bs0[1]+d[1];pr=bs0[2]+d[2];hipY=bs0[3]+d[3];pel=[bs0[4]+d[4],bs0[5]+d[5],bs0[6]+d[6]]}
  if(stg>0){cp-=.35*stg;pr+=sin(c*23)*.1*stg}
  /* pulling at a branch: weight back and down, the body shaking with it */
  if(!M&&e.brb&&e.brb.ph>0){const B=e.brb,q=B.ph==2?smooth(0,.3,B.t):0,up=B.ph==1?smooth(0,.4,B.t):1,hy=clamp(B.g[1]-e.pos[1]-1.75,0,.5);
   cp-=.2*q+.12*hy*up;pel=add(pel,[-fw[0]*.07*q,-.08*q+.06*hy*up*(1-q),-fw[2]*.07*q]);pr+=.04*sin(c*9.5)*q}
  /* off balance: the body leans the way it is going over and the hips chase it; a dazed head wanders */
  let flail=stu;
  if(!M&&e.state=='ok'){
    const b=smooth(.05,1,e.bal||0),ba=e.balA??yaw,ra=wrapA(ba-yaw),dz=min(1,e.daze||0);
    this.blf=damp(this.blf||0,b*cos(ra),7,dt);this.bls=damp(this.bls||0,b*sin(ra),7,dt);
    cp+=.42*this.blf+dz*.06*sin(c*.9+(e.seed||0));pr-=.34*this.bls-dz*.08*sin(c*.7+1.3);
    pel=add(pel,[sin(ba)*.09*b,-.07*b,cos(ba)*.09*b]);
    flail=max(flail,smooth(.3,.95,e.bal||0));
  }
  if(air&&M)cp=lerp(cp,e.vel[1]>0?.35:.75,this.air);
  /* onto and off a trunk the body moves across, it does not jump; on it, hands and feet climb hand over hand */
  this.trK=damp(this.trK||0,tree?1:0,tree?9:6,dt);
  /* the trunk's real axis (45-climb.js): the spine lines up with it, grips are measured along it */
  const CF=tree?this.climbFrame(e):null;if(CF)this.cfU=CF.U;const TU=CF?CF.U:this.cfU||[0,1,0];
  if(tree||this.trK>.01){const k=smooth(0,1,this.trK);cp=lerp(cp,.12+(CF?CF.pit:0),k);if(CF)pr=lerp(pr,CF.rol,k);pel=mix3(pel,madd([x,y,z],TU,J.pel[1]*.55),k)}
  let cgH=null,cgF=null;if(CF){const rs=!this.wasTree;cgH=this.climbGrips('h',CF.ap,.5,1.32,.14,dt,rs);cgF=this.climbGrips('f',CF.ap,-.98,-.34,.15,dt,rs)}this.wasTree=tree;
  if(held){pel=[x,y+J.pel[1],z];cp=-.25+.15*sin(c*17);pr=sin(c*14)*.16}
  if(dw>0){const g=gy(x,z),H=M?.2:.135;const by=e.deadDir??1;const ly=g+H;pel[1]=held?pel[1]:lerp(pel[1],ly,pow(dw,e.state=='dead'?1.6:1));const hg=gy(x+fw[0]*by*(M?.9:.55),z+fw[2]*by*(M?.9:.55));const sl=atan2(hg-g,M?.9:.55);cp=lerp(cp,by*PI/2-sl*by-(crawl?.22:0),dw);pr=pr*(1-dw)+(crawl?.16*sin(cw):0)}
  if(WA)({pel,cp,pr}=WA.body(this,e,pel,cp,pr,fw,lf,walk,dt));
  pel=add(pel,[0,br*(1-dw),0]);
  /* keep legs reachable: settle pelvis over planted feet on slopes */
  if(!air&&!tree&&dw<.5&&!held&&sit<.3&&sk<.2){let lim=1e9;for(let i=0;i<2;i++){const F=this.ft[i];if(F.s>=0&&mv)continue;const an=this.ankle(F,yaw,gy,0),hx=pel[0]-an[0]+lf[0]*(i?-.09:.09),hz=pel[2]-an[2]+lf[2]*(i?-.09:.09),R=(this.l[2]+this.l[3])*.985;lim=min(lim,an[1]+sqrt(max(.01,R*R-hx*hx-hz*hz))+(J.pel[1]-J.hiL[1]))}{const sl=abs(gy(x+fw[0]*.4,z+fw[2]*.4)-gy(x-fw[0]*.4,z-fw[2]*.4));const q=min(max(0,pel[1]-lim),mv&&!M?.065+sl*.6:9);/* knees stay a little bent through the whole stride instead of bobbing with every step */this.drop=damp(this.drop||0,q,q>(this.drop||0)?9:(M?3:.9),dt)}pel[1]-=this.drop}else this.drop=0;
  const sw_=WA?WA.sw:0,Rp=rotYXZ(hipY,cp*(M?.55:.4)+(dw>0?cp*(M?.45:.6)*dw:0)+cp*(M?.45:.6)*sw_,pr),Rc=rotYXZ(cy-sin(w2+.9)*.16*walk*(1-qd)+(a.tw||0),cp+br*2,-pr*.6),Rs=rotYXZ((hipY+cy)/2,cp*lerp(.75,1,max(dw,sw_)),pr*.3);
  const ly=clamp(wrapA((e.look??yaw)-yaw),-1.25,1.25)*(1-dw),lp=clamp(e.pitch||0,-.8,.9);let hp=-lp*.8+(M?.12:0);let hy=ly+sin(c*.9+(e.seed||0))*.05;if(sit>.02){hp=lerp(hp,.62,sit);hy=lerp(hy,e.use&&e.use.limb<2?(e.use.limb?-.75:.75):(e.use&&e.use.limb==3?-.2:.2),sit)}if(kn>.02)hp=lerp(hp,.45,kn);hp+=hu*.22;if(sw_>.01)hp=lerp(hp,WA.hp,sw_);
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
    if(tree&&CF){/* feet on the bark, either side of the trunk, at their own hold along it */const lf_=cgF.lift[i],g=CF.grip(cgF.y[i],1.05,sg,.06+.14*lf_),q=g.d;ba=g.p;an=add(ba,sub(mul(q,.26),mul(g.U,.05)));pole=norm(add(mul(q,1.2),mul(g.U,.9)));up=q}
    else if(held){const k=sin(c*15+i*2.4);an=add(hip,[fw[0]*k*.28+lf[0]*sg*.08,-.74+.12*abs(k),fw[2]*k*.28+lf[2]*sg*.08]);ba=add(an,add(mul(fw,.11),[0,-.08,0]))}
    else if(dwn){const by=e.deadDir??1;const L_=(this.l[2]+this.l[3])*(i?.93:.8);const d=add(mul(fw,-by),mul(lf,sg*(i?.2:.42)));const q=[hip[0]+d[0]*L_,0,hip[2]+d[2]*L_];q[1]=gy(q[0],q[2])+(M?.09:.07);if(crawl)q[1]+=0;const tw=crawl?0:e.state=='dead'?max(0,1.5-(e.deadT||0))*.12*sin(c*21+i):M?.08*sin(c*5+i):0;an=add(q,[0,tw*.3,0]);const bd=norm(add(mul(d,by>0?.35:.5),[lf[0]*sg*.5,by>0?-.4:.9,lf[2]*sg*.5]));ba=madd(an,bd,len(this.ah));ba[1]=max(ba[1],gy(ba[0],ba[2])+.03);pole=by>0?add(mul(lf,sg),[0,-.4,0]):add(mul(lf,sg*.7),[0,.9,0]);
      if(dw<1&&!air){const A0=this.ankle(F,yaw,gy,1);const k=smooth(.3,1,dw);an=mix3(A0.an,an,k);ba=mix3(A0.ba,ba,k)}}
    else{const k=e.vel[1]>0?0:.3;const tuck=M?.62:.16;an=add(hip,add(mul(fw,(M?-.12:-.12)+(i?.22:-.05)+k*.25),[0,-(this.l[2]+this.l[3])*(1-tuck*.5*(e.vel[1]>0?.3:1)),0]));ba=add(an,add(mul(fw,M?.12:.09),[0,M?-.27:-.1,0]));const A0=this.ankle(F,yaw,gy,1),kk=this.air;an=mix3(A0.an,an,kk);ba=mix3(A0.ba,ba,kk)}}
   else{const r=this.ankle(F,yaw,gy,1);an=r.an;ba=r.ba;up=r.up}
   if(sw_>.01){const q=WA.leg(this,i,sg,hip,fw,lf);an=mix3(an,q[0],sw_);ba=mix3(ba,q[1],sw_);pole=norm(mix3(pole,q[2],sw_))}
   if(M&&a.n=='stomp'&&i==a.leg){/* the stomp: this foot up and down onto the body (46c Rig.stompFoot) */const q=this.stompFoot(e,a,F,an,ba,fw,gy);an=q[0];ba=q[1];pole=mix3(pole,q[2],q[3])}
   const[kn,a2]=ik(hip,an,this.l[2],this.l[3],pole);if(dist(a2,an)>.01)ba=add(ba,sub(a2,an));P['kn'+s]=kn;P['an'+s]=a2;P['ba'+s]=ba;P['up'+s]=up;
   this.limb(i?14:11,hip,kn,pole);this.limb(i?15:12,kn,a2,pole);this.limb(i?16:13,a2,ba,up)}
  /* arms */
  const CR=(v)=>add(P.che,m3v(Rc,v));
  for(let i=1;i>=0;i--){const s=i?'R':'L',sg=i?-1:1;const sh=rel(P.che,Rc,'che','sh'+s);let t,pole=m3v(Rc,[sg*.55,-.3,-.9]),grip=null,hd=null,hdW=null;
   const sw=sin(w2+(i?0:PI))*walk;
   if(M){const reach=this.l[0]+this.l[1];t=CR([sg*(.62-.1*walk),-.74,.34+sw*.3]);hd=[0,-1,.1];
    if(e.carry&&i==1&&!e.carryBig){}else if(qd>.02){/* knuckles: the long arms carry half the weight */const H=this.hd[i],p2=frac(ph+lerp(.75-i*.5,.52+i*.16,qr)),d2=lerp(.62,.4,qr),lead=lerp(.16,.42,qr),WH=.17;const hm=[sh[0]+fw[0]*lead+lf[0]*sg*.05,0,sh[2]+fw[2]*lead+lf[2]*sg*.05];const ev=e.vel;
     if(!H.ok||dist2(H.p,hm)>2.2){H.ok=1;H.s=-1;H.p=[hm[0],gy(hm[0],hm[2])+WH,hm[2]]}
     if(mv){if(p2<d2){if(H.s>=0){H.s=-1;H.p[1]=gy(H.p[0],H.p[2])+WH}}else{if(H.s<0){H.s=0;H.f=[...H.p]}const q=(p2-d2)/(1-d2),rem=((1-q)*(1-d2)+d2*.5)/f,tx=hm[0]+ev[0]*rem,tz=hm[2]+ev[2]*rem,u=smooth(0,1,q);const X=lerp(H.f[0],tx,u),Z=lerp(H.f[2],tz,u);H.p=[X,max(lerp(H.f[1],gy(tx,tz)+WH,u),gy(X,Z)+WH)+sin(q*PI)*lerp(.2,.38,qr),Z]}}
     else if(H.s>=0){H.s=min(1,H.s+dt/.38);const u=smooth(0,1,H.s);H.p=[lerp(H.f[0],hm[0],u),lerp(H.f[1],gy(hm[0],hm[2])+WH,u)+sin(u*PI)*.14,lerp(H.f[2],hm[2],u)];if(H.s>=1)H.s=-1}else{H.p[1]=gy(H.p[0],H.p[2])+WH;if(dist2(H.p,hm)>.34&&this.hd[1-i].s<0){H.s=0;H.f=[...H.p]}}
     t=mix3(t,H.p,qd);pole=mix3(pole,add(mul(lf,sg*.9),mul(fw,-.7)),qd);if(qd>.5)hdW=norm([fw[0],H.s>=0&&mv?-.9:-.38,fw[2]])}
    if(a.n=='grab'||a.n=='claw'&&!a.v){/* both hands out to take hold, one a beat after the other */const back=smooth(.5,(a.len||1)-.02,at),l=i?.05:0,k1=smooth(l,.24+l,at),q1=smooth(.24+l*.6,.40+l*.5,at);const up=CR([sg*(.74-l),.30+l*2,.18]);const at_=e.atP&&dist(e.atP,sh)<reach*1.25?add(e.atP,add(mul(lf,sg*.19),[0,i?.10:-.04,0])):CR([sg*.20,a.low?-.9:-.34,1.10]);t=mix3(mix3(mix3(t,up,k1),at_,q1),t,back);hd=[sg*-.25,-.25,1]}
    else if(a.n=='claw'){/* swipes: the swinging arm comes from behind its own shoulder (or, a backhand, from across its chest), sweeps
       through the front at .38 s and on round to the far side; the other hand stays low and braces (46c swipeBearing) */
     const fin=(a.len||.9)-.02,back=smooth(.56,fin,at);
     if(i==a.arm){const fwd=(a.dir||1)>0,P0=fwd?CR([sg*1.02,.46,-.34]):CR([-sg*.5,.32,.42]),mid=e.atP&&dist(e.atP,sh)<reach*1.2?e.atP:CR([sg*.18,-.18,1.22]),P2=fwd?CR([-sg*.62,-.52,.62]):CR([sg*1.12,-.22,.48]);const k=smooth(0,.25,at),q1=smooth(.24,.38,at),q2=smooth(.37,.53,at);t=mix3(mix3(mix3(mix3(t,P0,k),mid,q1),P2,q2),t,back);hd=fwd?[-sg*.7,-.2,.8]:[sg*.7,-.15,.8]}
     else t=mix3(t,CR([sg*.62,-.82,.48]),smooth(0,.26,at)*(1-back))}
    if(a.n=='smash'){/* both fists up over its head, then down onto the ground in front */const R=a.rel??1e9,up=smooth(0,.28,min(at,R)),dn=smooth(R,R+.22,at),rc=a.rel!=null?smooth(a.len-.42,a.len,at):0;const hi=CR([sg*.3,1.08+.03*sin(at*11+i),-.12]),lo=CR([sg*.24,-.98,1.25]);t=mix3(mix3(mix3(t,hi,up),lo,dn),t,rc);hd=[0,dn>.5?-1:.3,1]}
    if(a.n=='barge'){/* arms tucked, the lead one braced across the chest */const q=smooth(0,.1,at)*smooth(a.len,.45,at),ld=(a.side||1)==sg;t=mix3(t,ld?CR([-sg*.05,.05,.5]):CR([sg*.55,-.45,-.1]),q)}
    if(a.n=='stomp'){/* the long arms go out for balance while a foot is up */const q=smooth(0,.25,at)*smooth(a.len,.6,at);t=mix3(t,CR([sg*.95,-.25,.35]),q)}
    if(e.state=='hold'||a.n=='slam'&&a.t<.52||a.n=='mthrow'&&a.t<.44){/* someone in its hands: a hand on each side of their chest (40-sim grips anchors them between) */let g=CR([sg*.19,-.02,1.02]);
     if(a.n=='slam'){const up=smooth(0,.36,at),dn=smooth(.38,.5,at);g=mix3(mix3(g,CR([sg*.17,1.12,.3]),up),CR([sg*.2,-1.05,1.3]),dn)}
     if(a.n=='mthrow'){const w=smooth(0,.3,at),r=smooth(.3,.44,at);g=mix3(mix3(g,CR([sg*.24,.55,-.42]),w),CR([sg*.16,.42,1.42]),r)}
     t=g;hd=[-sg*.6,0,.8]}
    else if(a.n=='slam'||a.n=='mthrow'){/* empty hands follow through, then come back */const r=smooth(a.n=='slam'?.5:.44,a.len,at);t=mix3(a.n=='slam'?CR([sg*.22,-.95,1.25]):CR([sg*.18,.2,1.3]),t,r)}
    if(air){const g=CR([sg*.5,.45,.95]);t=mix3(t,g,this.air);hd=[0,0,1]}
    if(tree&&CF){/* hands round the trunk, hand over hand along its axis */const lh=cgH.lift[i],g=CF.grip(cgH.y[i],1.5,sg,.1+.16*lh);t=g.p;pole=sub(g.d,mul(g.U,.5));hd=null;grip=g.U}
    if(e.state=='kill'){const k=smooth(0,.35,at);let g;if(e.kv==0)g=CR([sg*(.22+.02*sin(at*21)),-.10+.10*smooth(.4,1.1,at),.98-.22*smooth(1.8,2.3,at)]);else if(e.kv==1){const r=smooth(2.0,2.42,at),j=.03*sin(at*24)*smooth(1.2,1.9,at)*(1-r);g=CR([sg*(.10+.62*r+j),(i?-.30:.20)+(i?-.12:.14)*r,.92-.1*r])}else g=i?[e.kp[0],e.kp[1]+.14,e.kp[2]]:[e.kp[0]+lf[0]*.55-fw[0]*.2,gy(e.kp[0]+lf[0]*.55,e.kp[2]+lf[2]*.55)+.17,e.kp[2]+lf[2]*.55-fw[2]*.2];t=mix3(t,g,k*(1-smooth(a.len-.5,a.len,at)));hd=[0,0,1]}
    if(e.carry){const big=e.carry=='boulder';if(big||i==1)t=mix3(t,CR([sg*(big?.22:.4),big?.3:-.1,.5]),1-qd*.0)}
    if(a.n=='throw'){const q0=smooth(0,.2,at)*(1-smooth(.22,.34,at)),q=smooth(.22,.34,at)*(1-smooth(.5,.85,at));if(e.carryBig||i==1)t=mix3(mix3(t,CR([sg*.3,.95,-.25]),q0),CR([sg*.16,.1,1.0]),q)}
    if(a.n=='bash'){/* a club: up over the shoulder, then down and through */const L=a.len/.8,q0=smooth(0,.2*L,at)*(1-smooth(.22*L,.32*L,at)),q=smooth(.22*L,.32*L,at)*(1-smooth(.48*L,.78*L,at));if(e.carryBig||i==1)t=mix3(mix3(t,CR([sg*.34,1.0,-.3]),q0),CR([sg*.1,-.45,1.15]),q)}
    if(stg>0)t=mix3(t,CR([sg*.35,.3,.35]),stg);
    if(dw>0){const by=e.deadDir??1,g=[sh[0]+fw[0]*by*.45+lf[0]*sg*.5,0,sh[2]+fw[2]*by*.45+lf[2]*sg*.5];g[1]=gy(g[0],g[2])+.06+.05*max(0,sin(c*4+i*2))*(e.state=='dead'?0:1);t=mix3(t,g,dw)}
   }else{const H=(e.hold||[])[i],role=H&&H.r,k=H&&H.k,fpv=e.fpv?1:0;const atk=a.n=='stab',sl_=a.sl||1,at2=at/sl_;const lk=yaw+clamp(wrapA((e.look??yaw)-yaw),-1.2,1.2),pt_=e.pitch||0,D=norm([sin(lk)*cos(pt_),sin(pt_)+.04,cos(lk)*cos(pt_)]);
    if(role=='light'){const fl=k=='flash';t=fpv?CR([sg*(.36+.012*sin(c*1.3)),(fl?.1:-.02)+.008*sin(c*2.1),.5+sw*.035]):CR([sg*(.27+.03*(e.fat||0)+.02*sin(c*1.3)),fl?-.14:.04+.06*run+.012*sin(c*2.1),fl?.36:.4+sw*.05]);t[1]+=bob*.6;pole=m3v(Rc,[sg*.8,-.75,-.35]);grip=fl?D:norm(add([0,1,0],add(mul(fw,.28-run*.5),mul(lf,sg*.12))));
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
    if(flail>.02){const w=c*11+i*PI;t=mix3(t,CR([sg*(.42+.12*sin(w)),.18+.2*cos(w),.30+.15*sin(w)]),min(1,flail*1.3)*(role?.6:1))}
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
    if(air&&!held)t=mix3(t,CR([sg*.45,.12,.25]),this.air*.7);
    if(held){t=CR([sg*.35+.1*sin(c*18+i),.1+.25*sin(c*16+i*2),.42]);grip=norm([sin(c*9),1,cos(c*8)])}
    if(dw>0){const by=e.deadDir??1,k2=crawl||e.state=='down'?.3+.24*sin(cw+(i?0:PI)):i?.55:.1,g=[sh[0]+fw[0]*by*k2+lf[0]*sg*(crawl?.2:.36),0,sh[2]+fw[2]*by*k2+lf[2]*sg*(crawl?.2:.36)];g[1]=gy(g[0],g[2])+.05+(crawl?.1*max(0,cos(cw+(i?0:PI))):0);t=mix3(t,g,dw);pole=mix3(pole,[lf[0]*sg,.6,lf[2]*sg],dw);if(grip)grip=norm(mix3(grip,fw,dw))}}
   if(WA){const q=WA.arm(this,e,i,sg,sh,t,pole,grip,CR,M?null:(e.hold||[])[i],fw,lf,c);t=q[0];pole=q[1];grip=q[2]}
   /* arms have mass: a change of mind never teleports a hand */{const o=sub(t,sh),l=[o[0]*lf[0]+o[2]*lf[2],o[1],o[0]*fw[0]+o[2]*fw[2]];const K=this.ha||(this.ha=[null,null]);const fr=M?1-qd:e.fpv?0:1;if(!K[i]||tele||fr<.02)K[i]=l;else{const r=M?(this.anSw>0?9:24):a.n?30:17;K[i]=K[i].map((q,j)=>lerp(l[j],damp(q,l[j],r,dt),fr))}const h=K[i];t=add(sh,[lf[0]*h[0]+fw[0]*h[2],h[1],lf[2]*h[0]+fw[2]*h[2]])}
   if(!tree&&!(e.use||e.act)&&!e.fpv)t=clearOf([...t],M?.10:.05,this.k);
   let[el,wr]=ik(sh,t,this.l[0],this.l[1],pole);P['sh'+s]=sh;P['el'+s]=el;P['wr'+s]=wr;this.limb(i?8:5,sh,el,m3v(Rc,[0,0,1]));this.limb(i?9:6,el,wr,m3v(Rc,[0,0,1]));
   const fd=norm(sub(wr,el));const rh=sub(J['ha'+s],J['wr'+s]);
   if(grip){const R=m3m(basis(grip,fd),i?this.hbR:this.hb);this.set(i?10:7,R,J['wr'+s],wr);P['ha'+s]=add(wr,m3v(R,[rh[0],rh[1],rh[2]]));P['gr'+s]=grip;P['hR'+s]=R}
   else{const d=hdW?norm(mix3(fd,hdW,.82)):hd?norm(mix3(fd,norm(m3v(Rc,hd)),.45)):fd;const R=m3m(basis(d,m3v(Rc,[0,0,1])),this.rb[i?10:7]);this.set(i?10:7,R,J['wr'+s],wr);P['ha'+s]=add(wr,m3v(R,rh))}}
  if(e.torn&&!this.rag){/* split body: shift lower bones */const o=e.torn,b=this.B;for(const i of[0,11,12,13,14,15,16]){b[i*16+12]+=o[0];b[i*16+13]+=o[1];b[i*16+14]+=o[2]}}
  this.first=0;this.duty=duty;P.mv=mv}
 ankle(F,yaw,gy,full){const d=.12,p=F.p;const c=cos(F.yaw),s=sin(F.yaw);const sl=clamp((gy(p[0]+s*d,p[2]+c*d)-gy(p[0]-s*d,p[2]-c*d))/(2*d),-.7,.7)*(F.s>=0?.4:1);const a=this.ah,q=F.pit-atan2(sl,1);const y=a[1]*cos(q)-a[2]*sin(q),z=a[1]*sin(q)+a[2]*cos(q);const ba=[p[0],p[1]+this.J.baL[1]+(F.pit<0?-F.pit*.1:0),p[2]];const an=[ba[0]+s*z,ba[1]+y,ba[2]+c*z];if(!full)return an;return{an,ba,up:norm([s*sin(q),cos(q),c*sin(q)])}}
 limb(i,a,b,h){const R=m3m(basis(sub(b,a),h),this.rb[i]);this.set(i,R,this.J[LIMB[i][0]],a)}}

