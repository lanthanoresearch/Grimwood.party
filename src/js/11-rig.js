class Rig{constructor(mon){this.mon=mon;this.J=mon?MJ:HJ;const J=this.J;this.B=new Float32Array(BN*16);this.ph=random();this.sp=0;this.st=0;this.first=1;this.lean=0;this.roll=0;this.hy=null;this.down=0;this.held=0;this.crouch=0;this.quad=0;this.clk=random()*50;this.P={};
  this.ft=[0,1].map(()=>({p:[0,0,0],f:[0,0,0],s:-1,pit:0,yaw:0,y0:0}));this.hd=[0,1].map(()=>({p:[0,0,0],f:[0,0,0],s:-1}));
  const l=(a,b)=>dist(J[a],J[b]);this.l=[l('shL','elL'),l('elL','wrL'),l('hiL','knL'),l('knL','anL')];this.rb={};
  for(const k in LIMB){const[a,b]=LIMB[k];this.rb[k]=m3t(basis(sub(J[b],J[a]),k>=13&&(k-11)%3==2?[0,1,0]:[0,0,1]))}
  this.hb=m3t(basis(mon?[0,0,1]:HGRIP.L,sub(J.haL,J.wrL)));this.hbR=m3t(basis(mon?[0,0,1]:HGRIP.R,sub(J.haR,J.wrR)));this.fc=[.3,.3];this.ah=sub(J.anL,J.baL);this.offU=[0,0,0];this.offL=[0,0,0]}
 set(i,R,j,p){const b=this.B,o=i*16;b[o]=R[0];b[o+1]=R[1];b[o+2]=R[2];b[o+3]=0;b[o+4]=R[3];b[o+5]=R[4];b[o+6]=R[5];b[o+7]=0;b[o+8]=R[6];b[o+9]=R[7];b[o+10]=R[8];b[o+11]=0;const t=m3v(R,j);b[o+12]=p[0]-t[0];b[o+13]=p[1]-t[1];b[o+14]=p[2]-t[2];b[o+15]=1}
 update(e,dt,G){const k=this.k=this.mon?MK:(e.ap&&e.ap.h)||1;if(k==1){this.pose(e,dt,G);this.W=this.P;return}const i=1/k;const v=Object.create(e);v.pos=mul(e.pos,i);v.vel=mul(e.vel,i);if(e.tr)v.tr=e.tr*i;if(e.kp)v.kp=mul(e.kp,i);if(e.an){v.an={};for(const q in e.an)v.an[q]=mul(e.an[q],i)}if(e.hd2)v.hd2=mul(e.hd2,i);if(e.useP)v.useP=mul(e.useP,i);
  this.pose(v,dt,(x,z,y)=>G(x*k,z*k,y*k)*i);const b=this.B;for(let q=0;q<BN*16;q++)if(q%16!=15)b[q]*=k;const P=this.P,W={};for(const q in P)W[q]=Array.isArray(P[q])&&P[q].length==3&&!/^(fw|lf|gr|up|fx)/.test(q)?mul(P[q],k):P[q];this.W=W}
 get w(){return this.W||this.P}
 /* ragdoll: joints are particles, bones are rods. Used for every fall and every death */
 ragStart(e){const P=this.P,J=this.J;if(!P.pel)return;const K=['pel','spi','che','nec','hea','shL','elL','wrL','haL','shR','elR','wrR','haR','hiL','knL','anL','baL','hiR','knR','anR','baR'];const r=this.rag={p:{},o:{},c:[],t:0,still:0,acc:0};const v=e.vel,kick=e.fallK||[0,0,0];
  for(const k of K){r.p[k]=[...P[k]];const h=clamp((P[k][1]-P.pel[1])*1.1+1,.3,1.9);r.o[k]=madd(r.p[k],[v[0]*h+kick[0]*h+(random()-.5)*.3,v[1]+kick[1],v[2]*h+kick[2]*h+(random()-.5)*.3],-1/90)}
  r.p.top=add(P.hea,m3v(P.Rh,[0,this.mon?.26:.2,0]));r.o.top=add(r.p.top,sub(r.o.hea,r.p.hea));const rl=(a,b)=>a=='top'||b=='top'?(this.mon?.26:.2):dist(J[a],J[b]);
  const c=(a,b,s=1,lo)=>r.c.push([a,b,rl(a,b),s,lo]);for(const q of['pel spi','spi che','che nec','nec hea','hea top','che shL','che shR','nec shL','nec shR','shL shR','pel hiL','pel hiR','hiL hiR','spi hiL','spi hiR','spi shL','spi shR','shL elL','elL wrL','wrL haL','shR elR','elR wrR','wrR haR','hiL knL','knL anL','anL baL','hiR knR','knR anR','anR baR','knL baL','knR baR'])c(...q.split(' '));
  c('shL','hiL',.35);c('shR','hiR',.35);c('shL','hiR',.2);c('shR','hiL',.2);c('che','top',.5,.82);c('shL','top',.4,.8);c('shR','top',.4,.8);c('spi','hea',.3,.8);c('hiL','anL',1,.46);c('hiR','anR',1,.46);c('shL','wrL',1,.35);c('shR','wrR',1,.35);c('knL','knR',.5,.55);c('pel','nec',.3,.72)}
 ragStep(e,dt,G){const r=this.rag,h=1/90,M=this.mon,rad={top:M?.12:.07,hea:M?.14:.075,nec:.07,che:M?.24:.12,spi:M?.18:.11,pel:M?.17:.11,shL:M?.14:.065,shR:M?.14:.065};r.acc=min(r.acc+dt,.06);r.t+=dt;const tw=e.state=='dead'?max(0,1.6-r.t)*(e.how=='bled'?.2:1):0;
  const low={pel:1,hiL:1,hiR:1,knL:1,knR:1,anL:1,anR:1,baL:1,baR:1};
  /* muscles: while there is life the body braces, tucks and pushes back; in death the tension drains out of it */
  const grab=e.state=='held'||e.state=='pinned',AN=grab?e.an:null,live=e.state=='down'||grab,P0=r.p,K_=M?1.25:1;let tone=live?(r.t<.7?.030:.018):(e.how=='bled'?.010:.020)*exp(-r.t*1.5)+(r.t<9?.0012:0);const air_=r.t<.55;
  const chF=()=>{const y=norm(sub(P0.nec,P0.che)),z=norm(cross(sub(P0.shL,P0.shR),y));return[cross(y,z),y,z]},peF=()=>{const y=norm(sub(P0.spi,P0.pel)),z=norm(cross(sub(P0.hiL,P0.hiR),y));return[cross(y,z),y,z]};
  const pull=(k,o,F,l,t)=>{const p=P0[k],g=[0,1,2].map(i=>o[i]+(F[0][i]*l[0]+F[1][i]*l[1]+F[2][i]*l[2])*K_);const b=o===P0.che||o===P0.shL||o===P0.shR?P0.che:P0.pel;for(let i=0;i<3;i++){const d=clamp(g[i]-p[i],-.25,.25)*t;p[i]+=d;b[i]-=d*.22}};
  if(AN&&!e.kst){/* kicking and pushing at the arms that hold them */const c=this.clk=(this.clk||0)+dt,th=.45+.75*(e.thr||0),C=chF();for(const[S,q]of[['L',1],['R',-1]]){const k=sin(c*(9+3*th)+q*1.7),k2=cos(c*(7.5+3*th)+q);const f=.010*th;for(let i=0;i<3;i++){P0['an'+S][i]+=f*(C[2][i]*k*.9+C[0][i]*q*k2*.3);P0['kn'+S][i]+=f*(C[2][i]*(.5+.6*k))}if(okL(e,q>0?0:1)){const g=e.sk>.3&&e.hd2?e.hd2:AN.che;for(let i=0;i<3;i++)P0['wr'+S][i]+=clamp(g[i]+(i==1?.12*k2:C[0][i]*q*.16)-P0['wr'+S][i],-.3,.3)*(e.sk>.3?.14:.035)}}tone*=.35}
  while(r.acc>=h){r.acc-=h;let mv=0;
   if(tone>.0008){const C=chF(),Q_=peF(),vd=e.vel,vl=hypot(vd[0],vd[2]),fd=C[2][1]<0||vl>1.5;for(const[S,q]of[['L',1],['R',-1]]){if(!e.cut||!e.cut[S=='L'?0:1]){if(live&&air_){/* hands shoot out toward the ground */const o=P0['sh'+S],to=[o[0]+vd[0]*.07+C[2][0]*.3+C[0][0]*q*.12,min(o[1]-.35,P0.che[1]-.3),o[2]+vd[2]*.07+C[2][2]*.3+C[0][2]*q*.12];for(const[k,t]of[['wr'+S,tone*1.7],['haR'.replace('R',S),tone*1.4]]){const p=P0[k];for(let i=0;i<3;i++)p[i]+=clamp(to[i]-p[i],-.3,.3)*t}}
      else if(live){pull('wr'+S,P0.che,C,[q*.27,.02+(r.t>1.2?-.05:0),.2],tone);pull('el'+S,P0.che,C,[q*.34,-.02,-.02],tone*.7)}else{pull('wr'+S,P0.che,C,[q*.16,-.08,.24],tone);pull('el'+S,P0.che,C,[q*.3,-.1,.05],tone*.6)}}
     const bend=live?(r.t>1.1?.30:.16):.12;pull('kn'+S,P0['hi'+S],Q_,[q*.05,-.34,bend],tone);pull('an'+S,P0['kn'+S],Q_,[0,-.34,-bend*.9],tone*.8)}
    pull('top',P0.hea,C,[0,.2,live?.05:.02],tone*1.6);if(live&&r.t>1.15&&!fd){}if(live&&r.t>1.15){/* gathers itself */const u=.0042*smooth(1.15,1.6,r.t);P0.che[1]+=u*.5;P0.nec[1]+=u*.6;P0.hea[1]+=u*.6}
    if(!live&&r.t<2.2&&random()<.012*(2.2-r.t)){const k=['wrL','wrR','knL','knR','anL','haR'][floor(random()*6)],p=P0[k];p[1]+=.02+random()*.02;p[0]+=(random()-.5)*.03}}
   for(const k in r.p){const p=r.p[k],o=r.o[k];for(let i=0;i<3;i++){const v=(p[i]-o[i])*.996;o[i]=p[i];p[i]+=v}p[1]-=9.8*h*h;}
   for(let it=0;it<7;it++){for(const[a,b,L_,s_,lo]of r.c){if(e.torn&&!!low[a]!=!!low[b])continue;const p=r.p[a],q=r.p[b],x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],d=sqrt(x*x+y*y+z*z)||1e-4;const tg=lo!=null?L_*lo:L_;if(lo!=null&&d>=tg)continue;const f=(d-tg)/d*.5*s_;p[0]+=x*f;p[1]+=y*f;p[2]+=z*f;q[0]-=x*f;q[1]-=y*f;q[2]-=z*f}
    if(AN){const gk=smooth(0,.45,r.t);for(const k in AN){const p=r.p[k],t=AN[k];if(p&&t)for(let i=0;i<3;i++)p[i]+=(t[i]-p[i])*(.10+.55*gk)}}
    if(e.state=='down'){const p=r.p.pel;const f=.012;const X=(e.pos[0]-p[0])*f,Z=(e.pos[2]-p[2])*f;for(const k of['pel','hiL','hiR','spi']){r.p[k][0]+=X;r.p[k][2]+=Z}}}
   for(const k in r.p){const p=r.p[k],o=r.o[k],g=G(p[0],p[2],p[1]+.35)+(rad[k]||(M?.08:.045));if(p[1]<g){const vy=p[1]-o[1];p[1]=g;o[1]=g+(vy<-.02?vy*.18:0);o[0]+=(p[0]-o[0])*.42;o[2]+=(p[2]-o[2])*.42}if(r.still<.4){const x0=p[0],z0=p[2];clearOf(p,rad[k]||(M?.08:.045),this.k);if(p[0]!=x0||p[2]!=z0){o[0]=p[0]-(p[0]-x0)*.1;o[2]=p[2]-(p[2]-z0)*.1}}mv=max(mv,abs(p[0]-o[0])+abs(p[1]-o[1])+abs(p[2]-o[2]))}
   r.still=mv<.0016?r.still+h:0}
  const p=r.p,P=this.P,J=this.J;for(const k in p)P[k]=[...p[k]];const F=(x,y)=>{const Y=norm(y),Z=norm(cross(x,Y)),X=cross(Y,Z);return[...X,...Y,...Z]};const Rc=F(sub(p.shL,p.shR),sub(p.nec,p.che)),Rp=F(sub(p.hiL,p.hiR),sub(e.torn?add(mix3(p.hiL,p.hiR,.5),mul(cross(sub(p.hiL,p.hiR),sub(p.knL,p.hiL)),0)):p.spi,p.pel)),Rs=F(add(sub(p.shL,p.shR),sub(p.hiL,p.hiR)),sub(p.che,p.spi));
  const Rpp=e.torn?F(sub(p.hiL,p.hiR),sub(mix3(p.hiL,p.hiR,.5),mix3(p.knL,p.knR,.5))):Rp;const Rh=F([Rc[0],Rc[1],Rc[2]],sub(p.top,p.hea)),Rn=F([Rc[0],Rc[1],Rc[2]],sub(p.hea,p.nec));P.Rc=Rc;P.Rh=Rh;P.fw=[Rc[6],Rc[7],Rc[8]];P.lf=[Rc[0],Rc[1],Rc[2]];
  this.set(0,Rpp,J.pel,p.pel);this.set(1,e.torn?Rc:Rs,J.spi,p.spi);this.set(2,Rc,J.che,p.che);this.set(3,Rn,J.nec,p.nec);this.set(4,Rh,J.hea,p.hea);const JP=J.jaw||[0,J.hea[1]-.025,J.hea[2]];this.set(17,m3m(Rh,rotYXZ(0,this.mon?.28:.12,0)),JP,add(p.hea,m3v(Rh,sub(JP,J.hea))));
  const up=[Rpp[6],Rpp[7],Rpp[8]],cf=[Rc[6],Rc[7],Rc[8]];for(const[q,S]of[[0,'L'],[3,'R']]){this.limb(5+q,p['sh'+S],p['el'+S],cf);this.limb(6+q,p['el'+S],p['wr'+S],cf);this.limb(7+q,p['wr'+S],p['ha'+S],cf);{const o=(7+q)*16,b=this.B;P['gr'+S]=[b[o+8],b[o+9],b[o+10]]}this.limb(11+q,p['hi'+S],p['kn'+S],up);this.limb(12+q,p['kn'+S],p['an'+S],up);this.limb(13+q,p['an'+S],p['ba'+S],norm(sub(p['kn'+S],p['an'+S])))}
  P.mv=0}
 pose(e,dt,G){this.pose0(e,dt,G);this.face(e,dt);this.fingers(e,dt)}
 pose0(e,dt,G){const dnR=e.state=='dead'||e.state=='down'||e.state=='held'||e.state=='pinned';if(dnR&&!this.rag&&this.P.pel&&!this.first)this.ragStart(e);if(this.rag){if(dnR){this.ragStep(e,dt,G);return}/* back on their own muscles: blend out of the fall */this.rag=null;this.mixB=new Float32Array(this.B);this.mix=1;this.down=1;const c=this.P.Rc;e.deadDir=c&&c[7]>.25?-1:1;if(e.real)e.real.deadDir=e.deadDir;this.hy=null}
  this.pose2(e,dt,G);if(this.mix>0){this.mix-=dt/.6;const k=smooth(0,1,max(0,this.mix)),A=this.mixB,B=this.B;for(let i=0;i<BN*16;i++)B[i]=lerp(B[i],A[i],k)}}
 pose2(e,dt,G){
  const J=this.J,M=this.mon,P=this.P;this.clk+=dt;const c=this.clk;const[x,y,z]=e.pos;const tele=this.first||hypot(x-(this.lx??x),z-(this.lz??z))>6;this.lx=x;this.lz=z;
  const yaw=e.yaw,fw=[sin(yaw),0,cos(yaw)],lf=[cos(yaw),0,-sin(yaw)];const v=hypot(e.vel[0],e.vel[2]);this.sp=damp(this.sp,v,14,dt);const sp=this.sp;
  const air=!e.ground&&e.state!='tree',tree=e.state=='tree';this.air=damp(this.air||0,air?1:0,12,dt);
  const crawl=e.state=='crawl'||!!e.prone,dn=e.state=='down'||e.state=='dead'||crawl||e.state=='pinned';this.down=e.state=='dead'?min(1,this.down+dt*1.7):damp(this.down,dn?1:0,dn?5:2.6,dt);const dw=smooth(0,1,this.down);
  this.crouch=damp(this.crouch,e.crouch?1:0,9,dt);this.quad=damp(this.quad,M&&!air&&!tree&&!dn&&e.state!='kill'&&!(e.anim&&(e.anim.n=='claw'||e.anim.n=='throw'))&&!(e.roarT>0)&&!e.carryBig?1:0,e.anim?11:5,dt);const qd=this.quad,qr=M?smooth(2.4,5,v):0;
  if(this.hy==null||tele)this.hy=y;this.hy=air||tree?damp(this.hy,y,30,dt):damp(this.hy,y,11,dt);
  const held=e.state=='held';this.held=damp(this.held,held?1:0,10,dt);
  /* gait */
  const f=(M?.72*pow(max(sp,.5)/1.8,.5):1.07*pow(max(sp,.5)/1.4,.36)),duty=M?lerp(.6,.36,smooth(3,7,sp)):lerp(.63,.35,smooth(2.2,4.6,sp)),mv=v>.2&&!air&&!tree&&dw<.3&&!held;if(mv)this.ph=frac(this.ph+dt*f);const ph=this.ph;
  const side=(M?.25:.095)*(1-.45*smooth(1,5,sp));const gy=(a,b)=>G(a,b,y+.5);
  const lift=(M?.22:.075)+(M?.28:.2)*smooth(2,6,sp);let minHip=9;
  for(let i=0;i<2;i++){const F=this.ft[i],sg=i?-1:1,ph2=frac(ph+i*(M?lerp(.5,.14,qr):.5));const home=[x+lf[0]*side*sg+fw[0]*(M?.02:.03),0,z+lf[2]*side*sg+fw[2]*(M?.02:.03)];
   if(tele||air||tree||held||dw>.3){F.s=-1;F.p=[home[0],max(gy(home[0],home[2]),air||held?y-.05:-1e9),home[2]];F.pit=damp(F.pit,air?.7:0,8,dt);F.yaw=yaw;continue}
   if(mv){const sw=ph2>=duty,s=(ph2-duty)/(1-duty);if(sw){if(F.s<0){F.f=[...F.p];F.s=0;F.y0=F.yaw}F.s=max(F.s,s);const rem=(1-s)*(1-duty)/f+duty*.5/f;const tx=home[0]+e.vel[0]*rem,tz=home[2]+e.vel[2]*rem,q=smooth(0,1,s)*.6+.4*s;const X=lerp(F.f[0],tx,q),Z=lerp(F.f[2],tz,q),g=gy(X,Z);const a=sin(PI*pow(s,.8));F.p=[X,max(lerp(F.f[1],gy(tx,tz),q),g)+a*lift,Z];F.yaw=dampA(F.yaw,yaw,16,dt);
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
  const a=e.anim||{},at=a.t||0;
  if(M&&e.state=='kill'){const u=smooth(0,.5,at);cp=lerp(cp,e.kv==2?1.02:.16,u);if(e.kv==2){pel[1]-=.42*smooth(.1,.55,at);cp+=.10*smooth(1.2,1.6,at)+.07*sin(at*12)*smooth(1.5,1.9,at)*smooth(3.9,3.3,at)}else cp+=e.kv==0?.30*smooth(1.85,2.3,at)*smooth(2.95,2.55,at):-.16*smooth(2.0,2.4,at)*smooth(3.3,2.8,at);pr+=.05*sin(at*7)*u}
  if(M&&a.n=='claw'){/* weight goes back, then through the blow, then it has to catch itself */const w0=smooth(0,.22,at)*smooth(.34,.24,at),w1=smooth(.22,.40,at)*smooth(1.0,.52,at),sv=a.v==1?1:a.v==2?-1:0;cp+=(sv?.34:.46)*w1-.16*w0;const b=.34*w1-.16*w0;pel=add(pel,[fw[0]*b,-.16*w1-.05*w0,fw[2]*b]);cy+=sv*(-.62*w0+.78*w1);hipY+=sv*(-.22*w0+.34*w1);pr+=sv*(.10*w0-.14*w1)}
  if(stg>0){cp-=.35*stg;pr+=sin(c*23)*.1*stg}
  if(air&&M)cp=lerp(cp,e.vel[1]>0?.35:.75,this.air);
  if(tree){const n=e.tn||[1,0];cp=.12;pel=[x,y+J.pel[1]*.55,z];}
  if(held){pel=[x,y+J.pel[1],z];cp=-.25+.15*sin(c*17);pr=sin(c*14)*.16}
  if(dw>0){const g=gy(x,z),H=M?.2:.135;const by=e.deadDir??1;const ly=g+H;pel[1]=held?pel[1]:lerp(pel[1],ly,pow(dw,e.state=='dead'?1.6:1));const hg=gy(x+fw[0]*by*(M?.9:.55),z+fw[2]*by*(M?.9:.55));const sl=atan2(hg-g,M?.9:.55);cp=lerp(cp,by*PI/2-sl*by-(crawl?.22:0),dw);pr=pr*(1-dw)+(crawl?.16*sin(cw):0)}
  pel=add(pel,[0,br*(1-dw),0]);
  /* keep legs reachable: settle pelvis over planted feet on slopes */
  if(!air&&!tree&&dw<.5&&!held&&sit<.3&&sk<.2){let lim=1e9;for(let i=0;i<2;i++){const F=this.ft[i];if(F.s>=0&&mv)continue;const an=this.ankle(F,yaw,gy,0),hx=pel[0]-an[0]+lf[0]*(i?-.09:.09),hz=pel[2]-an[2]+lf[2]*(i?-.09:.09),R=(this.l[2]+this.l[3])*.985;lim=min(lim,an[1]+sqrt(max(.01,R*R-hx*hx-hz*hz))+(J.pel[1]-J.hiL[1]))}{const sl=abs(gy(x+fw[0]*.4,z+fw[2]*.4)-gy(x-fw[0]*.4,z-fw[2]*.4));const q=min(max(0,pel[1]-lim),mv&&!M?.065+sl*.6:9);/* knees stay a little bent through the whole stride instead of bobbing with every step */this.drop=damp(this.drop||0,q,q>(this.drop||0)?9:(M?3:.9),dt)}pel[1]-=this.drop}else this.drop=0;
  const Rp=rotYXZ(hipY,cp*(M?.55:.4)+(dw>0?cp*(M?.45:.6)*dw:0),pr),Rc=rotYXZ(cy-sin(w2+.9)*.16*walk*(1-qd)+(a.tw||0),cp+br*2,-pr*.6),Rs=rotYXZ((hipY+cy)/2,cp*lerp(.75,1,dw),pr*.3);
  const ly=clamp(wrapA((e.look??yaw)-yaw),-1.25,1.25)*(1-dw),lp=clamp(e.pitch||0,-.8,.9);let hp=-lp*.8+(M?.12:0);let hy=ly+sin(c*.9+(e.seed||0))*.05;if(sit>.02){hp=lerp(hp,.62,sit);hy=lerp(hy,e.use&&e.use.limb<2?(e.use.limb?-.75:.75):(e.use&&e.use.limb==3?-.2:.2),sit)}if(kn>.02)hp=lerp(hp,.45,kn);hp+=hu*.22;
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
    if(tree){const n=e.tn,r=e.tr;const t=[-n[1],0,n[0]];const c0=[x-n[0]*(r+HUG),0,z-n[1]*(r+HUG)];const A=1.05;const q=[n[0]*cos(A)+t[0]*sin(A)*-sg,n[1]*cos(A)+t[2]*sin(A)*-sg];ba=[c0[0]+q[0]*(r+.06),pel[1]-.62-(i?.16:0)+.12*sin(c*1.3)*0+(e.climb||0)*.18*sin(e.cp*6+i*PI),c0[2]+q[1]*(r+.06)];an=add(ba,[q[0]*.26,-.05,q[1]*.26]);pole=norm([q[0]*1.2,.9,q[1]*1.2]);up=[q[0],0,q[1]]}
    else if(held){const k=sin(c*15+i*2.4);an=add(hip,[fw[0]*k*.28+lf[0]*sg*.08,-.74+.12*abs(k),fw[2]*k*.28+lf[2]*sg*.08]);ba=add(an,add(mul(fw,.11),[0,-.08,0]))}
    else if(dwn){const by=e.deadDir??1;const L_=(this.l[2]+this.l[3])*(i?.93:.8);const d=add(mul(fw,-by),mul(lf,sg*(i?.2:.42)));const q=[hip[0]+d[0]*L_,0,hip[2]+d[2]*L_];q[1]=gy(q[0],q[2])+(M?.09:.07);if(crawl)q[1]+=0;const tw=crawl?0:e.state=='dead'?max(0,1.5-(e.deadT||0))*.12*sin(c*21+i):M?.08*sin(c*5+i):0;an=add(q,[0,tw*.3,0]);const bd=norm(add(mul(d,by>0?.35:.5),[lf[0]*sg*.5,by>0?-.4:.9,lf[2]*sg*.5]));ba=madd(an,bd,len(this.ah));ba[1]=max(ba[1],gy(ba[0],ba[2])+.03);pole=by>0?add(mul(lf,sg),[0,-.4,0]):add(mul(lf,sg*.7),[0,.9,0]);
      if(dw<1&&!air){const A0=this.ankle(F,yaw,gy,1);const k=smooth(.3,1,dw);an=mix3(A0.an,an,k);ba=mix3(A0.ba,ba,k)}}
    else{const k=e.vel[1]>0?0:.3;const tuck=M?.62:.16;an=add(hip,add(mul(fw,(M?-.12:-.12)+(i?.22:-.05)+k*.25),[0,-(this.l[2]+this.l[3])*(1-tuck*.5*(e.vel[1]>0?.3:1)),0]));ba=add(an,add(mul(fw,M?.12:.09),[0,M?-.27:-.1,0]));const A0=this.ankle(F,yaw,gy,1),kk=this.air;an=mix3(A0.an,an,kk);ba=mix3(A0.ba,ba,kk)}}
   else{const r=this.ankle(F,yaw,gy,1);an=r.an;ba=r.ba;up=r.up}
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
    if(a.n=='claw'){const k=smooth(0,.26,at),q=smooth(.26,.42,at),o=smooth(.5,.85,at);const lead=a.v?(a.v==1?i==0:i==1)==false:0;const fin=a.len-.02;const back=smooth(.50,fin,at);
     if(!a.v){/* both hands out to take hold, one a beat after the other */const l=i?.05:0,k1=smooth(l,.24+l,at),q1=smooth(.24+l*.6,.40+l*.5,at);const up=CR([sg*(.74-l),.30+l*2,.18]);const at_=e.atP&&dist(e.atP,sh)<reach*1.15?add(e.atP,add(mul(lf,sg*.19),[0,i?.10:-.04,0])):CR([sg*.20,-.34,1.10]);t=mix3(mix3(mix3(t,up,k1),at_,q1),t,back);hd=[sg*-.25,-.25,1]}
     else if(!lead){/* the swinging arm: up and behind the shoulder, across, and on past */const up=CR([sg*1.02,.46,-.34]),mid=e.atP&&dist(e.atP,sh)<reach*1.2?e.atP:CR([sg*.18,-.18,1.22]),th=CR([-sg*.62,-.52,.62]);const q1=smooth(.24,.38,at),q2=smooth(.37,.54,at);t=mix3(mix3(mix3(mix3(t,up,k),mid,q1),th,q2),t,smooth(.60,fin,at));hd=[-sg*.7,-.2,.8]}
     else{/* the other hand stays low and braces */t=mix3(t,CR([sg*.62,-.82,.48]),k*(1-back))}}
    if(air){const g=CR([sg*.5,.45,.95]);t=mix3(t,g,this.air);hd=[0,0,1]}
    if(tree){const n=e.tn,r=e.tr,tt=[-n[1],0,n[0]],c0=[x-n[0]*(r+HUG),0,z-n[1]*(r+HUG)],A=1.5,q=[n[0]*cos(A)-tt[0]*sin(A)*sg,n[1]*cos(A)-tt[2]*sin(A)*sg];t=[c0[0]+q[0]*(r+.1),sh[1]+.3+(i?.22:0)+(e.climb||0)*.2*sin(e.cp*6+i*PI+PI),c0[2]+q[1]*(r+.1)];pole=[q[0],-.5,q[1]];hd=null;grip=[0,1,0]}
    if(e.state=='kill'){const k=smooth(0,.35,at);let g;if(e.kv==0)g=CR([sg*(.22+.02*sin(at*21)),-.10+.10*smooth(.4,1.1,at),.98-.22*smooth(1.8,2.3,at)]);else if(e.kv==1){const r=smooth(2.0,2.42,at),j=.03*sin(at*24)*smooth(1.2,1.9,at)*(1-r);g=CR([sg*(.10+.62*r+j),(i?-.30:.20)+(i?-.12:.14)*r,.92-.1*r])}else g=i?[e.kp[0],e.kp[1]+.14,e.kp[2]]:[e.kp[0]+lf[0]*.55-fw[0]*.2,gy(e.kp[0]+lf[0]*.55,e.kp[2]+lf[2]*.55)+.17,e.kp[2]+lf[2]*.55-fw[2]*.2];t=mix3(t,g,k*(1-smooth(a.len-.5,a.len,at)));hd=[0,0,1]}
    if(e.carry){const big=e.carry=='boulder';if(big||i==1)t=mix3(t,CR([sg*(big?.22:.4),big?.3:-.1,.5]),1-qd*.0)}
    if(a.n=='throw'){const q0=smooth(0,.2,at)*(1-smooth(.22,.34,at)),q=smooth(.22,.34,at)*(1-smooth(.5,.85,at));if(e.carryBig||i==1)t=mix3(mix3(t,CR([sg*.3,.95,-.25]),q0),CR([sg*.16,.1,1.0]),q)}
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
    if(stu>.02){const w=c*11+i*PI;t=mix3(t,CR([sg*(.42+.12*sin(w)),.18+.2*cos(w),.30+.15*sin(w)]),min(1,stu*1.3)*(role?.6:1))}
    if(sk>.1&&!role){t=mix3(t,add(P['kn'+s]||sh,[0,.07,0]),sk);grip=null}
    if(hu>.25&&!role&&e.limb&&e.limb[i])t=mix3(t,CR([sg*.04,-.2,.2]),smooth(.25,.6,hu)*.9);
    if(e.act){const A=e.act,q=smooth(0,.45,A.t/A.len)*smooth(1,.6,A.t/A.len);if(A.k=='take'&&i==(A.w??1)&&e.useP){t=mix3(t,e.useP,q);grip=null}if(A.k=='snuff'&&i==(A.w??0)){t=mix3(t,[sh[0]+fw[0]*.42,gy(sh[0]+fw[0]*.42,sh[2]+fw[2]*.42)+.42,sh[2]+fw[2]*.42],q);grip=norm(mix3(grip||[0,1,0],add([0,-1,0],mul(fw,.3)),q))}if(A.k=='drop'&&i==(A.w??1))t=mix3(t,CR([sg*.34,-.42,.34]),q)}
    if(e.use&&e.use.k!='self'){const g=e.useP||add(e.pos,add(mul(fw,.5),[0,1,0])),u=smooth(0,.35,e.use.t),wb=sin(c*5.2+i*2.4);const free=role!='light'||e.use.k=='relight'||e.use.k=='lightit';if(e.use.k=='branch'){t=mix3(t,add(g,add(mul(lf,sg*.12),[0,.06*i-.05*abs(sin(c*2.6)),0])),u);grip=null}else if(e.use.k=='relight'||e.use.k=='lightit'){if(role=='light')t=mix3(t,mix3(sh,g,min(1,.52/max(.1,dist(sh,g)))),u)}else if(free||i==1){t=mix3(t,add(g,add(mul(lf,sg*.06+.035*wb),[0,.05+.035*cos(c*5.2+i*2),0])),u);grip=null}}
    if(sit>.02&&e.use){/* hands work the belt round their own stump */const L4=e.use.limb??2;const tg=L4<2?mix3(P['shL'],P['elL'],0):null;let g;if(L4>=2){const S=L4==2?'L':'R';g=mix3(P['hi'+S],P['kn'+S],.5);g=add(g,[0,.05,0])}else{const S=L4==0?'L':'R',q=L4==0?1:-1;g=add(rel(P.che,Rc,'che','sh'+S),m3v(Rc,[q*.05,-.12,.06]))}if(L4!=i){const ph3=c*3.4,pl=max(0,sin(c*1.15));t=mix3(t,add(g,add(mul(lf,(sg*.05+.06*sin(ph3+i*PI))),add([0,.03+.05*cos(ph3+i*PI)+pl*.07,0],mul(fw,.03)))),sit);grip=null;pole=m3v(Rc,[sg*.9,-.2,-.2])}}
    if(air&&!held)t=mix3(t,CR([sg*.45,.12,.25]),this.air*.7);
    if(held){t=CR([sg*.35+.1*sin(c*18+i),.1+.25*sin(c*16+i*2),.42]);grip=norm([sin(c*9),1,cos(c*8)])}
    if(dw>0){const by=e.deadDir??1,k2=crawl||e.state=='down'?.3+.24*sin(cw+(i?0:PI)):i?.55:.1,g=[sh[0]+fw[0]*by*k2+lf[0]*sg*(crawl?.2:.36),0,sh[2]+fw[2]*by*k2+lf[2]*sg*(crawl?.2:.36)];g[1]=gy(g[0],g[2])+.05+(crawl?.1*max(0,cos(cw+(i?0:PI))):0);t=mix3(t,g,dw);pole=mix3(pole,[lf[0]*sg,.6,lf[2]*sg],dw);if(grip)grip=norm(mix3(grip,fw,dw))}}
   /* arms have mass: a change of mind never teleports a hand */{const o=sub(t,sh),l=[o[0]*lf[0]+o[2]*lf[2],o[1],o[0]*fw[0]+o[2]*fw[2]];const K=this.ha||(this.ha=[null,null]);const fr=M?1-qd:e.fpv?0:1;if(!K[i]||tele||fr<.02)K[i]=l;else{const r=M?24:a.n?30:17;K[i]=K[i].map((q,j)=>lerp(l[j],damp(q,l[j],r,dt),fr))}const h=K[i];t=add(sh,[lf[0]*h[0]+fw[0]*h[2],h[1],lf[2]*h[0]+fw[2]*h[2]])}
   if(!tree&&!(e.use||e.act)&&!e.fpv)t=clearOf([...t],M?.10:.05,this.k);
   let[el,wr]=ik(sh,t,this.l[0],this.l[1],pole);P['sh'+s]=sh;P['el'+s]=el;P['wr'+s]=wr;this.limb(i?8:5,sh,el,m3v(Rc,[0,0,1]));this.limb(i?9:6,el,wr,m3v(Rc,[0,0,1]));
   const fd=norm(sub(wr,el));const rh=sub(J['ha'+s],J['wr'+s]);
   if(grip){const R=m3m(basis(grip,fd),i?this.hbR:this.hb);this.set(i?10:7,R,J['wr'+s],wr);P['ha'+s]=add(wr,m3v(R,[rh[0],rh[1],rh[2]]));P['gr'+s]=grip;P['hR'+s]=R}
   else{const d=hdW?norm(mix3(fd,hdW,.82)):hd?norm(mix3(fd,norm(m3v(Rc,hd)),.45)):fd;const R=m3m(basis(d,m3v(Rc,[0,0,1])),this.rb[i?10:7]);this.set(i?10:7,R,J['wr'+s],wr);P['ha'+s]=add(wr,m3v(R,rh))}}
  if(e.torn&&!this.rag){/* split body: shift lower bones */const o=e.torn,b=this.B;for(const i of[0,11,12,13,14,15,16]){b[i*16+12]+=o[0];b[i*16+13]+=o[1];b[i*16+14]+=o[2]}}
  this.first=0;this.duty=duty;P.mv=mv}
 ankle(F,yaw,gy,full){const d=.12,p=F.p;const c=cos(F.yaw),s=sin(F.yaw);const sl=clamp((gy(p[0]+s*d,p[2]+c*d)-gy(p[0]-s*d,p[2]-c*d))/(2*d),-.7,.7)*(F.s>=0?.4:1);const a=this.ah,q=F.pit-atan2(sl,1);const y=a[1]*cos(q)-a[2]*sin(q),z=a[1]*sin(q)+a[2]*cos(q);const ba=[p[0],p[1]+this.J.baL[1]+(F.pit<0?-F.pit*.1:0),p[2]];const an=[ba[0]+s*z,ba[1]+y,ba[2]+c*z];if(!full)return an;return{an,ba,up:norm([s*sin(q),cos(q),c*sin(q)])}}
 limb(i,a,b,h){const R=m3m(basis(sub(b,a),h),this.rb[i]);this.set(i,R,this.J[LIMB[i][0]],a)}}

