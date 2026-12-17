// Close-up screenshots of the characters for visual checks.
// Usage: node scripts/shots-characters.mjs [outDir] [only=name,name] [day]
// Poses the camera with CAMV.force (test hook) around the menu character (G.ents[1]) and the
// menu monster (G.ents[0]), driving frames by hand (the frame loop does not run under window.__T).
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-characters'); mkdirSync(out, {recursive: true});
const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
const day = process.argv.includes('day');
const W = +(process.argv.find(a => a.startsWith('w=')) || 'w=900').slice(2), H = +(process.argv.find(a => a.startsWith('h=')) || 'h=900').slice(2);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => (m.type() == 'error' || m.text().startsWith('[shot]')) && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud').forEach(x=>x.style.visibility='hidden');0`);
if (day) await E('window.DAY=1');
await E('MF.t=1e9;MF.off=false;0');  // keep the menu monster where it stands
const extra = (process.argv.find(a => a.startsWith('ap=')) || '').slice(3);
if (extra) await E(`G.ents[1].ap=cleanAp({...G.ents[1].ap,${extra}});0`);
// camera: target entity index, a point on it (height), view direction yaw around it, distance, fov
const poses = [
  ['full-front', 1, 0.95, 0, 3.4, .36, 0],
  ['full-side', 1, 0.95, Math.PI / 2, 3.4, .36, 0],
  ['full-back', 1, 0.95, Math.PI, 3.4, .36, 0],
  ['face', 1, 1.66, 0.25, 0.75, .2, 0],
  ['face-side', 1, 1.66, Math.PI / 2 - .1, 0.75, .2, 0],
  ['hands', 1, 0.95, 0.6, 1.2, .25, -.1],
  ['feet', 1, 0.15, 0.5, 1.4, .25, -.25],
  ['mon-full', 0, 1.9, 0, 6.5, .42, 0],
  ['mon-head', 0, -1, 0.3, 1.9, .3, 0],
];
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
await tick(10);
for (const [name, ei, hgt, yaw, d, fov, pt] of poses) {
  if (only.length && !only.includes(name)) continue;
  // freeze the character's idle turn so the pose angle is stable
  await E(`(()=>{const c=G.ents[${ei}];const y=(c.yaw||0)+${yaw};const t=${hgt}<0&&c.rig.W&&c.rig.W.hea?add(c.rig.W.hea,[0,.05,0]):add(c.pos,[0,${hgt},0]);const D=[-Math.sin(y),${pt},-Math.cos(y)];const cam=madd(t,norm(D),-${d});window.__cf=[cam,D,${fov}];CAMV.force=window.__cf;return 0})()`);
  await tick(3);
  await p.screenshot({path: `${out}/${name}.png`});
  console.log('shot', name);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
