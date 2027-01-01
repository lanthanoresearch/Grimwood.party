// There is no place where the creature cannot get you (owner messages 222, 226, 244). A person stands still at every kind of place
// people can get to and the computer's creature, 24 m away, has seen them there: does it lay hands on them, and how soon?
// Prints a table (place, time, how). node scripts/test-reach.mjs [places=silo,house] [secs=45] [seed=9] [trace=1] [jobs=2]
import {nodeSim} from './lib-node-sim.mjs';
import {spawn} from 'node:child_process';
const O = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))), SECS = +(O.secs || 45), SEED = O.seed || 9, LAND = +(O.land ?? 4);
/* each: [name, where (one of them, by number i): [x, y, z] or null, what they do there] */
const PLACES = {
  'silo roof': ['silo', `at(P,sin(1)*1.3,cos(1)*1.3,siloRoof(1.3))`], 'silo landing': ['silo', `at(P,sin(5.3)*2.98,cos(5.3)*2.98,SILO.H)`], 'silo, far edge': ['silo', `at(P,sin(2)*2.3,cos(2)*2.3,siloRoof(2.3))`],
  'silo stairs, half way': ['silo', `at(P,sin(2.2)*2.98,cos(2.2)*2.98,siloStair(2.2))`], 'silo, stairs gone': ['silo', `(carDo(P,1,1,0,2),carDo(P,2,1,0,2),carDo(P,8,1,0,2),carDo(P,16,1,0,2),at(P,sin(5.3)*2.98,cos(5.3)*2.98,SILO.H))`], 'in the silo': ['silo', `at(P,-.4,.6,.8)`],
  'barn roof': ['r:barn', `rf(P,2.2,1)`], 'barn ridge': ['r:barn', `rf(P,.1,-4)`], 'cabin roof': ['r:cabin', `rf(P,1.2,.5)`], 'house roof': ['r:house', `rf(P,-1.8,-2)`],
  'barn corner': ['r:barn', `lo(P,-3.9,-5.9,0)`], 'barn, on the hay': ['r:barn', `(q=>lo(P,q[0],q[2],q[1]+.27))(BARN_HAY.reduce((a,b)=>b[1]>a[1]?b:a))`], 'cabin corner': ['r:cabin', `lo(P,-2.2,2.6,.04)`], 'house bedroom': ['r:house', `lo(P,-3.1,-4.2,.16)`], 'house kitchen': ['r:house', `lo(P,3.1,-4.2,.16)`], 'house front room': ['r:house', `lo(P,3.1,3.9,.16)`],
  'wreck roof': ['r:wreck', `lo(P,0,-.3,1.42)`], 'pickup bed': ['pickup', `at(P,0,-1.5,.71)`], 'pickup roof': ['pickup', `at(P,0,0,1.7)`], 'tractor seat': ['tractor', `at(P,0,-.9,1.0)`, 'seat'], 'hay wagon': ['wagon', `at(P,.4,1,.97)`], 'on the wagon\'s bale': ['wagon', `at(P,-.35,-.85,1.88)`],
  'in a tent': ['r:camp', `lo(P,0,0,0)`, 'tent'], 'outhouse roof': ['outhouse', `at(P,0,0,2.4)`], 'in the outhouse': ['outhouse', `at(P,0,.1,.02)`], 'hunting stand': ['stand', `at(P,0,0,3.42)`], 'hay bale': ['hay', `at(P,0,0,1.24)`], 'wood pile': ['woodpile', `at(P,0,0,1.25)`], 'well': ['well', `at(P,0,0,.82)`],
  'behind a fence': ['fence', `at(P,0,.9,0)`], 'in the corn': ['r:field', `[P.x+2,terrainH(P.x+2,P.z+2),P.z+2]`], 'on a rock': ['rock', `[P.x,P.y+P.k[1]*.93,P.z]`], 'on a log': ['log', `(m=>[m[0],m[1]+P.r*.88,m[2]])(mix3(P.a,P.b,.5))`], 'bridge': ['span', `[P.x,P.y0,P.z]`], 'in the river': ['water', `P`], 'back of the cave': ['den', `gr(P,.1,-1.6)`], 'in the crack': ['crack', `gr(P,0,.6)`, 'lie'], 'in the cleft': ['cleft', `gr(P,0,0)`], 'up on the slabs': ['slabs', `cr(P,1.6,0)`], 'behind a crag': ['den', `gr(P,0,-7.6)`], 'on the small cave': ['crack', `cr(P,0,-.6)`], 'open ground': ['open', `P`],
};
if (O.job == null) {
  const names = Object.keys(PLACES).filter(n => !O.places || O.places.split(',').some(p => n.includes(p))), J = Math.max(1, Math.min(+(O.jobs || 2), names.length)), t0 = Date.now(), out = [];
  await Promise.all([...Array(J + 1)].map((_, j) => new Promise(res => { const p = spawn(process.execPath, [process.argv[1], ...process.argv.slice(2), ...(j == J ? ['rocks=1', 'job=0', 'of=1'] : ['job=' + j, 'of=' + J])], {stdio: ['ignore', 'pipe', 'inherit']}); let s = ''; p.stdout.on('data', d => { s += d; let i; while ((i = s.indexOf('\n')) >= 0) { const l = s.slice(0, i); s = s.slice(i + 1); if (l[0] == '{') out.push(JSON.parse(l)); else console.log(l) } }); p.on('close', c => { if (c) out.push({n: 'job ' + j, t: -1, how: 'stopped with ' + c}); res() }) })));
  out.sort((a, b) => names.indexOf(a.n) - names.indexOf(b.n)); let bad = 0;
  for (const r of out) { const good = r.none || r.t >= 0 && r.t <= SECS; if (!good) bad++; console.log(`${r.none ? '-   ' : good ? 'ok  ' : 'FAIL'} ${r.n.padEnd(24)} ${(r.none ? 'none here' : r.t < 0 ? 'not in ' + SECS + ' s' : r.t.toFixed(1) + ' s').padEnd(12)} ${r.how || ''}`) }
  console.log(`${out.length - bad} of ${out.length} in ${((Date.now() - t0) / 1000).toFixed(0)} s`, bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
}
/* (the rocks are in the land of a night as it is made now: the last job) */const ROCKY = n => /^(den|crack|arch|pillar|cleft|slabs)$/.test(PLACES[n][0]), RJ = +O.job == +O.of - 1 && O.rocks == '1';
const S = nodeSim({seed: SEED, land: LAND, ai: 1, monsters: 1, hunters: 1, rand: 5, ...(RJ ? {opt: {dens: 4, map: 1, nb: 1, land: undefined}} : {})}), E = S.ev;
if (RJ) E(`CRAGM=3;{const o={map:1,nb:1,dens:4};chunks.clear();tiles.clear();reseed(codeSeed('R'+${+SEED}));buildRegions(landOf(o),mapOf(o),objOf(o),amtLv(o,'nb'),4,4)}0`);   /* (more of the rocks than a night has: 22i) */
E(`{Mesh.prototype.build=()=>({n:1,va:0});RISK.k=0;endGame=()=>{};globalThis.__h=G.me;globalThis.__m=G.ents.find(e=>e.mon);
 const at=(P,u,w,y)=>{const[x,z]=pW(P,u,w);return[x,propY(P,u,w)+y,z]},lo=(r,u,w,y)=>{const[x,z]=toW(r,u,w);return[x,r.h+y,z]},rf=(r,u,w)=>{const[x,z]=toW(r,u,w);return[x,r.h+roofLine(HOUSE[r.t],u)+.08,z]};
 const list=k=>{if(k.startsWith('r:'))return REGL.filter(r=>r.t==k.slice(2));if(k=='rock'){const o=[];for(let x=-300;x<300;x+=24)for(let z=-300;z<300;z+=24)solids(x,z,10,c=>{for(const r of c.rocks)if(!r.st&&!o.includes(r)&&r.k[1]*.93+r.y-terrainH(r.x+2.5,r.z)>1.5&&min(r.k[0],r.k[2])>1.1)o.push(r)});return o}
  if(k=='log'){const o=[];for(let x=-300;x<300;x+=24)for(let z=-300;z<300;z+=24)solids(x,z,10,c=>{for(const l of c.clogs||c.logs)if(!o.includes(l)&&l.r>.4&&l.l>5)o.push(l)});return o}
  if(k=='span')return SPANS.filter(S=>!S.brk).map(S=>({x:S.x,z:S.z,y0:spY(S,0)+.02}));
  if(k=='water'){const o=[];for(let i=0;i<4000&&o.length<6;i++){const x=(random()-.5)*600,z=(random()-.5)*600,q=wQ(x,z);if(q&&q.d>1.6)o.push([x,terrainH(x,z)+q.d-1.4,z])}return o}
  if(k=='open'){const o=[];for(let i=0;i<400&&o.length<6;i++){const x=(random()-.5)*400,z=(random()-.5)*400;if(!structNear(x,z,40)&&!propsAt(x,z).length&&!wQ(x,z)&&hypot(...slopeAt(x,z))<.2)o.push([x,terrainH(x,z),z])}return o}
  return PROPS.filter(p=>p.k==k&&!p.off)};
 const used={};globalThis.__put=(k,f,act)=>{const L=list(k);const g=new Function('P','at','lo','rf','return 0');let i=used[k]||0,p=null;for(;i<L.length;i++){const P=L[i],q=__at[f](P,at,lo,rf);if(!q||hypot(q[0],q[2])>WORLD_R-60)continue;
   /* a spot 24 m off on open ground */let S=null;for(let j=0;j<24&&!S;j++){const a=j*2.4+1,x=q[0]+sin(a)*24,z=q[2]+cos(a)*24,y=terrainH(x,z);if(abs(y-terrainH(q[0],q[2]))>6||structAt(x,z)&&HOUSE[structAt(x,z).t]||wQ(x,z)&&wQ(x,z).d>.4||hypot(collide([x,y,z],.8)[0]-x)>.01)continue;S=[x,y,z]}if(!S)continue;p=q;i++;
   const e=__h,m=__m;/* every run begins at the same hour: whatever still counts from the last one is over */for(const o of[e,m])for(const k in o)if(typeof o[k]=='number'&&o[k]>199&&!/pos|life/i.test(k))o[k]=-99;G.t=250;Object.assign(e,{pos:[...q],vel:[0,0,0],wv:[0,0],state:'ok',st:0,life:100,en:enMax(e),tired:false,ov:null,anim:null,act:null,use:null,dis:0,getup:0,stum:0,bal:0,fl:0,ground:true,crouch:false,prone:false,jp:0,land:0,tool:null,down:0,seat:null,inT:null,by:null,grabT:0,flyT:0,stun:0,dz:0,hurtT:-99,helm:null,lastHow:null,lastMon:null,frozen:0,deadT:0});e.limb.fill(100);e.brk=[0,0,0,0];e.wound&&e.wound.fill(0);
   if(act=='lie'){e.prone=true;e.crouch=true;if(CRAG[k]){e.pr0=true;e.und=1;e.lieS=null}}if(act=='tent'){e.prone=true;e.crouch=true;e.inT=P}if(act=='seat'){const c=cos(P.yaw),n=sin(P.yaw);const s=PT[P.k].seats[0];e.seat=seatNear(e.pos,2)}
   Object.assign(m,{pos:S,vel:[0,0,0],wv:[0,0],state:'ok',st:0,life:m.maxLife,anim:null,cd:0,stag:0,slow:0,charge:0,tool:null,vic:null,tree:null,climb:0,ate:0,hitT:-99,pain:0,downT:0,leapT:0,combo:0,qAtk:0,rfIn:null,hurt:0,ground:true,blocked:0,down:0});m.ai=mkMonAI(0);m.ai.rest=0;m.yaw=m.look=atan2(q[0]-S[0],q[2]-S[2]);m.ai.I=null;m.ai.wy=m.look;G.items.length=0;break}
  used[k]=i;return p};0}`);
E(`globalThis.__at={${Object.entries(PLACES).map(([n, p]) => JSON.stringify(n) + `:(P,at,lo,rf,gr=(P,u,w)=>{const[x,z]=pW(P,u,w);return[x,terrainH(x,z),z]},cr=(P,u,w)=>{const[x,z]=pW(P,u,w),t=cragTop(cragField(P.k),u,w,20);return t==null?null:[x,P.y+t+.02,z]})=>(${p[1]})`).join(',')}};0`);
E(`globalThis.__run=(secs,tr)=>{const h=__h,m=__m,p0=[...h.pos];let how='',t=0,log=[],last='',st='',up=0,near=99;const add_=s=>{if(s!=st){st=s;log.push((t/30).toFixed(1)+' '+s)}};
  for(;t<secs*30;t++){G.winner=null;G.phase='play';const K=m.ai.know.get(h.id);if(K&&t%15==0){K.p=[...h.pos];K.v=[0,0,0];K.t=G.t;K.q=2;K.m=1.6}
   simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,pitch:0}});if(dist(m.pos,h.pos)<14||t%4==0)m.rig.update(m,1/30,surf);if(t%8==0)h.rig.update(h,1/30,surf);
   up=max(up,m.pos[1]-terrainH(m.pos[0],m.pos[2]));near=min(near,dist(m.pos,h.pos));if(tr>1&&m.anim&&t%4==0)log.push('['+m.anim.t.toFixed(2)+' r'+dist2(m.pos,h.pos).toFixed(1)+' off'+wrapA(atan2(h.pos[0]-m.pos[0],h.pos[2]-m.pos[2])-m.yaw).toFixed(2)+' tch'+(monCanTouch(m,h)?1:0)+' h'+(m.anim.hits||'')+']');if(tr)add_(m.ai.mode+' '+(m.ai.why||'')+' '+m.state+' '+(m.anim?m.anim.n:'')+(tr>1?' d'+dist2(m.pos,h.pos).toFixed(0)+' y'+(m.pos[1]-h.pos[1]).toFixed(1):''));
   if(h.state!='ok'&&h.state!='held'&&h.life>=100&&near>7){/* (slipped off by themselves) */Object.assign(h,{state:'ok',pos:[...p0],vel:[0,0,0],ground:true,st:0})}if(h.state=='held'){how='grabbed';break}if(h.life<100||h.state!='ok'&&h.state!='crawl'){how=h.lastMon!=null&&h.lastHow!='fell'?h.lastHow:'brought down'+(h.lastHow?' ('+h.lastHow+')':'');break}}
  return{t:how?t/30:-1,how:how||'came within '+near.toFixed(1)+' m, up to '+up.toFixed(1)+' m, last: '+m.ai.mode+' '+(m.ai.why||''),log}};0`);
const names = Object.keys(PLACES).filter(n => !O.places || O.places.split(',').some(p => n.includes(p))).filter(n => ROCKY(n) == (O.rocks == '1')).filter((_, i) => i % +O.of == +O.job);
for (const n of names) {
  const [k, , act] = PLACES[n], p = S.json(`__put(${JSON.stringify(k)},${JSON.stringify(n)},${JSON.stringify(act || '')})`); if (!p) { console.log(JSON.stringify({n, none: 1})); continue }
  const c0 = process.cpuUsage().user, r = S.json(`__run(${SECS},${+(O.trace || 0)})`); if (O.trace) console.log(`   ${n}: ` + r.log.join(' | ')); delete r.log; console.log(JSON.stringify({n, ...r, c: (process.cpuUsage().user - c0) / 1e6}));
}
/* and the silo's roof does not carry it: down it goes, with whoever is up there; the grain keeps them alive; and the creature finds its way out */
if (+O.job == 0 && O.rocks != '1' && (!O.places || 'cave-in'.includes(O.places))) {
  const r = S.json(`(()=>{const P=SILOS[0],h=__h,m=__m;__put('open','open ground','');/* it has been up a tree before: that once kept every roof whole for the rest of the night */m.tree={x:0,z:0,y:0,r:.5,H:9};m.climb=0;
    const at=(a,r)=>{const[x,z]=pW(P,sin(a)*r,cos(a)*r);return[x,P.y+siloRoof(r)+.02,z]};h.pos=at(1,1.6);m.pos=at(4,1.4);for(const e of[h,m]){e.vel=[0,0,0];e.ground=true}const loc=e=>{const[u,w]=pL(P,e.pos[0],e.pos[2]);return[hypot(u,w),e.pos[1]-P.y]};
    const ai=monAI;monAI=(m,A,I)=>{I.mx=I.mz=0};let c=-1;const stp=()=>{G.winner=null;G.phase='play';simStep(1/30,{[h.id]:{...IDLE,yaw:0,pitch:0}});m.rig.update(m,1/30,surf);h.rig.update(h,1/30,surf)};
    for(let t=0;t<150;t++){stp();if(c<0&&carG(P)&4)c=t/30}const H=loc(h),M=loc(m),life=h.life,back=(JSON.parse(JSON.stringify(carPack())).find(c=>c[0]===P.id)||[0,0])[1];monAI=ai;const[x,z_]=pW(P,-9,-9);Object.assign(h,{pos:[x,terrainH(x,z_),z_],vel:[0,0,0],state:'ok',life:100});m.ai=mkMonAI(0);m.ai.rest=0;let out=-1;
    for(let t=0;t<900&&out<0;t++){const K=m.ai.know.get(h.id);if(K&&t%15==0){K.p=[...h.pos];K.v=[0,0,0];K.t=G.t;K.q=2;K.m=1.6}stp();if(loc(m)[0]>5)out=t/30}return{c,H,M,life,out,back}})()`);
  console.log(JSON.stringify({n: 'cave-in', t: r.c > 0 && r.H[1] < 1.5 && r.M[1] < 1.5 && r.life > 0 && r.life < 95 && r.out > 0 && r.back & 4 ? r.c : -1, how: `the roof gives after ${r.c.toFixed(1)} s, the creature at ${r.M[1].toFixed(1)} m, the person at ${r.H[1].toFixed(1)} m with ${r.life.toFixed(0)} left; out again after ${r.out.toFixed(1)} s; guests told: ${!!(r.back & 4)}`}));
}
/* and no hanging back: nothing is told to it here; it is rested out for 40 s yet (as early in a night), somebody alone with a torch stands 40 m off:
   once it has seen them it stalks for a moment and then comes */
if (+O.job == Math.min(1, +O.of - 1) && O.rocks != '1' && (!O.places || 'hanging back'.includes(O.places))) {
  const L = []; for (let i = 0; i < 3; i++) L.push(S.json(`(()=>{const h=__h,m=__m;__put('open','open ground','');const a=random()*TAU;m.pos=[h.pos[0]+sin(a)*36,0,h.pos[2]+cos(a)*36];m.pos[1]=terrainH(m.pos[0],m.pos[2]);h.look=h.yaw=a+PI*.7;h.lt={id:G.nid++,k:'torch',lit:1,fuel:999};refreshHold(h);m.ai=mkMonAI(0);m.ai.rest=40;let s0=-1,t=0;
    for(;t<2700;t++){G.winner=null;G.phase='play';simStep(1/30,{[h.id]:{...IDLE,yaw:h.look,pitch:0}});if(dist(m.pos,h.pos)<14||t%4==0)m.rig.update(m,1/30,surf);if(t%8==0)h.rig.update(h,1/30,surf);const K=m.ai.know.get(h.id);if(s0<0&&K&&K.q==2)s0=t;if(h.state!='ok'||h.life<100)break}h.lt=null;return s0<0?-1:(t-s0)/30})()`));
  const seen = L.filter(x => x >= 0), mean = seen.reduce((a, b) => a + b, 0) / Math.max(1, seen.length);
  console.log(JSON.stringify({n: 'hanging back', t: seen.length && mean < 22 ? mean : -1, how: `from seeing somebody to laying hands on them: ${L.map(x => x < 0 ? 'not seen' : x.toFixed(0) + ' s').join(', ')}`}));
}
process.exit(0);
