// Close-ups of the Pale One (and the Beast beside it for comparison), posed on the menu monster.
// Usage: node scripts/shots-pale.mjs [outDir] [only=name,name] [day] [beast]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-pale'); mkdirSync(out, {recursive: true});
const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
const day = process.argv.includes('day'), beast = process.argv.includes('beast');
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 900, height: 900}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud').forEach(x=>x.style.visibility='hidden');0`);
if (day) await E('window.DAY=1');
await E(`MF.t=1e9;MF.off=false;G.ents[0].mtype=${beast ? 0 : 1};0`);
const poses = [
  ['full-front', 1.9, 0, 6.5, .42, 0], ['full-side', 1.9, Math.PI / 2, 6.5, .42, 0], ['full-back', 1.9, Math.PI, 6.5, .42, 0],
  ['three-q', 1.9, .7, 5, .42, -.05], ['head', -1, .3, 1.9, .3, 0], ['head-side', -1, Math.PI / 2, 1.9, .3, 0],
  ['mouth', -1, 0, 1.2, .3, -.1], ['torso', 2.1, .2, 2.6, .35, 0], ['hand', .8, .5, 2.2, .35, -.2],
];
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
await tick(10);
for (const [name, hgt, yaw, d, fov, pt] of poses) {
  if (only.length && !only.includes(name)) continue;
  await E(`(()=>{const c=G.ents[0];const y=(c.yaw||0)+${yaw};const t=${hgt}<0&&c.rig.W&&c.rig.W.hea?add(c.rig.W.hea,[0,.05,0]):add(c.pos,[0,${hgt},0]);const D=[-Math.sin(y),${pt},-Math.cos(y)];const cam=madd(t,norm(D),-${d});window.__cf=[cam,D,${fov}];CAMV.force=window.__cf;return 0})()`);
  await tick(3);
  await p.screenshot({path: `${out}/${name}.png`, timeout: 400000});
  console.log('shot', name);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
