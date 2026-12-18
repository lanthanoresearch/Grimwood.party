// Runs page expressions against the menu person for numeric checks (no screenshots).
// Usage: node scripts/eval-people.mjs <file.js>  -- the file holds expressions separated by lines of "---"; each is
// evaluated in the page (window.__E) in order and its result printed.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const parts = readFileSync(process.argv[2], 'utf8').split(/\n---\n/);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 200, height: 150}});
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 400000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
for (let i = 0; i < 120 && !(await E('G.ents&&G.ents[1]&&G.ents[1].rig?1:0')); i++) { await p.waitForTimeout(500); await E('tick(1/30);0').catch(() => 0) }
await E('MF.t=1e9;MF.off=false;0');
for (const s of parts) { try { console.log(await E(s)) } catch (x) { console.log('ERR', x.message) } }
await b.close();
