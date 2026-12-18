// World close-ups: boots the game headlessly, starts a solo night, poses the camera and saves screenshots.
// Usage: node scripts/shots-world.mjs [outDir] [views.json]
//   views.json: [{n:'name', pre:'js to run first', cam:[x,y,z] | 'expr', at:[x,y,z] | 'expr', t:0.5 (night fraction), frames:4}]
// Coordinates may be JS expressions evaluated in the game scope (strings).
import {createRequire} from 'node:module';
import {mkdirSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-world'); mkdirSync(out, {recursive: true});
const views = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : [
  {n: 'spawn', cam: '[ -8, terrainH(-8,0)+1.7, 0 ]', at: '[ -30, terrainH(-30,4)+1.5, 4 ]'},
];
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: +(process.env.W || 960), height: +(process.env.H || 540)}});
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => (m.type() == 'error' || process.env.LOG) && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (process.env.Q) await E(`Q=QUAL['${process.env.Q}']`);
await E(`SET.role='${process.env.ROLE || 'h'}';SET.soloWho=SET.role=='m'?'me':'ai';hostGame(1)`);
await E(`$('bGo').click()`);
for (let i = 0; i < 30 && await E('G.phase') != 'play'; i++) { await E(`G.ct=CUTL;tick(.05)`); }
console.log('phase', await E('G.phase'));
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
await E(`window.__cam=[0,60,0];window.__dir=[1,0,0];camFor=(e,dt)=>[window.__cam,window.__dir];$('hud').hidden=true`);
for (const v of views) {
  const t0 = Date.now();
  if (v.pre) await E(v.pre);
  await E(`G.t=G.len*${v.t ?? .5};G.warm=1;const c=${JSON.stringify(v.cam).replace(/^"|"$/g, '')},a=${JSON.stringify(v.at).replace(/^"|"$/g, '')};window.__cam=c;window.__dir=norm(sub(a,c))`);
  for (let i = 0; i < (v.frames || 3); i++) await E(`G.ents.forEach(e=>e.ai=null);draw(.016)`);
  await p.screenshot({path: `${out}/${v.n}.png`});
  console.log('shot', v.n, Date.now() - t0, 'ms', await E(`JSON.stringify({tri:ST.tri,dc:ST.dc,tiles:SB.count})`));
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
console.log('shots ok');
