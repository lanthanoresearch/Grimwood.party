// Setting up a game, on every screen (owner messages 142 to 145): every choice can be brought into view and really be hit,
// nothing lies on top of anything, no word runs out of its button, nothing is wider than the screen, no text under 12px and
// no button under 40px, and there is no stepper: all the values of a choice are there at once. Alone, with friends and as
// somebody who joined, in the setup and in Advanced options; then taps, arrow keys and a controller change things, and each
// mode shows only the choice that belongs to it.
// Usage: node scripts/test-side-setup.mjs [outDir] [sizes=844x390,...]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const pos = process.argv.slice(2).filter(a => !a.includes('=')), only = (process.argv.find(a => a.startsWith('sizes=')) || '').slice(6);
const out = pos[0] && resolve(pos[0]); if (out) mkdirSync(out, {recursive: true});
let fails = 0; const errs = [], ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await (await b.newContext({viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 1})).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 600000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), J = s => E(s).then(JSON.parse);
await E(`Net.tr=()=>{};if(!$('warn').hidden)$('warn').hidden=true;0`);
/* no movement while measuring */
await p.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
const SIZES = [[844, 390], [844, 340], [740, 300], [667, 331], [568, 270], [932, 430], [390, 844], [360, 640], [820, 1180], [1280, 720], [1920, 1080]].filter(s => !only || only.split(',').includes(s.join('x')));
/* every control inside `root`: scrolled to, is it what a finger lands on, near its top and near its bottom? */
const AUDIT = root => J(`(() => { const bad = [], R = $('${root}'); let n = 0;
  const see = e => e.getBoundingClientRect().width && !e.closest('[hidden]') && getComputedStyle(e).visibility != 'hidden';
  for (const e of R.querySelectorAll('button,input,select')) { if (!see(e)) continue; n++;
    e.scrollIntoView({block: 'nearest', inline: 'nearest'}); const r = e.getBoundingClientRect(), w = e.id || (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24);
    for (const k of [.2, .8]) { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * k); if (!t || !(t === e || e.contains(t) || t.contains(e))) { bad.push(w + ' ' + [r.left | 0, r.top | 0, r.width | 0, r.height | 0] + ' under ' + (t ? t.id || t.className : 'nothing')); break } }
    if (r.right > innerWidth + 1 || r.left < -1) bad.push(w + ' off the side'); if (r.height < 39.5 || r.width < 39.5) bad.push(w + ' too small to hit: ' + (r.width | 0) + 'x' + (r.height | 0)) }
  /* words: big enough to read, and inside the button or the box they belong to */
  const T = document.createTreeWalker(R, NodeFilter.SHOW_TEXT), D = document.createRange();
  while (T.nextNode()) { const t = T.currentNode, e = t.parentElement; if (!t.textContent.trim() || !see(e) || e.closest('svg')) continue; const f = parseFloat(getComputedStyle(e).fontSize), s = t.textContent.trim().slice(0, 24);
    if (f && f < 12) bad.push('"' + s + '" is ' + f + 'px'); if (!f) continue;
    const box = e.closest('.tl>button,.tog,.advb,.f,.mown,.mmb,.big,.sm,.osec'); if (!box || getComputedStyle(e).textOverflow == 'ellipsis' || getComputedStyle(e).webkitLineClamp != 'none') continue;
    D.selectNodeContents(t); const r = D.getBoundingClientRect(), q = box.getBoundingClientRect(); if (r.left < q.left - .5 || r.right > q.right + .5 || r.top < q.top - 2 || r.bottom > q.bottom + 2) bad.push('"' + s + '" runs out of its box by ' + Math.max(q.left - r.left, r.right - q.right, r.bottom - q.bottom).toFixed(1));
    /* (and clear of the frame of the chosen one, 2px wide: not cramped against it) */
    else if (box.matches('.tl>button') && parseFloat(getComputedStyle(e).opacity) && Math.min(r.left - q.left, q.right - r.right) < (box.closest('.sym,.pic') && !box.closest('#roleRow') ? 5 : 3.4)) bad.push('"' + s + '" is ' + Math.min(r.left - q.left, q.right - r.right).toFixed(1) + 'px from the edge of its button') }
  /* all the values of a choice at once */
  if (R.querySelector('.seg,.sa')) bad.push('a stepper is back');
  for (const g of R.querySelectorAll('.tl[id]')) if (see(g)) for (const x of g.querySelectorAll('button[data-v]:not([hidden])')) if (!see(x)) bad.push(g.id + ' hides ' + x.textContent);
  if (document.documentElement.scrollWidth > innerWidth) bad.push('wider than the screen');
  /* the list of people goes up and down, never sideways */
  for (const i of ['pbox', 'hostOnly', 'advO']) if ($(i).scrollWidth > $(i).clientWidth + 1) bad.push(i + ' slides sideways by ' + ($(i).scrollWidth - $(i).clientWidth));
  for (const e of document.querySelectorAll('.lside,.lcols')) if (getComputedStyle(e).display != 'contents' && e.scrollWidth > e.clientWidth + 1) bad.push(e.className + ' slides sideways');
  /* the way on and the way out stay in view wherever the list is */
  if ('${root}' == 'lobby') { const L = $('bGo').parentNode; if (getComputedStyle(L).display != 'contents' && L.scrollHeight > L.clientHeight + 1) bad.push('the left column is taller than its place: Start is cut off') }
  for (const i of '${root}' == 'lobby' ? ['bGo', 'bLeave'].concat(innerHeight <= 500 || innerWidth >= 900 ? ['bAdv'] : []) : ['bAdvX']) { const r = $(i).getBoundingClientRect(); if (r.width && (r.top < 0 || r.bottom > innerHeight + 1)) bad.push(i + ' out of view') }
  return JSON.stringify([n, [...new Set(bad)]]) })()`);
