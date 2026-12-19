// The creature leaps onto a trunk, climbs hand over hand, and drops off again.
// Usage: node scripts/test-climb.mjs [t=times] [out=dir] [fp=1 its own first-person view]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await boot({out: arg('out', '.shots-gp/climb'), role: 'm', w: 480, h: 420});
await g.E(`window.__NOPOST=1;0`);
console.log(await g.E(`(()=>{const m=G.me;let t=null,bs=-1;/* the trunk with the most open ground round it, so the camera can see */for(let gx=-60;gx<=60;gx+=TS*3)for(let gz=-60;gz<=60;gz+=TS*3)treesNear(m.pos[0]+gx,m.pos[2]+gz,q=>{if(q.r<.18||q.r>.55||q.H<8||hypot(q.x-m.pos[0],q.z-m.pos[2])>80)return;let c=9;treesNear(q.x,q.z,o=>{if(o!==q)c=min(c,hypot(o.x-q.x,o.z-q.z))});if(c>bs){bs=c;t=q}});
 if(!t)return 'no tree';m.pos=[t.x+t.r+1.4,0,t.z];m.pos[1]=terrainH(m.pos[0],m.pos[2])+.6;m.yaw=-PI/2;m.look=m.yaw;m.ground=false;m.vel=[-3,2,0];window.__t=t;IN.yaw=m.yaw;return 'tree r='+t.r.toFixed(2)+' clear '+bs.toFixed(1)})()`));
await g.logic(2);
await g.E(`latch(G.me,__t);0`);
const ts = arg('t', '0.1,0.3,0.6,1,1.3,1.6,2.2,2.6').split(',').map(Number);
const up = arg('up', '1');
let t = 0;
for (const T of ts) {
  const n = Math.round((T - t) * 30); t = T;
  await g.E(`IN.d.fwd=${up}>0&&${T}>.5&&${T}<2.3?1:0;IN.d.back=${T}>=2.3?1:0;for(let i=0;i<${n};i++){logic(1/30);T0+=1/30}0`);
  if (arg('fp', '')) await g.camFree(); else await g.camAt(`add(G.me.pos,[0,1.8,0])`, `PI/2+${arg("cy", ".9")}`, +arg("cd","4"), .5, -.05);
  await g.tick(1, 0.001);
  await g.shot('c' + T);
  console.log(T, await g.E(`const m=G.me;[m.state,m.pos.map(v=>v.toFixed(2)).join(','),'cg',JSON.stringify(m.rig.cgh&&m.rig.cgh.y.map(v=>+v.toFixed(2)))].join(' ')`));
}
await g.close();
