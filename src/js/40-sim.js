/* outfits: skin jacket pants boots glove hat hair collar eye belt lips tooth dark; collar.x<0 → plaid */
const PALM=[new Float32Array([.135,.112,.098,...Array(21).fill(.2),.9,.8,.5,0,0,0,0,0,0,.24,.2,.15,.10,.02,.018,...Array(9).fill(0)]),new Float32Array([.075,.068,.07,...Array(21).fill(.2),.9,.8,.5,0,0,0,0,0,0,.14,.12,.1,.09,.02,.02,...Array(9).fill(0)])];
function charParts(e,part,P,lit,cam){if(lit)setU(P,{uPal:e.mon?PALM[e.skin||0]:palOf(e.ap||AP0),uTop:e.mon?0:(e.ap||AP0).top,uBlood:e.gore||0,uEye:e.mon?(e.eye||0):0});
 const full=[1,-9,0,0];if(e.mon){part(MS.mon,full);if(!e.noHead)part(MS.monH,full);
  if(lit&&!e.noHead){const d=dist(e.pos,cam),n=d<9?(Q===QUAL.high?14:Q===QUAL.med?9:6):d<24?6:d<50?3:0;for(let i=1;i<=n;i++){setU(P,{uSh:i/n});part(MS.mon,full);part(MS.monH,full)}setU(P,{uSh:0})}return}
 if(e.only>=0){part(MS.human,full);return}if(e.gib=='head'){part(headOf(e.ap||AP0),[1,1.555,.03,0]);return}
 if(e.torn){part(MS.human.cut,[1,1.06,.05,0]);part(headOf(e.ap||AP0),full);part(MS.human.cut,[-1,1.04,.05,0]);return}
 if(e.headless){part(MS.human,[-1,1.555,.03,0]);return}
 part(MS.human,full);if(!e.noHead)part(headOf(e.ap||AP0),full)}

/* ===== Simulation. Host-authoritative: everything here can move to a server unchanged (no DOM, no GL) ===== */
const TWO={fork:1,shotgun:1,axe:1},LIGHTK={torch:1,flash:1},HEADK={nvg:1,helm:1};
const WPN={none:{d:6,r:1.9,t:.65},torch:{d:9,r:2.2,t:.6,fire:1},flash:{d:7,r:1.8,t:.6},stick:{d:16,r:2.5,t:.75,hp:7},bar:{d:25,r:2.3,t:.78},fork:{d:38,r:3.1,t:.85},axe:{d:52,r:2.5,t:1.15},rock:{d:15,r:1.8,t:.7},revolver:{d:15,r:1.9,t:.7},shotgun:{d:26,r:2.5,t:.95},tq:{d:4,r:1.6,t:.6}};
const NAMES={torch:'torch',flash:'flashlight',stick:'stick',bar:'crowbar',fork:'pitchfork',axe:'axe',rock:'rock',revolver:'revolver',shotgun:'shotgun',tq:'tourniquet',nvg:'night vision goggles',helm:'helmet',boulder:'boulder'};
const THROWD={rock:26,stick:20,fork:42,axe:46,torch:16,boulder:60,bar:24,revolver:12,shotgun:18,flash:8,tq:2};
const LN=['aL','aR','lL','lR'],LIMBN=['left arm','right arm','left leg','right leg'];
const TORCH_T=330,FLASH_T=300;
/* shape of each item as a rod: half length, thickness, where the hand sits relative to the middle */
const ROD={torch:[.34,.035,.11],stick:[.57,.03,.36],fork:[.95,.04,.23],axe:[.42,.05,.12],shotgun:[.52,.04,.18],revolver:[.10,.04,.04],flash:[.11,.027,.01],bar:[.36,.022,.07],_arm:[.21,.05,0],_leg:[.30,.065,0],_head:[.045,.095,0],rock:[.035,.06,0],boulder:[.12,.3,0],tq:[.05,.03,0],nvg:[.07,.05,0],helm:[.06,.1,0]};
const itAxis=it=>it.d||(it.d=it.lean?norm([sin(it.yaw||0)*.28,.96,cos(it.yaw||0)*.28]):[sin(it.yaw||0),0,cos(it.yaw||0)]);
const G={phase:'menu',t:0,len:900,ents:[],items:[],me:null,over:null,host:true,blood:[],gibs:[],parts:[],proj:[],dirty:new Map(),ev:[],nid:5000,winner:null};
let fxHook=()=>{};
function emit(type,d){const e={type,...d};G.ev.push(e);fxHook(e)}
const hunters=()=>G.ents.filter(e=>!e.mon),monsters=()=>G.ents.filter(e=>e.mon),alive=e=>e.state!='dead';
/* every number about a person comes from 39-stats */
const maxLife=e=>e.mon?e.maxLife||MONSTER_STATS.life:heroStatsOf(e).health.total,enMax=e=>e.mon?MONSTER_STATS.stamina:heroStatsOf(e).stamina.total,strOf=e=>e.mon?MONSTER_STATS.strength:heroStatsOf(e).strength.total/100;
function mkHunter(o){const e=mkHunter0(o);e.life=maxLife(e);e.en=enMax(e);return e}
function mkHunter0(o){return{mon:false,pos:[0,0,0],vel:[0,0,0],yaw:PI,look:PI,pitch:0,ground:true,state:'ok',st:0,anim:null,life:100,en:100,tool:null,lt:{id:G.nid++,k:'torch',fuel:TORCH_T,lit:0},nvg:null,helm:null,limb:[1,1,1,1],wound:[0,0,0,0],brk:[0,0,0,0],belt:1,sleeve:1,hold:[null,null],cut:[0,0,0,0],skin:0,seed:random()*9,crouch:false,gore:0,cd:0,tripT:0,dz:0,rig:new Rig(false),...o}}
function mkMonster(o){return{mon:true,pos:[0,0,0],vel:[0,0,0],yaw:0,look:0,pitch:0,ground:true,state:'ok',st:0,anim:null,life:MONSTER_STATS.life,maxLife:MONSTER_STATS.life,en:100,tool:null,stag:0,slow:0,blood:0,pain:0,hitT:-99,pow:0,powCd:0,eye:0,skin:0,seed:random()*9,cd:0,rig:new Rig(true),charge:0,...o}}
const okL=(e,i)=>e.limb[i]&&!(e.brk&&e.brk[i])?1:0,arms=e=>okL(e,0)+okL(e,1),legs=e=>okL(e,2)+okL(e,3);
const canStand=e=>legs(e)==2,canUse=e=>arms(e)>0&&legs(e)>0&&(e.state=='ok'||e.state=='crawl');
function refreshHold(e){if(e.mon)return;const h=[null,null];const L=okL(e,0),R_=okL(e,1);if(e.tool){const i=R_?1:0;h[i]={r:'tool',k:e.tool.k};if(TWO[e.tool.k]&&L&&R_&&!e.lt)h[0]={r:'off',k:e.tool.k}}if(e.lt){const i=h[0]||!L?1:0;if(!h[i])h[i]={r:'light',k:e.lt.k}}e.hold=h}
const itemDirty=i=>G.dirty.set(i.id,i);
function dropItem(e,slot,v){const it=e[slot];if(!it)return null;const W=e.rig.w,i=slot=='lt'?(e.hold[0]&&e.hold[0].r=='light'?0:1):(e.mon||e.hold[1]&&e.hold[1].r=='tool'?1:0);e[slot]=null;const has=W&&W.haR,S=i?'R':'L';let p=has?[...W['ha'+S]]:add(e.pos,[0,1,0]);const g=has&&W['gr'+S]?[...W['gr'+S]]:slot=='lt'?[.05,1,.05]:[sin(e.yaw),.1,cos(e.yaw)];
 if(HEADK[it.k]&&W&&W.hea)p=add(W.hea,[0,.12,0]);it.d=norm(g);it.p=madd(p,it.d,(ROD[it.k]||[0,0,0])[2]);it.lean=0;it.v=v||[e.vel[0]*.8+sin(e.yaw)*.7+(random()-.5)*.6,.35+e.vel[1]*.5,e.vel[2]*.8+cos(e.yaw)*.7+(random()-.5)*.6];it.w=v?3:1.6;launchItem(it,e.id);refreshHold(e);return it}
function launchItem(it,by){it.fly=1;it.q=null;it.stuck=0;it.by=by;if(!G.items.includes(it))G.items.push(it);G.dirty.set(it.id,it)}
function takeItem(e,it){/* what you carry is what is in your hands */G.items=G.items.filter(x=>x!==it);G.dirty.set(it.id,null);it.fly=0;it.lean=0;it.q=null;it.stuck=0;const k=it.k;
 if(HEADK[k]){if(e[k])dropItem(e,k);e[k]=it}
 else if(LIGHTK[k]){if(e.lt)dropItem(e,'lt');if(e.tool&&(TWO[e.tool.k]||arms(e)<2))dropItem(e,'tool');e.lt=it;if(k=='flash')it.lit=1}
 else{if(e.tool)dropItem(e,'tool');if(e.lt&&(TWO[k]||arms(e)<2))dropItem(e,'lt');e.tool=it}
 refreshHold(e);emit('snd',{n:'pick',p:e.pos})}