const SETUP = {
  alone: `hostGame(1)`,
  'with friends': `hostGame(0);LB.code='KRTM';for(let i=0;i<6;i++)LB.players.push({...LB.players[0],id:'q'+i,name:['Maple','Old Tom','Wren','Wilhelmina','Bee','Hollis'][i]})`,
  'who joined': `LB.host=false;LB.cfg={...lobCfg(),name:"Maple's night"}`,
};
for (const who of Object.keys(SETUP)) {
  await E(`menuScene();${SETUP[who]};if($('monMore').hidden)$('bMon').click();lobbyUI();0`);
  for (const [w, h] of who == 'who joined' ? SIZES.filter(s => [390, 932, 1280].includes(s[0])) : SIZES) {
    await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(150);
    /* the modes whose own choice is widest, then the others: the last one stays for the picture */
    let [n, bad] = [0, []]; for (const m of who == 'who joined' ? ['reach'] : ['night', 'obj', 'reach', 'classic']) { await E(`SET.mode='${m}';lobbyUI();0`); const a = await AUDIT('lobby'); n = a[0]; bad.push(...a[1].filter(x => !bad.some(y => y.endsWith(x))).map(x => m + ': ' + x)) }
    ok(n > (who == 'alone' ? 30 : 6) && !bad.length, `${who}, ${w}x${h}: all ${n} controls of the setup can be hit and read`, bad);
    if (out) await p.screenshot({path: `${out}/${who.replace(' ', '-')}-${w}x${h}.png`});
    await E(`SET.mode='obj';lobbyUI();openAdv();0`); await p.waitForTimeout(100);   // (Objectives: the most rows of its own)
    [n, bad] = await AUDIT('adv'); ok(n > 20 && !bad.length, `${who}, ${w}x${h}: all ${n} controls of Advanced options can be hit and read`, bad);
    if (out) await p.screenshot({path: `${out}/${who.replace(' ', '-')}-${w}x${h}-adv.png`});
    await E(`closeAdv();SET.mode='classic';lobbyUI();0`);
  }
  if (who == 'who joined') { ok(await E(`[...$('hostOnly').querySelectorAll('section button:not(#bMon)'),...$('advO').querySelectorAll('section button')].every(b=>b.disabled)&&!$('roHint').hidden&&$('bGo').hidden`), 'somebody who joined sees it all, changes nothing, and it says whose it is'); break }
  /* a real finger, sideways and upright: the last choice in the list, and one of the things to find */
  for (const [w, h] of [[844, 390], [390, 844]]) {
    await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(150);
    const q = await J(`(() => { const s = [...$('hostOnly').querySelectorAll('.tl')].filter(e => e.getBoundingClientRect().width).pop(), a = [...s.querySelectorAll('button')].filter(e => e.getBoundingClientRect().width && e.getAttribute('aria-pressed') != 'true').pop(); a.scrollIntoView({block: 'nearest'}); const r = a.getBoundingClientRect(); return JSON.stringify([s.id, a.dataset.v, r.left + r.width / 2, r.top + r.height / 2]) })()`);
    await p.touchscreen.tap(q[2], q[3]); await p.waitForTimeout(150);
    ok(await E(`$('${q[0]}').querySelector('[aria-pressed=true]').dataset.v`) == q[1], `${who}, ${w}x${h}: a tap chooses ${q[1]} in ${q[0]}`, q);
    ok(await E(`$('bAdv').parentNode.id`) == (h < 500 ? 'sideBt' : 'hostOnly') && await E(`$('bGo').getBoundingClientRect().bottom <= innerHeight`), `${who}, ${w}x${h}: Advanced options and Start are where they belong`);
  }
}
/* the people, however many and on whatever screen: who is host, what each wants to be, and with Pick a button to make somebody
   the monster, all as symbols that show, with names long enough to tell apart */
