// Your stats on the character screen (docs/work/show-stats.md, owner message 108). At six screen sizes and both text
// sizes, on every tab, it checks that every stat is in sight with its whole name and with a mark beside it, that the
// panel covers neither the choices nor the person, that a dragged slider moves the numbers at every step with marks that
// always say the difference between the numbers shown, and that a screen reader hears it once, after the drag. Saves
// pictures of every tab (the person is drawn anew, frame by frame, on the first tab of each screen; the others keep that
// picture behind them, which is what makes this bearable on a busy machine).
// Usage: node scripts/shots-show-stats.mjs [outDir] [only=<part of a screen's name>] [txt=1|2] [pics=0]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-show-stats'); mkdirSync(out, {recursive: true});
const SCREENS = [['computer', 1280, 720], ['big-computer', 1920, 1080], ['phone-up', 390, 844], ['small-phone-up', 360, 640], ['phone-side', 844, 390], ['small-phone-side', 667, 375]].filter(s => s[0].includes(arg('only', '')));
const errs = [], bad = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}});
p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 0});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), wait = ms => p.waitForTimeout(ms);
await E(`Q=QUAL.low;resize();0`);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
const PICS = arg('pics', '1') != '0', draw = async f => { await E(`resize();for(let i=0;i<90;i++){T0+=.05;menuCam(.05)}tick(.05);0`); await p.screenshot({path: `${out}/${f}.png`}) };
/* in the page: what is cut off, overlapped or out of sight */
await E(`window.__look = tab => {
  for (const x of document.getAnimations()) try { x.finish() } catch (e) {}   // where things come to rest, however slow the machine
  const bad = [], R = e => e.getBoundingClientRect(), W = innerWidth, H = innerHeight, pn = R($('spanel')), cp = R(document.querySelector('.cpanel'));
  if (pn.left < 0 || pn.top < 0 || pn.right > W + .5 || pn.bottom > H + .5) bad.push('the panel leaves the screen');
  if (pn.left < cp.right - .5 && pn.right > cp.left && pn.top < cp.bottom && pn.bottom > cp.top + .5) bad.push('the panel lies over the choices');
  const rows = [...$('stats').children]; const all = yourStats(ME.ap).length; if (rows.length != all) bad.push(rows.length + ' of ' + all + ' stats');
  let least = 99;
  for (const r of rows) {
    const q = R(r), n = r.querySelector('.stn'), v = r.querySelector('.stv'), d = r.querySelector('.std'), rg = document.createRange(); rg.selectNodeContents(n); const nr = rg.getBoundingClientRect(), dr = R(d), vr = R(v);
    least = min(least, parseFloat(getComputedStyle(n).fontSize));
    if (q.top < pn.top - .5 || q.bottom > pn.bottom + .5) bad.push(r.dataset.k + ' is outside the panel');
    if (nr.height > q.height + 1) bad.push(r.dataset.k + ' is taller than its line');
    if (nr.right > (d.textContent ? dr.left : vr.left) + .5) bad.push(n.textContent + ' runs into ' + (d.textContent ? d.textContent : v.textContent));
    if (vr.right > q.right + .5 || q.right > pn.right + .5) bad.push(n.textContent + ' ' + v.textContent + ' is cut off');
  }
  /* the person, in the room left between the panels */
  MENU.freeT = 0; const f = menuFree(), w = f.x1 - f.x0, h = f.y1 - f.y0;
  if (w < 110 || h < 110) bad.push('only ' + round(w) + ' x ' + round(h) + ' left for the person');
  /* a card is a name: one line, or two at most, and no empty hole under it */
  for (const c of document.querySelectorAll('.kc')) { const t = R(c.querySelector('b')), v = c.querySelector('svg'), h = t.bottom - Math.min(t.top, v ? R(v).top : t.top); if (R(c).height > h + 40) bad.push('an empty hole in the card ' + c.textContent); if (c.scrollWidth > c.clientWidth + 1) bad.push('card cut off: ' + c.textContent) }
  return JSON.stringify({bad, least, room: [round(w), round(h)]});
};
/* the biggest marks there can be: from a plain person to one with everything on, and back */
window.__full = () => cleanAp({sp: 5, str: 5, ey: 1, tg: 0, sta: 0, ft: 1, b: 1, h: 1.08, ol: 2, sh: 1, hat: 6, f: 6, sc: 1, st: 6, sg: 2, so: 2});0`);
let n = 0; const note = (at, r) => { n++; const o = JSON.parse(r); for (const x of new Set(o.bad)) { bad.push(at + ': ' + x); console.log('   ', at, x) } return o };
for (const [name, w, h] of SCREENS) for (const txt of arg('txt', '') ? [+arg('txt')] : [1, 2]) {
  await p.setViewportSize({width: w, height: h});
  await E(`S.txt=${txt};S.units='imp';S.calm=0;accApply();ME.ap=cleanAp({});menuScene();openCust('body');window.__me=G.ents;G.ents=[];0`); await wait(600);
  let o;
  for (const t of JSON.parse(await E(`JSON.stringify([...$('ctabs').children].map(b=>b.dataset.v))`))) {
    await E(`document.querySelector('#ctabs [data-v=${t}]').click();0`);
    const subs = +await E(`document.querySelectorAll('.csubs button').length`);
    for (let s = 0; s < Math.max(1, subs); s++) {
      if (subs) await E(`document.querySelectorAll('.csubs button')[${s}].click();0`);
      const at = `${name}-t${txt}-${t}${s || ''}`;
      o = note(at, await E(`setAp(cleanAp({}));__look()`));
      for (const u of ['met', 'imp']) { note(at + ' every mark ' + u, await E(`S.units='${u}';setAp(cleanAp({}));setAp(__full());__look()`)); note(at + ' every mark back ' + u, await E(`setAp(cleanAp({st:5,sg:1}));setAp(cleanAp({}));__look()`)) }
      if (PICS) { await wait(300); if (t == 'body') await E(`G.ents=__me;0`); await E(`setAp(cleanAp({}));setAp(${t == 'kit' ? `cleanAp({st:5})` : t == 'clothing' ? `cleanAp({ol:2,hat:${s == 1 ? 5 : 0},sh:1})` : t == 'feats' ? `cleanAp({sp:4,ey:0})` : `cleanAp({b:.6})`});0`); await wait(350); t == 'body' ? await draw(at) : await p.screenshot({path: `${out}/${at}.png`}); await E(`G.ents=[];0`) }
    }
  }
  console.log(`${name} (${w} x ${h}) text ${txt}: letters ${o.least.toFixed(1)} px, ${o.room.join(' x ')} left for the person`);
  await E(`closeCust();0`);
}
/* a drag, step by step, with a real pointer */
if (!arg('only', '')) {
  await p.setViewportSize({width: 1280, height: 720}); await E(`S.txt=1;accApply();ME.ap=cleanAp({});menuScene();openCust('body');G.ents=[];$('sSay').textContent='';window.__said=0;new MutationObserver(()=>window.__said++).observe($('sSay'),{childList:true,characterData:true,subtree:true});0`); await wait(700);
  const i = p.locator('#cbody input[type=range]').last(), q = await i.boundingBox(); await i.scrollIntoViewIfNeeded(); const r = await i.boundingBox() || q;
  const read = async () => JSON.parse(await E(`JSON.stringify([...$('stats').children].map(r=>[r.dataset.k,r.querySelector('.stv').textContent,r.matches('.on')?r.querySelector('.std').textContent:'']))`));
  const num = t => parseFloat(t), seen = new Set(), from = JSON.parse(await E(`JSON.stringify(Object.fromEntries(yourStats(BASE_AP).map(s=>[s.k,statShown(s,s.total).n])))`));
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down();
  for (let k = 0; k <= 20; k++) {
    await p.mouse.move(r.x + r.width * (.5 + .5 * Math.sin(k / 20 * Math.PI * 1.5)), r.y + r.height / 2); await wait(60);
    const L = await read(); seen.add(L.map(x => x[1]).join());
    for (const [key, v, m] of L) { const dv = +(num(v) - from[key]).toFixed(1), mk = m ? num(m.replace('−', '-').replace('+', '')) : 0; if (Math.abs(dv - mk) > .001) bad.push(`drag: ${key} shows ${v} (from ${from[key]}) with the mark "${m}"`) }
  }
  if (PICS) await p.screenshot({path: `${out}/drag.png`});
  await wait(900); const during = +await E('__said'); await p.mouse.up(); await wait(1200); const after = +await E('__said'), said = await E(`$('sSay').textContent`);
  console.log(`drag: ${seen.size} different panels in 21 steps; a screen reader hears "${said}"`);
  if (seen.size < 8) bad.push('the numbers do not follow the drag'); if (during) bad.push('it speaks during the drag'); if (after != 1 && after != 2 || !said) bad.push('it does not speak once after the drag (' + after + ')');
  await wait(1500); if (!+await E(`document.querySelectorAll('.st.on').length`)) bad.push('the marks went away');
  /* always from the same person: another choice, then the first again, says the same as before */
  const one = await E(`setAp(cleanAp({ol:5}));[...document.querySelectorAll('.st')].map(r=>r.querySelector('.stv').textContent+(r.matches('.on')?r.querySelector('.std').textContent:'')).join()`); await E(`setAp(cleanAp({ol:2,hat:4}));0`); if (await E(`setAp(cleanAp({ol:5}));[...document.querySelectorAll('.st')].map(r=>r.querySelector('.stv').textContent+(r.matches('.on')?r.querySelector('.std').textContent:'')).join()`) != one) bad.push('the marks depend on what was picked before');
  await E(`setAp(cleanAp({}));0`); await wait(700); if (+await E(`document.querySelectorAll('.st.on,.st.good,.st.bad').length`)) bad.push('an average person has marks');
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1) }
if (bad.length) { console.error(bad.length + ' faults\n' + [...new Set(bad)].slice(0, 30).join('\n')); process.exit(1) }
console.log(`every stat in sight, ${n} looks`);