/* --- movement --- */
function trySurf(e,step){const s=surf(e.pos[0],e.pos[2],e.pos[1]);return s}
function moveBody(e,wx,wz,spd,acc,dt){const M=e.mon,step=M?1.5:.62,rad=M?.8:.3;/* legs push with limited force: speed builds, turns at speed are wide, stopping takes a step or two */
 {/* the water carries you a little (46-water-body) */const tx=wx*spd+(e.wdx||0),tz=wz*spd+(e.wdz||0),kw=1-exp(-(M?7:6.5)*dt);e.wv=e.wv||[0,0];e.wv[0]+=(tx-e.wv[0])*kw;e.wv[1]+=(tz-e.wv[1])*kw;const dx=e.wv[0]-e.vel[0],dz=e.wv[1]-e.vel[2],d=hypot(dx,dz),v=hypot(e.vel[0],e.vel[2]),slow=hypot(tx,tz)<v-.2;const A=e.wsw?(M?3.2:2.4):(!e.ground?(M?2.2:1.2):M?(slow?11:lerp(9,12.5,clamp(v/5))):(slow?7.2:lerp(5.6,3.7,clamp(v/5)))*acc)*(e.wA||1);const m=A*dt;if(d>m){e.vel[0]+=dx/d*m;e.vel[2]+=dz/d*m}else{e.vel[0]+=dx;e.vel[2]+=dz}}
 const n=clamp(ceil(hypot(e.vel[0],e.vel[2])*dt/.35),1,12);for(let i=0;i<n;i++){const p0=[...e.pos],d=dt/n;const tryP=(x,z)=>{const p=collide([x,e.pos[1],z],rad);const s=surf(p[0],p[2],e.pos[1]);if(s>e.pos[1]+(e.ground?step:.35))return false;if(collide.n&&!collide.thin&&!(e.crT>G.t)){const n=collide.n,vn=-(e.vel[0]*n[0]+e.vel[2]*n[1]);if(M?!e.ground&&vn>7&&!(e.usedE||e.hg):!e.ground&&vn>2.4)crash(e,n,vn);else if(M&&e.ground&&vn>7.6){e.crT=G.t+1.2;e.stag=max(e.stag,.35);e.vel[0]+=n[0]*vn*1.15;e.vel[2]+=n[1]*vn*1.15;emit('snd',{n:'bump',p:e.pos,v:1})}}if(collide.n&&!M){/* shoulder into it: lose that part of the momentum and roll off */const n=collide.n,vn=-(e.vel[0]*n[0]+e.vel[2]*n[1]);if(vn>0){const th=collide.thin;e.vel[0]+=n[0]*vn;e.vel[2]+=n[1]*vn;if(vn>1.3&&!(e.bmp>0)){e.bmp=1;e.bms=(e.vel[0]*n[1]-e.vel[2]*n[0])>0?1:-1;const k=th?.8:.62;e.vel[0]*=k;e.vel[2]*=k;emit('snd',{n:th?'rustle':'bump',p:e.pos,v:clamp(vn/5,.4,1),id:e.id});if(vn>4.3&&!th){e.fl=1;e.vel[0]+=n[0]*1.2;e.vel[2]+=n[1]*1.2;e.wv=[0,0];e.dis=max(e.dis||0,.35);jolt(e,(vn-3.6)/5,[n[0],0,n[1]],'hit');emit('snd',{n:'grunt',p:e.pos,id:e.id})}}}}e.pos[0]=p[0];e.pos[2]=p[2];e.sf=s;e.kind=surf.kind;return true};
  if(!tryP(p0[0]+e.vel[0]*d,p0[2]+e.vel[2]*d))if(!tryP(p0[0]+e.vel[0]*d,p0[2])){if(!tryP(p0[0],p0[2]+e.vel[2]*d)){e.vel[0]*=.2;e.vel[2]*=.2;e.blocked=(e.blocked||0)+d}else e.vel[0]*=.5}else e.vel[2]*=.5}
 const s=e.sf??surf(e.pos[0],e.pos[2],e.pos[1]);e.sf=undefined;
 if(e.wsw){swimFloat(e,dt);return}
 if(e.ground){const drop=e.pos[1]-s;if(drop>(M?.9:.75)){e.ground=false;e.fallY=e.pos[1]}else{e.slopeV=(s-e.pos[1])/dt;e.pos[1]=s;e.vel[1]=0}}
 if(!e.ground){e.vel[1]-=(M?20:17)*dt;e.pos[1]+=e.vel[1]*dt;if(wCatch(e))return;if(e.pos[1]<=s&&e.vel[1]<=0){const v=-e.vel[1];e.pos[1]=s;e.ground=true;e.vel[1]=0;emit('snd',{n:M?'land':'step',p:e.pos,v:clamp(v/12,.3,1),id:e.id});e.landed=v*wCush(e)}}}
/* flying into something solid: people fold up, the creature drops and has to find its feet */
function crash(e,n,vn){e.crT=G.t+1.5;const vx=e.vel[0],vz=e.vel[2];e.vel[0]=(vx+n[0]*vn)*.4+n[0]*min(3,vn*.3);e.vel[2]=(vz+n[1]*vn)*.4+n[1]*min(3,vn*.3);e.wv=[0,0];emit('snd',{n:'bump',p:e.pos,v:1,id:e.id});
 if(e.mon){if(e.state!='ok')return;e.anim=null;e.charge=0;e.fallK=[n[0]*2.2,.2,n[1]*2.2];e.downT=1.5+min(1.1,(vn-7)*.11);setState(e,'down');e.deadDir=-1;e.life=max(1,e.life-vn*.8);emit('snd',{n:'land',p:e.pos,v:1});emit('snd',{n:'growl',p:e.pos,id:e.id});return}
 if(e.state!='ok')return;e.fl=1;emit('snd',{n:'grunt',p:e.pos,id:e.id});e.life-=min(9,max(0,(vn-2.4)*2.6));e.hurtT=G.t;e.lastHow='fell';if(!jolt(e,(vn-1.6)/4.4,[n[0],0,n[1]],'hit')){e.stum=1;e.dis=max(e.dis||0,.5)}else e.fallK=[n[0]*1.6,.1,n[1]*1.6]}
const dirOf=(yaw)=>[sin(yaw),0,cos(yaw)];
const aimDir=e=>[sin(e.look)*cos(e.pitch),sin(e.pitch),cos(e.look)*cos(e.pitch)];
function setState(e,s){if(e.state!=s){e.state=s;e.st=0;e.brb=null;if(s=='down')downReset(e)}}
function fall(e,why){if(e.state!='ok')return;cancelAct(e);e.bal=0;e.fallK=why=='trip'?mul(dirOf(e.yaw),1.1):[0,.3,0];setState(e,'down');e.deadDir=1;e.crouch=false;emit('snd',{n:'fall',p:e.pos,id:e.id});if(why=='trip'&&random()<.35&&e.lt)dropItem(e,'lt');if(why=='trip'&&random()<.25&&e.tool)dropItem(e,'tool')}
/* --- damage to monster --- */
function hurtMon(m,d,src,kind){if(!alive(m))return;if(src){const q=min(d*(m.state=='down'?.45:1),m.life);src.sd=(src.sd||0)+q;src.sh=(src.sh||0)+1}if(m.state=='down')d*=.45;m.life-=d;m.hitT=G.t;m.pain+=d;m.blood=min(1,m.blood+.25+d/110);m.gore=min(1,(m.gore||0)+d/700);/* it flinches, it does not stop */m.stagV=min(.8,.12+d/190);m.stag=max(m.stag,m.stagV);m.lastBy=src&&src.id;emit('hitm',{p:add(m.pos,[0,1.9,0]),d,id:m.id,from:src?[...src.pos]:null});
 if(m.state=='kill'&&m.anim&&!m.fatal){const v=G.ents.find(x=>x.id==m.vic);releaseVictim(m,v)}
 if(m.state=='tree'){setState(m,'ok');m.ground=false;m.vel=[0,0,0]}
 if(m.life<=0){m.life=0;setState(m,'dead');m.deadDir=1;m.anim=null;m.ground=true;emit('mdead',{p:m.pos,id:m.id});return}
 if(m.state=='ok'){if(m.pain>=230&&G.t>(m.noDown||0)){m.pain=0;m.noDown=G.t+20;m.downT=2.8;setState(m,'down');m.deadDir=1;m.anim=null;emit('snd',{n:'mdown',p:m.pos,id:m.id})}else if(d>60&&m.anim&&m.anim.n=='claw'&&m.anim.t<.28){m.anim=null;m.cd=.5}}}
function releaseVictim(m,v){setState(m,'ok');m.anim=null;m.cd=1.6;m.vic=null;if(v&&v.state!='dead'){setState(v,'down');v.deadDir=1;v.ground=false;v.dz=1;emit('snd',{n:'gasp',p:v.pos,id:v.id})}}
/* --- damage to people --- */
function breakLimb(h,i){if(!okL(h,i))return;h.brk=h.brk.map((b,j)=>j==i?1:b);h.dz=min(1.5,max(h.dz,.8+.5*injuryOf(h)));h.fl=1;h.life-=9;h.hurtT=G.t;cancelAct(h);if(i<2){const hi=h.hold[i];if(hi){if(hi.r=='light')dropItem(h,'lt');else if(hi.r=='tool')dropItem(h,'tool')}if(h.tool&&TWO[h.tool.k])dropItem(h,'tool')}refreshHold(h);emit('snd',{n:'crunch',p:h.pos});emit('snd',{n:'scream',p:h.pos,id:h.id,v:.9});if(i>1&&h.state=='ok')fall(h,'hit')}
/* whatever ends up under its feet or fists gets the weight of it */
function trample(m){const W=m.rig;if(!W.hd)return;const v=hypot(m.vel[0],m.vel[2]);const C=[];for(const q of[...W.ft,...W.hd])if(q.s<0&&(q.ok??1))C.push(mul(q.p,MK));for(const h of hunters()){if(!alive(h)||h.state=='held'||h.state=='pinned'||!(h.state=='down'||h.state=='crawl'||h.prone)||h.tmp>G.t||dist2(h.pos,m.pos)>2.6)continue;const P=h.rig.w;if(!P.hea)continue;let part=null,bd=.36;for(const c of C)for(const[n,a,b]of PARTS){if(typeof n=='number'&&!h.limb[n])continue;for(let i=0;i<=3;i++){const p=mix3(P[a],P[b],i/3),d=hypot(p[0]-c[0],p[2]-c[2]);if(d<bd&&abs(p[1]-c[1])<.9){bd=d;part=n}}}if(part==null)continue;h.tmp=G.t+1.3;h.lastMon=m.id;emit('snd',{n:'thud',p:h.pos,v:1});
  if(part=='head'){h.headless=1;emit('burst',{p:[...P.hea],n:1.6});emit('snd',{n:'crunch',p:h.pos});killH(h,'stomp')}else if(part=='torso'){h.life-=v>4?62:34;h.dz=1.2;h.hurtT=G.t;h.stun=1.5;emit('snd',{n:'crunch',p:h.pos});emit('snd',{n:'hurt',p:h.pos,id:h.id});emit('blood',{p:h.pos,r:.35});if(h.life<=0)killH(h,'crush')}else{breakLimb(h,part);if(h.life<=0)killH(h,'crush')}}}
function wound(h,i){if(!h.limb[i])return;const M_=G.ents.find(x=>x.id==h.lastMon);if(M_)M_.sl=(M_.sl||0)+1;h.limb[i]=0;h.cut[i]=1;h.wound[i]=1;h.gore=min(1,h.gore+.3);
 if(h.tool&&(TWO[h.tool.k]||!h.hold[i?0:0])){}
 h.dz=min(1.5,max(h.dz,.9+.4*injuryOf(h)));cancelAct(h);const hi=h.hold[i];if(i<2){if(hi){if(hi.r=='light')dropItem(h,'lt');else if(hi.r=='tool')dropItem(h,'tool')}if(arms(h)==0){h.tool&&dropItem(h,'tool');h.lt&&dropItem(h,'lt')}}
 if(i>=2&&legs(h)==0){h.tool&&dropItem(h,'tool');h.lt&&dropItem(h,'lt')}if(i>=2&&h.tool&&TWO[h.tool.k])dropItem(h,'tool');refreshHold(h);
 emit('gib',{id:h.id,part:i,p:[...h.pos]});emit('snd',{n:'rip',p:h.pos});emit('snd',{n:'scream',p:h.pos,id:h.id,v:1});emit('blood',{p:h.pos,r:.75})}
