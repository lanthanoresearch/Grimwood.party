// Everything a person does with their hands that takes time (docs/work/doing-things.md), one entry each: how to set it up in a running
// night (lib-gp or lib-node-game), and what to hold. Used by shots-doing.mjs (pictures) and test-doing.mjs (numbers).
//   await prepare(g)                 once: the others out of the way, a flat clear spot, helpers on window (DG)
//   await g.E(`DG.start('decoy')`)   sets one up; then DG.step(dt) for every step, DG.u() is how far it is (0..1, 2: over)
// opt: {ap: look fields, lt: 'torch'|'flash'|null, slope: 1, crouch: 1, left: 1 (only the left arm), fp: 1}
export const NAMES = ['decoy', 'fire', 'firetorch', 'feed', 'kindle', 'relight', 'lightit', 'tieleg', 'tiearm', 'medself', 'treatleg', 'treatarm', 'treatdown', 'med', 'help', 'tag', 'search', 'searchlow', 'fix', 'radio', 'line', 'valve', 'dig', 'beacon', 'engine', 'call', 'tent', 'take', 'takehigh', 'takebelt', 'takeback', 'load', 'give', 'recv', 'drop', 'snuff', 'swapbelt', 'swapback', 'ask', 'team', 'flare', 'goggles', 'branch', 'sit', 'throw'];
export async function prepare(g) {
  await g.E(`{
  const DG=window.DG={};endGame=()=>{};
  DG.spot=(slope,n0=0)=>{for(let i=n0;i<9000;i++){const a=i*2.4,r=40+i*.05,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null||structNear(x,z,14))continue;{let dr=0;for(let j=0;j<8;j++)dr=max(dr,abs(terrainH(x+sin(j*PI/4)*3,z+cos(j*PI/4)*3)-terrainH(x,z)));if(!slope&&dr>.45)continue}/* (not on the lip of a ditch) */const s=lootSlope(x,z);if(slope?s<.26||s>.42:s>.10)continue;let k=1;for(let j=0;j<40&&k;j++){const q=[x+sin(j)*(j%5)*.6,0,z+cos(j)*(j%5)*.6];q[1]=terrainH(q[0],q[2]);const c=[...q];collide(c,.5);if(hypot(c[0]-q[0],c[2]-q[2])>.01||abs(surf(q[0],q[2],q[1]+.6)-q[1])>.03)k=0;if(j%5==0&&looseFor({pos:q,look:0,yaw:0,state:'ok'},.6))k=0}if(k)return[x,terrainH(x,z),z]}return null};
  DG.B0=DG.spot(0);DG.B1=DG.spot(1);
  DG.h=G.me;DG.f=G.ents.find(e=>!e.mon&&e!==G.me);
  DG.away=()=>{let i=0;for(const e of G.ents)if(e!==G.me){if(!e.mon&&(e.state!='ok'||e.use)){DG.fresh(e,e.pos,0);e.gib=e.out=null;e.tagK=null;e.rig.rag=null}e.ai=null;const x=150+4*i++;e.pos=[x,terrainH(x,-150),-150];e.vel=[0,0,0]}};
  DG.fresh=(e,p,yaw)=>{e.state='ok';e.st=0;e.life=100;e.wound=[0,0,0,0];e.bnd=null;e.limb=[1,1,1,1];e.pos=[...p];e.vel=[0,0,0];e.wv=[0,0];e.yaw=e.look=yaw;e.pitch=0;e.lt=null;e.tool=null;e.wt=null;e.back=null;e.fh=null;e.hip=[];e.nvg=e.helm=null;e.pk={med:0,rv:0,sg:0,tq:0,fkit:0};e.use=e.act=e.anim=e.brb=e.seat=null;e.useP=null;e.usedE=0;e.dis=0;e.cd=0;e.bal=0;e.dz=0;e.belt=1;e.sleeve=1;e.stum=0;e.ground=true;e.en=100;e.helpBy=null;e.lie=null;e.fpv=0;e.crouch=e.prone=false;e.ask=null;e.asking=0;e.fnd=null;e.frozen=0;e.rig=new Rig(0);refreshHold(e)};
  /* a real place with something to do at it */
  DG.place=(...T)=>REGL.filter(r=>T.includes(r.t)&&r.S&&rimDist(r.x,r.z)<-60).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];
  DG.task=(k,T,o)=>{const r=DG.place(...T);if(!r)return null;const x=placeTk(k,r,o);G.setup.mode='obj';G.mp={S:[{k,T:[x],need:1,say:''}],P:[],rnd:Math.random,seed:G.setup.seed};G.md.st=0;G.md.d=[];return x};
  /* stand off p on the free side of it, looking at it */
  DG.by=(p,d)=>{let b=null,bd=9;for(let i=0;i<48;i++){const a=i/48*TAU,q=[p[0]+sin(a)*d,p[1],p[2]+cos(a)*d];q[1]=surf(q[0],q[2],p[1]+.3);const c=[...q];collide(c,.32);const m=hypot(c[0]-q[0],c[2]-q[2])*4+abs(q[1]-p[1]+.6)+(los(add(q,[0,1.4,0]),add(p,[0,.1,0]))?0:3);if(m<bd){bd=m;b=q}}const y=atan2(p[0]-b[0],p[2]-b[2]);return[b,y]};
  const it=(k,o={})=>({id:G.nid++,k,...o});DG.it=it;
  const lay=(k,p,o={})=>{const x=it(k,{p:[...p],yaw:.6,fly:0,v:[0,0,0],...o});G.items.push(x);return x};
  const S=DG.S={
   decoy:(h,f,B)=>{h.tool=it('decoy',{o:1})},
   fire:(h)=>{h.wt=it('stick',{vr:3});h.tool=it('fkit',{o:1});h.pk.fkit=3},
   firetorch:(h)=>{h.lt=it('torch',{lit:1,fuel:200});h.tool=it('stick',{vr:3})},
   feed:(h,f,B)=>{h.tool=it('stick',{vr:3});const q=mfLight(DG.gr([B[0]+sin(h.yaw)*1.15,0,B[2]+cos(h.yaw)*1.15]),1);q.t0=G.t-20;DG.F=q},
   kindle:(h)=>{const r=REGL.filter(r=>r.t=='camp').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];r.lit=null;r.cold=1;h.lt=it('torch',{lit:1,fuel:200});DG.at(h,fireP(r),1.35)},
   relight:(h,f,B)=>{S.feed(h,f,B);h.tool=null;h.lt=it('torch',{lit:0,fuel:100})},
   lightit:(h,f,B)=>{h.lt=it('torch',{lit:1,fuel:200});lay('torch',DG.gr([B[0]+sin(h.yaw)*1.05,.04,B[2]+cos(h.yaw)*1.05]),{lit:0,fuel:90,d:[1,0,0]})},
   tieleg:(h)=>{h.wound=[0,0,1,0];h.pk.tq=1;DG.key='bind'},
   tiearm:(h)=>{h.wound=[1,0,0,0];DG.key='bind'},
   medself:(h)=>{h.wound=[0,0,0,1];h.pk.med=1;DG.key='bind'},
   treatleg:(h,f,B)=>{DG.friend(h,f,.85);f.wound=[0,0,1,0];h.pk.tq=1},
   treatarm:(h,f,B)=>{DG.friend(h,f,.8);f.wound=[0,1,0,0]},
   treatdown:(h,f,B)=>{DG.friend(h,f,.95);f.wound=[0,0,0,1];f.limb=[1,1,1,0];f.cut=[0,0,0,1];h.pk.tq=1;setState(f,'crawl');f.yaw=f.look=h.yaw+PI/2},
   med:(h,f,B)=>{DG.friend(h,f,.85);f.wound=[0,0,0,1];h.pk.med=1},
   help:(h,f,B)=>{DG.friend(h,f,1.0);f.yaw=f.look=h.yaw+PI/2;fall(f,'trip');DG.wait=70},
   tag:(h,f,B)=>{DG.friend(h,f,1.0);f.yaw=f.look=h.yaw+PI/2;killH(f,'bled');DG.wait=110},
   search:(h)=>DG.do(h,DG.task('search',['cabin','house'],{t:3.2,has:1})),
   searchlow:(h)=>DG.do(h,DG.task('search',['camp'],{t:3.2,has:1})),
   fix:(h)=>DG.do(h,DG.task('fix',['barn'],{t:8,w:'fix the generator'})),
   valve:(h)=>DG.do(h,DG.task('fix',['cabin'],{t:8,w:'close the gas valve'})),
   line:(h)=>DG.do(h,DG.task('fix',['lamp'],{t:8,w:'mend the telephone line'})),
   radio:(h)=>DG.do(h,DG.task('fix',['house'],{t:7,w:'fit the fuses into the radio'})),
   dig:(h,f,B)=>DG.wood(h,'dig up the box'),
   beacon:(h,f,B)=>DG.wood(h,'start the beacon'),
   engine:(h)=>DG.do(h,DG.task('call',['wreck'],{t:4,w:'start the engine',loud:1,eng:1})),
   call:(h)=>DG.do(h,DG.task('call',['cabin'],{t:5,w:'call for help',loud:1})),
   tent:(h)=>{const r=REGL.filter(r=>r.t=='camp').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];tentSet(r,0);r.ct=null;tentDown(r,1,{vel:[1,0,.3]},.5,0);const q=toW(r,-1.75,.2);h.pos=[q[0],surf(q[0],q[1],r.h+1),q[1]];h.yaw=h.look=atan2(r.x-q[0],r.z-q[1]);DG.wait=60},
   take:(h,f,B)=>{const p=DG.gr([B[0]+sin(h.yaw)*.75,.03,B[2]+cos(h.yaw)*.75]);lay('revolver',p,{ammo:3,d:[1,0,0]})},
   takehigh:(h,f,B)=>{const p=DG.gr([B[0]+sin(h.yaw)*.6,.95,B[2]+cos(h.yaw)*.6]);lay('med',p)},
   takebelt:(h,f,B)=>{const p=DG.gr([B[0]+sin(h.yaw)*.75,.03,B[2]+cos(h.yaw)*.75]);lay('tq',p)},
   takeback:(h,f,B)=>{h.tool=it('axe');const p=DG.gr([B[0]+sin(h.yaw)*.75,.05,B[2]+cos(h.yaw)*.75]);lay('shotgun',p,{ammo:1,d:[1,0,0]})},
   load:(h,f,B)=>{h.tool=it('shotgun',{ammo:0});const p=DG.gr([B[0]+sin(h.yaw)*.75,.03,B[2]+cos(h.yaw)*.75]);lay('shells',p,{n:4})},
   give:(h,f,B)=>{DG.friend(h,f,1.0);h.lt=it('torch',{lit:1,fuel:200});askHand0(h,f)},
   recv:(h,f,B)=>{DG.friend(h,f,1.0);f.lt=it('torch',{lit:1,fuel:200});askHand0(f,h)},
   drop:(h)=>{h.tool=it('axe');DG.tap='g'},
   snuff:(h)=>{h.lt=it('torch',{lit:1,fuel:200});DG.tap='f'},
   swapbelt:(h)=>{h.hip=[it('revolver',{ammo:3})];DG.tap='sh';DG.tapv=()=>beltCode('revolver')},
   swapback:(h)=>{h.back=it('shotgun',{ammo:2});DG.tap='sb'},
   ask:(h,f)=>{DG.friend(h,f,1.1);DG.frz=f;f.lt=it('torch',{lit:1,fuel:200})},
   team:(h,f)=>{DG.friend(h,f,1.1);f.ai=f.ai||mkHumAI(f.id);DG.frz=f},
   flare:(h)=>{h.pk.hf=2;DG.tap='hk'},
   goggles:(h)=>{h.nvg=it('nvg',{up:1});DG.tap='q'},
   branch:(h)=>{let b=null,q=null;for(let i=0;i<400&&!b;i++){const a=i*2.4,r=20+i*.4,p=[cos(a)*r,0,sin(a)*r];p[1]=terrainH(p[0],p[2]);if(waterAt(p[0],p[2])!=null)continue;h.pos=[...p];b=branchFor(h)}if(b)h.yaw=h.look=atan2(b.pos[0]-h.pos[0],b.pos[2]-h.pos[2])},
   sit:(h)=>{for(const r of REGL){if(!r.S)continue;/* (only a place has a height) */for(let a=0;a<12;a++)for(const d of[1.5,2.5,3.5]){const p=[r.x+sin(a)*d,r.h,r.z+cos(a)*d],s=seatNear(p,1.3);if(s){h.pos=[...p];h.yaw=h.look=atan2(s[0]-p[0],s[2]-p[2]);return}}}},
   throw:(h)=>{h.tool=it('rock',{vr:7});DG.tap='thr'},
  };
  globalThis.askHand0=(a,b)=>{const mid=[(a.pos[0]+b.pos[0])/2,a.pos[1]+1.12,(a.pos[2]+b.pos[2])/2];b.ask=null;refreshHold(a);refreshHold(b);DG.gv=()=>{a.act={k:'give',t:0,len:.9,p:mid,w:handOfSlot(a,'lt'),sl:'lt',to:b.id};b.act={k:'recv',t:0,len:.9,p:mid,w:okL(b,0)?0:1}}};
  DG.gr=p=>[p[0],terrainH(p[0],p[2])+p[1],p[2]];
  DG.at=(h,p,d)=>{const[q,y]=DG.by(p,d);h.pos=q;h.yaw=h.look=y};
  DG.wood=(h,w)=>{const p=[...DG.spot(0,40)];p[1]+=.1;const x=tk('fix',p,'the clearing',{t:8,w});G.setup.mode='obj';G.mp={S:[{k:'fix',T:[x],need:1,say:''}],P:[],rnd:Math.random,seed:G.setup.seed};G.md.st=0;G.md.d=[];DG.do(h,x)};
  DG.do=(h,x)=>{if(x)DG.at(h,x.p,.95)};
  DG.friend=(h,f,d)=>{const p=DG.gr([h.pos[0]+sin(h.yaw)*d,0,h.pos[2]+cos(h.yaw)*d]);DG.fresh(f,p,h.yaw+PI);if(DG.o.fap)f.ap=cleanAp({...AP0,...DG.o.fap})};
  DG.start=(n,o={})=>{DG.o=o;DG.n=n;DG.key='act';DG.tap=null;DG.tapv=null;DG.gv=null;DG.wait=0;DG.frz=null;DG.on=0;DG.end=0;DG.seen=0;mfAll().length=0;G.items.length=0;DG.away();IN.d={};IN.e={};IN.st=o.crouch?1:0;
   const h=DG.h=G.me;DG.ap0=DG.ap0||h.ap;h.ap=o.ap?cleanAp({...AP0,...o.ap}):DG.ap0;DG.fresh(h,o.slope?DG.B1:DG.B0,o.yaw??.3);if(G.mp)G.mp.S=[];S[n](h,DG.f,h.pos);
   if(o.lt&&!h.lt&&!h.tool&&!h.wt||o.lt&&n=='decoy')h.lt=it(o.lt,{lit:1,fuel:200});if(o.gun&&!h.tool)h.tool=it(o.gun,{ammo:0});if(o.left){h.limb=[1,0,1,1];h.cut=[0,1,0,0]}refreshHold(h);if(DG.f)refreshHold(DG.f);
   IN.yaw=h.look;IN.pitch=o.pitch??-.35;h.pitch=IN.pitch;CAMV.bp=null;S_fp(o.fp);
   for(let i=0;i<8+DG.wait;i++)DG.raw(1/30,0);/* (where the fall has left them: one goes up to them and looks at them) */if(n=='help'||n=='tag'){const p=DG.f.rig.w[n=='tag'?'che':'pel'];DG.at(h,p,.9);IN.yaw=h.look;for(let i=0;i<20;i++)DG.raw(1/30,0)}DG.t0=G.t;return DG.what()};
  globalThis.S_fp=v=>{try{globalThis.__fp=!!v;S0.fp=!!v}catch(e){}};
  DG.what=()=>{const h=G.me,x=interact(h);return JSON.stringify([h.state,x&&x.a,x&&x.s])};
  DG.raw=(dt,hold)=>{const h=G.me;for(const k of['act','bind'])IN.d[k]=hold&&DG.key==k?1:0;IN.an=1;if(DG.frz){DG.frz.vel=[0,0,0];const p=[...DG.frz.pos];const a=DG.frz.ai;DG.frz.ai=a;T0+=dt;__aim();if(DG.o.fp)camFor(h,dt);logic(dt);DG.frz.pos=p;DG.frz.vel=[0,0,0]}else{T0+=dt;__aim();if(DG.o.fp)camFor(h,dt);logic(dt)}};
  DG.busy=()=>{const h=G.me;return h.use||h.act||h.anim||h.brb||(h.rig.DO&&h.rig.DO.ge?h.rig.DO.ge:null)};
  /* one step; the tap (a key pressed once) goes in on the first */
  DG.step=(dt,rel)=>{if(!DG.on){DG.on=1;if(DG.tap)IN.e[DG.tap]=DG.tapv?DG.tapv():1;if(DG.gv)DG.gv()}DG.raw(dt,DG.end||rel?0:1);const b=DG.busy();if(b){DG.seen=1;DG.len=b.len}else if(DG.seen&&!DG.end&&!rel&&G.t-DG.t0>.05)DG.end=G.t};
  DG.u=()=>{const b=DG.busy();if(DG.end)return 2;if(!b)return 0;if(b===G.me.brb)return b.ph<2?.02*b.ph:clamp(b.t/b.len);return clamp(b.t/(b.k=='help'?2.6:b.len||1))};
  }0`);
  /* the settings object is called S in the game: the list above hides it, so it is handed over */
  await g.E(`globalThis.S0=S;0`);
}
