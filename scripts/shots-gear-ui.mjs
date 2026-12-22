// Screenshots of the gear UI on a phone (docs/work/gear.md): the character screen's clothing cards with what each
// piece does, the Kit tab, and Advanced options' things to find grouped by category.
// Usage: node scripts/shots-gear-ui.mjs [outDir] [w=390] [h=844]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-gear-ui'); mkdirSync(out, {recursive: true});
const W = +arg('w', 390), H = +arg('h', 844);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}, hasTouch: true, isMobile: true});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 0});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const tick = (n, dt = 1 / 15) => E(`for(let i=0;i<${n};i++)tick(${dt});0`);
const shot = async n => { await p.waitForTimeout(300); await p.screenshot({path: `${out}/${n}.png`, timeout: 0}); console.log('shot', n); };
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
/* the clothing tab, with a coat on, then scrolled to the outer layers' cards */
await E(`ME.ap=cleanAp({...ME.ap,ol:5,oc:2,sc:1});menuScene();openCust('clothing')`); await tick(30); await shot('1-clothing');
/* a sub-tab of the clothing tab (Head, Body, Neck, Legs), as a click on it */
const sub = n => E(`(()=>{const b=[...document.querySelectorAll('.csubs button')].find(b=>b.textContent==${JSON.stringify(n)});if(!b)throw new Error('no sub-tab ${n}');b.click();return 0})()`);
await sub('Body'); await tick(2);
await E(`(()=>{const c=document.querySelector('.cf.gear[data-k=ol]');if(!c)throw new Error('no outer layer cards');c.scrollIntoView({block:'start'});return 0})()`); await tick(2); await shot('2-outer-layers');
await E(`ME.ap=cleanAp({...ME.ap,hat:1});menuScene()`); await sub('Head'); await tick(20);
await E(`(()=>{const c=document.querySelector('.cf.gear[data-k=hat]');if(!c)throw new Error('no hat cards');c.scrollIntoView({block:'start'});return 0})()`); await tick(2); await shot('3-hats');
await E(`CUST.tab='kit';MENU.view='hands';custUI()`); await tick(20); await shot('4-kit');
await E(`(()=>{const c=document.querySelector('.cf.gear[data-k=so]');if(!c)throw new Error('no belt cards');c.scrollIntoView({block:'start'});return 0})()`); await tick(2); await shot('4b-kit-belt');
await E(`closeCust()`); await tick(10);
/* Advanced options: the things to find, grouped */
await E(`Net.kind='tabs';hostGame(0);SET.opt={...SET.opt,items:{revolver:false,decoy:false}};lobbyUI();openAdv()`); await tick(2);
await E(`(()=>{const o=$('opts');o&&o.scrollIntoView({block:'start'});return 0})()`); await tick(2); await shot('5-adv-items');
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
