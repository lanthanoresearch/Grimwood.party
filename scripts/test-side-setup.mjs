// Setting up a game, on every screen (owner messages 142 to 145): every choice can be brought into view and really be hit,
// nothing lies on top of anything, no word runs out of its button, nothing is wider than the screen, no text under 12px and
// no button under 40px, and there is no stepper: all the values of a choice are there at once. No large empty area is left anywhere. Alone, with friends and as
// somebody who joined, in the setup and in Advanced options; then taps, arrow keys and a controller change things, and each
// mode shows only the choice that belongs to it.
// Usage: node scripts/test-side-setup.mjs [outDir] [sizes=844x390,... or sizes=holes: only the empty areas, or sizes=holes,1280x720]   (after node scripts/build.mjs)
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
/* (on a phone the parts of the setup fold: test-parts looks at that; here they are all open) */
await E(`setupArt();for(const k of PART_ORDER)partOpen[k]=1;partFold();0`);
/* no movement while measuring */
await p.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
const SIZES = [[844, 390], [844, 340], [740, 340], [740, 300], [667, 331], [568, 270], [932, 430], [390, 844], [360, 640], [820, 1180], [1180, 820], [1280, 720], [1920, 1080], [2560, 1440]].filter(s => !only || only.split(',').includes(s.join('x')));
/* every control inside `root`: scrolled to, is it what a finger lands on, near its top and near its bottom? */
const AUDIT = root => J(`(() => { const bad = [], R = $('${root}'); let n = 0;
  const see = e => e.getBoundingClientRect().width && !e.closest('[hidden]') && getComputedStyle(e).visibility != 'hidden';
  for (const e of R.querySelectorAll('button:not(.osh:disabled),input,select')) { if (!see(e)) continue; n++;
    e.scrollIntoView({block: 'nearest', inline: 'nearest'}); const r = e.getBoundingClientRect(), w = e.id || (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24);
    for (const k of [.2, .8]) { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * k); if (!t || !(t === e || e.contains(t) || t.contains(e))) { bad.push(w + ' ' + [r.left | 0, r.top | 0, r.width | 0, r.height | 0] + ' under ' + (t ? t.id || t.className : 'nothing')); break } }
    if (r.right > innerWidth + 1 || r.left < -1) bad.push(w + ' off the side'); if (r.height < 39.5 || r.width < 39.5) bad.push(w + ' too small to hit: ' + (r.width | 0) + 'x' + (r.height | 0)) }
  /* words: big enough to read, and inside the button or the box they belong to */
  const T = document.createTreeWalker(R, NodeFilter.SHOW_TEXT), D = document.createRange();
  while (T.nextNode()) { const t = T.currentNode, e = t.parentElement; if (!t.textContent.trim() || !see(e) || e.closest('svg')) continue; const f = parseFloat(getComputedStyle(e).fontSize), s = t.textContent.trim().slice(0, 24);
    if (f && f < 12) bad.push('"' + s + '" is ' + f + 'px'); if (!f) continue;
    const box = e.closest('.tl>button,.tog,.advb,.f,.mown,.big,.sm,.osec'); if (!box || getComputedStyle(box).display == 'contents' || getComputedStyle(e).textOverflow == 'ellipsis' || getComputedStyle(e).webkitLineClamp != 'none') continue;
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
  await E(`menuScene();${SETUP[who]};lobbyUI();0`);
  for (const [w, h] of who == 'who joined' ? SIZES.filter(s => [390, 932, 1280].includes(s[0])) : SIZES) {
    await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(150);
    /* the modes whose own choice is widest, then the others: the last one stays for the picture */
    let [n, bad] = [0, []]; for (const m of who == 'who joined' ? ['reach', 'classic'] : ['night', 'obj', 'reach', 'classic']) { await E(`SET.mode='${m}';lobbyUI();0`); const a = await AUDIT('lobby'); n = a[0]; bad.push(...a[1].filter(x => !bad.some(y => y.endsWith(x))).map(x => m + ': ' + x)) }
    ok(n > (who == 'alone' ? 30 : 6) && !bad.length, `${who}, ${w}x${h}: all ${n} controls of the setup can be hit and read`, bad);
    if (out) await p.screenshot({path: `${out}/${who.replace(' ', '-')}-${w}x${h}.png`});
    await E(`openAdv();0`); await p.waitForTimeout(100);
    [n, bad] = await AUDIT('adv'); ok(n > 20 && !bad.length, `${who}, ${w}x${h}: all ${n} controls of Advanced options can be hit and read`, bad);
    if (out) await p.screenshot({path: `${out}/${who.replace(' ', '-')}-${w}x${h}-adv.png`});
    await E(`closeAdv();0`);
  }
  if (who == 'who joined') { if (only) break; ok(await E(`[...$('hostOnly').querySelectorAll(':scope > section button'),...$('advO').querySelectorAll(':scope > section button')].every(b=>b.disabled)&&!$('roHint').hidden&&$('bGo').hidden`), 'somebody who joined sees it all, changes nothing, and it says whose it is'); break }
  /* a real finger, sideways and upright: the last choice in the list, and one of the things to find */
  for (const [w, h] of [[844, 390], [390, 844]]) {
    await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(2500);   // (the list's layout can settle late on a slow software renderer)
    const tapAt = () => J(`(() => { const s = [...$('hostOnly').querySelectorAll('.tl')].filter(e => e.getBoundingClientRect().width).pop(), a = [...s.querySelectorAll('button')].filter(e => e.getBoundingClientRect().width && e.getAttribute('aria-pressed') != 'true').pop(); a.scrollIntoView({block: 'nearest'}); const r = a.getBoundingClientRect(); return JSON.stringify([s.id, a.dataset.v, r.left + r.width / 2, r.top + r.height / 2]) })()`);
    const frame = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(1)))));
    let q, under = false;
    for (let tries = 0; tries < 20 && !under; tries++) {
      q = await tapAt(); await frame();
      const onTarget = () => E(`(()=>{const e=document.elementFromPoint(${q[2]},${q[3]}),b=e&&e.closest('button');return !!(b&&b.closest('#${q[0]}')&&b.dataset.v=='${q[1]}')})()`);
      under = await onTarget();
      if (under) { await p.waitForTimeout(250); await frame(); under = await onTarget() }
      if (!under) await p.waitForTimeout(150);
    }
    await p.touchscreen.tap(q[2], q[3]);
    let picked = false; for (let i = 0; i < 20 && !picked; i++) { await p.waitForTimeout(100); picked = await E(`$('${q[0]}').querySelector('[aria-pressed=true]').dataset.v`) == q[1] }
    ok(picked, `${who}, ${w}x${h}: a tap chooses ${q[1]} in ${q[0]}`, q);
    ok(await E(`$('bAdv').parentNode.id`) == (h < 500 ? 'sideBt' : 'hostOnly') && await E(`$('bGo').getBoundingClientRect().bottom <= innerHeight`), `${who}, ${w}x${h}: Advanced options and Start are where they belong`);
  }
}
/* Balanced: no large empty area is left between or under the parts (owner message 154: "gaps ... it is not balanced"). The
   window from under its header to its bottom edge, in cells of 10 px: a cell with a button, a picture or words in it is
   full. The largest empty rectangle is at most a sixth of the window. And where the choices stand beside the people, the
   two columns end at about the same height. In every mode, alone and with 2, 5 and 8 people, with none to three monsters. */
const HOLE = id => J(`(() => { const R = $('${id}'), W = innerWidth, H = innerHeight, C = 10, card = R.querySelector('.card').getBoundingClientRect(), top = R.querySelector('header').getBoundingClientRect().bottom, nx = Math.floor(W / C), ny = Math.floor(H / C), g = Array.from({length: ny}, () => new Uint8Array(nx));
  const put = r => { if (!r.width || !r.height) return; for (let y = Math.max(0, Math.floor(r.top / C)); y < Math.min(ny, r.bottom / C); y++) for (let x = Math.max(0, Math.floor(r.left / C)); x < Math.min(nx, r.right / C); x++) g[y][x] = 1 };
  /* (what a list has scrolled out of view does not count) */
  const box = e => { let r = e.getBoundingClientRect(), a = {left: r.left, right: r.right, top: r.top, bottom: r.bottom}; for (let q = e.parentElement; q && q !== R; q = q.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(q).overflowY) && getComputedStyle(q).display != 'contents') { const c = q.getBoundingClientRect(); a.top = Math.max(a.top, c.top); a.bottom = Math.min(a.bottom, c.bottom) } a.width = a.right - a.left; a.height = Math.max(0, a.bottom - a.top); return a };
  for (const e of R.querySelectorAll('button,input,svg,.tonite,.fr,#code')) put(box(e));
  const T = document.createTreeWalker(R, NodeFilter.SHOW_TEXT), D = document.createRange(); while (T.nextNode()) { const t = T.currentNode; if (!t.textContent.trim() || t.parentElement.closest('svg,[hidden]')) continue; D.selectNodeContents(t); const r = D.getBoundingClientRect(), b = box(t.parentElement); if (r.top < b.bottom) put({left: r.left, right: r.right, top: r.top, bottom: Math.min(r.bottom, b.bottom), width: r.width, height: r.height}) }
  /* the largest empty rectangle inside the card (the usual way: a histogram for every row) */
  let best = 0, at = null; const h = new Int32Array(nx), x0 = Math.ceil(card.left / C), x1 = Math.floor(card.right / C);
  for (let y = Math.ceil(top / C); y < ny; y++) { const S = []; for (let x = x0; x <= x1; x++) { h[x] = x < x1 && !g[y][x] ? h[x] + 1 : 0; let s = x; while (S.length && S[S.length - 1][1] >= h[x]) { const [i, v] = S.pop(), a = v * (x - i) * C * C; if (a > best) { best = a; at = [i * C, (y - v + 1) * C, (x - i) * C, v * C] } s = i } S.push([s, h[x]]) } }
  /* (the choices in full, and the way to start) */
  const L = $('${id}' == 'lobby' ? 'hostOnly' : 'advO'), l = [...L.children].filter(e => e.getBoundingClientRect().height).map(e => e.getBoundingClientRect().bottom), two = '${id}' == 'lobby' && W >= 900, more = L.scrollHeight > L.clientHeight + 2;
  return JSON.stringify({part: best / (W * H), at, end: two && !more ? Math.abs(Math.max(...l) - $('bGo').getBoundingClientRect().bottom) : 0, more}) })()`);
if (!only || only.includes('holes')) for (const [w, h] of [[390, 844], [360, 640], [844, 390], [740, 340], [820, 1180], [1180, 820], [1280, 720], [1920, 1080], [2560, 1440]].filter(s => !/\d/.test(only) || only.includes(s.join('x')))) {
  await p.setViewportSize({width: w, height: h}); const bad = []; let most = 0, mostAt = '';
  for (const n of [1, 2, 5, 8]) {
    await E(`menuScene();hostGame(${n < 2 ? 1 : 0});LB.code='KRTM';for(let i=1;i<${n};i++)LB.players.push({...LB.players[0],id:'q'+i,pid:'z'+i,name:['Maple','Old Tom','Wren','Wilhelmina','Bee','Hollis','Juniper'][i-1]});0`);
    for (const m of ['classic', 'night', 'hunt', 'reach', 'obj']) for (const mon of m == 'classic' ? [1, 0, 3] : [1]) {
      await E(`SET.mode='${m}';SET.mon=${mon};$('adv').hidden=true;lobbyUI();0`); const a = await HOLE('lobby');
      let c = {part: 0, end: 0}; if (m == 'classic' && n < 3) { await E(`openAdv();0`); c = await HOLE('adv'); await E(`closeAdv();0`) }
      for (const [q, x] of [['setup', a], ['Advanced options', c]]) { if (x.part > most) { most = x.part; mostAt = `${q}, ${n} people, ${m}, ${mon} monsters, ${x.at}` } if (x.part > 1 / 6 || x.end > 40) bad.push(`${q}, ${n} people, ${m}, ${mon} monsters: ${(x.part * 100).toFixed(0)}% empty at ${x.at}, ends ${x.end | 0} px apart`) }
      if (out && (m == 'classic' && mon == 1 || n == 2 && m == 'night')) await p.screenshot({path: `${out}/balance-${w}x${h}-${n}-${m}.png`});
    }
  }
  ok(!bad.length, `${w}x${h}: nothing large is left empty, alone and with 2, 5 and 8 people (at most ${(most * 100).toFixed(0)}% of the window in one piece: ${mostAt})`, bad.slice(0, 6));
}
await E(`SET.mon=1;SET.mode='classic';0`);
/* the people, however many and on whatever screen: who is host, what each wants to be, and who is picked as
   the monster, all as symbols that show, with names long enough to tell apart */
const ROWS = () => J(`JSON.stringify([...$('plist').children].map(l=>{const w=e=>e?e.getBoundingClientRect().width:0;const n=l.querySelector('.pnm');return{name:n.scrollWidth<=n.clientWidth+1?99:w(n),crown:w(l.querySelector('.hst .pi')),sym:w(l.querySelector('.dim>.pi,.pm>.pi,.pk>.pi')),mon:l.classList.contains('mon'),bg:getComputedStyle(l.querySelector('.pm')||l).backgroundColor+getComputedStyle(n).color}}))`);
for (const n of [3, 4, 6]) for (const [w, h] of [[844, 390], [667, 331], [390, 844], [360, 640], [1280, 720]]) {
  await p.setViewportSize({width: w, height: h});
  await E(`menuScene();hostGame(0);LB.code='KRTM';for(let i=0;i<${n};i++)LB.players.push({...LB.players[0],id:'q'+i,pid:'z'+i,role:'hem'[i%3],fc:i==1?'ABC123':undefined,name:['Maple','Old Tom','Wren','Wilhelmina','Bee','Hollis'][i]});SET.who='rand';lobbyUI();0`);
  const a = await ROWS(); await E(`mcSet([{w:'p',p:'z1',n:'x',k:'b'}]);0`); const b2 = await ROWS();
  ok(a.concat(b2).every(r => r.name >= 34) && a.concat(b2.filter(r => r.mon)).every(r => r.sym >= 15) && a[0].crown >= 14 && a.slice(1).every(r => !r.crown) && b2.filter(r => r.mon).length == 1 && b2[2].mon && b2[2].bg != b2[1].bg, `${n + 1} people, ${w}x${h}: a crown on the host, a symbol on everyone, the one who was picked stands out`, [a, b2].map(q => q.map(r => [r.name | 0, r.sym | 0, r.mon])));
  if (out && n == 4) await p.screenshot({path: `${out}/people-${w}x${h}.png`});
}
ok(await E(`LB.locked=1;LB.stage=0;mcSet([{w:'p',p:'gone',n:'Wren',k:'b'}]);$('lwho').textContent+'|'+$('mcLob').querySelector('.mcw').textContent`) == 'MonsterRandom|Wren left. Somebody is drawn by chance.', 'picked and gone: the lobby says that it is drawn by chance now');
/* a mode nobody can join halfway says so beside the dead switch, sideways too */
await p.setViewportSize({width: 844, height: 390});
ok(await E(`LB.locked=0;SET.mode='night';lobbyUI();$('lateWhy').getBoundingClientRect().height>10&&$('tLate').disabled`), 'a switch that cannot be used says why');
/* the picture of tonight: what stands in each land (its lit windows, its trees) is above the words, not under them */
await E(`menuScene();hostGame(1);0`);
for (const [w, h] of [[844, 390], [844, 340], [740, 340], [740, 300], [667, 331], [568, 270], [932, 430], [1280, 720], [1920, 1080]]) {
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
for (const [m, row] of [['classic', 'lastRow'], ['night', 'lenRow'], ['hunt', 'lenRow'], ['reach', 'flareRow'], ['obj', 'goalRow']]) {
  await E(`$('sMode').querySelector('[data-v=${m}]').click()`);
  ok(await E(`['lenRow','lastRow','goalRow','flareRow'].filter(i=>$(i).getBoundingClientRect().height).join()`) == row, `${m}: ${row || 'nothing to set'}`);
}
/* a thing to find, off and on; the picture of tonight follows */
ok(await E(`openAdv();const b=$('opts').querySelector('[data-k=revolver]');b.click();const a=b.getAttribute('aria-pressed')=='false'&&SET.opt.items.revolver===false;b.click();closeAdv();a&&b.getAttribute('aria-pressed')=='true'`), 'a thing to find is switched off and on again');
await p.setViewportSize({width: 1280, height: 720});
ok(await E(`$('sMap').querySelector('[data-v="4"]').click();$('sMode').querySelector('[data-v=obj]').click();{const r=$('sGoals').querySelector('input');r.value=5;r.oninput()};$('tonite').textContent`).then(t => /Objectives.*6 objectives.*Farmland/.test(t)), 'the picture of tonight says what is set up');
/* arrow keys and a controller go along a row and down to the next; Enter chooses */
await E(`$('sMode').querySelector('[data-v=classic]').focus();0`);
await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
ok(await E(`document.activeElement.dataset.v`) == 'hunt', 'arrow keys move along a row', await E(`document.activeElement.outerHTML.slice(0,80)`));
await p.keyboard.press('Enter'); ok(await E(`SET.mode`) == 'hunt', 'Enter chooses');
await p.keyboard.press('ArrowDown'); ok(await E(`document.activeElement.parentNode.id`) == 'sLen', 'down goes to the choice that belongs to the mode', await E(`document.activeElement.parentNode.id`));
await E(`padNav(1,0);0`); await p.keyboard.press('ArrowDown'); ok(await E(`document.activeElement.parentNode.id`) == 'sMap', 'and on to the lands, with a controller too', await E(`document.activeElement.parentNode.id`));
let seen = await J(`(()=>{const S=new Set();$('sMode').firstElementChild.focus();for(let i=0;i<40;i++){S.add(document.activeElement.parentNode.id);padNav(0,1)}return JSON.stringify([...S])})()`);
ok(['sMode', 'sLen', 'sMap', 'sAll'].every(i => seen.includes(i)), 'down and down again reaches the rows one after another', seen);
/* quick: opening the setup and choosing never hold a frame up (the time in our own code and in laying the page out) */
const ms = await J(`(()=>{const t=f=>{const a=performance.now();f();$('hostOnly').getBoundingClientRect();return performance.now()-a},L=[];for(let i=0;i<9;i++)L.push(t(()=>$('sMap').querySelector('[data-v="'+i%5+'"]').click()));return JSON.stringify(L.sort((a,b)=>a-b)[0])})()`);
console.log(`info  a tap on a tile: ${ms.toFixed(1)} ms on this machine`); ok(ms < 40, 'a tap on a tile is quick', ms);
ok(!errs.length, 'no page errors', errs.slice(0, 5));
await b.close(); console.log(fails ? fails + ' failed' : 'game setup ok'); process.exit(fails ? 1 : 0);
