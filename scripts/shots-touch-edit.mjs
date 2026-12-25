// Pictures of the touch settings, the button editor and the More button over a real night, upright and sideways, and a drag in
// the editor: dropped on another button, it lands beside it. Usage: node scripts/shots-touch-edit.mjs
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
const {chromium} = createRequire(import.meta.url)('playwright'), out = resolve('.shots-touch'); mkdirSync(out, {recursive: true});
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const c = await b.newContext({viewport: {width: 667, height: 375}, isMobile: true, hasTouch: true, deviceScaleFactor: 1}), p = await c.newPage(); p.setDefaultTimeout(170000);
p.on('pageerror', e => ok(false, 'page error: ' + e.message));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; for (const [k, v] of Object.entries({q: 'low', warn: 1, age: {v: 'a'}})) localStorage.setItem('gw_' + k, JSON.stringify(v)) });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), shot = n => p.screenshot({path: `${out}/ed-${n}.png`});
await E(`document.querySelectorAll('#warn,#news').forEach(x=>x.hidden=true);S.grp={on:true,ids:['gog','view','drop','sight']};ctlTab='touch';openSet('controls');0`); await p.waitForTimeout(300); await shot('set-side');
await E(`$('pane').scrollTop=9999;0`); await shot('set-side2');
await p.setViewportSize({width: 375, height: 667}); await p.waitForTimeout(200); await E(`$('pane').scrollTop=9999;0`); await shot('set-up');
await E(`openEdit()`); await shot('edit-up');
const mid = k => p.evaluate(k => { const r = document.querySelector(`#edit .tb[data-k=${k}]`).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width] }, k);
const drag = async (k, x, y) => { await p.evaluate(([k, x, y]) => { const e = document.querySelector(`#edit .tb[data-k=${k}]`), r = e.getBoundingClientRect(), o = {pointerId: 1, bubbles: true, pointerType: 'touch'}; e.setPointerCapture = () => {}; e.dispatchEvent(new PointerEvent('pointerdown', {...o, clientX: r.x + 5, clientY: r.y + 5})); e.dispatchEvent(new PointerEvent('pointermove', {...o, clientX: x - r.width / 2 + 5, clientY: y - r.height / 2 + 5})); window.__no = e.classList.contains('no') }, [k, x, y]); await shot('edit-drag-' + k); await p.evaluate(k => document.querySelector(`#edit .tb[data-k=${k}]`).dispatchEvent(new PointerEvent('pointerup', {pointerId: 1, bubbles: true, pointerType: 'touch'})), k) };
const clash = () => p.evaluate(() => { const R = [...document.querySelectorAll('#edit .tb')].map(e => [e.dataset.k, e.getBoundingClientRect()]), n = []; for (const [a, r] of R) for (const [d, q] of R) if (a < d && r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1) n.push(a + ' on ' + d); return n.join() });
{ const u = await mid('use'); await drag('run', u[0], u[1]); ok(await p.evaluate(() => window.__no), 'over another it turns red'); const r = await mid('run'), u2 = await mid('use'); ok(!await clash() && Math.hypot(r[0] - u[0], r[1] - u[1]) < 130 && Math.abs(u2[0] - u[0]) < 1, 'dropped on another: it lands beside it, and the other one stays ' + await clash()) }
{ const b4 = await mid('jump'); await drag('jump', 60, 300); const a = await mid('jump'); ok(Math.hypot(a[0] - 60, a[1] - 300) < 3, 'dropped on a free place it stays there'); const s = await E(`JSON.stringify([S.posU.jump,S.pos.jump||null])`); ok(!JSON.parse(s)[1], 'upright only: ' + s) }
await shot('edit-up2'); await E(`$('eM').click();0`); await shot('edit-mon'); ok(!await clash(), 'the monster\'s, too'); await E(`$('eH').click();0`);
await p.setViewportSize({width: 667, height: 375}); await p.waitForTimeout(200); await shot('edit-side'); ok(!await clash(), 'turned sideways: its own places, none on another');
await E(`$('eS').value=1.5;$('eS').oninput();0`); await shot('edit-side-big'); ok(!await clash(), 'the biggest size: none on another');
/* one button's own size: tapped, bigger, back again */
await E(`$('eR').click();0`); { const all = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#edit .tb')].map(e => { const r = e.getBoundingClientRect(); return [e.dataset.k, [r.x, r.y, r.width].map(Math.round)] }))), a = await all(), r = await mid('jump');
  await drag('jump', r[0], r[1]); ok(await E(`$('eSt').textContent`) == 'Jump', 'a tap picks a button for its size'); for (const v of [1.2, 1.5]) await E(`$('eS').value=${v};$('eS').oninput();0`); const c = await all(); await shot('edit-side-one');
  ok(Math.abs(c.jump[2] / a.jump[2] - 1.5) < .06 && c.use[2] == a.use[2] && !await clash(), 'only that one grows, and none lands on another ' + JSON.stringify([a.jump, c.jump, a.use, c.use]));
  await E(`$('eS').value=1;$('eS').oninput();0`); const d = await all(); ok(Object.keys(a).every(k => a[k].every((v, i) => Math.abs(v - d[k][i]) < 3)), 'and back at its old size everything is where it was') }
await E(`$('eR').click();$('eD').click();closeSet();0`);
/* a real night behind it */
await E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.me=hunters()[0];for(let i=0;i<3;i++){G.ct=CUTL;T0+=.05;logic(.05)}$('how').hidden=true;$('touch').hidden=false;$('hud').hidden=false;$('pz').hidden=false;$('mwC').hidden=true;G.me.nvg={k:'nvg',id:7};window.DAY=1;0}`);
await E(`Net.kind='online';LB.solo=false;LB.in=1;LB.code=CHAT.code=Net.room='TEST';VC.live=true;S.grp={on:true,ids:['gog','view','drop','phone']};buildTouch();for(let i=0;i<4;i++)tick(1/30);chatButtons();0`); await shot('night-side');
const m = await p.evaluate(() => { const r = document.querySelector('.tb[data-k=more]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] });
await p.touchscreen.tap(...m); await E(`hud(.1);0`); await shot('night-side-more'); ok(await p.locator('.tfb').count() == 4, 'a tap opens four shortcuts');
const fp = await E(`S.fp`), v = await p.locator('.tfb[data-id=view]').boundingBox(); await p.touchscreen.tap(v.x + v.width / 2, v.y + v.height / 2); ok(await E(`S.fp`) != fp && await p.locator('.tfb').count() == 0, 'one does its job and they close'); await E(`S.fp=${fp};0`);
await p.touchscreen.tap(...m); await p.touchscreen.tap(200, 200); ok(await p.locator('.tfb').count() == 0, 'a tap anywhere else closes them');
await p.touchscreen.tap(...m); await p.waitForTimeout(4300); ok(await p.locator('.tfb').count() == 0, 'and so do a few seconds');
await p.setViewportSize({width: 375, height: 667}); await p.waitForTimeout(200); await p.touchscreen.tap(...await p.evaluate(() => { const r = document.querySelector('.tb[data-k=more]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })); await E(`for(let i=0;i<3;i++)tick(1/30);0`); await shot('night-up-more');
await E(`grpClose();G.me=monsters()[0];buildTouch();for(let i=0;i<3;i++)tick(1/30);0`); await shot('night-up-mon');
await b.close(); console.log(fails ? fails + ' faults' : 'touch-edit ok'); process.exit(fails ? 1 : 0);
