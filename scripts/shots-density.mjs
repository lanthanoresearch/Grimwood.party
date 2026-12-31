// Pictures of how much there is to find (src/js/20c-dense.js): the start, the walk to the nearest building, a hamlet or farmyard, and
// the land from above. Usage: node scripts/shots-density.mjs [out] [land=1] [level=2] [night] [what=start,walk,yard,above] [quality=med]
import {boot} from './lib-gp.mjs';
const [, , out = '.shots-density', m = 1, lv = 2, night = '', what = 'start,walk,yard,above', quality = 'med'] = process.argv, W = what.split(','), n = night == 'night' ? 'n' : 'd';
const g = await boot({out, w: +(process.env.PX || 720), h: +process.env.H || Math.round(+(process.env.PX || 720) / 1.7), day: n == 'd', quality, seed: +(process.env.SEED || 11), pre: `SET.max=2;SET.mon=1;SET.fill=false;SET.opt={...SET.opt,map:${m},...Object.fromEntries(['nb','nw','na','nm','ng','nl'].map(k=>[k,${lv}]))}`}), {E} = g, T = `${m}-${lv}${n}`;
await E(`{const m=G.ents.find(e=>e.mon);m.ai=null;m.pos=[900,terrainH(900,0),0];G.me.stun=0;
 document.querySelectorAll('#hud,.hud').forEach(q=>q.style.visibility='hidden');window.__at=(x,z,yaw,o={})=>{const e=G.me,y=surf(x,z,500);if(!o.air){const X=x-sin(yaw)*2,Z=z-cos(yaw)*2;e.pos=[X,terrainH(X,Z),Z];e.look=yaw/* (the eye two metres in front of the person) */}else e.pos=[o.me[0],terrainH(...o.me),o.me[1]];const D=[sin(yaw)*cos(o.p||0),sin(o.p||0),cos(yaw)*cos(o.p||0)];CAMV.force=[[x,(o.air?terrainH(x,z)+o.air:terrainH(x,z)+1.7),z],D,o.f||1.05]}}0`);
console.log(T, await E(`JSON.stringify([G.setup.seed,G.setup.opt.dens,REGL.filter(r=>r.S).length,REGL.filter(r=>HOUSE[r.t]).length,ITEMS.length])`));
const go = async name => { await g.tick(4); await g.shot(`${T}-${name}`) };
if (W.includes('start')) for (const [i, a] of [0, 1.57, 3.14, 4.71].entries()) { await E(`__at(0,0,${a});0`); await go('start' + i) }
if (W.includes('walk')) {   /* straight to the nearest building, a picture every 25 m */
  const d = await E(`(()=>{const r=REGL.filter(r=>HOUSE[r.t]).sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0],q=toW(r,0,14),l=hypot(...q);window.__r=r;window.__p=[0,.35,.7,1].map(t=>{let x=q[0]*t,z=q[1]*t;const c=collide([x,terrainH(x,z),z],.5);return[c[0],c[2]]});return r.t+' '+hypot(r.x,r.z).toFixed(0)})()`); console.log('nearest', d);
  for (let i = 0; i < 4; i++) { await E(`{const p=__p[${i}];__at(p[0],p[1],atan2(__r.x-p[0],__r.z-p[1]))}0`); await go('walk' + i) }
}
if (W.includes('yard')) {
  console.log(await E(`(()=>{const g=XS.green.filter(g=>HOUSE[g.t]).sort((a,b)=>b.L.length-a.L.length)[0]||{x:__near().x,z:__near().z,L:[]};window.__g=g;return g.L.map(r=>r.t).join(' ')})()`.replace(/__near\(\)/g, `REGL.filter(r=>r.xs&&HOUSE[r.t])[0]`)));
  /* from where there is most room round it */
  for (let i = 0; i < 2; i++) { await E(`{let b=null;const L=[];for(let k=0;k<16;k++){const a=k/16*TAU,x=__g.x+sin(a)*24,z=__g.z+cos(a)*24,y=terrainH(x,z)+1.7;if(structAt(x,z)||waterAt(x,z)!=null)continue;L.push([sweep([x,y,z],[__g.x,terrainH(__g.x,__g.z)+1.7,__g.z],.2),x,z,a])}L.sort((p,q)=>q[0]-p[0]);const p=L[${i * 3}]||L[0];__at(p[1],p[2],p[3]+PI)}0`); await go('yard' + i) }
  await E(`__at(__g.x,__g.z+70,PI,{air:46,p:-.62,me:[__g.x,__g.z+20],f:.9});0`); await go('yardair');
}
if (W.includes('lamp')) for (const [i, t] of ['cabin', 'house', 'barn'].entries()) for (const [j, d] of [[0, 60], [1, 13]]) {   /* a building with a lamp at its door, from afar and near by */
  await E(`{G.me.lt=null;const r=REGL.filter(r=>r.lamp&&r.t=='${t}').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0],q=toW(r,${d * .25},${d});__at(q[0],q[1],atan2(r.x-q[0],r.z-q[1]));document.querySelector('#toast').hidden=true}0`); await go('lamp' + i + j);
}
if (W.includes('above')) { await E(`__at(0,260,PI,{air:170,p:-.55,me:[0,60],f:1});0`); await go('above') }
await g.close(); process.exit(process.exitCode || 0);
