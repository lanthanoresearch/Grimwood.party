// Custom in the row "Buildings and gear" (owner messages 153 and 225): always the last choice, whatever is picked and also
// after leaving, a night and loading the page again; a tap opens the six amounts in a pop-up; Cancel (Esc, B, Back, a tap
// outside) puts back what was; Done takes them; ready-made amounts never wipe your own; Advanced options has the same
// numbers; the pop-up fits small screens and works by finger, mouse, keys and controller; who joined sees it, without Edit.
// Usage: node scripts/test-own-amounts.mjs [outDir]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = process.argv[2] && resolve(process.argv[2]); if (out) mkdirSync(out, {recursive: true});
let fails = 0; const errs = [], ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await (await b.newContext({viewport: {width: 1280, height: 720}, hasTouch: true})).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() == 'error' && errs.push(m.text()));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
const E = s => p.evaluate(s => window.__E(s), s), J = s => E(`JSON.stringify(${s})`).then(JSON.parse);
const load = async () => { await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 600000}); await p.evaluate(() => window.__ready); await E(`Net.tr=()=>{};$('warn').hidden=true;setupArt();for(const k of PART_ORDER)partOpen[k]=1;partFold();DEV='kb';hostGame(1);0`);
  await p.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'}) };
const shot = async n => { if (out) await p.screenshot({path: `${out}/${n}.png`}) };
const choices = () => J(`[...$('sAll').querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width).map(b=>b.dataset.v).join()`), on = () => J(`[...$('sAll').querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.v).join()`);
const amts = () => J(`AMTS.map(([k])=>SET.opt[k]).join()`), openIs = () => J(`!!DLG.on&&DLG.on.o.cls=='ownd'&&!$('dlg').hidden`);
const pick = v => p.click(`#sAll [data-v="${v}"]`), rows = `$('dlgB').querySelectorAll('.ownr')`, set = (r, v) => p.click(`#dlgB .ownp >> nth=${r / 3 | 0} >> .ownr >> nth=${r % 3} >> [data-v="${v}"]`), btn = t => p.click(`#dlgR button:text-is("${t}")`);
await load();

ok(await choices() == '1,2,3,4,x' && await on() == '2' && await J(`$('mixRow').hidden`), 'Few, Normal, Many, A lot and, last, Custom are there from the start');
await pick('x'); ok(await openIs() && await J(`$('dlgT').textContent`) == 'What do you want to find out there?' && await J(`$('adv').hidden&&${rows}.length`) == 6, 'a tap on Custom opens the pop-up with all six amounts');
await set(1, 4); await btn('Cancel'); ok(!await openIs() && await on() == '2' && await amts() == '2,2,2,2,2,2' && !await J(`SET.mix||null`), 'Cancel: what was picked before, and nothing else');
for (const [how, go] of [['Esc', () => p.keyboard.press('Escape')], ['Back', () => E(`navStep();0`)], ['a tap outside', () => p.mouse.click(5, 400)]]) { await pick('x'); await set(1, 4); await go(); ok(!await openIs() && await on() == '2' && await J(`!$('lobby').hidden`), how + ' closes only the pop-up, like Cancel') }
await pick('x'); await btn('Done'); ok(await on() == '2', 'Done with everything Normal is Normal');
await pick('x'); await set(1, 3); await set(5, 1); await btn('Done');
ok(await on() == 'x' && await amts() == '2,3,2,2,2,1', 'Done: Custom is picked, with what was set', await amts());
ok(await J(`$('mixS').textContent`) == 'Many weapons, few lights' && /Many weapons, few lights/.test(await J(`$('sAll').querySelector('[data-v=x]').getAttribute('aria-label')`)) && await J(`$('bMix').getBoundingClientRect().width>0`), 'it says what it is, with Edit', await J(`$('mixS').textContent`)); await shot('custom-1280');
await p.click('#bMix'); ok(await openIs() && await J(`[...${rows}].map(r=>r.querySelector('[aria-pressed=true]').dataset.v).join()`) == '2,3,2,2,2,1', 'Edit opens it again, as it was set'); await btn('Cancel'); ok(await on() == 'x' && await amts() == '2,3,2,2,2,1', '  and Cancel leaves it');
for (const v of [1, 2, 3, 4]) { await pick(v); const c = await choices(), a = await amts(), m = await J(`$('mixRow').hidden`); await pick('x'); const q = await J(`[...${rows}].map(r=>r.querySelector('[aria-pressed=true]').dataset.v).join()`); await btn('Done'); ok(c == '1,2,3,4,x' && a == Array(6).fill(v).join() && m && q == '2,3,2,2,2,1' && await amts() == q, `${['', 'Few', 'Normal', 'Many', 'A lot'][v]}: Custom stays, and has the same set as before`) }
await p.click('#bMix'); await p.click('#dlgB .owna [data-v="2"]'); ok(await J(`[...${rows}].every(r=>r.querySelector('[aria-pressed=true]').dataset.v==2)`), 'Everything: Normal puts all of them back'); await btn('Done'); ok(await on() == '2' && await J(`SET.mix.nw`) == 3, '  Done: Normal is picked, and your own set is still remembered');

