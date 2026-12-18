// The monster's look in play, at night and normal brightness: its own third-person view standing, walking and
// with night sight on (heat vision), climbing a trunk, and how a hunter sees it at 6, 12 and 25 m with its eyes
// dark and lit.  Usage: node scripts/shots-monster-play.mjs [out=dir] [only=a,b] [q=high|med|low] [w=640] [h=400] [day=1]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', '').split(',').filter(Boolean), want = n => !only.length || only.some(o => n.startsWith(o));
const g = await boot({out: arg('out', '.shots-monster-play'), role: 'm', w: +arg('w', 640), h: +arg('h', 400), day: !!arg('day', ''), quality: arg('q', 'high')});
await g.p.setDefaultTimeout(600000);
const third = () => g.E(`CAMV.force=null;S.fp=false;0`);
await g.E(`G.me.pow=0;G.me.eye=0;0`);
await g.tick(20);
if (want('tp')) {
  await third(); await g.tick(4); await g.shot('tp-idle');
  await g.E(`IN.d.fwd=1;0`); await g.tick(12); await g.shot('tp-walk'); await g.E(`IN.d.run=1;0`); await g.tick(14); await g.shot('tp-run');
  await g.E(`IN.d.fwd=0;IN.d.run=0;0`); await g.tick(30);
  /* night sight: its own view goes to heat vision, its eyes light */
  await g.E(`G.me.pow=1;0`); await g.tick(20); await g.shot('tp-heat');
  await g.camAt(`add(G.me.pos,[0,2.4,0])`, `G.me.yaw+2.6`, 3.4, .5, -.1); await g.tick(2); await g.shot('tp-heat-front');
  await g.E(`G.me.pow=0;0`); await g.tick(30);
}
if (want('hunter')) {
  /* a hunter's eye height, looking at it from in front */
  for (const d of [6, 12, 25]) {
    await g.camAt(`add(G.me.pos,[0,1.8,0])`, `G.me.yaw+Math.PI`, d, .5, -.02); await g.tick(2); await g.shot(`hunter-${d}m`);
  }
  await g.E(`G.me.pow=1;G.me.eye=1;0`); await g.tick(6);
  for (const d of [6, 25]) {
    await g.camAt(`add(G.me.pos,[0,1.8,0])`, `G.me.yaw+Math.PI`, d, .5, -.02);
    /* (the hunter does not see in heat vision: only the monster's own view does) */
    await g.E(`G.me.pow=0;G.me.eye=1;0`); await g.tick(1, .001); await g.shot(`hunter-eyes-${d}m`);
  }
  await g.E(`G.me.pow=0;G.me.eye=0;0`); await g.tick(10);
}
if (want('climb')) {
  console.log(await g.E(`(()=>{const m=G.me;let t=null,bs=-1;for(let gx=-60;gx<=60;gx+=TS*3)for(let gz=-60;gz<=60;gz+=TS*3)treesNear(m.pos[0]+gx,m.pos[2]+gz,q=>{if(q.r<.18||q.r>.55||q.H<8||hypot(q.x-m.pos[0],q.z-m.pos[2])>80)return;let c=9;treesNear(q.x,q.z,o=>{if(o!==q)c=min(c,hypot(o.x-q.x,o.z-q.z))});if(c>bs){bs=c;t=q}});
    if(!t)return 'no tree';m.pos=[t.x+t.r+1.4,0,t.z];m.pos[1]=terrainH(m.pos[0],m.pos[2])+.6;m.yaw=-PI/2;m.look=m.yaw;m.ground=false;m.vel=[-3,2,0];window.__t=t;IN.yaw=m.yaw;return 'tree r='+t.r.toFixed(2)})()`));
  await g.logic(2); await g.E(`latch(G.me,__t);0`);
  let t = 0;
  for (const T of [.6, 1.4, 2.0]) {
    const n = Math.round((T - t) * 30); t = T;
    await g.E(`IN.d.fwd=1;for(let i=0;i<${n};i++){logic(1/30);T0+=1/30}0`);
    await g.camAt(`add(G.me.pos,[0,1.4,0])`, `PI/2+.9`, 4.5, .55, -.05); await g.tick(1, .001); await g.shot(`climb-${T}`);
  }
  await g.E(`IN.d.fwd=0;0`);
}
await g.close();
