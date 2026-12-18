// Is the creature's aim assist fair to hunters? Logic only.
// - Standing hunters 2.5-5 m away, aim error 0/10/15/20/30 deg: how many swings connect.
// - Hunters who sprint away or sideways, reacting 0 s or 0.2 s after the swing starts, from 2.5-5.1 m: how many get
//   clear (the dodge). Expected: standing still is caught; a quick sidestep from 3.5 m or more usually escapes;
//   running straight away works from further out only.
// Usage: node scripts/test-monster-fair.mjs
import {boot} from './lib-gp.mjs';
const g = await boot({out: '.shots-gp/fair', role: 'm', w: 320, h: 200});
await g.E(`window.__NOPOST=1;for(const h of hunters())h.ai=null;0`);
/* a flat open spot, away from trees, props and buildings */
await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*6,z=m.pos[2]+(floor(i/30)-15)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<10)c++});const sl=abs(terrainH(x+5,z)-terrainH(x-5,z))+abs(terrainH(x,z+5)-terrainH(x,z-5));const s=c*3+sl*2+(propHit([x,terrainH(x,z)+1,z],8)?20:0)+(structAt(x,z)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;return best})()`);
const sp = await g.E(`heroStatsOf(hunters()[0]).speed.total`);
console.log('hunter sprint speed', (+sp).toFixed(2), 'm/s');
/* mv: hunter velocity [vx,vz] from react seconds after the swing starts */
const trial = (r, ang, ey, mv, react) => g.E(`(()=>{const m=G.me,H=hunters(),h=H[0];for(const o of H){o.ai=null;setState(o,'ok');o.life=maxLife(o);o.limb=[1,1,1,1];o.brk=[0,0,0,0];o.wound=[0,0,0,0];o.by=null;o.grabT=0;o.vel=[0,0,0];o.pos=[__O[0]+40+o.id,0,__O[1]];o.pos[1]=terrainH(o.pos[0],o.pos[2])}
 setState(m,'ok');m.anim=null;m.cd=0;m.vic=null;m.tool=null;m.stag=0;m.slow=0;m.vel=[0,0,0];m.ground=true;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=0;m.look=0;IN.yaw=0;
 const a=${ang};h.pos=[m.pos[0]+sin(a)*${r},0,m.pos[2]+cos(a)*${r}];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=a;h.ground=true;
 for(let i=0;i<4;i++){T0+=1/30;logic(1/30)}
 const aim=()=>{CAMV.pos=add(m.pos,[0,3.5,-5.8]);const q=norm(sub(add(h.pos,[0,1.25,0]),CAMV.pos));const yy=atan2(q[0],q[2])+${ey},pp=asin(q[1]);CAMV.D=[sin(yy)*cos(pp),sin(pp),cos(yy)*cos(pp)];IN.yaw=yy;IN.pitch=pp};
 aim();IN.e.atk=1;const l0=h.life;let st='miss',t=0;
 for(let i=0;i<40;i++){T0+=1/30;logic(1/30);t+=1/30;
   if(h.state=='ok'&&t>${react}){h.pos[0]+=${mv[0]}/30;h.pos[2]+=${mv[1]}/30;h.pos[1]=terrainH(h.pos[0],h.pos[2])}
   aim();if(h.state=='held'||h.state=='pinned'){st='grab';break}}
 if(st!='grab'&&h.life<l0)st=l0-h.life>25?'hit':'rake';return st})()`);
const D = Math.PI / 180, out = {};
for (const err of [0, 10, 15, 20, 30]) {
  const res = {};
  for (let i = 0; i < 8; i++) { const s = await trial(2.5 + i * .35, (i % 3 - 1) * 10 * D, (i % 2 ? 1 : -1) * err * D, [0, 0], 0); res[s] = (res[s] || 0) + 1 }
  console.log('standing, aim error', err, 'deg:', JSON.stringify(res)); out['stand' + err] = res;
}
for (const react of [0, .2]) for (const [name, f] of [['sprint away', a => [Math.sin(a) * sp, Math.cos(a) * sp]], ['sprint sideways', a => [Math.cos(a) * sp, -Math.sin(a) * sp]]]) {
  for (const r of [2.5, 3.5, 4.5, 5.1]) {
    const res = {};
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 8 * D; const s = await trial(r, a, 3 * D, f(a), react); res[s] = (res[s] || 0) + 1 }
    console.log(name, 'reacting after', react, 's, from', r, 'm:', JSON.stringify(res));
  }
}
await g.close();
