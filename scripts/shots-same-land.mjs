// The same spots of the same woods at Few and at A lot (src/js/20g-same-land.js): the trees, rocks and bushes must be the same, only what
// people made differs. Usage: node scripts/shots-same-land.mjs [out] [lands=0,1,2,3,4] [levels=1,4]
import {boot} from './lib-gp.mjs';
const [, , out = '.shots-same-land', lands = '0,1,2,3,4', levels = '1,4'] = process.argv;
const g = await boot({out, w: 640, h: 360, day: true, quality: 'low', seed: 11, pre: 'SET.max=2;SET.mon=1;SET.fill=false'}), {E} = g;
await E(`{const m=G.ents.find(e=>e.mon);m.ai=null;document.querySelectorAll('#hud,.hud').forEach(q=>q.style.visibility='hidden');window.__at=(x,z,yaw,o={})=>{const e=G.me;e.pos=[x-sin(yaw)*4,0,z-cos(yaw)*4];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.look=yaw;m.pos=[900,terrainH(900,0),0];const D=[sin(yaw)*cos(o.p||0),sin(o.p||0),cos(yaw)*cos(o.p||0)];CAMV.force=[[x,terrainH(x,z)+(o.air||1.7),z],D,o.f||1.05]}}0`);
for (const m of lands.split(',')) for (const lv of levels.split(',')) {
  await E(`{const o={...G.setup.opt,map:${m},dens:2,...Object.fromEntries(['nb','nw','na','nm','ng','nl'].map(k=>[k,${lv}]))};G.setup.opt=o;loadWorld('SAMEP${m}',o);0}`);
  for (const [n, x, z, a, o] of [['a', 0, 0, .9, ''], ['b', 170, 120, 2.2, ''], ['air', 60, 330, Math.PI, 'air:90,p:-.42']]) { await E(`__at(${x},${z},${a},{${o}});0`); for (let i = 0; i < 12; i++) await g.tick(1); await g.shot(`${m}-${n}-${lv}`) }
}
await g.close(); process.exit(process.exitCode || 0);