function killH(h,how,dir){if(h.state=='dead')return;if(!/^(head|half|neck|stomp|crush|ram|claw|bled|t_)/.test(how))h.lastMon=how=='fell'?h.lastMon:null;else if(/^t_/.test(how)&&h.killer&&!G.ents.some(x=>x.id==h.killer&&x.mon))h.lastMon=null;h.state='dead';h.st=0;h.deadT=0;h.life=0;h.deadAt=G.t;h.how=how;h.fallK=h.fallK&&/head|half|neck/.test(how)?h.fallK:h.vel.map(v=>v*.2);h.use=h.act=null;h.deadDir=dir??(random()<.5?1:-1);h.crouch=false;h.anim=null;h.gore=1;for(const s of['tool','lt'])if(h[s])dropItem(h,s);h.ground=true;emit('dead',{id:h.id,p:[...h.pos],how});emit('blood',{p:h.pos,r:1.5})}
function cancelAct(e){e.seat=null;if(e.use)e.dis=max(e.dis||0,e.use.k=='self'?.7:.4);e.use=null;e.act=null;e.useP=null}
function blowTo(h,d,src,how){if(h.state=='dead')return;if(src){src.sd=(src.sd||0)+min(d,h.life);if(src.mon)h.lastMon=src.id}h.fl=1;cancelAct(h);h.life-=d;h.hurtT=G.t;h.gore=min(1,h.gore+.25);emit('blood',{p:h.pos,r:.5});emit('snd',{n:'hurt',p:h.pos,id:h.id});h.lastHow=how||'claw';if(h.life<=0)killH(h,how||'claw');else{/* the harder the blow, the more it dazes and the likelier it puts you down */const k=h.fallK,dir=k&&hypot(k[0],k[2])>.1?norm([k[0],0,k[2]]):src?norm([h.pos[0]-src.pos[0],0,h.pos[2]-src.pos[2]]):null;if(h.state=='ok'&&canStand(h))jolt(h,d/34,dir);else h.dz=min(1.5,max(h.dz||0,d/34*(.45+injuryOf(h))))}}
/* which body part did the claw actually reach? distance from the aim ray to each limb */
const PARTS=[['head','nec','hea'],['torso','pel','che'],['torso','che','nec'],[0,'elL','wrL'],[0,'shL','elL'],[1,'elR','wrR'],[1,'shR','elR'],[2,'hiL','knL'],[2,'knL','anL'],[3,'hiR','knR'],[3,'knR','anR']];
function raySeg(o,d,a,b){let best=9,bt=0;for(let i=0;i<=4;i++){const p=mix3(a,b,i/4),t=max(0,dot(sub(p,o),d)),q=dist(madd(o,d,t),p);if(q<best){best=q;bt=t}}return[best,bt]}
/* how well the AI plays: the creature's difficulty, and how capable your friends are */
const hardOf=()=>(G.setup&&G.setup.opt&&G.setup.opt.hard)??1,compOf=()=>(G.setup&&G.setup.opt&&G.setup.opt.comp)??1;
function strike(m){const o=m.aimO||add(m.pos,[0,2.9,0]);let d=m.aimD||aimDir(m);const f=dirOf(m.yaw);/* the one it locked on to when the swing began, else whoever is in front (46-monster-play.js) */let H=monLocked(m,MA.range+.4),B=1e9;if(!H)for(const h of hunters()){if(h.state=='dead'||h.state=='held'||h.state=='pinned'||h.grabT>G.t)continue;const v=sub(h.pos,m.pos),r=hypot(v[0],v[2]);if(r>4||abs(v[1])>2.6)continue;const c=r<.9?1:(v[0]*f[0]+v[2]*f[2])/r;if(c<.35)continue;const s=r+(1-c)*3;if(s<B){B=s;H=h}}
 if(!H)return false;/* the claws only reach so far: a hunter who got clear in the wind-up is raked or missed (46-monster-play) */const RC=monReach(m,H,m.ground?MA.reach:MA.grabAir+.3);if(!RC){emit('snd',{n:'whoosh',p:m.pos});return false}d=monMagnet(o,d,H);const P=H.rig.w;let part='torso',bd=9;if(P&&P.hea)for(const[n,a,b]of PARTS){if(typeof n=='number'&&!H.limb[n])continue;let A=P[a],C=P[b];if(n=='head')C=madd(C,sub(C,A),1.4);const q=raySeg(o,d,A,C)[0]-(n=='head'?.1:n=='torso'?.15:.05);if(q<bd){bd=q;part=n}}else bd=0;
 if(bd>1.25){emit('snd',{n:'whoosh',p:m.pos});return false}if(bd>.78||RC<2){/* near miss: claws rake them */blowTo(H,11+random()*9,m);H.hurtT=G.t;H.vel[0]+=f[0]*4;H.vel[2]+=f[2]*4;m.cd=1.2;m.ate=G.t;return true}
 H.lastMon=m.id;const arm=[0,1].filter(i=>H.limb[i]),any=[0,1,2,3].filter(i=>H.limb[i]);
 /* a player's well aimed blow at the one it locked on to takes them (46-monster-play: no dice) */if(!m.ai&&bd<=.42&&m.anim&&H.id==m.anim.tg)part=part=='head'?'head':'torso';else if(typeof part=='number'&&(H.state=='crawl'||H.state=='down')&&random()<.6)part='torso';else if(bd>.42&&typeof part!='number'&&any.length)part=any[floor(random()*any.length)];
 else if(typeof part!='number'&&arm.length&&random()<.18)part=arm[floor(random()*arm.length)];
 /* on the lower difficulties it plays with its food: it maims more often than it finishes */if(m.ai&&typeof part!='number'&&any.length&&random()<[.6,.22,.06,0][hardOf()])part=any[floor(random()*any.length)];
 m.yaw=atan2(H.pos[0]-m.pos[0],H.pos[2]-m.pos[2]);
 const sw=m.anim&&m.anim.n=='claw'?m.anim.v:0;if(sw&&H.state!='crawl'&&H.state!='down'&&!(typeof part=='number'&&random()<.45)){/* an open-handed swipe: it throws them off their feet and opens them up */const s=sw==1?-1:1,l=[f[2],0,-f[0]];H.fallK=add(mul(f,1.5),mul(l,-s*1.9));H.vel=add(mul(f,3),add(mul(l,-s*3.6),[0,1.6,0]));H.ground=false;m.ate=G.t;m.cd=.75;emit('snd',{n:'crunch',p:H.pos});if(part=='head'&&H.helm){dropItem(H,'helm',[f[0]*4,4,f[2]*4]);emit('snd',{n:'clang',p:H.pos});part='torso'}blowTo(H,part=='head'?58:30+random()*16,m,'claw');if(alive(H)&&typeof part=='number')breakLimb(H,part);return true}
 if(typeof part=='number'){wound(H,part);m.cd=1.5;m.gore=min(1,(m.gore||0)+.06);H.vel=[f[0]*3.2,1.8,f[2]*3.2];H.fallK=mul(f,1.2);H.ground=false;setState(H,'down');H.deadDir=1;m.ate=G.t;return true}
 if(part=='head'&&H.helm){dropItem(H,'helm',[f[0]*4,4,f[2]*4]);fall(H,'hit');H.dz=1;m.cd=1.4;emit('snd',{n:'clang',p:H.pos});return true}
 /* kill */const ksp=monKillSpeed(m,H);m.vic=H.id;H.by=m.id;H.esc=0;H.sc=.12;m.kv=(H.state=='crawl'||H.state=='down')&&random()<.55?2:part=='head'?0:random()<.6?1:2;m.fatal=false;cancelAct(H);setState(m,'kill');m.anim={n:'kill',t:0,len:m.kv==2?4.2:3.7,sp:ksp};m.vel=[0,0,0];setState(H,m.kv==2?'pinned':'held');H.deadDir=-1;H.vel=[0,0,0];H.anim=null;m.ate=G.t;m.kp=[...H.pos];emit('snd',{n:'scream',p:H.pos,id:H.id,v:1});emit('snd',{n:'growl',p:m.pos,id:m.id});return true}
function killStep(m,dt){const v=G.ents.find(x=>x.id==m.vic),t=m.anim.t,f=dirOf(m.yaw),fat=m.kv==2?2.7:2.35;if(!v){setState(m,'ok');m.anim=null;return}
 if(m.kv==2){const L=1.55;v.pos=[m.pos[0]+f[0]*L,0,m.pos[2]+f[2]*L];v.pos[1]=surf(v.pos[0],v.pos[2],m.pos[1]+.3);v.yaw=m.yaw+PI;m.kp=[v.pos[0],v.pos[1]+.22,v.pos[2]]}
 else if(t<3.2||!m.fatal){const k=smooth(.05,.6,t);const L=1.55;v.pos=[m.pos[0]+f[0]*L,m.pos[1]+lerp(0,1.25,k),m.pos[2]+f[2]*L];v.yaw=m.yaw+PI}
 if(!m.fatal&&t>=fat){m.fatal=true;v.gore=1;m.gore=min(1,(m.gore||0)+.2);const hp=add(v.pos,[0,m.kv==2?.3:1.6,0]);emit('burst',{p:hp,n:1.4});emit('snd',{n:m.kv==1?'tear':'crunch',p:v.pos});
  if(m.kv==0){v.headless=1;emit('gib',{id:v.id,part:'head',p:hp,d:[f[2]*2,2.5,-f[0]*2]})}if(m.kv==1){v.torn=[0,-.02,0]}v.kst=1;v.life=0;v.deadAt=G.t;for(const s of['tool','lt'])if(v[s])dropItem(v,s)}
 
 if(m.kv==2&&m.fatal&&random()<dt*5)emit('burst',{p:add(v.pos,[0,.3,0]),n:.35});
 if(m.fatal&&t>(m.kv==2?3.9:3.05)&&v.state!='dead'){const T=v.torn;v.fallK=[f[0]*1.2,-.5,f[2]*1.2];killH(v,['head','half','neck'][m.kv],-1);if(T){v.torn=T;v.tornG=1}}
 if(m.anim.t>=m.anim.len){setState(m,'ok');m.anim=null;m.vic=null;m.cd=.6;emit('snd',{n:'roar',p:m.pos,id:m.id})}}
