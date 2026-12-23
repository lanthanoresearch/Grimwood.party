// Every foot that comes down on someone is a stomp (owner message 85), and the creature's many ways to kill
// (owner message 84: "a plethora of unique ways to die"). Node only (no browser).
//  - walking over someone lying down: every footfall whose sole (the rig's real foot) lands on their body is a
//    stomp event on them and hurts them; footfalls that land beside them do nothing
//  - walking past a body 1.5 m to the side: no stomps at all (contact, not an area)
//  - a gallop over them hurts more per footfall than a walk
//  - a leap landing on someone: 'pounce' (or the head: 'stomp')
//  - thrown into a tree: the impact hurts and can kill ('thrownTree')
//  - a scarf: a small chance the teeth catch in it at the head or neck (dropped alive, once a night)
//  - the death causes: each has its own words on the death screen, and the kill is credited to the creature
// Usage: node scripts/test-monster-stomps.mjs [seed=5]
import {bootNode} from './lib-node-game.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await bootNode({role: 'm', seed: +arg('seed', 5)});
const fails = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg) };
const DT = 1 / 60;
await g.E(`window.__NOPOST=1;for(const e of G.ents)if(e!==G.me)e.ai=null;
 /* a flat open spot, away from buildings and water */(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(Math.random()-.5)*300,z=m.pos[2]+(Math.random()-.5)*300;let s=0;for(const[a,b]of[[6,0],[-6,0],[0,6],[0,-6],[4,4],[-4,-4]])s+=abs(terrainH(x+a,z+b)-terrainH(x,z));let tr=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<9)tr++});s+=tr*3;if(waterAt(x,z)!=null||waterAt(x+6,z)!=null)s+=99;for(const[a,b]of[[0,0],[14,0],[-14,0],[0,14],[0,-14]])if(structAt(x+a,z+b))s+=99;if(s<bs){bs=s;best=[x,z]}}window.__O=best})();
 window.__reset=()=>{const m=G.me,H=hunters();Object.assign(m,{state:'ok',anim:null,vic:null,vel:[0,0,0],cd:0,stag:0,combo:0,qAtk:0,hs:0,tool:null,charge:0,life:m.maxLife,hitT:-99,ground:true});m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];m.yaw=m.look=IN.yaw=0;IN.pitch=-.1;IN.d={};IN.e={};m.rig.first=1;
  for(const h of H){Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],dz:0,bal:0,daze:0,kst:0,torn:0,headless:0,frozen:0,deadT:0,vel:[0,0,0],ground:true,by:null,grabT:0,prone:false,crouch:false,flyT:0,stun:0,fallK:null,tool:null,lt:null,hurtT:-9,scrN:0,how:null,lastMon:null,tmp:0});h.rig.rag=null;h.rig.first=1;h.pos=[__O[0]+300+h.id*7,0,__O[1]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);refreshHold(h)}};
 window.__run=(sec,f)=>{for(let i=0;i<Math.round(sec/${DT});i++){f&&f(i);T0+=${DT};__aim();logic(${DT})}};
 /* someone lying across its path, d m ahead, s m to the side; left to settle into the ground first */
 window.__lie=(h,d,s)=>{const m=G.me,f=dirOf(m.yaw),l=[f[2],0,-f[0]];h.pos=add(m.pos,add(mul(f,d),mul(l,s)));h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=m.yaw+PI/2;setState(h,'down');h.downT=60;h.stun=60;h.rig.first=1};
 /* stomp events on h, footfalls of the creature (both feet coming down) */
 window.__watch=(h)=>{const W={st:0,ff:0,hows:[]};const F=fxHook;fxHook=e=>{if(e.type=='stomp'&&e.id==h.id)W.st++;F(e)};W.off=()=>{fxHook=F};const R=G.me.rig;let was=R.ft.map(f=>f.s>=0);W.tick=()=>{R.ft.forEach((f,i)=>{const s=f.s>=0;if(was[i]&&!s)W.ff++;was[i]=s})};return W};0`);

