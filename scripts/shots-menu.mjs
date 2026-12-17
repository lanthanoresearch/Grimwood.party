// Screenshots of the menus: main menu, character screen (every category, kit swap, clothes wipe),
// play choices, join, open games, create a game. Drives frames by hand (window.__T).
// Usage: node scripts/shots-menu.mjs [outDir] [w=1280] [h=720] [only=home,cust,...]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-menu'); mkdirSync(out, {recursive: true});
const W = +arg('w', 960), H = +arg('h', 540), only = arg('only', '').split(',').filter(Boolean), touch = process.argv.includes('touch');
const want = n => !only.length || only.includes(n);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}, hasTouch: touch, isMobile: touch});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const tick = (n, dt = 1 / 30) => E(`for(let i=0;i<${n};i++)tick(${dt});0`);
/* CSS animations only start when a frame is drawn: let a couple of frames pass and finish them first */
const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r(); }))));
const shot = async n => { await settle(); await p.waitForTimeout(250); await settle(); await p.screenshot({path: `${out}/${n}.png`, timeout: 180000}); console.log('shot', n); };
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`ME.ap=cleanAp({...ME.ap,st:0,hat:1,f:0});menuScene();0`);
await tick(40, 1 / 15);
if (want('home')) {
  await shot('01-home');
  /* the monster stops and opens its eyes */
  await E(`MENU.mon.st='wait';MENU.mon.t=0;MENU.mon.wait=6;MENU.mon.eyes=1;0`); await tick(30, 1 / 15); await shot('02-home-eyes');
  const r = await E(`(()=>{const r=charRect();return r&&[(r.x0+r.x1)/2,(r.y0+r.y1)/2]})()`);
  if (r) { await p.mouse.move(r[0], r[1]); await tick(2); await shot('03-home-hover'); }
}
if (want('cust')) {
  await E(`openCust('body')`); await tick(30, 1 / 15); await shot('10-cust-body');
  for (const t of ['face', 'hair', 'clothing', 'kit', 'feats']) { await E(`CUST.tab='${t}';MENU.view=TAB_CAM['${t}'];custUI()`); await tick(25, 1 / 15); await shot('11-cust-' + t); }
  /* feats: add and remove points, see the stats move */
  await E(`setAp({...ME.ap,sp:4,sta:0})`); await tick(3); await shot('12-feats-delta');
  /* kit swap: torch to stick, several moments */
  await E(`CUST.tab='kit';MENU.view='hands';custUI();setAp({...ME.ap,st:2})`);
  for (const [i, n] of [[0, 4], [1, 6], [2, 6], [3, 8], [4, 10]]) { await tick(n); await shot('13-swap-' + i); }
  await E(`setAp({...ME.ap,st:0})`); await tick(40); await shot('14-swap-torch');
  /* clothes wipe */
  await E(`CUST.tab='clothing';MENU.view='body';custUI()`); await tick(20, 1 / 15);
  await E(`setAp({...ME.ap,c1:(ME.ap.c1+5)%12,top:(ME.ap.top+1)%4,hat:3})`);
  for (const [i, n] of [[0, 4], [1, 5], [2, 6]]) { await tick(n); await shot('15-wipe-' + i); }
  await E(`closeCust()`); await tick(30, 1 / 15); await shot('16-back-home');
}
if (want('play')) {
  await E(`openPlay()`); await tick(2); await shot('20-play');
  await E(`playView('join');$('codeIn').value='AB';$('codeIn').oninput()`); await tick(2); await shot('21-join');
  await E(`joinMsg(WHY.started,'bad')`); await shot('22-join-started');
  await E(`joinMsg('Found it.','good',{name:'Fun night',host:'Mara',n:3,max:6,mon:1,len:20})`); await shot('23-join-found');
  await E(`Net.kind='online';playView('open');openList([{code:'ABCD',name:'Late night run',host:'Mara',n:2,max:4,mon:1,len:20,at:Date.now()-120000},{code:'WXYZ',name:'',host:'Tobin',n:5,max:6,mon:2,len:45,at:Date.now()}])`); await shot('24-open');
  await E(`openList([])`); await shot('25-open-empty');
  await E(`Net.kind='tabs';hostGame(0)`); await tick(2); await shot('26-create');
  await E(`toMenu()`); await E(`hostGame(1)`); await tick(2); await shot('27-solo');
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
