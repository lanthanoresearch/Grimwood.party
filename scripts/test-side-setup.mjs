// Setting up a game on a phone held sideways (owner message 142): every choice can be brought into view and really be hit,
// nothing lies on top of anything, nothing is wider than the screen, and a tap on a choice changes it. Alone and with
// friends, in the setup and in Advanced options, at the sizes phones have with and without the browser's own bars.
// Usage: node scripts/test-side-setup.mjs [outDir]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = process.argv[2] && resolve(process.argv[2]); if (out) mkdirSync(out, {recursive: true});
let fails = 0; const errs = [], ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await (await b.newContext({viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 1})).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 600000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`Net.tr=()=>{};if(!$('warn').hidden)$('warn').hidden=true;0`);
/* every control inside `root`: scrolled to, is it what a finger lands on, near its top and near its bottom? */
const AUDIT = root => E(`(() => { const bad = [], R = $('${root}'); let n = 0;
  for (const e of R.querySelectorAll('button,input,select')) { if (!e.getBoundingClientRect().width || e.closest('[hidden]') || getComputedStyle(e).visibility == 'hidden') continue; n++;
    e.scrollIntoView({block: 'nearest', inline: 'nearest'}); const r = e.getBoundingClientRect(), w = e.id || (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24);
    for (const k of [.2, .8]) { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * k); if (!t || !(t === e || e.contains(t) || t.contains(e))) { bad.push(w + ' ' + [r.left | 0, r.top | 0, r.width | 0, r.height | 0] + ' under ' + (t ? t.id || t.className : 'nothing')); break } }
    if (r.right > innerWidth + 1 || r.left < -1) bad.push(w + ' off the side'); if (r.height < 28) bad.push(w + ' too low to hit: ' + (r.height | 0)) }
  if (document.documentElement.scrollWidth > innerWidth) bad.push('wider than the screen');
  /* the way on and the way out stay in view wherever the list is */
  if ('${root}' == 'lobby' && $('bGo').parentNode.scrollHeight > $('bGo').parentNode.clientHeight + 1) bad.push('the left column is taller than its place: Start is cut off');
  if ('${root}' == 'lobby') for (const i of ['bGo', 'bAdv', 'bLeave']) { const r = $(i).getBoundingClientRect(); if (r.width && (r.top < 0 || r.bottom > innerHeight + 1)) bad.push(i + ' out of view') }
  return JSON.stringify([n, bad]) })()`).then(JSON.parse);
for (const al of [1, 0]) {
  await E(`menuScene();hostGame(${al});if(!${al}){LB.code='KRTM';for(let i=0;i<6;i++)LB.players.push({...LB.players[0],id:'q'+i,name:['Maple','Old Tom','Wren','Wilhelmina','Bee','Hollis'][i]});lobbyUI()}0`);
  for (const [w, h] of [[844, 390], [844, 340], [740, 300], [667, 331], [568, 270], [932, 430]]) {
    await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(250);
    const what = `${al ? 'alone' : 'with friends'}, ${w}x${h}`;
    let [n, bad] = await AUDIT('lobby'); ok(n > (al ? 12 : 20) && !bad.length, `${what}: all ${n} controls of the setup can be hit`, bad);
    if (out) await p.screenshot({path: `${out}/${al ? 'alone' : 'friends'}-${w}x${h}.png`});
    await E(`$('bAdv').click();0`); await p.waitForTimeout(150);
    [n, bad] = await AUDIT('adv'); ok(n > 20 && !bad.length, `${what}: all ${n} controls of Advanced options can be hit`, bad);
    if (out) await p.screenshot({path: `${out}/${al ? 'alone' : 'friends'}-${w}x${h}-adv.png`});
    await E(`$('bAdvX').click();0`);
  }
  /* a real tap in the middle of the last choice in the list */
  const q = JSON.parse(await E(`(() => { const s = [...$('psec').querySelectorAll('.seg')].filter(e => e.getBoundingClientRect().width).pop(), a = [...s.querySelectorAll('button')].filter(e => e.getBoundingClientRect().width && e.getAttribute('aria-pressed') != 'true').pop(); a.scrollIntoView({block: 'nearest'}); const r = a.getBoundingClientRect(); return JSON.stringify([s.id, s.querySelector('[aria-pressed=true]').dataset.v, r.left + r.width / 2, r.top + r.height / 2]) })()`));
  await p.touchscreen.tap(q[2], q[3]); await p.waitForTimeout(250);
  const v = await E(`$('${q[0]}').querySelector('[aria-pressed=true]').dataset.v`); ok(v != q[1], `${al ? 'alone' : 'with friends'}: a tap changes ${q[0]} (${q[1]} to ${v})`, q);
  /* turned upright and back: the buttons go where they belong */
  await p.setViewportSize({width: 390, height: 844}); await p.waitForTimeout(250);
  ok(await E(`$('bAdv').parentNode == $('hostOnly') && $('bGo').getBoundingClientRect().bottom <= innerHeight`), 'turned upright: Advanced options is back in the list, Start in view');
  await p.setViewportSize({width: 844, height: 390});
}
ok(!errs.length, 'no page errors', errs.slice(0, 5));
await b.close(); console.log(fails ? fails + ' failed' : 'sideways setup ok'); process.exit(fails ? 1 : 0);
