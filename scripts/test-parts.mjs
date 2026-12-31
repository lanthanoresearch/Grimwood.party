// The parts of the setup screen (owner message 217: "different sections need to be obviously different sections"): each is
// a card with a gap round it, a heading and what is chosen in it; on a phone it folds and says the same folded, one tap
// opens it and it stays the way it was left; each question about the monster is a panel of its own; on big screens
// everything shows and nothing folds.
// Usage: node scripts/test-parts.mjs [outDir]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = process.argv[2] && resolve(process.argv[2]); if (out) mkdirSync(out, {recursive: true});
let fails = 0; const errs = [], ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await (await b.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true})).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
const E = s => p.evaluate(s => window.__E(s), s), J = s => E(`JSON.stringify(${s})`).then(JSON.parse);
const load = async () => { await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 600000}); await p.evaluate(() => window.__ready); await E(`Net.tr=()=>{};if(!$('warn').hidden)$('warn').hidden=true;0`); await p.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'}) };
await load(); await E(`hostGame(1);0`);
/* the cards on screen, from the top: where they are, their heading, what it says, folded or not */
const cards = () => J(`[...document.querySelectorAll('#hostOnly>section,#psec')].filter((e,i,L)=>L.indexOf(e)==i&&e.getBoundingClientRect().height).map(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return{id:e.id,x:r.left,t:r.top,b:r.bottom,r:r.right,name:e.querySelector('.ost').textContent,say:e.querySelector('.osv').textContent,seen:e.querySelector('.osv').getBoundingClientRect().height>0,shut:e.classList.contains('shut'),line:parseFloat(c.borderTopWidth),bg:c.backgroundColor,rows:[...e.querySelectorAll('.tl')].filter(x=>x.getBoundingClientRect().height).length}}).sort((a,b)=>a.t-b.t||a.x-b.x)`);
const apart = L => L.every((a, i) => L.every((c, j) => i == j || a.b + 8 <= c.t || c.b + 8 <= a.t || a.r + 8 <= c.x || c.r + 8 <= a.x)) && L.every(a => a.line >= 1 && a.bg != 'rgba(0, 0, 0, 0)');
for (const [w, h] of [[390, 844], [360, 640], [844, 390], [667, 331]]) {
  await p.setViewportSize({width: w, height: h}); await E(`for(const k of PART_ORDER)partOpen[k]=k=='modesec';partFold();lobbyUI();0`);
  const L = await cards(), M = L.find(c => c.id == 'monsec');
  ok(L.length == 4 && apart(L) && L.every(c => c.name && c.say && c.seen), `${w}x${h}: ${L.length} cards with a gap and a line round each, all say what is chosen`, L);
  ok(L.filter(c => !c.shut).map(c => c.id).join() == 'modesec' && L.every(c => c.shut == !c.rows), '  only the mode is open to begin with');
  ok(/One monster/.test(M.say) && /AI plays it/.test(M.say) && /awake at once/.test(M.say), '  folded, it says who the monster is: ' + M.say);
  if (out) await p.screenshot({path: `${out}/folded-${w}x${h}.png`});
  await E(`$('monsec').scrollIntoView({block:'nearest'});0`); const q = await J(`(r=>[r.left+r.width/2,r.top+r.height/2,r.height])($('monsec').querySelector('.osh').getBoundingClientRect())`); await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(60);
  const N = await cards(); ok(q[2] >= 44 && !N.find(c => c.id == 'monsec').shut && !N.find(c => c.id == 'modesec').shut && N.find(c => c.id == 'mapsec').shut, '  a tap opens that one, and leaves the others as they are');
  /* inside: a panel for each question */
  const Q = await J(`[...$('monsec').querySelectorAll('.monr>.f,.mstr')].filter(e=>e.getBoundingClientRect().height).map(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return{x:r.left,t:r.top,b:r.bottom,r:r.right,line:parseFloat(c.borderTopWidth),bg:c.backgroundColor}})`);
  ok(Q.length == 5 && Q.every((a, i) => a.line >= 1 && a.bg != 'rgba(0, 0, 0, 0)' && Q.every((c, j) => i == j || a.b + 7 <= c.t || c.b + 7 <= a.t || a.r + 7 <= c.x || c.r + 7 <= a.x)), '  how many, which, who plays it, the monster itself, when it wakes, how strong: a panel each', Q);
  if (out) await p.screenshot({path: `${out}/open-${w}x${h}.png`});
  await E(`$('sWho').querySelector('[data-v=me]').click();$('sMon').querySelector('[data-v="2"]').click();0`); ok(/^Two monsters · you and AI play them/.test((await cards()).find(c => c.id == 'monsec').say), '  another choice is said at once'); await E(`$('sWho').querySelector('[data-v=ai]').click();$('sMon').querySelector('[data-v="1"]').click();0`);
}
await load(); await E(`hostGame(1);0`); ok(await E(`!$('monsec').classList.contains('shut')&&$('mapsec').classList.contains('shut')`), 'a fresh page has them open and folded the way they were left');
await E(`$('bMonAdv').click();0`); await p.waitForTimeout(80); ok(await E(`!$('adv').hidden&&$('advMon').getBoundingClientRect().height>0&&$('advMon').classList.contains('here')`), 'Strength and power opens them'); await E(`closeAdv();0`);
await E(`$('sMon').querySelector('[data-v="0"]').click();0`); ok(await E(`$('monsec').querySelector('.osv').textContent=='No monster'&&$('bMonAdv').hidden`), 'without a monster: it says so and asks nothing more'); await E(`$('sMon').querySelector('[data-v="1"]').click();0`);
for (const [w, h] of [[820, 1180], [1180, 820], [1280, 720], [1920, 1080]]) {
  await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(80); await E(`for(const k of PART_ORDER)partOpen[k]=0;partFold();lobbyUI();0`); const L = (await cards()).filter(c => c.id != 'psec' || w < 900);
  ok(L.length >= 3 && apart(L) && L.every(c => !c.shut && c.rows), `${w}x${h}: every card shows its choices, nothing folds`, L); if (out) await p.screenshot({path: `${out}/wide-${w}x${h}.png`});
}
ok(!errs.length, 'no page errors', errs.slice(0, 5));
await b.close(); console.log(fails ? fails + ' failed' : 'parts ok'); process.exit(fails ? 1 : 0);
