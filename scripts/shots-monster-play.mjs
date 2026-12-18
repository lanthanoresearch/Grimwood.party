// The monster's look in play, at night and normal brightness: its own third-person view standing, walking and
// with night sight on (heat vision), lit by a hunter's torch close up, how a hunter sees it at 6, 12 and 25 m with
// its eyes dark and lit, and climbing a trunk.
// Usage: node scripts/shots-monster-play.mjs [out=dir] [only=tp,heat,torch,torchface,hunter,eyes,climb] [q=high|med|low] [w=640] [h=400] [day=1]
// Each group boots its own page and draws only the frames it shoots (the sim runs without drawing in between):
// headless Chromium on a loaded machine does not survive many full frames of the game world.
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', '').split(',').filter(Boolean), want = n => !only.length || only.includes(n);
const opts = {out: arg('out', '.shots-monster-play'), role: 'm', w: +arg('w', 640), h: +arg('h', 400), day: !!arg('day', ''), quality: arg('q', 'high')};
let failed = 0;
async function group(name, fn) {
  if (!want(name)) return;
  for (let tries = 0; tries < 2; tries++) {
    const g = await boot(opts);
    g.p.setDefaultTimeout(600000);
    try {
      await g.E(`G.me.pow=0;G.me.eye=0;CAMV.force=null;0`); await g.logic(20);
      /* draw one frame (a tiny step, so the shot shows the state the sim left) and take it */
      g.snap = async n => { await g.tick(1, .001); await g.shot(n) };
      await fn(g); await g.close(); return;
    } catch (e) { console.error(name, 'failed:', e.message.split('\n')[0]); try { await g.close() } catch {} }
  }
  failed++;
}
/* (at most two drawn frames per page: see above) */
await group('tp', async g => {
  await g.snap('tp-idle');
  await g.E(`IN.d.fwd=1;IN.d.run=1;0`); await g.logic(20); await g.snap('tp-run');
});
await group('heat', async g => {
  await g.E(`G.me.pow=1;0`); await g.logic(30); await g.snap('tp-heat');
  await g.camAt(`add(G.me.pos,[0,2.4,0])`, `G.me.yaw+2.6`, 3.4, .5, -.1); await g.snap('tp-heat-front');
});
const torch = async (g, nm, yaw, d) => {
  /* a hunter close by with a lit torch: a warm light at the camera */
  await g.camAt(nm == 'torch-face' ? `add(G.me.rig.w.hea,[0,.1,0])` : `add(G.me.pos,[0,1.9,0])`, yaw, d, .55, -.04);
  await g.E(`FX.lights=FX.lights.filter(l=>!l.tst);FX.lights.push({p:madd(CAMV.force[0],[0,-.35,0],1),c:[9,5.2,2.2],r:18,t:1e9,tst:1});0`);
  await g.snap(nm);
};
await group('torch', async g => { await torch(g, 'torch-front', 'G.me.yaw+Math.PI', 3.2); await torch(g, 'torch-34', 'G.me.yaw+Math.PI*.7', 2.6) });
await group('torchface', async g => { await torch(g, 'torch-face', 'G.me.yaw+Math.PI*.85', 1.4) });
/* a hunter's eye height, looking at it from in front; then with its eyes lit (the hunter's own view is not heat vision) */
const hunter = async (g, d, eye) => { await g.camAt(`add(G.me.pos,[0,1.8,0])`, `G.me.yaw+Math.PI`, d, .5, -.02); await g.E(`G.me.pow=0;G.me.eye=${eye};0`); await g.snap(`hunter-${eye ? 'eyes-' : ''}${d}m`) };
await group('hunter', async g => { await hunter(g, 6, 0); await hunter(g, 20, 0) });
await group('eyes', async g => { await hunter(g, 6, 1); await hunter(g, 25, 1) });
await group('climb', async g => {
  console.log(await g.E(`(()=>{const m=G.me;let t=null,bs=-1;for(let gx=-60;gx<=60;gx+=TS*3)for(let gz=-60;gz<=60;gz+=TS*3)treesNear(m.pos[0]+gx,m.pos[2]+gz,q=>{if(q.r<.18||q.r>.55||q.H<8||hypot(q.x-m.pos[0],q.z-m.pos[2])>80)return;let c=9;treesNear(q.x,q.z,o=>{if(o!==q)c=min(c,hypot(o.x-q.x,o.z-q.z))});if(c>bs){bs=c;t=q}});
    if(!t)return 'no tree';m.pos=[t.x+t.r+1.4,0,t.z];m.pos[1]=terrainH(m.pos[0],m.pos[2])+.6;m.yaw=-PI/2;m.look=m.yaw;m.ground=false;m.vel=[-3,2,0];window.__t=t;IN.yaw=m.yaw;return 'tree r='+t.r.toFixed(2)})()`));
  await g.logic(2); await g.E(`latch(G.me,__t);0`);
  let t = 0;
  for (const T of [.8, 1.8]) {
    const n = Math.round((T - t) * 30); t = T;
    await g.E(`IN.d.fwd=1;0`); await g.logic(n);
    await g.camAt(`add(G.me.pos,[0,1.4,0])`, `PI/2+.9`, 4.5, .55, -.05); await g.snap(`climb-${T}`);
  }
});
if (failed) { console.error(failed + ' group(s) failed'); process.exitCode = 1 }