/* --- people --- */
function noiseOf(e){const v=hypot(e.vel[0],e.vel[2]);if(e.state=='dead')return 0;if(e.wsw)return(v<.3?6:24)*(e.mon?1:heroStatsOf(e).noise.total/100);const k=e.mon?1:heroStatsOf(e).noise.total/100;if(e.state=='crawl'||e.prone)return(v<.2?1:7)*k;return(v<.3?3:e.crouch?9:v<3?28:62)*k*(v>.3?1+.7*smooth(.05,.5,e.wr||0):1)}
function hunterStep(e,I,dt){e.st+=dt;e.cd=max(0,e.cd-dt);dazeStep(e,dt);if(e.ask)askStep(e,I,dt);e.fl=max(0,(e.fl||0)-dt*2.6);e.bmp=max(0,(e.bmp||0)-dt*1.7);e.stum=max(0,(e.stum||0)-dt*1.45);e.stun=max(0,(e.stun||0)-dt);e.land=max(0,(e.land||0)-dt*2.8);e.dis=max(0,(e.dis||0)-dt);if(e.anim){e.anim.t+=dt;if(e.anim.t>e.anim.len)e.anim=null}
 if(e.state=='dead'){e.deadT=(e.deadT||0)+dt;e.vel=[0,0,0];const s=surf(e.pos[0],e.pos[2],e.pos[1]);e.pos[1]=max(s,e.pos[1]-dt*(e.wL!=null?.7:6));waterDead(e,dt);return}
 if(e.life<=0&&!e.kst&&e.state!='held'&&e.state!='pinned'){killH(e,e.lastHow||'bled');return}
 /* blood loss */let bl=0;for(let i=0;i<4;i++)bl+=e.wound[i]*(i<2?1.45:1.75);if(bl&&e.state!='held'&&e.state!='pinned'){const own=e.use&&e.use.k=='self';e.life-=bl*dt*(own&&arms(e)<2?2:1);e.bt=(e.bt||0)+dt*(.4+bl);if(e.bt>1.6){e.bt=0;emit('blood',{p:e.pos,r:.16+.12*min(bl,3)})}if(e.life<=0){killH(e,'bled'+(e.limb[2]&&e.limb[3]?'A':'L'));return}}healthStep(e,dt,bl);
 if(bl>.5)e.dz=max(e.dz,.3+.45*injuryOf(e));
 if(e.lt&&e.lt.k=='torch'&&e.lt.lit){e.lt.fuel-=dt;if(e.lt.fuel<=0){e.lt.fuel=0;e.lt.lit=0;emit('snd',{n:'snuff',p:e.pos})}}if(e.lt&&e.lt.k=='flash'&&e.lt.lit)e.lt.fuel=(e.lt.fuel??FLASH_T)-dt*(e.lt.fuel>4?1:0);
 /* water: depth, current, swimming, breath (46-water-body) */waterStep(e,dt);if(e.state=='dead')return;
 if(e.state=='held'||e.state=='pinned'){e.look=I.yaw;e.pitch=I.pitch;struggle(e,I,dt);return}
 e.look=I.yaw;e.pitch=I.pitch;/* the point the player's screen aimed at (88-weapons huntAimAt) */e.aimP=I.at||null;e.aim=false;e.fat=e.ap?e.ap.b:0;
 let wx=I.mx,wz=I.mz;let wl=hypot(wx,wz);if(wl>1){wx/=wl;wz/=wl}
 if(e.seat){if(wl>.3||I.jump||e.state!='ok'||e.fl>.5){e.seat=null;e.dis=.45}else{e.yaw=dampA(e.yaw,e.seat[3],5,dt);const f=dirOf(e.seat[3]);e.pos[0]=damp(e.pos[0],e.seat[0]+f[0]*.10,5,dt);e.pos[2]=damp(e.pos[2],e.seat[2]+f[2]*.10,5,dt);e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.vel=[0,0,0];e.wv=[0,0];e.en=min(enMax(e),e.en+dt*22);wx=wz=0;wl=0;e.crouch=e.prone=false;miscKeys(e,I);if(I.use&&!e.usedE){e.usedE=1;e.seat=null;e.dis=.45}return}}
 if(e.use&&e.use.k!='none'&&wl>.35&&e.use.k=='self'&&!I.h)cancelAct(e);if(e.use||e.dis>0){wx=wz=0;wl=0}if(e.act){wx*=.35;wz*=.35}
 if(e.state=='down'){downStep(e,I,dt);return}
 if(e.wsw){swimStep(e,I,dt,wx,wz);return}
 if(e.state=='crawl'){const A=arms(e),Lg=legs(e);const sp=A==0&&Lg==0?0.05:A==2?(Lg?.95:.5):A==1?(Lg?.6:.3):(Lg?.28:.05);moveBody(e,wx,wz,sp*wadeMul(e,0),1,dt);if(wl>.1)e.yaw=dampA(e.yaw,atan2(wx,wz),2,dt);useStep(e,I,dt);/* lying on your front you can still fire: a revolver in one hand, the shotgun with both */if(canUse(e)&&e.tool&&(e.tool.k=='revolver'||e.tool.k=='shotgun'&&arms(e)==2)&&e.tool.ammo>0&&I.atk&&e.cd<=0)fire(e);ammoWalk(e);if(canUse(e)&&I.thr&&e.tool&&e.cd<=0)throwTool(e);miscKeys(e,I);return}
 /* off balance, dazed: the legs do not quite go where you send them */{[wx,wz]=balanceStep(e,wx,wz,dt);wl=hypot(wx,wz);if(e.state!='ok')return}
 /* breaking a branch off a tree walks you to it and holds you there (44-branch) */if(e.brb){const w=brkStep(e,I,dt);if(w){[wx,wz]=w;wl=hypot(wx,wz)}}
 e.getup=max(0,(e.getup||0)-dt);const stc=I.stance??(I.crouch?1:0);e.crouch=stc==1;e.prone=stc==2&&e.ground;if(e.prone&&!e.pr0)e.deadDir=1;if(!e.prone&&e.pr0)e.getup=.55;e.pr0=e.prone;
 const want=wl>.1,gun=e.tool&&(e.tool.k=='revolver'||e.tool.k=='shotgun')&&e.tool.ammo>0;e.aim=gun&&(I.aim||e.aq>0||e.anim&&e.anim.n=='shot')&&arms(e)>0&&!e.act;
 const fwdM=!I.fp||(wx*sin(e.look)+wz*cos(e.look))>.1;let run=I.run&&want&&fwdM&&!e.crouch&&!e.tired&&!e.use&&!e.aim&&!e.prone&&!(e.stum>.2)&&!(e.bal>.35);if(run){e.en-=dt*(9+(e.tool&&TWO[e.tool.k]?2.5:0)+9*smooth(.15,.75,e.wr||0));if(e.en<=0){e.en=0;e.tired=true;emit('snd',{n:'pant',p:e.pos,id:e.id})}}else e.en=min(enMax(e),e.en+dt*(e.seat?22:want?6:11));if(e.en>28)e.tired=false;
 let sp=run?heroStatsOf(e).speed.total:e.prone?.8:e.crouch?1.05:e.aim?1.2:e.tired?1.5:2.0;sp*=(e.getup>.35?0:e.getup>0?.5:1)*(1-.42*clamp(1-e.life/65))*(e.jp>0?.6:1)*wadeMul(e,run);
 const mvY=want?atan2(wx,wz):e.yaw;const vv=hypot(e.vel[0],e.vel[2]);if(I.fp&&!e.act)e.yaw=dampA(e.yaw,e.look,11,dt);else if(want&&!e.aim&&!(e.anim&&e.anim.n!='shot')&&!e.act)e.yaw=dampA(e.yaw,vv>.5?atan2(e.vel[0],e.vel[2]):mvY,vv>.5?6.5:3.6,dt);else if(e.aim||e.anim||abs(wrapA(e.look-e.yaw))>1.05||e.turn){e.turn=abs(wrapA(e.look-e.yaw))>.15;e.yaw=dampA(e.yaw,e.look,e.anim||e.aim?9:4,dt)}
 const pk=e.kind,py=e.pos[1];if(I.jump&&e.ground&&e.en>12&&!e.prone&&!e.seat&&!e.use&&!e.act&&!(e.jp>0)&&!(e.dis>0)&&!(e.getup>0))e.jp=.15;if(e.jp>0){e.jp-=dt;if(e.jp<=0&&e.ground){const hv=1-.25*clamp(1-e.life/60)-.12*max(0,e.fat||0);e.vel[1]=4.9*hv;e.ground=false;e.en-=12;emit('snd',{n:'jump',p:e.pos,id:e.id})}}
 moveBody(e,wx,wz,sp,1,dt);
 if(e.landed>9.5){fall(e,'trip');e.life-=(e.landed-9.5)*4;e.hurtT=G.t;e.lastHow='fell';e.dz=max(e.dz,(e.landed-9.5)*.12)}else if(e.landed>6.8&&jolt(e,(e.landed-6.8)/4.5,dirOf(e.yaw),'trip')){}else if(e.landed>2){e.land=clamp(e.landed/8);e.vel[0]*=.6;e.vel[2]*=.6}e.landed=0;
 /* tripping only ever happens at a run */e.tripT=max(0,e.tripT-dt);if(run&&e.ground&&hypot(e.vel[0],e.vel[2])>4&&e.wL==null/* wading slows you instead (46-water-body) */){const dn=-(e.slopeV||0)/5.5;let p=0;if(e.kind!=pk&&(e.kind=='wood'||e.kind=='rock')&&e.pos[1]-py>.07)p=.13;else if(dn>.42)p=dt*(dn-.36)*.5;if(e.tripT<=0&&random()<p/footingOf(e)){e.tripT=14;e.stum=1;emit('snd',{n:'rustle',p:e.pos,id:e.id});emit('snd',{n:'grunt',p:e.pos,id:e.id});/* a stumble: catch yourself, or not */e.bal=(e.bal||0)+(.5+random()*.62)/footingOf(e);e.balA=atan2(e.vel[0],e.vel[2])}else if(p>.05)e.tripT=max(e.tripT,1.2)}
 if(e.willF>0){e.willF-=dt;if(e.willF<=0)fall(e,'trip')}if(e.stum>.3){const k=exp(-1.5*dt);e.vel[0]*=k;e.vel[2]*=k}
 /* a thick branch at head height */if(e.ground&&!(e.lmb>G.t)&&!e.prone){const top=1.74-.42*e.rig.crouch,b=limbHit(e.pos[0],e.pos[1]+top-.34,e.pos[1]+top+.06,e.pos[2]);if(b){const v=hypot(e.vel[0],e.vel[2]);e.lmb=G.t+1;if(v>3.6){e.vel[0]*=.35;e.vel[2]*=.35;e.dz=max(e.dz,.8);e.life-=4;e.lastHow='limb';e.hurtT=G.t;e.dz=max(e.dz,.5+.6*injuryOf(e));e.fallK=[-sin(e.yaw)*2.2,.2,-cos(e.yaw)*2.2];emit('snd',{n:'knock',p:add(e.pos,[0,1.6,0])});emit('snd',{n:'hurt',p:e.pos,id:e.id});const k=e.fallK;fall(e,'limb');e.fallK=k}else{e.bmp=.7;emit('snd',{n:'rustle',p:e.pos})}}}
 bodies(e,dt);
 footsteps(e,dt);useStep(e,I,dt);ammoWalk(e);
 e.aimT=e.aim?(e.aimT||0)+dt:0;if(I.atk)e.aq=gun?1.2:.25;e.aq=max(0,(e.aq||0)-dt);if(gun&&e.aq>0&&!e.use&&!e.act&&!(e.dis>0)){e.aim=true;if(e.aimT>.24&&e.cd<=0){e.aq=0;attack(e,I)}}
 else if(e.aq>0&&e.cd<=0&&!e.anim&&!e.use&&!e.act&&!(e.dis>0)&&arms(e)){e.aq=0;attack(e,I)}
 if(I.thr&&e.tool&&e.cd<=0&&!e.anim&&!e.use&&!e.act)throwTool(e);
 if(e.anim&&e.anim.n=='stab'&&!e.anim.hit&&e.anim.t>.3*e.anim.sl){e.anim.hit=1;melee(e)}if(e.anim&&e.anim.n=='throw'&&!e.anim.hit&&e.anim.t>.27){e.anim.hit=1;launch(e)}
 miscKeys(e,I)}