/* 1. walking straight over someone */
const walk = (run, side) => JSON.parse(g.ev(`(()=>{__reset();const h=hunters()[0];__lie(h,3.2,${side});__run(1.2);const l0=h.life,W=__watch(h);IN.d.fwd=1;${run ? 'IN.d.run=1;' : ''}
  __run(${run ? 1.1 : 3.2},()=>W.tick());IN.d={};__run(.3);W.off();return JSON.stringify({st:W.st,ff:W.ff,hurt:+(l0-h.life).toFixed(1),state:h.state,how:h.lastHow||h.how})})()`));
const w = walk(0, 0);
console.log(`walking over someone: ${w.ff} footfalls, ${w.st} of them on the body, ${w.hurt} damage (${w.state})`);
/* (a body curled up on the ground can fit between its feet: only the feet and knuckles that land on it count) */
ok(w.st >= 1 && w.hurt > 5, 'walking over someone lying down: the feet that come down on them hurt them');
ok(w.st <= w.ff, 'never more stomps than footfalls');
const p = walk(0, 1.6);
console.log(`walking past 1.6 m to the side: ${p.st} stomps, ${p.hurt} damage`);
ok(p.st == 0 && p.hurt == 0, 'a foot that comes down beside them does nothing (contact, not an area)');
const r = walk(1, 0);
console.log(`galloping over them: ${r.st} stomps, ${r.hurt} damage`);
ok(r.st >= 1 && r.hurt / max(1, r.st) > w.hurt / max(1, w.st), 'a gallop lands harder per footfall than a walk');
function max(a, b) { return a > b ? a : b }

/* 2. a leap onto someone */
const lp = JSON.parse(g.ev(`(()=>{__reset();const h=hunters()[0];__lie(h,6.5,0);__run(1.2);const l0=h.life,W=__watch(h);const m=G.me;
  /* a leap straight at them (what holding and letting go of Jump does: 40-sim) */m.vel=[0,9.5,0];const f=dirOf(m.yaw);m.vel[0]=f[0]*6.2;m.vel[2]=f[2]*6.2;m.ground=false;m.leapT=2;
  __run(2.2,()=>W.tick());W.off();return JSON.stringify({st:W.st,hurt:+(l0-h.life).toFixed(1),state:h.state,how:h.how||h.lastHow,d:+dist(m.pos,h.pos).toFixed(2)})})()`));
console.log(`leaping onto someone: ${lp.st} stomps, ${lp.hurt} damage, ${lp.state} (${lp.how}); lands ${lp.d} m from them`);
ok(lp.st >= 1 && lp.hurt > 25 && /pounce|stomp/.test(lp.how), 'a leap that comes down on someone hurts them a lot (pounce)');

/* 3. thrown into a tree */
const tt = JSON.parse(g.ev(`(()=>{__reset();const m=G.me;let T=null;treesNear(m.pos[0]+20,m.pos[2]+20,t=>{if(!T&&t.r>.18&&t.r<.6)T=t});if(!T)return JSON.stringify({no:1});
  /* stand 5 m from the trunk, facing it, someone already in its hands */
  const a=random()*6.28;m.pos=[T.x+sin(a)*5.5,0,T.z+cos(a)*5.5];m.pos[1]=terrainH(m.pos[0],m.pos[2]);if(structAt(m.pos[0],m.pos[2]))return JSON.stringify({no:2});m.yaw=m.look=IN.yaw=atan2(T.x-m.pos[0],T.z-m.pos[2]);IN.pitch=.05;m.rig.first=1;
  const h=hunters()[0];h.life=30;h.pos=madd(m.pos,dirOf(m.yaw),1.8);h.pos[1]=terrainH(h.pos[0],h.pos[2]);__run(.4);IN.e.grab=1;__run(1.3);const held=h.state=='held';IN.e.thr=1;__run(2.2);
  return JSON.stringify({held,state:h.state,how:h.how,life:+h.life.toFixed(1),credit:h.lastMon==m.id,tr:+hypot(h.pos[0]-T.x,h.pos[2]-T.z).toFixed(2)})})()`));
