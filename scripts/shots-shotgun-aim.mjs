// Pictures of somebody aiming a long gun or a handgun, in your own view and from behind and beside: standing, walking, crouched,
// lying, looking up and down, right after a shot, a reload, and so on. LOOK at them.
// Usage: node scripts/shots-shotgun-aim.mjs [out=.shots-gp/shotgun-aim] [k=shotgun] [only=text] [sea=1 for winter] 
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const K = arg('k', 'shotgun').split(','), only = arg('only', '');
const g = await boot({out: arg('out', '.shots-gp/shotgun-aim'), role: 'h', w: 640, h: 400, day: true, quality: 'low', seed: 5, pre: `SET.opt={...SET.opt,sea:${+arg('sea', 0)}}`});
await g.E(`window.__NOPOST=1;(()=>{const m=G.me;for(const e of G.ents)if(e!==m){e.ai=null;e.pos=[e.pos[0]+200,0,e.pos[2]+200];e.pos[1]=terrainH(e.pos[0],e.pos[2])}
let b=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(i%20-10)*6,z=m.pos[2]+(floor(i/20)-10)*6;if(waterAt(x,z)!=null||structAt(x,z))continue;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<9)c++});const s=c*3+4*(abs(terrainH(x+5,z)-terrainH(x-5,z))+abs(terrainH(x,z+5)-terrainH(x,z-5)));if(s<bs){bs=s;b=[x,z]}}window.__O=b;return 0})()`);
/* the night runs without being drawn, the camera with it, as draw() moves it; only the pictures are drawn, lit as by day */
await g.E(`window.__run=(n,dt=1/30)=>{for(let i=0;i<n;i++){T0+=dt;logic(dt);const e=G.me,[c,D]=camFor(e,dt);CAMV.pos=c;CAMV.D=D;const f=fpNow(e);window.__fov=scopeFov(e,lerp(f?.74:.66,f?.56:.5,CAMV.ai||0))}return 0};0`);
const base = k => `(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.aq=0;m.use=null;m.act=null;m.vel=[0,0,0];m.prone=m.crouch=false;m.pos=[__O[0],terrainH(__O[0],__O[1]),__O[1]];m.yaw=m.look=IN.yaw=0;IN.pitch=0;IN.d={};IN.e={};IN.rmb=0;IN.st=0;INM.aim=0;CAMV.ai=0;m.lt=null;m.back=null;m.tool=${k ? `{id:G.nid++,k:'${k}',ammo:2}` : 'null'};refreshHold(m);CAMV.force=null;return 0})()`;
const cases = [
  ['idle', '', 25], ['aim', 'IN.rmb=1', 25], ['walk', 'IN.rmb=1;IN.d={fwd:1}', 25], ['crouch', 'IN.rmb=1;IN.st=1', 30], ['lying', 'IN.rmb=1;IN.st=2', 45],
  ['up', 'IN.rmb=1;IN.pitch=.52', 25], ['down', 'IN.rmb=1;IN.pitch=-.52', 25],
  ['torch', `IN.rmb=1;G.me.lt={id:9001,k:'torch',fuel:300,lit:1};refreshHold(G.me)`, 25], ['flash', `IN.rmb=1;G.me.lt={id:9002,k:'flash',fuel:300,lit:1};refreshHold(G.me)`, 25],
  ['left', 'IN.rmb=1;IN.yaw=.7', 5], ['right', 'IN.rmb=1;IN.yaw=-.7', 5], ['wool', `IN.rmb=1;G.me.ap={...G.me.ap,gl:2,ou:0,ol:0}`, 25], ['bare', 'IN.rmb=1;G.me.ap={...G.me.ap,gl:0,ou:0,ol:0}', 25],
  ['picked-up', `{const m=G.me,t=m.tool;m.tool=null;refreshHold(m);__run(5);m.tool=t;refreshHold(m)};IN.rmb=1`, 25], ['swapped', `{const m=G.me,t=m.tool;m.tool={id:G.nid++,k:'axe'};refreshHold(m);__run(15);m.tool=t;refreshHold(m)};IN.rmb=1`, 25],
  ['loaded', 'G.me.tool.ammo=0;refreshHold(G.me);__run(9);G.me.tool.ammo=2;IN.rmb=1', 25], ['shot', 'IN.rmb=1', 25, 'fire(G.me)', 3], ['shot2', 'IN.rmb=1', 25, 'fire(G.me)', 25], ['down-again', 'IN.rmb=1', 25, 'IN.rmb=0', 25]];
for (const k of K) for (const [n, js, f, js2, f2] of cases) {
  if (only && !only.split(',').includes(n)) continue;
  for (const fp of [1, 0]) {
    await g.E(`S.fp=${!!fp};` + base(k)); await g.E('__run(12)');
    await g.E(js + ';0'); await g.E(`__run(${f})`); if (js2) { await g.E(js2 + ';0'); await g.E(`__run(${f2})`) }
    console.log(k, n, fp ? 'own' : 'behind', await g.E(`(()=>{const m=G.me,W=m.rig.w,D=CAMV.D,b=norm(W.grR),a=(u,v)=>+(acos(clamp(dot(u,v),-1,1))*57.3).toFixed(1);return JSON.stringify({aim:m.aim,barrel_vs_view:a(b,D),barrel:b.map(x=>+x.toFixed(2)),haR:sub(W.haR,CAMV.pos).map(x=>+x.toFixed(2)),haL:sub(W.haL,CAMV.pos).map(x=>+x.toFixed(2)),hold:m.hold.map(q=>q&&q.r+':'+q.k),fov:+__fov.toFixed(3),ai:+(CAMV.ai||0).toFixed(2),cy:+(m.rig.cy?m.rig.cy.k:-1).toFixed(2)})})()`));
    await g.E(`CAMV.force=[CAMV.pos,CAMV.D,__fov];tick(.0001);0`); await g.shot(`${k}-${n}-${fp ? '1own' : '2behind'}`);
    if (!fp) { await g.camAt(`add(G.me.pos,[0,${n == 'lying' ? .4 : 1.35},0])`, 'G.me.yaw+1.2', 1.7, .5, -.08); await g.E('G.me.fpv=0;CAMV.hide=null;SCP.k=SCP.on=0;tick(.0001);0'); await g.shot(`${k}-${n}-3side`) }
  }
}
await g.close();