/* people have bodies: brush past at a walk, go down together at a run */
function bodies(e,dt){for(const o of G.ents){if(o===e||!alive(o)||o.state=='held'||o.state=='pinned')continue;const dx=e.pos[0]-o.pos[0],dz=e.pos[2]-o.pos[2],d=hypot(dx,dz),R=o.mon?1.15:o.state=='ok'&&!o.prone?.5:.42;if(d>=R||d<1e-3||abs(e.pos[1]-o.pos[1])>1.2)continue;const n=[dx/d,0,dz/d],rv=-((e.vel[0]-o.vel[0])*n[0]+(e.vel[2]-o.vel[2])*n[2]);
  if(o.mon){/* run over */if(hypot(o.vel[0],o.vel[2])>4.6&&rv>3.5&&e.state=='ok'&&!(e.rov>G.t)){e.rov=G.t+4;e.life-=6+random()*6;e.lastHow='ram';e.hurtT=G.t;e.dz=max(e.dz,1);e.stun=1.2+random()*1.3;e.vel=[o.vel[0]*.75+n[0]*2,2.2,o.vel[2]*.75+n[2]*2];e.ground=false;emit('snd',{n:'thud',p:e.pos,v:1});emit('snd',{n:'hurt',p:e.pos,id:e.id});const K=[n[0]*1.6,.6,n[2]*1.6];fall(e,'ram');e.fallK=K;e.ground=false}continue}
  if(o.state=='down'||o.state=='crawl'){if(rv>3.8&&!(e.tripT>0)&&random()<.3){e.tripT=9;e.stum=1;e.bal=(e.bal||0)+.55+random()*.5;e.balA=atan2(e.vel[0],e.vel[2])}continue}
  const k=(R-d)*.5;e.pos[0]+=n[0]*k;e.pos[2]+=n[2]*k;o.pos[0]-=n[0]*k;o.pos[2]-=n[2]*k;
  if(rv>1.4&&!(e.bmp>.3)){e.bmp=o.bmp=1;e.bms=1;o.bms=-1;emit('snd',{n:'bump',p:e.pos,v:min(1,rv/5)});const j=rv*.45;e.vel[0]+=n[0]*j;e.vel[2]+=n[2]*j;o.vel[0]-=n[0]*j;o.vel[2]-=n[2]*j;for(const q of[e,o]){/* shoulder to shoulder: a wobble at a jog, a tumble at a sprint */const s=q===e?1:-1;if(rv>3.2)q.stum=.8;if(jolt(q,(rv-1.6)/5.2,[n[0]*s,0,n[2]*s],'hit'))emit('snd',{n:'grunt',p:q.pos,id:q.id})}}}}
function footsteps(e,dt){if(e.mon&&e.ground)trample(e);const R=e.rig;const a=floor(R.ph*2);if(R.P.mv&&a!=e.fa){e.fa=a;const v=hypot(e.vel[0],e.vel[2]);if(e.ground)emit('snd',{n:e.mon?'mstep':'step',p:e.pos,v:e.mon?(v>5?1:.1):e.crouch?.16:v>3?1:.5,s:e.kind,id:e.id})}}
/* every open flame someone could light a torch from */
function fireNear(e,R){let b=null,bd=R;const t=(p,full,y=2.2)=>{const d=dist2(p,e.pos);if(d<bd&&abs(p[1]-e.pos[1])<y+2.4){bd=d;b={p,full}}};for(const r of FIRES())t(fireP(r),1,3);for(const h of hunters())if(h!==e&&h.lt&&h.lt.k=='torch'&&h.lt.lit)t(h.rig.w&&h.rig.w.haL?add(h.rig.w[h.hold[0]&&h.hold[0].r=='light'?'haL':'haR'],[0,.4,0]):h.pos,0);for(const i of G.items)if(i.k=='torch'&&i.lit&&!i.fly)t(madd(i.p,itAxis(i),.3),0);return b}
function miscKeys(e,I){if(I.f&&e.lt&&!e.act&&!e.use){if(e.lt.k=='flash'){e.lt.lit=e.lt.lit?0:1;emit('snd',{n:'click',p:e.pos})}else if(e.lt.lit)e.act={k:'snuff',t:0,len:1.0,w:e.hold[0]&&e.hold[0].r=='light'?0:1}}
 if(I.g&&!e.act&&!e.use){const sl=e.tool?'tool':e.lt?'lt':null;if(sl)e.act={k:'drop',sl,t:0,len:.36,w:sl=='lt'?(e.hold[0]&&e.hold[0].r=='light'?0:1):(e.hold[1]&&e.hold[1].r=='tool'?1:0)}}if(I.x&&e.lt&&!e.act)e.act={k:'drop',sl:'lt',t:0,len:.36,w:e.hold[0]&&e.hold[0].r=='light'?0:1};if(I.n){if(e.nvg)dropItem(e,'nvg');else if(e.helm)dropItem(e,'helm')}}
function attack(e,I){const t=e.tool;if(t&&t.ammo>0){fire(e);return}const i=t?(okL(e,1)?1:0):e.lt?(e.hold[0]&&e.hold[0].r=='light'?0:1):1;if(e.en<6){e.cd=.3;return}e.en-=7;const W=WPN[t?t.k:e.lt?e.lt.k:'none'];const bad=t&&TWO[t.k]&&(arms(e)<2||e.lt);const sl=bad?1.75:1;e.anim={n:'stab',t:0,len:W.t*sl,sl,w:i,bad};e.cd=W.t*sl+.12;e.yaw=e.look;emit('snd',{n:'whoosh',p:e.pos,v:.5})}
/* people are just as soft as each other */
function shotHit(e,o,d,bt,sg){let b=null,bd=bt;for(const h of hunters()){if(h===e||!alive(h)||h.kst)continue;const P=h.rig.w;if(!P||!P.hea)continue;let in_=0;for(const[n,a,c]of PARTS){if(typeof n=='number'&&!h.limb[n])continue;const C=n=='head'?madd(P[c],sub(P[c],P[a]),1.5):P[c];const[q,t]=raySeg(o,d,n=='head'?P[c]:P[a],C);const r=n=='head'?.125:n=='torso'?.17:.08,m=r+(sg?.05+t*.012:0)-q;/* whichever part the shot passes deepest through */if(m>0&&(b&&b.h===h?m/r>in_:t<bd)){bd=min(bd,t);in_=m/r;b={h,part:n,t}}}}return b}
function shotPerson(h,part,d,by,close){h.killer=by.id;if(part=='head'){emit('burst',{p:[...h.rig.w.hea],n:1.2});if(close)h.headless=1;killH(h,'shot')}else if(part=='torso')blowTo(h,d,by,'shot');else{blowTo(h,d*.34,by,'shot');if(alive(h))breakLimb(h,part)}}
/* they remember who hurt them */
function friendly(e,h){if(h.ai&&h.ai.loyal!=null){h.ai.loyal=max(0,h.ai.loyal-.35);h.ai.fear=min(1,(h.ai.fear||0)+.3);h.ai.gone=G.t+12;h.ai.foe=e.id;h.ai.foeT=G.t+25}}
/* melee(e) and fire(e): 88-weapons.js */
function throwTool(e){e.anim={n:'throw',t:0,len:.7,w:okL(e,1)?1:0};e.cd=.9;e.yaw=e.look}
function launch(e){const it=e.tool;if(!it)return;const d=aimDirOf(e);const o=add(e.pos,[0,e.state=='crawl'?.5:1.6,0]);const x=dropItem(e,'tool');const sp=(arms(e)<2?10:15)*(1+(strOf(e)-1)*.73);x.p=madd(o,d,.5);x.v=add(mul(d,sp),[0,2.2,0]);x.thr=1;x.by=e.id;if(it.k=='fork')x.d=[...d];x.w=it.k=='fork'?0:it.k=='rock'?2:11;x.q=null;itemDirty(x);emit('snd',{n:'whoosh',p:e.pos})}
/* --- interaction --- */
const FIRES=()=>REGL.filter(r=>r.t=='camp'&&campLit(r)),ffOn=()=>!(G.setup&&G.setup.opt&&G.setup.opt.ff===false);
const LAMPS=()=>REGL.filter(r=>r.t=='lamp'||r.t=='camp'&&campLit(r)),campLit=r=>r.lit||hsh(r.i,r.j,77)<.7,fireP=r=>{const[x,z]=r.t=='lamp'?toW(r,0,.95):toW(r,2.9,.2);return[x,r.h+(r.t=='lamp'?4.1:.35),z]};
const bleeding=h=>h.wound.some(w=>w>.2);
function interact(e){/* what would E do right now? */if(e.mon)return monInteract(e);if(e.state!='ok'&&e.state!='crawl')return null;const R=e.state=='crawl'?1.5:2.1;const f=dirOf(e.look);const near=(p,r)=>{const d=dist2(p,e.pos);return d<r&&abs(p[1]-e.pos[1])<2.2&&(d<.8||((p[0]-e.pos[0])*f[0]+(p[2]-e.pos[2])*f[2])/d>.1)};
 if(arms(e)){let b=null;for(const h of hunters())if(h!==e&&alive(h)&&bleeding(h)&&dist(h.pos,e.pos)<R+.3)b=h;if(b){const has=e.tool&&e.tool.k=='tq',own=b.belt||b.sleeve||e.belt||e.sleeve;if(has)return{a:'treat',h:b,tq:1,t:2.6,s:'Hold to apply tourniquet'};if(own)return{a:'treat',h:b,t:4,s:b.belt||e.belt?'Hold to tie off with a belt':'Hold to tie off with a sleeve'}}}
 if(!canUse(e))return null;
 if(e.lt&&e.lt.k=='torch'&&(!e.lt.lit||e.lt.fuel<TORCH_T*.6)){const f=fireNear(e,2.5);if(f&&(!e.lt.lit||f.full))return{a:'relight',t:1.5,s:'Hold to light your torch',p:f.p,full:f.full}}
 if(e.lt&&e.lt.k=='torch'&&e.lt.lit)for(const i of G.items)if(i.k=='torch'&&!i.lit&&!i.fly&&i.fuel>5&&dist2(i.p,e.pos)<1.6&&near(i.p,1.6)&&e.lt.fuel>i.fuel*.2)return{a:'lightit',it:i,t:1.2,s:'Hold to light the torch on the ground',p:i.p};
 let it=null,bd=R;for(const i of G.items){if(i.fly||i.k=='boulder')continue;if(abs(i.p[0]-e.pos[0])>3||abs(i.p[2]-e.pos[2])>3)continue;const d=dist2(i.p,e.pos)-(i.k=='stick'?0:.4);if(d<bd&&near(i.p,R+.2)){bd=d;it=i}}if(it&&ammoFrom(e,it))return{a:'ammo',it,t:0,s:'Take '+it.ammo+' '+ROUNDS[it.k][it.ammo==1?0:1]};if(it){let s='Take '+NAMES[it.k]+(it.ammo>0?' ('+it.ammo+')':it.ammo===0?' (empty)':'');if(TWO[it.k]&&e.lt)s+=' and drop your light';return{a:'take',it,t:0,s}}
 if(e.state=='ok'){/* a teammate carrying something you have not got (52-ask) */const ak=askFor(e);if(ak)return{a:'ask',tm:ak.h,sl:ak.sl,t:.6,s:nameOf(ak.h)+' — '+NAMES[ak.k]+' · Hold to ask for it'};let rk=null;solids(e.pos[0],e.pos[2],2,c=>{for(const r of c.rocks)if(!r.st&&max(...r.k)<.42&&near([r.x,r.y,r.z],1.4))rk=r});if(rk)return{a:'rock',r:rk,t:0,s:'Take rock'};
  const st=!e.seat&&seatNear(e.pos,1.3);if(st)return{a:'sit',seat:st,t:.15,s:'Sit down'};
  /* only real branches on the trees can be broken off (44-branch) */const b=!e.brb&&branchFor(e);if(b)return{a:'branch',b,t:0,s:'Break off branch'}}
 return null}
