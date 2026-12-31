// The creature's blows and grabs as a player plays them (docs/work/monster-combat.md), logic only (no browser unless
// browser=1). Each case puts hunters in front of the creature, presses the buttons a player would, and checks:
//  - swipe: one claw sweeps the arc and hits EVERY standing person it passes through (a giant beast), the third of a
//    combo hits harder; people lying down are under the claws
//  - smash (attack held): hits everyone round where the fists land, people on the ground too
//  - barge (attack at a gallop): knocks aside everyone in its path
//  - stomp (attack at someone on the ground): steps in, the sole comes down on the body (rig foot within reach of
//    their body) and hurts them
//  - grab (its own button): lifts them; while held their chest stays between its hands every frame; an unarmed
//    victim never hurts it; slam, throw (they fly) and finish (they die, the body stays at its hands, nothing
//    appears far away) all work; drop lets them go
//  - an armed victim's struggle is the only thing that can hurt it while it holds someone
// Usage: node scripts/test-monster-combat.mjs [seed=5] [browser=1]
import {bootNode} from './lib-node-game.mjs';
import {boot as bootB} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = arg('browser', '') ? await bootB({out: '.shots-gp/combat', role: 'm', w: 320, h: 200, seed: +arg('seed', 5)}) : await bootNode({role: 'm', seed: +arg('seed', 5)});
const fails = [];
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fails.push(msg) };
const DT = 1 / 60;
await g.E(`window.__NOPOST=1;for(const e of G.ents)if(e!==G.me)e.ai=null;
 /* a flat open spot */(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(Math.random()-.5)*300,z=m.pos[2]+(Math.random()-.5)*300;let s=0;for(const[a,b]of[[6,0],[-6,0],[0,6],[0,-6],[4,4],[-4,-4]])s+=abs(terrainH(x+a,z+b)-terrainH(x,z));let tr=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<9)tr++});s+=tr*3;if(waterAt(x,z)!=null||waterAt(x+6,z)!=null)s+=99;/* no building within reach of a throw */for(const[a,b]of[[0,0],[14,0],[-14,0],[0,14],[0,-14]])if(structAt(x+a,z+b))s+=99;if(s<bs){bs=s;best=[x,z]}}window.__O=best})();
 window.__reset=()=>{const m=G.me,H=hunters();Object.assign(m,{state:'ok',anim:null,vic:null,vel:[0,0,0],cd:0,stag:0,combo:0,qAtk:0,hs:0,tool:null,charge:0,life:m.maxLife,hitT:-99});m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];m.yaw=m.look=IN.yaw=0;IN.pitch=-.1;IN.d={};IN.e={};
  for(const h of H){Object.assign(h,{state:'ok',st:0,life:maxLife(h),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],dz:0,bal:0,daze:0,kst:0,torn:0,headless:0,frozen:0,deadT:0,vel:[0,0,0],ground:true,by:null,grabT:0,prone:false,crouch:false,flyT:0,stun:0,fallK:null,tool:null,lt:null,hurtT:-9,scrN:0});h.rig.rag=null;h.rig.first=1;h.pos=[__O[0]+300+h.id*7,0,__O[1]];h.pos[1]=terrainH(h.pos[0],h.pos[2]);refreshHold(h)}};
 /* someone at distance d, bearing a (radians, + to the creature's left), facing it */
 window.__put=(h,d,a)=>{const m=G.me,f=dirOf(m.yaw),l=[f[2],0,-f[0]];h.pos=add(m.pos,add(mul(f,d*cos(a)),mul(l,d*sin(a))));h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=atan2(m.pos[0]-h.pos[0],m.pos[2]-h.pos[2]);h.vel=[0,0,0];h.rig.first=1};
 window.__run=(sec,f)=>{for(let i=0;i<Math.round(sec/${DT});i++){f&&f(i);T0+=${DT};__aim();logic(${DT})}};
 window.__hurt=()=>hunters().map(h=>maxLife(h)-h.life);0`);

/* 1. a swipe through three people standing together */
const sw = await g.E(`(()=>{__reset();const H=hunters().slice(0,3);__put(H[0],2.1,.55);__put(H[1],2.3,0);__put(H[2],2.1,-.55);__run(.3);
 const l0=H.map(h=>h.life);IN.e.atk=1;__run(1.1);return JSON.stringify({hurt:H.map((h,i)=>+(l0[i]-h.life).toFixed(1)),st:H.map(h=>h.state),mlife:G.me.maxLife-G.me.life})})()`).then(JSON.parse);
