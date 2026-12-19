// Climbing crooked trees: the creature leaps onto leaning/curved trunks, climbs up, goes round and comes down.
// The leap is a real one: it jumps at the trunk from 3 m out holding Jump and catches it the way a player does. The
// leap-on is checked too: the hips close on the bark without ever going into it, and from the 8th frame after the catch
// hands, feet and hips must be in their bands. The first frames of the catch are photographed.
// Every frame it measures how far the hands, feet and hips are from the trunk's real surface (numbers must stay in a
// tight band, so no limb or body floats in the air beside a leaning trunk), and saves a frame sequence per tree.
// Usage: node scripts/test-climb-crooked.mjs [n=trees] [out=dir] [shots=0 to skip screenshots]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const N = +arg('n', '5'), SHOTS = arg('shots', '1') != '0';
const g = await boot({out: arg('out', '.shots-gp/climb-crooked'), role: 'm', w: 520, h: 520});
await g.E(`window.__NOPOST=1;0`);
/* the most crooked climbable trees near the spawn, of different species */
const trees = await g.E(`(()=>{const m=G.me,c=[],seen=new Set();for(let gx=-45;gx<=45;gx+=TS*2)for(let gz=-45;gz<=45;gz+=TS*2)treesNear(m.pos[0]+gx,m.pos[2]+gz,q=>{const k=q.x+','+q.z;if(seen.has(k)||q.r<.17||q.H<8)return;seen.add(k);let cl=9;treesNear(q.x,q.z,o=>{if(o!==q)cl=min(cl,hypot(o.x-q.x,o.z-q.z))});if(cl<3)return;const T=trunkOf(q);const top=T.p[T.p.length-1];c.push({x:q.x,z:q.z,sp:q.sp,off:hypot(top[0]-q.x,top[2]-q.z)/q.H,top:T.top})});c.sort((a,b)=>b.off-a.off);const out=[],sp=new Set();for(const t of c){if(sp.has(t.sp)&&out.length<${N}-1)continue;sp.add(t.sp);out.push(t);if(out.length>=${N})break}return out})()`);
console.log('trees', JSON.stringify(trees.map(t => ({sp: t.sp, lean: +t.off.toFixed(3), top: +t.top.toFixed(1)}))));
let worst = {hand: 0, foot: 0, pel: 0}, fails = 0;
for (let ti = 0; ti < trees.length; ti++) {
  const t = trees[ti];
  /* approach from the side the trunk leans toward (hanging under it) on odd trees, from behind it on even ones */
  const r = await g.E(`(()=>{let q=null;treesNear(${t.x},${t.z},o=>{if(o.x==${t.x}&&o.z==${t.z})q=o});window.__t=q;const T=trunkOf(q),top=T.p[T.p.length-1];const la=atan2(top[0]-q.x,top[2]-q.z)+(${ti}%2?0:PI)+.4;window.__la=la;const m=G.me;setState(m,'ok');m.tool=null;const k0=trunkAt(T,trunkAtY(T,q.y+1.6));m.pos=[k0.c[0]+sin(la)*(k0.r+3.2),0,k0.c[2]+cos(la)*(k0.r+3.2)];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=la+PI;IN.yaw=m.yaw;
  /* the leap: off the ground toward the trunk, Jump held to catch it */
  m.ground=false;m.noLatch=0;m.vel=add(mul([-sin(la),0,-cos(la)],7),[0,4.2,0]);IN.d.jump=1;let n=0;for(;n<40&&m.state!='tree';n++){T0+=1/30;logic(1/30)}IN.d.jump=0;
  const caught=m.state=='tree';if(!caught)latch(m,q);return [m.tax.toFixed(2),T.top.toFixed(2),caught?'caught after '+n+' frames':'NOT CAUGHT (latched by hand)']})()`);
  if (!/caught after/.test(r[2])) fails++;
  const plan = [[0, 0, .5], [1, 0, 2.6], [0, 1, 1.0], [0, -1, 1.6], [-1, 0, 1.4]];   // [up, round, seconds]
  let fr = 0, sh = 0, lastPel = 9;
  for (const [up, rd, sec] of plan) {
    const n = Math.round(sec * 30);
    /* frames run in batches inside the page (one round trip per batch); 12 at a time when taking screenshots */
    const B = SHOTS ? 12 : n;
    let left = n, stop = false;
    while (left > 0 && !stop) {
     const k = Math.min(B, left); left -= k;
     const ms = await g.E(`(()=>{const out=[];for(let i=0;i<${k};i++){IN.d.fwd=${up > 0 ? 1 : 0};IN.d.back=${up < 0 ? 1 : 0};IN.d.right=${rd > 0 ? 1 : 0};IN.d.left=${rd < 0 ? 1 : 0};T0+=1/30;logic(1/30);const m=G.me;if(m.state!='tree'){out.push({st:m.state});break}const W=m.rig.w,T=trunkOf(m.tree),s=p=>{const k=trunkNear(T,p);return +(k.d-k.r).toFixed(3)};out.push({st:m.state,a:+m.tax.toFixed(2),hL:s(W.haL),hR:s(W.haR),fL:s(W.baL),fR:s(W.baR),pel:s(W.pel),che:s(W.che)})}return out})()`);
     for (const m of ms) {
      fr++;
      if (m.st != 'tree') { console.log('left the tree at frame', fr, m.st); stop = true; break }
      /* holds must sit on the bark (a lifted limb may swing out a little), the hips a body's width off it */
      const bad = [];
      for (const k of ['hL', 'hR']) { worst.hand = Math.max(worst.hand, Math.abs(m[k] - .2)); if (m[k] < -.08 || m[k] > .6) bad.push(k + '=' + m[k]) }
      for (const k of ['fL', 'fR']) { worst.foot = Math.max(worst.foot, Math.abs(m[k] - .15)); if (m[k] < -.08 || m[k] > .55) bad.push(k + '=' + m[k]) }
      worst.pel = Math.max(worst.pel, Math.abs(m.pel - .75)); if (m.pel < .3 || m.pel > 1.25) bad.push('pel=' + m.pel);
      /* the leap-on: the hips close on the bark and never go into it */
      if (fr <= 12) { if (m.pel < .25) bad.push('leap: hips in the bark ' + m.pel); if (fr > 1 && m.pel > lastPel + .03) bad.push('leap: hips moving away ' + m.pel) }
      lastPel = m.pel;
      if (bad.length && (fr > 8 || bad.some(b => b.startsWith('leap')))) { fails++; if (fails < 25) console.log('tree', ti, 'frame', fr, 'a', m.a, bad.join(' ')) }
      if (SHOTS && ((ti < 2 && [1, 3, 5, 8].includes(fr)) || fr % 24 == 12) && sh < 9) {
        await g.E(`(()=>{const m=G.me,c=add(m.pos,[0,1.4,0]);const y=window.__la+PI/2;CAMV.force=[[c[0]+sin(y)*7,c[1]+1.2,c[2]+cos(y)*7],norm([-sin(y),-.1,-cos(y)]),.7,5.5]/* the 4th value clears the leaves between the camera and the trunk */})()`);
        await g.tick(1, .001); await g.shot(`t${ti}-sp${t.sp}-${String(sh++).padStart(2, '0')}`);
      }
     }
    }
    if (stop) break;
  }
  console.log('tree', ti, 'sp', t.sp, r[2], 'at', r[0], 'top', r[1], 'final', await g.E(`G.me.state+' a='+(G.me.tax||0).toFixed(2)`));
}
console.log('worst deviation (m): hand', worst.hand.toFixed(3), 'foot', worst.foot.toFixed(3), 'hips', worst.pel.toFixed(3), 'bad frames', fails);
if (fails) process.exitCode = 1;
await g.close();