function useStep(e,I,dt){const self=I.h&&arms(e)>0&&bleeding(e)&&(e.belt||e.sleeve||e.tool&&e.tool.k=='tq')&&e.state!='down';const x=self?{a:'self',t:(e.tool&&e.tool.k=='tq'?4.5:8.5)*(arms(e)<2?2.35:1)}:I.use?interact(e):null;const key=x?x.a+(x.h?x.h.id:x.it?x.it.id:''):null;
 if(e.act){const A=e.act,t0=A.t;A.t+=dt;e.useP=A.p||null;if(A.p)e.yaw=dampA(e.yaw,atan2(A.p[0]-e.pos[0],A.p[2]-e.pos[2]),7,dt);if(t0<A.len*.45&&A.t>=A.len*.45){if(A.k=='snuff'){if(e.lt){e.lt.lit=0;emit('snd',{n:'snuff',p:e.pos})}}else if(A.k=='drop')e[A.sl]&&dropItem(e,A.sl);else if(A.k=='give')askHand(e,A);else if(A.x&&(A.x.r?cAt(A.x.r.x,A.x.r.z).rocks.includes(A.x.r):G.items.includes(A.x.it)&&!A.x.it.fly))doUse(e,A.x)}if(A.t>=A.len){e.act=null;e.useP=null}return}
 if(!x){if(e.use){e.dis=max(e.dis||0,{self:.7,treat:.42,relight:.2}[e.use.k]||.2)}e.use=null;if(!e.act)e.useP=null;return}if(e.dis>0)return;if(x.a=='branch'){if(!e.usedE&&!e.act&&!e.brb){e.usedE=1;brkStart(e,x.b)}return}if(x.t==0){if(!e.usedE&&!e.act&&!(e.dis>0)){e.usedE=1;const P=x.it?x.it.p:[x.r.x,x.r.y+x.r.k[1],x.r.z];const lt=x.it&&LIGHTK[x.it.k];e.act={k:'take',x,t:0,len:.62,y:P[1]-e.pos[1],p:[...P],w:lt?(okL(e,0)?0:1):(okL(e,1)?1:0)}}return}
 if(!e.use||e.use.key!=key){if(e.usedE&&!self)return;const wi=h=>h.wound.findIndex(w=>w==max(...h.wound));e.use={key,k:x.a,t:0,len:x.t,h:x.h&&x.h.id,limb:x.a=='self'?wi(e):x.h?wi(x.h):0};if(x.a=='self')emit('snd',{n:'grunt',p:e.pos,id:e.id});if(x.a=='treat'||x.a=='self')emit('snd',{n:'cloth',p:e.pos})}
 e.use.t+=dt;if(e.use.k=='self'&&floor(e.use.t/2.6)!=floor((e.use.t-dt)/2.6))emit('snd',{n:random()<.5?'grunt':'cloth',p:e.pos,id:e.id});e.useP=x.h?woundP(x.h,e.use.limb):x.a=='relight'||x.a=='lightit'?x.p:null;const tg=x.h?x.h.pos:x.p;if(tg&&!self)e.yaw=dampA(e.yaw,atan2(tg[0]-e.pos[0],tg[2]-e.pos[2]),8,dt);if(e.use.t>=x.t){doUse(e,x);e.use=null;e.usedE=1}}
function woundP(h,i){const P=h.rig.w;if(!P||!P.hiL)return add(h.pos,[0,.3,0]);return i<2?mix3(P[i?'shR':'shL'],P[i?'elR':'elL'],.4):mix3(P[i==3?'hiR':'hiL'],P[i==3?'knR':'knL'],.5)}
function doUse(e,x){if(x.a=='take')takeItem(e,x.it);if(x.a=='ammo')takeAmmo(e,x.it);if(x.a=='sit'){e.seat=x.seat;emit('snd',{n:'cloth',p:e.pos})}if(x.a=='ask')askStart(e,x.tm,x.sl);
 if(x.a=='rock'){takeRock(x.r.x,x.r.z);emit('rk',{x:x.r.x,z:x.r.z});if(e.tool)dropItem(e,'tool');if(e.lt&&arms(e)<2)dropItem(e,'lt');e.tool={id:G.nid++,k:'rock'};refreshHold(e);emit('snd',{n:'pick',p:e.pos})}
 if(x.a=='lightit'){x.it.lit=1;itemDirty(x.it);emit('snd',{n:'ignite',p:x.it.p})}
 if(x.a=='relight'){e.lt.fuel=x.full?TORCH_T:max(e.lt.fuel,90);e.lt.lit=1;emit('snd',{n:'ignite',p:e.pos})}
 if(x.a=='treat'||x.a=='self'){const h=x.h||e;const tq=e.tool&&e.tool.k=='tq';if(tq){e.tool=null;refreshHold(e);const i=h.wound.findIndex(w=>w==max(...h.wound));h.wound[i]=0;h.wound=h.wound.map(w=>w>.2?w:w*.5)}else{const s=h.belt?[h,'belt']:e.belt?[e,'belt']:h.sleeve?[h,'sleeve']:[e,'sleeve'];s[0][s[1]]=0;const i=h.wound.findIndex(w=>w==max(...h.wound));h.wound[i]=s[1]=='belt'?.12:.17}h.hurtT=G.t;emit('snd',{n:'cloth',p:h.pos})}}
/* --- monster body --- */
const treeTop=t=>t.H*.84;
/* the trunk nearest the creature's body, measured to the real (leaning, curving) trunk at its own height */
function findTree(m,r){let b=null,bd=r;const q=add(m.pos,[0,.85,0]);treesNear(m.pos[0],m.pos[2],t=>{if(t.sp==null)return;const T=trunkOf(t),k=trunkNear(T,q),d=k.d-k.r;if(d<bd&&k.a<T.top+.6&&k.a>-1){bd=d;b=t}});return b}
function latch(m,t){setState(m,'tree');m.tree=treeRef(t);const T=trunkOf(m.tree),k=trunkNear(T,add(m.pos,[0,.85,0]));m.tax=clamp(k.a-.85,.2,T.top);m.ta=atan2(m.pos[0]-k.c[0],m.pos[2]-k.c[2]);m.tn=[sin(m.ta),cos(m.ta)];m.tr=k.r;m.vel=[0,0,0];m.ground=false;m.cp=0;emit('snd',{n:'latch',p:m.pos,id:m.id})}
function monInteract(m){if(m.state!='ok')return null;/* it uses nothing as a tool: holding something, E has nothing to do (46-monster-play.js) */if(m.tool)return null;let rk=null,b=0;solids(m.pos[0],m.pos[2],3,c=>{for(const r of c.rocks){const s=max(...r.k);if(!r.st&&s<1.05&&s>.28&&hypot(r.x-m.pos[0],r.z-m.pos[2])<2.2+s&&s>b){rk=r;b=s}}});let it=null;for(const i of G.items)if(!i.fly&&dist(i.p,m.pos)<2.6&&(THROWD[i.k]>10||i.k=='tq'||i.k=='flash'||i.k=='nvg'||i.k=='helm'))it=i;
 if(it)return{a:'mtake',it,t:0,s:'Pick up '+NAMES[it.k]};if(rk)return{a:'mrock',r:rk,t:0,s:b>.45?'Lift boulder':'Pick up rock'};return null}
