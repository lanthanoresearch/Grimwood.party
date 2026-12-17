// Knock a person over at a given strength and film the fall and the struggle back up.
// Usage: node scripts/test-fall.mjs [s=40 hit strength | j=0.6 a bare knock] [life=100] [dir=front|back|side] [t=times] [out=dir]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const S = +arg('s', 40), LIFE = +arg('life', 100), DIR = arg('dir', 'back'), MON = arg('mon', '');
const g = await boot({out: arg('out', '.shots-gp/fall'), role: MON ? 'm' : 'h', w: 560, h: 420});
await g.E(`window.__NOPOST=${arg("post","")?0:1};G.ents.forEach(e=>{if(e!==G.me){e.pos=[e.pos[0]+60,0,e.pos[2]+60];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9,e.ai.ga=0)}});0`);
await g.logic(20);
const who = MON ? 'G.me' : 'G.me';
await g.E(`const e=${who};e.life=${LIFE};const f=dirOf(e.yaw),d=${DIR == 'front' ? 'f' : DIR == 'back' ? 'mul(f,-1)' : '[f[2],0,-f[0]]'};e.fallK=mul(d,2);e.vel=add(mul(d,3),[0,1,0]);e.ground=false;${MON ? 'monTrip(e,d,1.4)' : arg('j','') ? `e.vel=[0,0,0];e.ground=true;jolt(e,${arg('j','')},d)` : `blowTo(e,${S},null,'claw')`};window.__ts=[];0`);
const ts = (arg('t', '0.15,0.4,0.8,1.4,2.2,3,3.8,4.6,5.4,6.5,8')).split(',').map(Number);
let t = 0;
for (const T of ts) {
  const n = Math.round((T - t) * 30); t = T;
  await g.E(`IN.d.jump=${arg('push', '1')};for(let i=0;i<${n};i++){logic(1/30);T0+=1/30}0`);
  await g.camAt(`add(G.me.rig.w.pel||G.me.pos,[0,${MON ? .6 : .2},0])`, arg('cy','G.me.yaw+1.9'), MON ? 5 : +arg('cd', 2.6), .45, +arg('cp', -.5));
  await g.tick(1, 0.001);
  await g.shot('t' + T);
  console.log(T, await g.E(`const e=G.me;[e.state,e.st.toFixed(2),'lie',e.lie,'gp',(e.gp||0).toFixed(2),'gf',(e.gf||0).toFixed(2),'dz',(e.dz||0).toFixed(2),'bal',(e.bal||0).toFixed(2),'life',e.life.toFixed(0)].join(' ')`));
}
await g.close();
