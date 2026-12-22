// QA round 1 (weapons): a few in-game pictures at a small size (the machine is short of memory): held things in third
// and first person, a swing frame, at night. QA_CANVAS=1 node scripts/qa-weapons-r1-look.mjs [items=spear,sledge] [w=480] [h=270] [day=0]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ITEMS = arg('items', 'spear,sledge,knife,hatchet,rifle').split(',');
const g = await boot({out: '.shots-qa/look', role: 'h', w: +arg('w', 480), h: +arg('h', 270), day: arg('day', '0') == '1'});
const E = g.E; console.log('booted');
await E(`window.__NOPOST=1;(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<300;i++){const x=m.pos[0]+(i%15-7)*6,z=m.pos[2]+(floor(i/15)-10)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<6)c++});const sl=abs(terrainH(x+5,z)-terrainH(x-5,z))+abs(terrainH(x,z+5)-terrainH(x,z-5));const s=c*3+sl*3+(structAt(x,z)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+70+o.id*3,0,best[1]+70];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}G.t=G.len*.25;return 0})()`);
const place = k => E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.use=null;m.act=null;m.vel=[0,0,0];m.en=100;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.05;IN.d={};IN.e={};IN.rmb=0;m.lt=null;m.tool={id:G.nid++,k:'${k}'${k == 'rifle' ? ',ammo:5' : ''}};refreshHold(m);m.rig.first=1;CAMV.y=null;CAMV.bp=null;return 0})()`);
const cam = (yo, d, h = 1.2, fov = .55) => E(`(()=>{const m=G.me,y=m.yaw+${yo},t=add(m.pos,[0,${h},0]),D=norm([-sin(y),-.1,-cos(y)]);CAMV.force=[madd(t,D,-${d}),D,${fov}];return 0})()`);
for (const k of ITEMS) {
  await E('S.fp=0;0'); await place(k); await cam(-1.3, 2.4); await g.logic(18); await g.tick(2); await g.shot(`${k}-tp-side`);
  await cam(-.45, 2.4); await g.tick(2); await g.shot(`${k}-tp-front`);
  await E(`IN.e.atk=1;0`); await g.logic(k == 'sledge' ? 14 : 7); await g.tick(1); await g.shot(`${k}-tp-swing`); await g.logic(30);
  await E('S.fp=1;CAMV.force=null;0'); await place(k); await g.logic(18); await g.tick(2); await g.shot(`${k}-fp`);
  await E('S.fp=0;0');
}
await g.close();