function monsterStep(m,I,dt){m.st+=dt;m.cd=max(0,m.cd-dt);m.blood=max(0,m.blood-dt*.16);m.slow=max(0,m.slow-dt);m.stag=max(0,m.stag-dt*3);m.pain=max(0,m.pain-dt*11);m.jaw=damp(m.jaw||0,m.roarT>0?.9:m.anim&&m.anim.n=='claw'?.7:0,9,dt);m.roarT=max(0,(m.roarT||0)-dt);if(m.state=='dead'){waterDead(m,dt);return}
 if(G.t-m.hitT>30&&m.life<m.maxLife)m.life=min(m.maxLife,m.life+dt*1.3);
 if(I.q&&m.state!='down'){/* night sight stays on for as long as it likes, and its eyes shine for as long as it is on */m.pow=m.pow>0?0:1;if(m.pow)emit('snd',{n:'sense',p:m.pos,id:m.id})}if(m.tool&&m.tool.lit)m.tool.lit=0;m.eye=damp(m.eye,m.pow>0?1:0,6,dt);
 m.look=I.yaw;m.pitch=I.pitch;m.aimO=I.ao;m.aimD=I.ad;if(m.anim){m.anim.t+=dt*(m.anim.sp||1);if(m.state!='kill'&&m.anim.t>m.anim.len)m.anim=null}
 m.carry=m.tool?m.tool.k:null;m.carryBig=m.carry=='boulder';
 waterStep(m,dt);if(m.state=='dead')return;
 if(m.state=='kill'){killStep(m,dt);return}
 if(m.state=='down'){monDownStep(m,dt);return}
 let wx=I.mx,wz=I.mz;const wl=hypot(wx,wz);if(wl>1){wx/=wl;wz/=wl}const want=wl>.1;
 if(m.state=='tree'){/* along the real trunk: 45-climb.js */climbStep(m,I,dt);
  if(m.tax<=.25&&(I.fw||0)<0){setState(m,'ok')}else if(I.jump){const d=aimDir(m);setState(m,'ok');m.vel=[d[0]*15,max(1.5,d[1]*13+4.5),d[2]*15];m.yaw=m.look;m.pos[0]+=d[0]*.4;m.pos[2]+=d[2]*.4;m.noLatch=.35;m.leapT=1.6;emit('snd',{n:'leap',p:m.pos,id:m.id})}else if(I.crouch){setState(m,'ok');m.noLatch=.6}return}
 m.leapT=max(0,(m.leapT||0)-dt);m.noLatch=max(0,(m.noLatch||0)-dt);
 if(m.wsw){swimStep(m,I,dt,wx,wz);return}
 const sl=m.slow>0?.8:1,run=I.run&&want;let sp=(run?MONSTER_STATS.run:MONSTER_STATS.walk)*MONSTER_STATS.speedMul*sl*wadeMul(m,run)*(1-.45*clamp(m.stag))*(m.tool?(m.carryBig?.5:.82):1)*(m.anim&&m.anim.n=='claw'&&m.ground?.55:1);if(I.crouch)sp=min(sp,1.5);m.crouch=!!I.crouch;
 const mvv=hypot(m.vel[0],m.vel[2]);if(want&&!m.anim)m.yaw=dampA(m.yaw,mvv>1?atan2(m.vel[0],m.vel[2]):atan2(wx,wz),mvv>1?6:3,dt);else if(m.anim||abs(wrapA(m.look-m.yaw))>1||m.turn){m.turn=abs(wrapA(m.look-m.yaw))>.15;m.yaw=dampA(m.yaw,m.look,9,dt)}
 if(I.dodge&&m.ground&&m.stag<.4&&!m.anim){const d=I.dodge;m.vel=[d[0]*11,4.2,d[2]*11];m.ground=false;m.noLatch=.5;m.leapT=.6;m.charge=0;I.jumpHeld=0;emit('snd',{n:'mswing',p:m.pos,id:m.id})}
 /* hold jump to load a bigger leap, let go to fly */
 if(m.ground){if(I.jumpHeld)m.charge=min(1,m.charge+dt*1.7);else if(m.charge>0){const c=max(.35,m.charge)*(m.slow>0?.6:1);m.charge=0;const d=aimDir(m);const f=want?norm([wx,0,wz]):norm([d[0],0,d[2]]);m.vel=[f[0]*(5+11*c),6.5+8.5*c+max(0,d[1])*4,f[2]*(5+11*c)];m.ground=false;m.leapT=2;m.noLatch=.25;emit('snd',{n:'leap',p:m.pos,id:m.id})}}
 m.hg=I.jumpHeld||I.use;/* a blow at someone carries it to them; a leap bends toward them (46-monster-play.js) */const LG=monLunge(m,dt);if(LG){wx=LG[0];wz=LG[1];sp=LG[2]}monHome(m,dt);moveBody(m,wx,wz,sp,m.ground?(run?5:7):.8,dt);if(m.landed>19.5&&m.state=='ok'){m.downT=1.6;m.fallK=[m.vel[0]*.2,0,m.vel[2]*.2];setState(m,'down');m.deadDir=1;m.life=max(1,m.life-(m.landed-19)*4)}m.landed=0;if(m.state=='down')return;monBumble(m,dt,run);if(m.state=='down')return;
 if(!m.ground&&m.noLatch<=0&&(I.jumpHeld||I.use)&&!m.tool){const t=findTree(m,1.5);if(t)latch(m,t)}else if(m.ground&&I.use&&!m.usedE){const x=monInteract(m);if(x){m.usedE=1;if(x.a=='mtake'){G.items=G.items.filter(y=>y!==x.it);G.dirty.set(x.it.id,null);m.tool=x.it;/* a burning torch dies in its fist */if(m.tool.lit){m.tool.lit=0;emit('snd',{n:'snuff',p:m.pos})}}else{takeRock(x.r.x,x.r.z);emit('rk',{x:x.r.x,z:x.r.z});const s=max(...x.r.k);m.tool={id:G.nid++,k:s>.45?'boulder':'rock',s}}emit('snd',{n:'pick',p:m.pos})}else{const t=findTree(m,1.3);if(t){m.usedE=1;latch(m,t);m.tax=min(m.tax+.6,trunkOf(m.tree).top)}}}
 footsteps(m,dt);
 if(I.thr&&m.tool&&m.cd<=0){m.anim={n:'throw',t:0,len:.85};m.cd=1.2;m.yaw=m.look}if(I.g&&m.tool)dropItem(m,'tool');
 if(m.anim&&m.anim.n=='throw'&&!m.anim.hit&&m.anim.t>.31){m.anim.hit=1;const it=m.tool;if(it){const d=aimDir(m),o=add(m.pos,[0,3.1,0]);m.tool=null;it.p=madd(o,d,1);it.v=add(mul(d,it.k=='boulder'?20:29),[0,it.k=='boulder'?3.5:2,0]);it.thr=2;it.d=it.k=='fork'?[...d]:[sin(m.look+1.4),.2,cos(m.look+1.4)];it.w=it.k=='fork'?0:8;launchItem(it,m.id);emit('snd',{n:'whoosh',p:m.pos,v:1})}}
 if(I.atk&&m.cd<=0&&!m.anim&&m.stag<.3){if(m.tool)monBash(m);else monSwing(m)}
 if(m.anim&&m.anim.n=='bash'&&!m.anim.hit&&m.anim.t>(m.carryBig?.42:.3)){m.anim.hit=1;bashHit(m)}
 if(m.anim&&m.anim.n=='claw'&&!m.anim.hit){const t=m.anim.t;if(t>.36&&(m.ground||t>.5)){m.anim.hit=1;strike(m)}else if(!m.ground&&t>.1&&strikeClose(m)){m.anim.hit=1;strike(m)}}
 if(I.roar&&m.roarT<=0){m.roarT=1.6;emit('snd',{n:'roar',p:m.pos,id:m.id})}}
const strikeClose=m=>hunters().some(h=>alive(h)&&dist(add(h.pos,[0,1,0]),add(m.pos,[0,1.6,0]))<MA.grabAir);
/* --- flying things --- */
function bodyStep(it,dt,hit){/* a rod made of two weighted ends: it topples, bounces, rolls downhill and settles on its side */const[H,r0]=ROD[it.k]||[.1,.05],r=it.k=='boulder'?(it.s||.7)*.62:r0;if(!it.q){const d=itAxis(it),sd=norm(cross(d,[.3,.2,.9])),w=it.w??1.5,h=1/120;const a=madd(it.p,d,H),b=madd(it.p,d,-H);it.q={a,b,pa:madd(madd(a,it.v,-h),sd,-w*H*h),pb:madd(madd(b,it.v,-h),sd,w*H*h),s:0,t:0,acc:0,bn:0}}const q=it.q,h=1/120;q.acc=min(q.acc+dt,.1);q.t+=dt;
 while(q.acc>=h&&it.fly){q.acc-=h;let mv=0;for(const[p,o]of[[q.a,q.pa],[q.b,q.pb]]){for(let i=0;i<3;i++){const v=(p[i]-o[i])*.9985;o[i]=p[i];p[i]+=v}p[1]-=10.5*h*h}
  const ce=mix3(q.a,q.b,.5);if(it.thr&&it.k=='fork'){/* flies point first */const v=sub(q.a,q.pa),d=norm(v);for(const[p,o,s]of[[q.a,q.pa,1],[q.b,q.pb,-1]]){const n=madd(ce,norm(mix3(it.d,d,.06)),H*s),m=sub(n,p);for(let i=0;i<3;i++){p[i]+=m[i];o[i]+=m[i]}}}
  for(let k=0;k<3;k++){const x=sub(q.b,q.a),d=len(x)||1e-4,f=(d-2*H)/d*.5;q.a=madd(q.a,x,f);q.b=madd(q.b,x,-f);}
  let con=0;for(const[p,o]of[[q.a,q.pa],[q.b,q.pb]]){const g=surf(p[0],p[2],p[1]+.25)+r;if(p[1]<g){const v=sub(p,o);if(it.thr&&it.k=='fork'&&len(v)/h>8&&p===q.a&&surf.kind!='rock'){it.fly=0;it.stuck=1;emit('snd',{n:'stab',p});break}if(v[1]/h<-2.2&&q.bn++<7)emit('snd',{n:it.k=='boulder'?'land':'thud',p,v:min(1,-v[1]/h/9)});p[1]=g;const bo=it.k=='boulder',rk=it.k=='rock',e=bo?.14:rk?.2:.30;o[1]=g+v[1]*e;/* forest floor: soft litter takes a hard landing's speed (a rock thuds and skids a few metres, a boulder rolls a little further); resting contact drags, and slow things settle instead of creeping downhill */const hv=hypot(v[0],v[2])/h,imp=v[1]/h<-1.5,fr=imp?min(bo?.55:.7,(bo?.25:rk?.35:.3)-v[1]/h*(bo?.03:.035))/* the harder it lands, the deeper it digs in */:(bo?.09:rk?.12:.16)+(hv<1.2?.3:0);o[0]+=(p[0]-o[0])*fr;o[2]+=(p[2]-o[2])*fr;con++;it.thr=q.t>.15?0:it.thr}else if((it.k=='rock'||it.k=='boulder')&&p[1]<g+.03){/* skipping along the litter still drags */o[0]+=(p[0]-o[0])*.06;o[2]+=(p[2]-o[2])*.06}
   /* trunks as they really are (leaning, curving): trunkSlice in 45-climb */treesNear(p[0],p[2],t=>{const k=trunkSlice(t,p,r);if(!k)return;const X=p[0]-k.c[0],Z=p[2]-k.c[2],D=hypot(X,Z),R=k.r+r;if(D<R&&D>.01){const v=sub(p,o);if(it.thr&&(it.k=='fork'||it.k=='axe')&&len(v)/h>9){it.fly=0;it.stuck=1;emit('snd',{n:'stab',p});return}const nx=X/D,nz=Z/D,vn=v[0]*nx+v[2]*nz;p[0]=k.c[0]+nx*R;p[2]=k.c[2]+nz*R;o[0]=p[0]-(v[0]-1.4*vn*nx)*.7;o[2]=p[2]-(v[2]-1.4*vn*nz)*.7;if(vn/h<-2)emit('snd',{n:'knock',p});it.thr=0}});
   const c=[p[0],p[1],p[2]];const st=structAt(p[0],p[2]);if(st){collide(c,r);if(c[0]!=p[0]||c[2]!=p[2]){p[0]=c[0];p[2]=c[2];o[0]=p[0]+(p[0]-o[0])*.2;o[2]=p[2]+(p[2]-o[2])*.2;it.thr=0}}mv=max(mv,dist(p,o))}
  it.p=mix3(q.a,q.b,.5);it.d=norm(sub(q.a,q.b));it.v=mul(sub(it.p,mix3(q.pa,q.pb,.5)),1/h);if(hit&&hit()){it.q=null;return}
  if(con&&abs(it.d[1])>.93&&H>.05){/* nothing balances on its end */q.a[0]+=.0009;q.a[2]+=.0006}
  q.s=con&&mv<.0022?q.s+h:0;if(q.s>.35||q.t>14){it.fly=0}}
 if(!it.fly){it.q=null;it.thr=0;it.v=null;return true}}