console.log(`swipe through three: damage ${sw.hurt.join(', ')}; states ${sw.st.join(', ')}`);
ok(sw.hurt.every(d => d > 5), 'one swipe hits everyone standing in its arc');
/* the combo: three presses */
/* each swipe knocks them down (and someone lying in front gets stomped), so they are stood back up before the next press */
const cb = await g.E(`(()=>{__reset();const h=hunters()[0];h.ai=null;const out=[];const up=()=>{Object.assign(h,{state:'ok',life:maxLife(h),dz:0,stun:0,fallK:null,bal:0});h.rig.rag=null;__put(h,2.2,0)};
 /* a press, the blow lands (.6 s), they are stood back up in front of it and the next press comes in the combo window */
 up();__run(.2);for(let k=0;k<3;k++){up();const l0=h.life;IN.e.atk=1;let v=0;__run(.62,i=>{const a=G.me.anim;if(a&&a.n=='claw'&&a.v&&a.t<.2)v=a.v});out.push([v,+(l0-h.life).toFixed(1)])}return JSON.stringify(out)})()`).then(JSON.parse);
console.log(`combo: ${cb.map(c => 'swipe ' + c[0] + ': ' + c[1]).join(', ')}`);
ok(cb.map(c => c[0]).join() == '1,2,3' && cb[2][1] > (process.env.MK == 'p' ? 1.15 * Math.max(cb[0][1], cb[1][1]) : 30), 'presses chain into the combo, and its last blow hits harder');
/* someone lying down is under the swing */
const ly = await g.E(`(()=>{__reset();const h=hunters()[0];__put(h,2,0);setState(h,'down');h.downT=9;__run(.3);const l0=h.life;IN.e.atk=1;__run(1.1);return [G.me.anim?G.me.anim.n:'-',+(l0-h.life).toFixed(1)]})()`);
console.log(`attack at someone lying in front: ${ly[1]} damage`);

/* 2. the smash: attack held */
const sm = await g.E(`(()=>{__reset();const H=hunters().slice(0,3);__put(H[0],2.0,.3);__put(H[1],2.6,-.4);__put(H[2],2.2,.7);setState(H[2],'down');H[2].downT=9;__run(.3);const l0=H.map(h=>h.life);
 IN.e.atk=1;IN.d.atkh=1;let n='';__run(1.2,i=>{if(G.me.anim&&G.me.anim.n=='smash')n='smash'});IN.d.atkh=0;__run(1.2);return JSON.stringify({n,hurt:H.map((h,i)=>+(l0[i]-h.life).toFixed(1))})})()`).then(JSON.parse);
console.log(`smash (held): ${sm.n || 'none'}; damage ${sm.hurt.join(', ')}`);
ok(sm.n == 'smash' && sm.hurt.every(d => d > 15), 'holding attack winds up a smash that hits everyone round it, the one on the ground too');

/* 3. the barge: attack at a gallop */
const bg = await g.E(`(()=>{__reset();const H=hunters().slice(0,2);IN.d.fwd=1;IN.d.run=1;let n='';__run(.9);/* two people in its path, one behind the other */__put(H[0],2.6,.06);__put(H[1],3.6,-.05);const l0=H.map(h=>h.life);IN.e.atk=1;__run(1.2,i=>{if(G.me.anim&&G.me.anim.n=='barge')n='barge'});IN.d={};__run(.5);return JSON.stringify({n,hurt:H.map((h,i)=>+(l0[i]-h.life).toFixed(1)),st:H.map(h=>h.state)})})()`).then(JSON.parse);
console.log(`barge: ${bg.n || 'none'}; damage ${bg.hurt.join(', ')}; ${bg.st.join(', ')}`);
if (process.env.MK == 'p') ok(bg.n == 'barge' && bg.hurt.some(d => d > 10), 'attack at a run springs on one of them and takes them down (46e)');
else ok(bg.n == 'barge' && bg.hurt.every(d => d > 10), 'attack at a gallop barges through everyone in the way');

/* 4. the stomp */
const st = await g.E(`(()=>{__reset();const h=hunters()[0];__put(h,2.4,.2);setState(h,'down');h.downT=30;__run(1.2);const l0=h.life;IN.e.atk=1;let n='',fd=9;
 __run(1.1,i=>{const a=G.me.anim;if(a&&a.n=='stomp'){n='stomp';if(a.t>.42&&a.t<.7){const W=G.me.rig.w,P=h.rig.w,c=mix3(P.pel,P.che,.45);/* (the Pale One: its hands, 46e) */for(const s of isPale(G.me)?[W.haL,W.haR]:[W['ba'+(a.leg?'R':'L')]])fd=min(fd,hypot(s[0]-c[0],s[2]-c[2]))}}});return JSON.stringify({n,hurt:+(l0-h.life).toFixed(1),fd:+fd.toFixed(2),st:h.state})})()`).then(JSON.parse);
console.log(`stomp: ${st.n || 'none'}; damage ${st.hurt}; sole ${st.fd} m from their middle while planted; they are ${st.st}`);
ok(st.n == 'stomp' && st.hurt > 20, 'attack at someone on the ground is a stomp that hurts them');
ok(st.fd < .5, process.env.MK == 'p' ? 'its hands come down on the body' : 'the sole comes down on the body');

