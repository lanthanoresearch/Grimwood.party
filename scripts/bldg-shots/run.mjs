// Buildings QA shots: boots the game headlessly, hosts a solo night (ROLE h or m, Objects: Lots), then runs steps from a module:
// [{n, js, frames, tick, shot:'canvas'|'page'}]. Every hand-driven frame ends in gl.finish() so the GPU queue never piles up.
// usage (from the repo root): node scripts/bldg-shots/run.mjs outDir scripts/bldg-shots/steps-x.mjs   env: ROLE W H Q BOOTQ
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const WT = process.cwd();
const require = createRequire(WT + '/package.json');
const {chromium} = require('playwright');
const out = resolve(process.argv[2]); mkdirSync(out, {recursive: true});
const steps = (await import(resolve(process.argv[3]))).default;
import {existsSync} from 'node:fs';
const errs = [];
for (let attempt = 0; attempt < +(process.env.TRIES || 4); attempt++) {
let crashed = false;
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: +(process.env.W || 1280), height: +(process.env.H || 720)}, hasTouch: !!process.env.TOUCH, isMobile: !!process.env.TOUCH});
p.on('crash', () => { crashed = true; console.error('CRASH') });
p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.error('pageerror: ' + e.message) });
p.on('console', m => (m.type() == 'error') && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.addInitScript(q => { try { localStorage.setItem('gw_q', JSON.stringify(q)) } catch (e) {} }, process.env.BOOTQ || 'med');
await p.goto('file://' + WT + '/index.html');
await p.waitForFunction(() => window.__E, null, {timeout: 300000});
await p.evaluate(() => window.__ready);
const T0 = Date.now(), lg = m => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', m);
const E = s => p.evaluate(s => window.__E(s), s);
lg('booted');
await p.waitForTimeout(1000);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
if (process.env.Q) await E(`Q=QUAL['${process.env.Q}']`);
await E(`SET.role='${process.env.ROLE || 'h'}';SET.soloWho=SET.role=='m'?'me':'ai';SET.opt={...SET.opt,obj:3${process.env.MAP ? ',map:' + process.env.MAP : ''}};hostGame(1)`);
await p.waitForTimeout(500);
await E(`$('bGo').click()`);
for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
lg('phase ' + await E('G.phase') + ' kinds ' + await E(`[...new Set(BLD.list.map(b=>b.k))].join(' ')`));
for (const s of steps) {
  if (crashed) break;
  if (s.n && existsSync(`${out}/${s.n}.png`) && !s.always) continue;
  const t0 = Date.now();
  try {
    const r = s.js ? await E(s.js) : null; if (r != null) console.log('  ', s.n, 'js->', typeof r == 'string' ? r : JSON.stringify(r));
    if (r === false) { console.log('skip', s.n); continue }
    for (let i = 0; i < (s.frames ?? 3); i++) await E(s.tick ? `tick(${s.tick});gl.finish();0` : `draw(.016);gl.finish();0`);
    if (s.after) { const a = await E(s.after); if (a != null) console.log('  ', s.n, 'after->', typeof a == 'string' ? a : JSON.stringify(a)); }
    if (s.n && !s.noshot) {
      if (s.shot == 'canvas') { const url = await E(`canvas.toDataURL('image/png')`); writeFileSync(`${out}/${s.n}.png`, Buffer.from(url.split(',')[1], 'base64')) }
      else await p.screenshot({path: `${out}/${s.n}.png`, timeout: 300000});
      lg('shot ' + s.n + ' ' + (Date.now() - t0) + 'ms');
    }
  } catch (e) { console.log('ERR', s.n, e.message.slice(0, 300)) }
}
await b.close().catch(()=>{});
if (!crashed) break;
console.log('retrying after crash');
await new Promise(r=>setTimeout(r,30000));
}
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); }
console.log('done');