const itWire=it=>{if(!it)return it;const{q,...o}=it;if(o.p)o.p=v3r(o.p);if(o.d)o.d=v3r(o.d);if(o.v)o.v=v3r(o.v);return o},v3r=a=>a.map(v=>round(v*1e3)/1e3);
function itemsStep(dt){for(const it of G.items){if(it.k=='torch'&&it.lit){it.fuel-=dt;if(it.fuel<=0){it.fuel=0;it.lit=0;itemDirty(it)}}waterItem(it,dt);if(!it.fly)continue;
  const done=bodyStep(it,dt,()=>{if(!it.thr)return false;for(const e of G.ents){if(e.id==it.by||!alive(e))continue;if(it.thr==2&&e.mon||it.thr!=2&&!e.mon&&(!ffOn()||src_(it)&&src_(it).ai))continue;const h=e.mon?3.2:e.state=='crawl'||e.state=='down'?.6:1.8,rd=(e.mon?.9:.42)+(it.k=='boulder'?.45:0);if(it.p[1]>e.pos[1]-.1&&it.p[1]<e.pos[1]+h+.1&&hypot(it.p[0]-e.pos[0],it.p[2]-e.pos[2])<rd){const src=G.ents.find(x=>x.id==it.by);const iv=it.v;if(e.mon)hurtMon(e,THROWD[it.k]||10,src,'throw');else{if(it.thr!=2&&src){friendly(src,e);e.killer=src.id}e.fallK=mul(norm(iv),2.4);blowTo(e,THROWD[it.k]*(.8+random()*.4),src,'t_'+it.k)}it.thr=0;it.v=mul(iv,-.14);it.v[1]=1.4;it.w=5;emit('snd',{n:it.k=='fork'||it.k=='axe'?'stab':'thud',p:it.p});itemDirty(it);return true}}return false});if(done)itemDirty(it)}}
/* in its hands you still have yours: hit it, burn it, kick. Enough of that and it lets go */
const src_=it=>G.ents.find(x=>x.id==it.by);
function struggle(e,I,dt){const m=G.ents.find(x=>x.id==e.by);e.sk=max(0,(e.sk||0)-dt*3.2);e.thr=max(0,(e.thr||0)-dt*1.6);e.sc=max(0,(e.sc||0)-dt);e.esc=max(0,(e.esc||0)-dt*.10);if(!m||m.state!='kill'||m.fatal)return;if((I.atk||I.jump||I.thr||hypot(I.mx,I.mz)>.5&&e.sc<=-0)&&e.sc<=0){const hit=I.atk||I.thr,t=e.tool,armed=hit&&arms(e);e.sc=armed&&t?.42:.15;e.thr=1;let g=.055*(1+(strOf(e)-1)*1.64);if(hypot(I.mx,I.mz)>.5&&!I.atk&&!I.jump)g*=.3;if(armed){e.sk=1;const W=WPN[t?t.k:e.lt?e.lt.k:'none'];if(t&&t.ammo>0){t.ammo--;emit('shot',{p:add(e.pos,[0,1.2,0]),d:norm(sub(add(m.pos,[0,2.4,0]),add(e.pos,[0,1.2,0]))),sg:t.k=='shotgun',id:e.id});m.life-=t.k=='shotgun'?150:85;g=1}else if(t){g=.16+W.d*.0055;m.life-=W.d*.5;emit('snd',{n:'stab',p:e.pos})}else if(e.lt&&e.lt.lit&&e.lt.k=='torch'){g=.24;m.life-=5;emit('snd',{n:'ignite',p:e.pos,v:.6})}if(g>.1){m.hitT=G.t;m.blood=min(1,m.blood+.2);emit('hitm',{p:add(m.pos,[0,2.3,0]),d:12,id:m.id})}}e.esc+=g*(m.ai?[1.6,1,.8,.6][hardOf()]:1)}
 if(e.esc>=1){e.esc=0;hurtMon(m,18,e,'struggle');if(m.state=='kill')releaseVictim(m,e);m.cd=2.2;m.slow=max(m.slow,2);e.grabT=G.t+3}}
const IDLE={mx:0,mz:0,yaw:0,pitch:0};
/* blood pools, blast etc live in fx; this is the rules tick */
function simStep(dt,inputs){G.t+=dt;worldFall();for(const e of G.ents){const I=e.ai?aiThink(e,dt):inputs[e.id]||{...IDLE,yaw:e.look,pitch:e.pitch};if(!I.use)e.usedE=0;e.mon?monsterStep(e,I,dt):hunterStep(e,I,dt);if(alive(e)&&!G.winner)e.wl=(e.wl||0)+hypot(e.vel[0],e.vel[2])*dt;e.moveVis=damp(e.moveVis||0,hypot(e.vel[0],e.vel[2])>.35||e.state=='crawl'&&hypot(e.vel[0],e.vel[2])>.1?1:0,5,dt)}
 itemsStep(dt);
 if(G.phase=='play'&&!G.winner){const H=hunters(),M=monsters();if(!H.some(alive)||H.every(h=>!alive(h)||h.kst))endGame('monster');else if(!M.some(alive))endGame('people');else if(G.t>=G.len)endGame('dawn')}}
function endGame(w){G.winner=w;G.endT=G.t;emit('end',{w,R:result(w)})}
/* everything worth remembering about a night, small enough to keep and to send */
function result(w){const n1=v=>Math.round(v*10)/10,out={at:Date.now(),w,t:Math.round(G.t),len:G.len,P:[],M:[]};for(const h of hunters()){const m=G.ents.find(x=>x.id==h.by),ks=h.kst&&h.state!='dead',k=G.ents.find(x=>x.id==h.killer),ok=alive(h)&&!h.kst;out.P.push({id:h.id,n:h.name,ap:h.ap,ok:ok?1:0,how:ok?'':ks?['head','half','neck'][m?m.kv:2]:h.how,at:ok?0:Math.round(h.deadAt||G.t),lb:[...h.limb],bk:[...h.brk],wd:[...h.wound],g:n1(h.gore||0),hl:h.headless?1:0,tn:h.torn||ks&&m&&m.kv==1?1:0,hm:h.helm?1:0,nv:h.nvg?1:0,tl:h.tool?h.tool.k:null,lf:ok?Math.round(h.life):0,sd:Math.round(h.sd||0),sh:h.sh||0,wl:Math.round(h.wl||0),kb:k&&k!==h&&!k.mon&&/^(shot|m_|t_)/.test(h.how||'')?k.name:monsters().length>1&&!ok?monBy(h):'',ai:h.ai?1:0})}
 for(const m of monsters()){const K=hunters().filter(h=>(!alive(h)||h.kst)&&(h.kst?h.by==m.id:h.lastMon==m.id)).map(h=>Math.round(h.deadAt||G.t)).sort((a,b)=>a-b);out.M.push({id:m.id,n:m.ai?'':m.name||'',lf:Math.max(0,Math.ceil(m.life)),ml:m.maxLife,ok:alive(m)?1:0,k:K.length,k1:K[0]||0,k2:K.length?K[K.length-1]:0,sd:Math.round(m.sd||0),sl:m.sl||0,wl:Math.round(m.wl||0),g:n1(m.gore||0),sk:m.skin||0})}return out}

/* with two monsters, which one got this person (for the results: 'Head bitten off by the second monster') */
function monBy(h){const m=G.ents.find(x=>x.mon&&x.id==(h.kst?h.by:h.lastMon));return!m?'':m.ai||!m.own?monName(m.skin||0,2).replace(/^The/,'the'):m.name||''}
/* --- someone joining in the middle of a night (host) ---
   They come in as a hunter next to living people, the ones furthest from the monster first; with nobody
   left standing, on a trail near the start. Never within 45 m of a monster, never in or by water, never
   near the rim, not inside a tree, on a rock or in a building, and not on a steep slope. */
function lateSpot(){const M=monsters().filter(alive),mD=(x,z)=>M.reduce((d,m)=>min(d,hypot(m.pos[0]-x,m.pos[2]-z)),1e9);
 const ok=(x,z,far)=>{if(rimDist(x,z)>-30||mD(x,z)<far||structAt(x,z))return false;for(const[a,b]of[[0,0],[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]])if(waterAt(x+a,z+b)!=null)return false;
  const h=terrainH(x,z);if(abs(terrainH(x+1,z)-h)>.55||abs(terrainH(x,z+1)-h)>.55||surf(x,z,h+3)>h+.15)return false;let t=0;treesNear(x,z,q=>{if(hypot(q.x-x,q.z-z)<(q.r||.4)+.9)t=1});return!t};
 const at=(x,z,yaw)=>({p:[x,terrainH(x,z),z],yaw});
 const H=hunters().filter(h=>alive(h)&&!h.kst&&h.state=='ok').sort((a,b)=>mD(b.pos[0],b.pos[2])-mD(a.pos[0],a.pos[2]));
 for(const h of H){if(mD(h.pos[0],h.pos[2])<45)continue;for(const r of[3,4.5,6.5,9])for(let k=0;k<12;k++){const a=k/12*TAU+h.id,x=h.pos[0]+cos(a)*r,z=h.pos[2]+sin(a)*r;if(ok(x,z,45))return at(x,z,atan2(h.pos[0]-x,h.pos[2]-z))}}
 for(const far of[60,45,30])for(const r of[5,14,28,50,80,120,170,220])for(let k=0;k<28;k++){const a=k/28*TAU+r,x=cos(a)*r,z=sin(a)*r;if((r<10||maskAt(x,z,0)>.35)&&ok(x,z,far))return at(x,z,atan2(-x,-z))}
 for(let i=0;i<400;i++){const a=random()*TAU,r=sqrt(random())*280,x=cos(a)*r,z=sin(a)*r;if(ok(x,z,30))return at(x,z,atan2(-x,-z))}
 return at(-4.2,0,-PI/2)}
/* a person who joined late, made the same way on every machine from {id, own, name, ap} */
function mkLate(d,p,yaw){const e=mkHunter({id:d.id,own:d.own,name:limitText(d.name,NAME_MAX),ap:cleanAp(d.ap),pos:[...p],yaw,look:yaw});headOf(e.ap);const st=e.ap.st;if(st){e.lt=null;if(st>1)e.tool={id:40000+d.id,k:st==2?'stick':'rock'}}else if(e.lt)e.lt.lit=1;
 e.pos[1]=surf(e.pos[0],e.pos[2],500);e.late=1;refreshHold(e);return e}
