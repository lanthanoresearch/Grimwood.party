// Free-form close-ups of the menu person for visual checks of people and worn things.
// Usage: node scripts/probe-people.mjs <outDir> <cases.json> [w=500] [h=500] [q=low|med|high]
// cases.json: [[name, apFields|null, height|'head', yaw, distance, fov, pitch, preScript, ticks, raw], ...]
//   apFields: "f:3,sx:1" merged over a plain base look (raw=true: over the defaults instead), or "rand:<seed>[:fields]"
//   for a random person (randAp seeded, fields override); null keeps
//   the previous look. preScript runs before the frames are ticked (e.g. "Rig.prototype.mouth=()=>.9").
// The frame loop does not run under window.__T: frames are driven by hand.
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2]); mkdirSync(out, {recursive: true});
const cases = JSON.parse(readFileSync(process.argv[3], 'utf8'));
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const W = +(arg('w') || 500), H = +(arg('h') || 500), q = arg('q');
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.log('PAGEERROR', e.message) });
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 400000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
for (let i = 0; i < 120 && !(await E('G.ents&&G.ents[1]&&G.ents[1].rig?1:0')); i++) { await p.waitForTimeout(500); await E('tick(1/30);0').catch(() => 0) }
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud,#cust').forEach(x=>x.style.visibility='hidden');0`);
if (q) await E(`setQuality('${q}');0`);
await E('MF.t=1e9;MF.off=false;0');
const BASE = `st:1,sx:0,ht:0,bw:0,mu:0,ag:.2,sk:1,hs:0,hair:2,hc:1,beard:0,hat:0,f:0,sf:0,top:1,tpt:1,c1:3,c2:11,jk:0,pt:1,pc:0,bt:0,btc:0,gl:0,ov:0`;
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
for (const [name, ap, hgt, yaw, d, fov, pt, pre, n, raw] of cases) {
  /* a new look starts from the same place, standing (nothing carried over from a fall or a run) */
  if (ap !== null) await E(`(()=>{const e=G.ents[1];if(!window.__p0)window.__p0=[...e.pos];e.pos=[...window.__p0];e.vel=[0,0,0];e.run=0;e.state='ok';if(e.rig){e.rig.rag=null;e.rig.first=1}e.ap=${/^rand:/.test(ap) ? `cleanAp({...randAp(rng32(${+ap.split(':')[1]})),${ap.split(':').slice(2).join(':')}})` : `cleanAp(${raw ? '{' + ap + '}' : '{' + BASE + ',' + ap + '}'})`};e.name='Robin Hale';if(typeof menuEquip=='function')menuEquip(e,e.ap.st,true);return 0})()`);
  if (pre) await E(pre + ';0');
  await tick(n || 3);
  await E(`(()=>{const c=G.ents[1];const y=(c.yaw||0)+${yaw};const W=c.rig.w;const h=${JSON.stringify(hgt)};const t=h=='head'&&W&&W.hea?add(W.hea,[0,.06,0]):add(c.pos,[0,+h||0,0]);const D=[-Math.sin(y),${pt || 0},-Math.cos(y)];CAMV.force=[madd(t,norm(D),-${d}),D,${fov}];return 0})()`);
  await tick(2);
  await p.screenshot({path: `${out}/${name}.png`}); console.log('shot', name);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('probe ok');