const ROWS = () => J(`JSON.stringify([...$('plist').children].map(l=>{const w=e=>e?e.getBoundingClientRect().width:0;const n=l.querySelector('.pnm');return{name:n.scrollWidth<=n.clientWidth+1?99:w(n),crown:w(l.querySelector('.hst .pi')),sym:w(l.querySelector('.dim>.pi,.pm>.pi,.pk>.pi')),mon:l.classList.contains('mon'),bg:getComputedStyle(l.querySelector('.pm,.pk')||l).backgroundColor}}))`);
for (const n of [3, 4, 6]) for (const [w, h] of [[844, 390], [667, 331], [390, 844], [360, 640], [1280, 720]]) {
  await p.setViewportSize({width: w, height: h});
  await E(`menuScene();hostGame(0);LB.code='KRTM';for(let i=0;i<${n};i++)LB.players.push({...LB.players[0],id:'q'+i,pid:'z'+i,role:'hem'[i%3],fc:i==1?'ABC123':undefined,name:['Maple','Old Tom','Wren','Wilhelmina','Bee','Hollis'][i]});SET.who='rand';lobbyUI();0`);
  const a = await ROWS(); await E(`SET.who='pick';SET.pick=[];lobbyUI();$('plist').querySelectorAll('.prow')[2].click();0`); const b2 = await ROWS();
  ok(a.concat(b2).every(r => r.name >= 34 && r.sym >= 15) && a[0].crown >= 14 && a.slice(1).every(r => !r.crown) && b2.filter(r => r.mon).length == 1 && b2[2].mon && b2[2].bg != b2[1].bg, `${n + 1} people, ${w}x${h}: a crown on the host, a symbol on everyone, the one who was picked stands out`, [a, b2].map(q => q.map(r => [r.name | 0, r.sym | 0, r.mon])));
  if (out && n == 4) await p.screenshot({path: `${out}/people-${w}x${h}.png`});
}
ok(await E(`SET.pick=[];lobbyUI();$('lwho').textContent`) == 'Monster: nobody picked yet', 'the host, who picks, reads that nobody is picked yet');
/* a mode nobody can join halfway says so beside the dead switch, sideways too */
await p.setViewportSize({width: 844, height: 390});
ok(await E(`SET.mode='night';lobbyUI();$('lateWhy').getBoundingClientRect().height>10&&$('tLate').disabled`), 'a switch that cannot be used says why');
/* the picture of tonight: what stands in each land (its lit windows, its trees) is above the words, not under them */
await E(`menuScene();hostGame(1);0`);
for (const [w, h] of [[844, 390], [844, 340], [740, 300], [667, 331], [568, 270], [932, 430], [1280, 720], [1920, 1080]]) {
  await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(80);
  const L = await J(`JSON.stringify([1,3,4].map(m=>{SET.opt={...SET.opt,map:m};lobbyUI();const T=$('tonite').getBoundingClientRect(),b=T.top,t=document.querySelector('.tnt').getBoundingClientRect(),e=[...document.querySelectorAll('#tonite .land .ef')].map(e=>e.getBoundingClientRect());return[Math.min(...e.map(r=>r.top))-b,(t.height?t.top:T.bottom)-Math.max(...e.map(r=>r.bottom))]}))`);
  ok(L.every(x => x[0] >= 0 && x[1] >= -3), `${w}x${h}: the house and the barn show in the picture of tonight`, L);
}
/* what has the focus has a whole frame: nothing round it cuts it off */
await p.setViewportSize({width: 1280, height: 720});
const fr = await J(`JSON.stringify(['bGo','bAdv','bPre'].map(i=>{const r=$(i).getBoundingClientRect(),q=document.querySelector('.lside').getBoundingClientRect();return Math.min(r.left-q.left,q.right-r.right,q.bottom-r.bottom)}))`);
ok(fr.every(x => x >= 4 || x < 0), 'the frame of what has the focus is whole in the left column', fr);
/* saved setups are pictures: the land and the mode of each */
await E(`store.set('presets',[]);SET.mode='obj';presetSave('One');SET.mode='hunt';SET.opt={...SET.opt,map:2};presetSave('Two');openPresets();0`);
for (const [w, h] of [[844, 390], [390, 844], [1280, 720]]) { await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(80);
  ok(await E(`(()=>{const L=[...document.querySelectorAll('.preld')];return L.length==2&&L.every(b=>b.querySelector('.land').getBoundingClientRect().width>70&&b.querySelector('.pcm .ti').getBoundingClientRect().width>20&&b.scrollWidth<=b.clientWidth)})()`), `${w}x${h}: saved setups show their land and their mode`); }
