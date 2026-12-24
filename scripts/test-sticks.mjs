// Sticks, stones and branches (docs/work/big-upgrade.md, message 196): every loose stick and small stone near the tester can be
// taken and is then gone; no two kinds of stick alike; a branch is broken off where the hands are, without the feet jumping, and
// what comes away is a stick of that wood; the creature takes and throws what lies about; big rocks are not for people.
// Usage: node scripts/test-sticks.mjs
import {bootNode} from './lib-node-game.mjs';
let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
const hold = `G.t=30;G.winner=null;G.phase='play';`;
{
  const g = await bootNode({role: 'h', seed: 'STICKS1'}), E = g.ev;
  E(`for(const q of G.ents)if(q!==G.me){q.ai=null;q.pos=[q.pos[0]+200,q.pos[1],q.pos[2]+(q.mon?0:60)]}window.STEP=n=>{for(let i=0;i<n;i++){${hold}T0+=1/60;__aim();logic(1/60)}}`);
  ok(E(`new Set(Array.from({length:STICKS},(_,v)=>{const m=MS['stick'+v];return m&&(m.n||m.count||v)})).size`) >= 6, 'a dozen sticks, not one stick a dozen times');
  const r = JSON.parse(E(`(()=>{const o={stone:0,stick:0,miss:0,left:0,big:0,vr:{}};let n=0;const L=[];looseNear(G.me.pos,45,q=>L.push(q));
    for(const q of L){if(n>=60)break;const p=[q[1],q[2],q[3]];if(GONE.has(rkey({x:q[1],z:q[3]})))continue;if(waterAt(p[0],p[2])!=null||structAt(p[0],p[2]))continue;const e=G.me;e.tool=null;e.lt=null;e.state='ok';refreshHold(e);const y=surf(p[0]+.5,p[2],p[1]+.6);if(abs(y-p[1])>.5)continue;
      e.pos=[p[0]+.5,y,p[2]];e.vel=[0,0,0];e.look=e.yaw=-PI/2;e.pitch=-1.2;IN.yaw=e.yaw;IN.pitch=e.pitch;
      const l=looseFor(e,1.15);if(q[0]==4&&q[4]>STONE_HAND){if(l&&hypot(l.x-p[0],l.z-p[2])<.01)o.big++;continue}n++;if(!l){o.miss++;continue}
      const x=l.x,z=l.z,k=rkey({x,z});takeRock(x,z);let still=0;looseNear([x,0,z],.02,()=>still=1);if(still||!GONE.has(k))o.left++;l.loose==3?o.stick++:o.stone++;o.vr[l.loose+'_'+l.vr]=1}
    o.vr=Object.keys(o.vr).length;return JSON.stringify(o)})()`));
  ok(r.stone + r.stick >= 15 && !r.miss, `loose stones and sticks can be taken: ${r.stone} stones, ${r.stick} sticks, ${r.miss} not`);
  ok(!r.left, 'what is taken is gone from the ground'); ok(!r.big, 'stones too big for a hand are left to the creature'); ok(r.vr >= 5, `${r.vr} different ones among them`);
  /* E itself, on a stone */
  const e1 = JSON.parse(E(`(()=>{const L=[];looseNear(G.me.pos,45,q=>{if(q[0]==4&&q[4]<STONE_HAND&&waterAt(q[1],q[3])==null&&!structAt(q[1],q[3]))L.push(q)});for(const q of L){const e=G.me;e.tool=e.lt=null;refreshHold(e);const y=surf(q[1]+.4,q[3],q[2]+.6);if(abs(y-q[2])>.4)continue;e.pos=[q[1]+.4,y,q[3]];e.vel=[0,0,0];IN.yaw=e.look=e.yaw=-PI/2;IN.pitch=e.pitch=-1.2;const x=interact(e);if(!x||x.a!='rock')continue;IN.d.act=1;STEP(4);IN.d.act=0;STEP(50);return JSON.stringify({s:x.s,k:e.tool&&e.tool.k,vr:e.tool&&e.tool.vr})}return '{}'})()`));
  ok(e1.k == 'rock' && e1.vr >= 5 && e1.vr <= 9, `E takes a stone: ${JSON.stringify(e1)}`);
}
for (const seed of ['BRANCH1', 'BRANCH2', 'BRANCH3']) {
  const g = await bootNode({role: 'h', seed}), E = g.ev;
  E(`for(const q of G.ents)if(q!==G.me){q.ai=null;q.pos=[q.pos[0]+200,q.pos[1],q.pos[2]+(q.mon?0:60)]}`);
  const r = JSON.parse(E(`(()=>{const L=[];for(const c of chunks.values())for(const b of c.br)if(b.h>1.3&&b.h<2&&waterAt(b.grab[0],b.grab[2])==null)L.push(b);const out={n:L.length,done:0,jump:0,wrong:0,hand:0,tries:0};
    for(const b of L.slice(0,40)){if(out.tries>=8)break;const e=G.me,d=norm([b.dir[0],0,b.dir[2]]);e.tool=e.lt=null;e.state='ok';e.brb=null;refreshHold(e);const x=b.grab[0]-d[2]*1.4,z=b.grab[2]+d[0]*1.4,y=surf(x,z,terrainH(x,z)+.4);if(abs(y-(b.grab[1]-b.h))>.35)continue;e.pos=[x,y,z];e.vel=[0,0,0];IN.yaw=e.yaw=e.look=atan2(b.grab[0]-x,b.grab[2]-z);IN.pitch=e.pitch=.05;
      const f=branchFor(e);if(!f)continue;out.tries++;IN.d.act=1;let was=[...e.pos],v=stickFrom(f),got=0;for(let i=0;i<60*7;i++){${hold}T0+=1/60;__aim();logic(1/60);if(i==3)IN.d.act=0;const s=hypot(e.pos[0]-was[0],e.pos[2]-was[2]);out.jump=max(out.jump,s);was=[...e.pos];if(e.tool){got=1;break}}
      IN.d.act=0;if(got){out.done++;if(e.tool.k!='stick'||e.tool.vr!==v)out.wrong++;if(!GONE.has(f.id))out.wrong++}}
    out.jump=+out.jump.toFixed(3);return JSON.stringify(out)})()`));
  ok(r.tries >= 3 && r.done == r.tries, `${seed}: ${r.done} of ${r.tries} branches came off`); ok(r.jump < .09, `  the feet never jump (most in one step ${r.jump} m)`); ok(!r.wrong, '  the stick is of that branch, and the branch is gone');
}
{
  const g = await bootNode({role: 'm', seed: 'STICKS2'}), E = g.ev;
  E(`for(const q of G.ents)if(q!==G.me){q.ai=null;q.pos=[q.pos[0]+200,q.pos[1],q.pos[2]]}window.STEP=n=>{for(let i=0;i<n;i++){${hold}T0+=1/60;__aim();logic(1/60)}}`);
  for (const k of ['med', 'shells', 'decoy', 'tq', 'stick', 'axe']) {
    const r = JSON.parse(E(`(()=>{const m=G.me;m.tool=null;m.state='ok';const f=dirOf(m.look),p=madd(m.pos,f,1.2);p[1]=surf(p[0],p[2],p[1]+1)+.05;G.items=G.items.filter(i=>dist(i.p,m.pos)>4);G.items.push({id:G.nid++,k:'${k}',p,n:2,d:[1,0,0]});const x=monInteract(m);IN.d.act=1;STEP(3);IN.d.act=0;STEP(20);const h=m.tool&&m.tool.k;IN.e.thr=1;STEP(4);let far=0;for(let i=0;i<50;i++){STEP(3);const it=G.items.find(i=>i.k=='${k}'&&dist(i.p,m.pos)<60&&i.fly);if(it)far=max(far,dist(it.p,m.pos))}return JSON.stringify({x:x&&x.s,h,far:+far.toFixed(1)})})()`));
    ok(r.h == k && r.far > 4, `the creature takes and throws: ${k} ${JSON.stringify(r)}`);
  }
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
