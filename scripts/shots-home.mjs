// The main screen over its real 3D scene, at the sizes the owner looks at. (scripts/test-words.mjs has every other screen.)
// Usage: node scripts/shots-home.mjs [outDir] [page=index.html] [vp=1280x720,844x390,390x844] [large] [play]
//   large: Text size Large; play: the Play screen too (over the same scene)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-home'); mkdirSync(out, {recursive: true});
const VP = arg('vp', '1280x720,844x390,390x844').split(',').map(v => v.split('x').map(Number)), errs = [];
const big = process.argv.includes('large'), b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: VP[0][0], height: VP[0][1]}});
p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto('file://' + resolve(arg('page', 'index.html')));
await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await E(`/went wrong/.test($('load').textContent)&&!$('load').hidden`)) { console.error('the game did not load: ' + await E(`$('load').textContent`)); process.exit(1) }
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
/* a player who is online, with friends, an achievement or two and news waiting */
await E(`dlgClose(true);AGE.v='a';ageSave();Net.send=()=>{};S.txt=${big ? 2 : 1};accApply();ME.ap=cleanAp({...ME.ap,st:0,hat:1,f:0});
  FR.fr=['Mara','Tobin','Ruth','Callum'].map((n,i)=>({id:'f'+i,fc:'FC'+i+'XYZ',name:n,st:['night','lobby','menu','off'][i],g:{ph:'night',n:3,cap:6}}));FR.got=1;
  Net.kind='online';ACCT.ready=true;Net.on.who({n:42,g:6,open:3,pub:5});menuScene();show('menu');netUI();frChanged();0`);
for (const [w, h] of VP) {
  const touch = Math.min(w, h) < 500;
  await p.setViewportSize({width: w, height: h});
  await E(`setDev('${touch ? 'touch' : 'kb'}',1);show('menu');for(let i=0;i<14;i++)tick(1/10);0`);
  const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r() }))));
  await settle(); await p.screenshot({path: `${out}/home-${w}x${h}${big ? '-L' : ''}.png`}); console.log('home', w, h);
  /* nothing scrolls */
  const o = await p.evaluate(() => { const m = document.getElementById('mHome'); return [m.scrollHeight - m.clientHeight, m.scrollWidth - m.clientWidth] });
  if (o[0] > 1 || o[1] > 1) errs.push(`home ${w}x${h}: scrolls by ${o}`);
  if (process.argv.includes('play')) { await E(`openPlay();tick(.1);0`); await settle(); await p.screenshot({path: `${out}/play-${w}x${h}.png`}); console.log('play', w, h) }
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1) }
console.log('home ok');