await E(`dlgClose(true);store.set('presets',[]);0`);
/* each mode has its own choice and no other */
await E(`menuScene();hostGame(1);0`);
for (const [m, row] of [['classic', 'lastRow'], ['night', 'lenRow'], ['hunt', 'lenRow'], ['reach', 'farRow'], ['obj', 'goalRow']]) {
  await E(`$('sMode').querySelector('[data-v=${m}]').click()`);
  ok(await E(`['lenRow','lastRow','goalRow','farRow'].filter(i=>$(i).getBoundingClientRect().height).join()`) == row, `${m}: ${row || 'nothing to set'}`);
}
/* a thing to find, off and on; the picture of tonight follows */
ok(await E(`openAdv();const b=$('opts').querySelector('[data-k=revolver]');b.click();const a=b.getAttribute('aria-pressed')=='false'&&SET.opt.items.revolver===false;b.click();closeAdv();a&&b.getAttribute('aria-pressed')=='true'`), 'a thing to find is switched off and on again');
await p.setViewportSize({width: 1280, height: 720});
ok(await E(`$('sMap').querySelector('[data-v="4"]').click();$('sMode').querySelector('[data-v=obj]').click();$('sGoals').querySelector('[data-v="6"]').click();$('tonite').textContent`).then(t => /Objectives.*6 objectives.*Farmland/.test(t)), 'the picture of tonight says what is set up');
/* arrow keys and a controller go along a row and down to the next; Enter chooses */
await E(`$('sMode').querySelector('[data-v=classic]').focus();0`);
await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
ok(await E(`document.activeElement.dataset.v`) == 'hunt', 'arrow keys move along a row', await E(`document.activeElement.outerHTML.slice(0,80)`));
await p.keyboard.press('Enter'); ok(await E(`SET.mode`) == 'hunt', 'Enter chooses');
await p.keyboard.press('ArrowDown'); ok(await E(`document.activeElement.parentNode.id`) == 'sLen', 'down goes to the choice that belongs to the mode', await E(`document.activeElement.parentNode.id`));
await p.keyboard.press('ArrowDown'); ok(await E(`document.activeElement.parentNode.id`) == 'sLv', 'then to how hard it is', await E(`document.activeElement.parentNode.id`));
await E(`padNav(1,0);0`); await p.keyboard.press('ArrowDown'); ok(await E(`document.activeElement.parentNode.id`) == 'sMap', 'and on to the lands, with a controller too', await E(`document.activeElement.parentNode.id`));
let seen = await J(`(()=>{const S=new Set();$('sMode').firstElementChild.focus();for(let i=0;i<40;i++){S.add(document.activeElement.parentNode.id);padNav(0,1)}return JSON.stringify([...S])})()`);
ok(['sMode', 'sLen', 'sLv', 'sMap', 'sAll'].every(i => seen.includes(i)), 'down and down again reaches the rows one after another', seen);
/* quick: opening the setup and choosing never hold a frame up (the time in our own code and in laying the page out) */
const ms = await J(`(()=>{const t=f=>{const a=performance.now();f();$('hostOnly').getBoundingClientRect();return performance.now()-a},L=[];for(let i=0;i<9;i++)L.push(t(()=>$('sMap').querySelector('[data-v="'+i%5+'"]').click()));return JSON.stringify(L.sort((a,b)=>a-b)[0])})()`);
console.log(`info  a tap on a tile: ${ms.toFixed(1)} ms on this machine`); ok(ms < 40, 'a tap on a tile is quick', ms);
ok(!errs.length, 'no page errors', errs.slice(0, 5));
await b.close(); console.log(fails ? fails + ' failed' : 'game setup ok'); process.exit(fails ? 1 : 0);
