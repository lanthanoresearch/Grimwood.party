import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 320, height: 200}});
p.on('pageerror', e => { console.error('pageerror: ' + e.message + '\n' + e.stack); process.exit(1) });
p.on('crash',()=>{console.log('CRASH');process.exit(1)});p.on('console', m => { if(!/GL Driver/.test(m.text())) console.log('c:', m.text().slice(0,300))});
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
console.log('ready');
console.log(await E(`SET.role='h';hostGame(1);'hosted '+SEED`));
console.log(await E(`(()=>{const t=performance.now();$('bGo').click();return 'go '+G.phase+' '+SEED+' '+(performance.now()-t)})()`));
for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) { console.log(i, await E(`(()=>{const t=performance.now();G.ct=CUTL;tick(.05);return G.phase+' '+(performance.now()-t|0)+' heap '+(performance.memory.usedJSHeapSize/1e6|0)+' seed '+SEED})()`)); }
await b.close();