if (tt.no) console.log('  (no tree to throw at)');
else {
  console.log(`thrown at a trunk 5.5 m away: held ${tt.held}; they are ${tt.state} (${tt.how || '-'}), life ${tt.life}, ${tt.tr} m from the trunk`);
  ok(tt.held && tt.state == 'dead' && tt.how == 'thrownTree' && tt.credit, 'someone thrown hard into a tree can die of it, credited to the creature');
}

/* 3b. the scarf: going for the neck or head, a small chance the teeth catch in it and they get away (gear.md) */
const sc = JSON.parse(g.ev(`(()=>{const m=G.me,h=hunters()[0],out={};
  const tries=(kv,off)=>{let n=0;for(let i=0;i<3000;i++){__reset();h.scarfT=0;h.ap={...h.ap,sc:off?0:1,hat:0,f:0};setState(m,'kill');m.vic=h.id;m.kv=kv;m.fatal=false;m.anim={n:'kill',t:2.4,len:3.7,sp:1};setState(h,'held');h.by=m.id;if(scarfSave(m,h))n++}return n/3000};
  out.neck=tries(0,0);out.ground=tries(2,0);out.none=tries(0,1);out.half=tries(1,0);
  /* a real finish at the head with the chance forced: they are dropped alive, hurt, and it cannot happen twice */
  __reset();const c0=MC.scarf;MC.scarf=1;h.scarfT=0;h.ap={...h.ap,sc:1};h.pos=madd(m.pos,dirOf(m.yaw),1.8);h.pos[1]=terrainH(h.pos[0],h.pos[2]);__run(.4);IN.e.grab=1;__run(1.3);out.held=h.state=='held';
  m.kvWant=0;IN.e.grab=1;__run(.1);out.kill=m.state=='kill';__run(4);out.after=h.state;out.life=+h.life.toFixed(1);out.mon=m.state;
  out.twice=scarfSave(Object.assign({},m,{kv:0}),h);MC.scarf=c0;m.kvWant=null;return JSON.stringify(out)})()`));
console.log(`scarf saves: at the head ${(sc.neck * 100).toFixed(1)}%, at the neck on the ground ${(sc.ground * 100).toFixed(1)}%, without a scarf ${sc.none}, tearing in half ${sc.half}; a forced save: held ${sc.held}, finishing ${sc.kill} -> ${sc.after}, life ${sc.life}, the creature ${sc.mon}`);
ok(sc.neck > .05 && sc.neck < .14 && sc.ground > .05 && sc.ground < .14, 'a scarf gives a small chance not to lose the head or the throat');
ok(sc.none == 0 && sc.half == 0, 'no scarf, or another finisher: no such chance');
ok(sc.held && sc.kill && sc.after != 'dead' && sc.after != 'held' && sc.life > 0 && sc.mon != 'kill' && !sc.twice, 'saved by the scarf: dropped alive and hurt, once a night');

/* 4. the causes */
const cs = JSON.parse(g.ev(`JSON.stringify(Object.keys(MON_DIE).concat(['mb_rock','mb_boulder','mb_axe']).map(k=>[k,DIE[k]||monDieTxt(k),isMonHow(k)]))`));
for (const [k, t] of cs) console.log(`  ${k.padEnd(11)} ${t}`);
ok(cs.length >= 20 && cs.every(c => c[1] && c[2]), `the creature kills ${cs.length} different ways, each with its own words, each credited to it`);
ok(new Set(cs.map(c => c[1])).size == cs.length, 'no two causes share the same words');
const dt = JSON.parse(g.ev(`(()=>{const h=hunters()[1];return JSON.stringify(['trample','thrownTree','mb_bar','head'].map(k=>{h.how=k;h.kb='the creature';return dieTxt(h)}))})()`));
console.log('  on the death screen: ' + dt.join(' | '));
ok(dt.every(t => / by the creature$/.test(t)), 'the death screen names who did it');
await g.close();
if (fails.length) { console.log(`${fails.length} failed`); process.exitCode = 1 } else console.log('stomps ok');
