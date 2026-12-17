// Walk up to a real branch, break it off, come away with a stick. Also lets an AI teammate do it.
// Usage: node scripts/test-branch.mjs [ai=1] [out=dir] [t=times]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const AI = arg('ai', '');
const g = await boot({out: arg('out', '.shots-gp/branch'), w: 520, h: 400});
await g.E(`window.__NOPOST=1;0`);
/* find a branch near the start and put the tester two metres from it, empty-handed */
const info = await g.E(`(()=>{const e=${AI ? 'G.ents.find(q=>q.ai&&!q.mon)' : 'G.me'};G.ents.forEach(q=>{if(q!==e&&!q.mon&&q!==G.me){q.pos=[q.pos[0]+40,0,q.pos[2]+40];q.pos[1]=terrainH(q.pos[0],q.pos[2])}});
 let b=null;for(let r=10;r<120&&!b;r+=10)b=branchesNear(add(e.pos,[0,1.5,0]),r).find(q=>q.kind=='branch'&&q.h>1.3&&q.h<2.1);
 if(!b)return 'none';const n=norm([-b.dir[2],0,b.dir[0]]);e.pos=[b.pos[0]+n[0]*2.2,0,b.pos[2]+n[2]*2.2];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.vel=[0,0,0];
 if(e.tool)e.tool=null;if(e.lt)e.lt=null;refreshHold(e);e.yaw=atan2(b.pos[0]-e.pos[0],b.pos[2]-e.pos[2])+.6;window.__who=e;window.__b=b;${AI ? `G.me.pos=madd(e.pos,[1,0,0],5);G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);e.ai.goal={k:'branch',b,t0:G.t};` : ''}return JSON.stringify({id:b.id,h:b.h,th:b.thick,len:b.len})})()`);
console.log('branch', info);
await g.logic(3);
const ts = arg('t', '0.3,0.9,1.5,1.9,2.3,2.8,3.4,4.2').split(',').map(Number);
let t = 0;
for (const T of ts) {
  const n = Math.round((T - t) * 30); t = T;
  await g.E(`${AI ? '' : 'IN.d.act=1;'}for(let i=0;i<${n};i++){logic(1/30);T0+=1/30}0`);
  await g.camAt(`add(__who.pos,[0,1.3,0])`, `atan2(__who.pos[0]-__b.tree.x,__who.pos[2]-__b.tree.z)+${arg("cy",".9")}`, +arg("cd","2.6"), .55, -.1);
  await g.tick(1, 0.001);
  await g.shot('b' + T);
  console.log(T, await g.E(`const e=__who,B=e.brb;[e.state,'brk',B?B.ph+' '+B.t.toFixed(2)+'/'+B.len.toFixed(2):'-','tool',e.tool&&e.tool.k,'gone',GONE.has(__b.id)].join(' ')`));
}
await g.close();
