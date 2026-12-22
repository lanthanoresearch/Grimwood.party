// Close-ups of people and the monster for visual checks (docs/work/people.md): several appearances (men and women, beards,
// hair under hats, the scarf, outer layers), each from the face, three-quarter, profile and the back of the head, a
// full-body turnaround, a running frame; then the monster close up, standing and moving.
// Usage: node scripts/shots-people.mjs [outDir] [only=name,name] [views=face,q3,...] [w=..] [h=..] [day]
// Drives frames by hand (the frame loop does not run under window.__T) and poses the camera with CAMV.force around the
// menu character (G.ents[1]) and the menu monster (G.ents[0]).
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-people'); mkdirSync(out, {recursive: true});
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const only = arg('only').split(',').filter(Boolean), viewOnly = arg('views').split(',').filter(Boolean);
const day = process.argv.includes('day');
const W = +(arg('w') || 520), H = +(arg('h') || 640);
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
/* appearances: men and women, big and small, beards, long hair under a hat, the scarf, coats */
const people = {
  man: 'sx:0,b:0,hair:2,hc:1,beard:2,hat:0,sc:0,ol:0,f:0',
  woman: 'sx:1,b:0,hair:4,hc:3,beard:0,hat:0,sc:0,ol:0,f:0',
  bigman: 'sx:0,b:1,h:1.07,hair:1,hc:0,beard:3,hat:1,sc:1,bc:2,ol:5,oc:2,f:0',
  smallwoman: 'sx:1,b:-1,h:.93,hair:5,hc:5,beard:0,hat:2,sc:1,bc:0,ol:3,f:0',
  womanhood: 'sx:1,b:0,hair:4,hc:2,hat:0,sc:0,ol:2,f:0',
  manponcho: 'sx:0,b:.3,hair:3,hc:4,beard:1,hat:4,sc:1,bc:5,ol:1,oc:0,f:0',
};
/* views: [what to look at, yaw from the front, distance, fov, pitch] ('head' follows the head bone) */
const views = {
  face: ['head', 0.15, .72, .2, 0], q3: ['head', 0.75, .78, .2, -.02], profile: ['head', Math.PI / 2, .72, .2, 0],
  backhead: ['head', Math.PI - .35, .75, .2, -.05],
  front: [0.95, 0, 3.3, .36, 0], side: [0.95, Math.PI / 2, 3.3, .36, 0], back: [0.95, Math.PI, 3.3, .36, 0], q3body: [1.0, 2.3, 3.0, .36, 0],
};
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
const cam = (ei, at, yaw, d, fov, pt) => E(`(()=>{const c=G.ents[${ei}];const y=(c.yaw||0)+${yaw};const t=${JSON.stringify(at)}=='head'&&c.rig&&c.rig.W&&c.rig.W.hea?add(c.rig.W.hea,[0,.06,0]):add(c.pos,[0,${at == 'head' ? 1.6 : at},0]);const D=[-Math.sin(y),${pt},-Math.cos(y)];CAMV.force=[madd(t,norm(D),-${d}),D,${fov}];return 0})()`);
const shot = async n => { await p.screenshot({path: `${out}/${n}.png`, timeout: 240000}); console.log('shot', n); };
await tick(8);
for (const [name, ap] of Object.entries(people)) {
  if (only.length && !only.includes(name)) continue;
  await E(`(()=>{const c=G.ents[1];c.ap=cleanAp({...c.ap,${ap}});c.lt=null;c.tool=null;c.pk=null;refreshHold(c);MENU.wipe=null;return 0})()`);
  await tick(6);
  for (const [vn, [at, yaw, d, fov, pt]] of Object.entries(views)) {
    if (viewOnly.length && !viewOnly.includes(vn)) continue;
    await cam(1, at, yaw, d, fov, pt); await tick(3); await shot(`${name}-${vn}`);
  }
  /* mid-stride: running past */
  if (!viewOnly.length || viewOnly.includes('run')) {
    await E(`(()=>{const c=G.ents[1];c.vel=[Math.sin(c.yaw)*4.5,0,Math.cos(c.yaw)*4.5];return 0})()`); await tick(7);
    await cam(1, 0.95, 1.2, 3.0, .36, 0); await tick(1); await shot(`${name}-run`);
    await E(`(()=>{G.ents[1].vel=[0,0,0];return 0})()`); await tick(10);
  }
}
/* the monster: whole, the head close, and moving */
if (!only.length || only.includes('monster')) {
  for (const [vn, at, yaw, d, fov, pt] of [['full', 1.9, 0, 6.5, .42, 0], ['head', 'head', .3, 1.9, .3, 0], ['headside', 'head', 1.5, 1.9, .3, 0], ['back', 1.9, Math.PI, 6.5, .42, 0]]) {
    await cam(0, at, yaw, d, fov, pt); await tick(3); await shot(`monster-${vn}`);
  }
  await E(`(()=>{const c=G.ents[0];c.vel=[Math.sin(c.yaw)*5,0,Math.cos(c.yaw)*5];return 0})()`); await tick(8);
  await cam(0, 1.9, 1.3, 6.5, .42, 0); await tick(1); await shot('monster-moving');
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