/* the same numbers in Advanced options */
await pick('x'); await btn('Done'); await E(`openAdv('amtsec');0`); ok(await J(`$('s_nw').querySelector('[aria-pressed=true]').dataset.v+$('s_nl').querySelector('[aria-pressed=true]').dataset.v`) == '31', 'Advanced options shows the same numbers');
await E(`closeAdv();0`); await pick(2); await E(`openAdv('amtsec');$('s_nm').querySelector('[data-v="0"]').click();closeAdv();0`);
ok(await on() == 'x' && await J(`$('mixS').textContent`) == 'No medical' && await J(`SET.mix.nm`) === 0, 'changing one there picks Custom'); await pick('x'); await set(2, 4); await btn('Done'); ok(await amts() == '2,2,4,0,2,2', '  and the pop-up goes on from it', await amts());

/* it stays: leaving, a night, a saved setup, loading again; with a ready-made amount chosen */
await pick(3); await E(`lobbyLeave();hostGame(1);0`); ok(await choices() == '1,2,3,4,x' && await on() == '3', 'after leaving the screen Custom is there');
await E(`presetSave('One');presetLoad(presets()[0]);startNight();0`); await E(`toMenu();openPlay();hostGame(1);0`); ok(await J(`Object.values(SET.mix).join()`) == '2,2,4,0,2,2', 'after a saved setup and a night');
await load(); ok(await choices() == '1,2,3,4,x' && await on() == '3', 'and after loading the page'); await pick('x'); await btn('Done'); ok(await amts() == '2,2,4,0,2,2', '  with the same set');

/* keys and controller; the focus stays inside */
await E(`$('sAll').querySelector('[data-v="4"]').focus();0`); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
ok(await openIs() && await J(`!!document.activeElement.closest('.ownr')`), 'keys: arrow to Custom, Enter opens, the focus is on the first amount');
let inside = true; for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); inside = inside && await J(`!!document.activeElement.closest('#dlg')`) } for (let i = 0; i < 12; i++) { await p.keyboard.press('ArrowUp'); inside = inside && await J(`!!document.activeElement.closest('#dlg')`) } ok(inside, 'Tab and the arrows stay in the pop-up');
await E(`[...${rows}][0].querySelector('[data-v="1"]').focus();0`); await p.keyboard.press('Space'); const seen = await J(`(()=>{const S=new Set();for(let i=0;i<12;i++){padNav(0,1);const a=document.activeElement;S.add(a.closest('.ownr')?a.parentNode.getAttribute('aria-label'):a.textContent)}return[...S]})()`);
ok(['Weapons', 'Ammunition', 'Medical', 'Gear', 'Lights'].every(n => seen.includes(n)) && seen.some(n => n == 'Done' || n == 'Cancel'), 'controller: down and down reaches every row and the buttons', seen);
await E(`dlgCancel();0`); ok(await amts() == '2,2,4,0,2,2' && await J(`document.activeElement.dataset.v`) == 'x', 'B closes it like Cancel, and the focus is back on Custom');

