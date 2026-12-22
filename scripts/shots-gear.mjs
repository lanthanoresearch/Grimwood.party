// Screenshots of clothing, the scarf and kit on the menu character, for visual checks (docs/work/gear.md).
// Usage: node scripts/shots-gear.mjs [outDir] [only=look,look] [poses=front,side,...] [day] [run]
// Drives frames by hand (the frame loop does not run under window.__T) and poses the camera with CAMV.force.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-gear'); mkdirSync(out, {recursive: true});
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const only = arg('only').split(',').filter(Boolean), poseOnly = arg('poses').split(',').filter(Boolean);
const day = process.argv.includes('day'), run = process.argv.includes('run');
const W = +(arg('w') || 760), H = +(arg('h') || 900);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => (m.type() == 'error') && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud,#gear').forEach(x=>x.style.visibility='hidden');0`);
if (day) await E('window.DAY=1');
await E('MF.t=1e9;MF.off=false;0');
const looks = {
  base: 'ol:0,sc:0,hat:0,f:0',
  scarf: 'ol:0,sc:1,bc:2,hat:0,f:0',
  scarfF: 'ol:0,sc:1,bc:0,hat:1,f:0,sx:1',
  poncho: 'ol:1,oc:0,sc:0,hat:0,f:0',
  ghillie: 'ol:2,sc:0,hat:0,f:0',
  hunting: 'ol:3,sc:0,hat:2,f:0',
  shell: 'ol:4,oc:4,sc:0,hat:0,f:0',
  coat: 'ol:5,oc:2,sc:1,bc:7,hat:5,f:0',
  cloak: 'ol:6,sc:0,hat:0,f:0',
  vest: 'ol:7,sc:0,hat:6,f:0',
  heavy: 'ol:5,oc:3,b:1,sc:1,bc:0,hat:1,f:0',
  thin: 'ol:1,oc:8,b:-1,sc:0,hat:0,f:0',
  items: 'ol:3,sc:0,hat:0,f:0',
};
const poses = {
  front: [0.95, 0, 3.2, .36, 0], side: [0.95, Math.PI / 2, 3.2, .36, 0], back: [0.95, Math.PI, 3.2, .36, 0],
  q3: [1.2, 0.7, 2.0, .36, -.05], neck: [1.5, 0.35, 0.95, .28, -.05], neckside: [1.5, Math.PI / 2 + .2, 0.95, .28, 0],
  neckback: [1.5, Math.PI - .4, 0.95, .28, 0],
  ground: [0.5, 0.15, 2.6, .5, -.35], belt: [1.0, 0.9, 1.3, .36, -.05],
};
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
await tick(8);
for (const [name, ap] of Object.entries(looks)) {
  if (only.length && !only.includes(name)) continue;
  await E(`(()=>{const c=G.ents[1];c.ap=cleanAp({...c.ap,${ap}});${/sx:1/.test(ap) ? 'c.ap.sx=1;' : ''}c.lt=null;c.tool=null;c.pk=null;refreshHold(c);MENU.wipe=null;G.items=G.items.filter(i=>i.id<8e5);return 0})()`);
  /* the things to find, laid out in front of them, and a full belt */
  if (name == 'items') await E(`(()=>{const c=G.ents[1],f=[Math.sin(c.yaw),0,Math.cos(c.yaw)],r=[f[2],0,-f[0]];c.pk={med:1,rv:6,sg:4};c.tool={id:8e5+9,k:'revolver',ammo:6};refreshHold(c);
    const at=(a,b)=>{const x=c.pos[0]+f[0]*a+r[0]*b,z=c.pos[2]+f[2]*a+r[2]*b;return[x,terrainH(x,z)+.05,z]};
    [['rounds',.7,-.35,{n:6}],['shells',.75,-.12,{n:4}],['med',.8,.15],['decoy',.7,.45],['decoy',1.3,-1.1,{on:G.t-10,up:1}]].forEach(([k,a,b,o],i)=>G.items.push({id:8e5+i,k,p:at(a,b),yaw:c.yaw+i,...(o||{})}));return 0})()`);
  if (run) await E(`(()=>{const c=G.ents[1];c.vel=[0,0,4.5];return 0})()`);
  await tick(4);
  for (const [pn, [hgt, yaw, d, fov, pt]] of Object.entries(poses)) {
    if (poseOnly.length && !poseOnly.includes(pn)) continue;
    await E(`(()=>{const c=G.ents[1];const y=(c.yaw||0)+${yaw};const t=add(c.pos,[0,${hgt},0]);const D=[-Math.sin(y),${pt},-Math.cos(y)];const cam=madd(t,norm(D),-${d});CAMV.force=[cam,D,${fov}];return 0})()`);
    await tick(3);
    await p.screenshot({path: `${out}/${name}-${pn}.png`, timeout: 240000});
  }
  console.log('shot', name);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