/* 5. grab, hold, and what follows */
const grabCase = async (then) => g.E(`(()=>{__reset();const h=hunters()[0];__put(h,1.9,0);__run(.3);IN.e.grab=1;let held=0,gap=0,hurtM=0,far=0;const l0=G.me.life;
 __run(1.4,i=>{if(h.state=='held'){held++;const W=G.me.rig.w,P=h.rig.w;if(W.haL&&P.che&&held>20){gap=max(gap,dist(mix3(W.haL,W.haR,.5),P.che))}}});
 const r={held,gap:+gap.toFixed(2),ms:G.me.state};${then};r.hurtM=+(l0-G.me.life).toFixed(1);r.vs=h.state;r.far=+dist(h.pos,G.me.pos).toFixed(2);r.vl=+(maxLife(h)-h.life).toFixed(1);return JSON.stringify(r)})()`).then(JSON.parse);
const gh = await grabCase(`__run(4,i=>{if(h.state=='held'){const W=G.me.rig.w,P=h.rig.w;gap=max(gap,dist(mix3(W.haL,W.haR,.5),P.che))}});r.gap2=+gap.toFixed(2);r.stillHeld=h.state=='held'`);
console.log(`grab: ${gh.ms}, held ${gh.held} frames; chest to hands at most ${gh.gap} m (after 4 s: ${gh.gap2} m); the creature lost ${gh.hurtM} life; still held: ${gh.stillHeld}`);
ok(gh.ms == 'hold' && gh.held > 30, 'the grab button takes hold of them');
ok(gh.gap2 < .35, 'their chest stays between its hands');
ok(gh.hurtM == 0, 'someone held with nothing in their hands never hurts it');
const sl = await grabCase(`IN.e.atk=1;__run(1.6)`);
console.log(`slam: they are ${sl.vs}, lost ${sl.vl}`);
ok(sl.vl > 30 && sl.vs != 'held', 'Attack while holding slams them down');
const th = await grabCase(`IN.e.thr=1;__run(1.4);r.fly=+dist(h.pos,G.me.pos).toFixed(1);__run(.8)`);
console.log(`throw: ${th.fly} m away 1.4 s after the press, lost ${th.vl}`);
ok(th.fly > 6 && th.vs != 'held', 'Throw while holding hurls them (the body keeps its speed through the air)');
const fi = await grabCase(`IN.e.grab=1;let mx=0;__run(4.5,i=>{mx=max(mx,dist(h.pos,G.me.pos))});r.mx=+mx.toFixed(2)`);
console.log(`finish: they are ${fi.vs}; their body was never more than ${fi.mx} m from the creature`);
ok(fi.vs == 'dead', 'Grab again finishes them');
ok(fi.mx < 3, 'the body stays in its hands, nothing appears far away');
const dr = await grabCase(`IN.e.g=1;__run(.4)`);
ok(dr.vs != 'held' && dr.vs != 'dead', 'Drop lets them go');
/* an armed victim fights back: that is the only way to hurt it while it holds them */
const ar = await g.E(`(()=>{__reset();const h=hunters()[0];h.tool={id:9911,k:'axe'};refreshHold(h);__put(h,1.9,0);__run(.3);IN.e.grab=1;const l0=G.me.life;let held=0;__run(4,i=>{if(h.state=='held'){held++;/* they fight back: attack pressed now and then */if(i%20==0)struggle(h,{atk:1,mx:0,mz:0},${DT})}});return JSON.stringify({held,hurt:+(l0-G.me.life).toFixed(1)})})()`).then(JSON.parse);
console.log(`an armed person held: the creature lost ${ar.hurt} life over ${(ar.held / 60).toFixed(1)} s`);
ok(ar.hurt > 0, 'someone held with a blade in hand can hurt it by fighting back');

/* 6. regeneration to full: nothing for half a minute after the wound, then slowly (46c MC.regen*, balance.md) */
const rg = await g.E(`(()=>{__reset();const m=G.me;m.life=m.maxLife*.3;m.hitT=G.t;__run(25);const a=m.life;__run(35);const b=m.life;__run(150);return [a/m.maxLife,b/m.maxLife,m.life/m.maxLife]})()`);
console.log(`regen: ${(rg[0] * 100).toFixed(0)}% after 25 s, ${(rg[1] * 100).toFixed(0)}% after a minute, ${(rg[2] * 100).toFixed(0)}% after 3.5 minutes`);
ok(rg[0] < .32 && rg[1] < .6 && rg[2] > .99, 'left alone it heals all the way back up, after a delay and slowly');
await g.close();
if (fails.length) { console.log(`${fails.length} failed`); process.exitCode = 1 } else console.log('combat ok');
