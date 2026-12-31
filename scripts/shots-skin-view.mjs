// What the Skinwalker's player sees (docs/work/skinwalker.md): its own view and buttons in both shapes and in the change, in third and
// first person, at a computer's and a phone's size; and what somebody else sees of it from 35, 15 and 6 m.
// Usage: node scripts/shots-skin-view.mjs [out=dir] [only=desk|phone|up|out]   (after node scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = arg('out', '.shots-skin-view'), only = arg('only', 'desk'), [w, h] = {desk: [1280, 720], phone: [844, 390], up: [390, 844], out: [960, 540]}[only];
const g = await boot({out, role: only == 'out' ? 'h' : 'm', w, h, day: false, quality: arg('q', 'low'), seed: +arg('seed', 5), touch: /phone|up/.test(only) ? 1 : 0, pre: "SET.mk='s';SET.max=4;SET.mon=1;SET.wake=0;SET.opt={...SET.opt,dark:0,wx:1}"});
const E = g.E, look = async (n, k = 3) => { await g.tick(k); await g.shot(`${only}-${n}`) };
await E(`for(const e of G.ents)if(e!==G.me)e.ai=null;0`);
/* open ground, flat enough, and somebody standing 9 m ahead */
await E(`globalThis.__flat=(x0,z0)=>{for(let r=0;r<260;r+=7)for(let a=0;a<14;a++){const x=x0+sin(a*.45+r)*r,z=z0+cos(a*.45+r)*r;let ok=!worldAvoid(x,z)&&waterAt(x,z)==null;for(let q=-6;q<${only == "out" ? 32 : 13}&&ok;q+=2)if(worldAvoid(x,z+q)||abs(terrainH(x,z+q)-terrainH(x,z))>${only == "out" ? 1.8 : .8}||!treesFree(x,z+q))ok=false;if(ok)return[x,terrainH(x,z),z]}return[x0,terrainH(x0,z0),z0]};0`).catch(() => {});
await E(`globalThis.treesFree=globalThis.treesFree||((x,z)=>{let f=1;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<1.6)f=0});return f});0`);
await E(`(()=>{const m=monsters()[0],h=hunters()[0],b=__flat(m.pos[0],m.pos[2]);globalThis.__b=b;m.pos=[...b];m.vel=[0,0,0];m.yaw=m.look=0;const d=${only == 'out' ? 35 : 9};h.pos=[b[0]+1,terrainH(b[0]+1,b[2]+d),b[2]+d];h.vel=[0,0,0];h.yaw=h.look=PI;${only == 'out' ? 'IN.yaw=PI' : 'IN.yaw=0'};IN.pitch=-.05;SKT.p=1;$('coach')&&0;coach.on=0;$('tip').hidden=true})();0`);
for (let i = 0; i < 120 && !await E(`+!!MS.skin`); i++) { await g.tick(1); await new Promise(r => setTimeout(r, 250)) }   // its body is made in slices
await g.tick(4);
if (only == 'out') {
  await E(`S.fp=1;0`);   // (its own eyes: a young tree may stand between the camera and its back)
  /* (they stand on the open ground, it comes along the clear line in front of them) */
  const put = d => E(`(()=>{const m=monsters()[0],h=G.me,b=__b;h.pos=[...b];h.vel=[0,0,0];h.yaw=h.look=0;m.pos=[b[0]+.5,terrainH(b[0]+.5,b[2]+${d}),b[2]+${d}];m.vel=[0,0,0];IN.yaw=0;m.yaw=m.look=PI})();0`);
  for (const [f, n] of [[1, 'person'], [0, 'beast']]) { await E(`(()=>{const m=monsters()[0];if(${f}){m.dis=skinLook();m.form=1;m.fm=1}else{m.form=0;m.fm=0}})();0`); for (const d of [35, 15, 6]) { await put(d); await look(`${n}-${d}`, 6) } }
} else {
  await look('true'); await E(`S.fp=1;0`); await look('true-fp', 6); await E(`S.fp=0;0`);
  await E(`IN.e.q=1;0`); await g.logic(22); await look('change-1'); await g.logic(14); await look('change-2'); await g.logic(14); await look('change-3'); await g.logic(22); await look('person', 6);
  await E(`S.fp=1;0`); await look('person-fp', 8); await E(`S.fp=0;IN.e.roar=1;0`); await g.tick(2); await look('person-hint', 1);
  console.log(await E(`JSON.stringify({fm:G.me.fm,eye:MSI.k||0,echo:echoOn(),cam:+(CAMV.pos[1]-G.me.pos[1]).toFixed(2),filter:getComputedStyle($('c')||document.querySelector('canvas')).filter})`));
}
await g.close();
