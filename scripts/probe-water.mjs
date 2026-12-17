// Quick probe of the water layout: boots the game headlessly, starts a night and prints river stats.
// Usage: node scripts/probe-water.mjs ['js expression to print']
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 320, height: 200}});
const errs = [];
p.on('pageerror', e => { errs.push(e.message); console.error('pageerror: ' + e.message + '\n' + e.stack); process.exit(1) });
p.on('console', m => { if (m.type() == 'error') errs.push(m.text()); if (m.text().startsWith('[w]')) console.log(m.text()) });
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`SET.role='h';hostGame(1)`);
await E(`$('bGo').click()`);
for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
console.log(await E(process.argv[2] || `JSON.stringify(RIVERS.map(R=>({n:R.n,L0:R.L[0],L1:R.L[R.n-1],reaches:R.reaches.map(r=>r.t+':'+Math.round(r.s1-r.s0)).join(' ')})))+' cross '+RCROSS.map(c=>c.t+'@'+Math.round(c.s)).join(',')+' rocks '+RROCKS.length+' logs '+RLOGS.length+' ponds '+PONDS.length+' creeks '+CREEKS.map(c=>c.end).join(',')`));
await b.close();
if (errs.length) process.exit(1);