/* it fits: nothing cut off, to be hit by a finger, words inside; also the line under the row */
for (const [w, h] of [[320, 568], [360, 640], [390, 844], [568, 320], [667, 331], [844, 390], [820, 1180], [1280, 720], [1920, 1080]]) {
  await p.setViewportSize({width: w, height: h}); await E(`DEV='touch';amtPop();0`); await p.waitForTimeout(60);
  const bad = await J(`(()=>{const L=[],D=$('dlg').firstElementChild,q=D.getBoundingClientRect();if(q.top<0||q.bottom>innerHeight||q.left<0||q.right>innerWidth)L.push('off the screen');if(D.scrollHeight>D.clientHeight+1&&innerHeight>=331)L.push('has to be scrolled by '+(D.scrollHeight-D.clientHeight));if(D.scrollWidth>D.clientWidth+1)L.push('wider than itself');
    for(const e of D.querySelectorAll('button')){const r=e.getBoundingClientRect(),n=e.getAttribute('aria-label')||e.textContent;if(r.width<39.5||r.height<39.5)L.push(n+' '+(r.width|0)+'x'+(r.height|0))}
    const T=document.createTreeWalker(D,NodeFilter.SHOW_TEXT),R=document.createRange();while(T.nextNode()){const e=T.currentNode.parentElement;if(!e.getBoundingClientRect().width)continue;R.selectNodeContents(T.currentNode);const r=R.getBoundingClientRect(),b=e.closest('button,.ownn,.f>span,.ownw>span,h2').getBoundingClientRect();if(r.left<b.left-.5||r.right>b.right+.5)L.push('"'+e.textContent+'" runs out');if(parseFloat(getComputedStyle(e).fontSize)<12)L.push('"'+e.textContent+'" is small')}return L})()`);
  ok(!bad.length, `${w}x${h}: the pop-up fits`, bad); await shot(`popup-${w}x${h}`);
  await p.touchscreen.tap(...await J(`(()=>{const b=[...${rows}][5].querySelector('[data-v="4"]');b.scrollIntoView({block:'nearest'});const r=b.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()`)); ok(await J(`[...${rows}][5].querySelector('[aria-pressed=true]').dataset.v`) == '4', '  a finger sets the last one'); await E(`dlgCancel();$('bMix').scrollIntoView({block:'nearest'});0`);
  const m = await J(`(()=>{const r=$('mixRow').getBoundingClientRect(),q=$('mapsec').getBoundingClientRect(),b=$('bMix').getBoundingClientRect(),t=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return[r.left>=q.left&&r.right<=q.right&&r.bottom<=q.bottom,b.height>=39.5&&b.width>=39.5,!!t&&!!t.closest('#bMix')]})()`); ok(m.every(x => x), '  the line under the row fits, and Edit can be hit', m); await shot(`row-${w}x${h}`);
}
/* somebody who joined sees what it is, and cannot change it */
await E(`LB.host=false;LB.solo=false;LB.cfg={...lobCfg()};lobbyUI();amtPop();0`); await E(`$('bLobbySet').click();0`); ok(!await openIs() && await J(`$('bMix').getBoundingClientRect().width`) == 0 && /lot of ammunition, no medical/i.test(await J(`$('lobbySum').textContent`)), 'who joined reads it in Game settings, without Edit');
ok(!errs.length, 'no page errors', errs.slice(0, 5)); await b.close(); console.log(fails ? fails + ' failed' : 'own amounts ok'); process.exit(fails ? 1 : 0);
