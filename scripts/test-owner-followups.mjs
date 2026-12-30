// Owner follow-ups for the customize release: the name flow has one box for the new name, OK then Yes, and the daily
// rule; loadouts stay a fixed popup where Edit changes a name and icon; the main-menu loadout is the game default
// unless picked in the lobby; the stats panel has Simple and Detailed tabs and remembers the choice; and Customize
// always reopens on its first page (Name).
// Usage: node scripts/test-owner-followups.mjs
import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url))), require = createRequire(import.meta.url), {chromium} = require('playwright');
let fails = 0; const ok = (c, what, extra) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (extra !== undefined && !c ? ' ' + JSON.stringify(extra) : '')); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}}), errs = []; p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto(pathToFileURL(join(root, 'index.html')).href); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify((()=>{${s}})())`));
try {
if (await p.isVisible('#wY')) await E(`$('wY').click();0`);
/* ---- name flow: one box, checked, OK then Yes ---- */
await E(`S.calm=1;menuScene();show('menu');openCust();0`);
ok(await E(`CUST.tab=='name'`), 'Customize opens on the first page, Name');
const oldName = await E(`ME.name`);
await E(`openNameFlow();0`);
const flow = await J(`const i=$('dlgB').querySelector('[data-k=nmi]');return {inputs:$('dlgB').querySelectorAll('input').length, val:i.value, stat:$('dlgB').querySelector('[data-k=nmstat]').textContent, btns:[...$('dlgR').children].map(b=>b.textContent), title:$('dlgT').textContent}`);
ok(flow.inputs == 1 && flow.val == oldName && /taken by you/i.test(flow.stat) && flow.btns.join() == 'Cancel,OK' && flow.title == 'Please enter your name', 'the name flow opens with your current name in the box, says it is taken by you, and just asks for your name', flow);
await E(`const i=$('dlgB').querySelector('[data-k=nmi]');i.value=${JSON.stringify(oldName)};i.dispatchEvent(new Event('input',{bubbles:true}));0`);
await p.waitForTimeout(400);
ok(await E(`/taken by you/i.test($('dlgB').querySelector('[data-k=nmstat]').textContent)`), 'typing your current name says it is taken by you');
await E(`const i=$('dlgB').querySelector('[data-k=nmi]');i.value='Zephyr Finch';i.dispatchEvent(new Event('input',{bubbles:true}));0`);
await p.waitForTimeout(400);
ok(await E(`/available/i.test($('dlgB').querySelector('[data-k=nmstat]').textContent)&&ME.name==${JSON.stringify(oldName)}`), 'an available name is said to be available before anything changes');
await E(`[...$('dlgR').children].find(b=>b.textContent=='OK').click();0`);
const conf = await J(`return {title:$('dlgT').textContent, txt:$('dlg').textContent, btns:[...$('dlgR').children].map(b=>b.textContent), name:ME.name}`);
ok(conf.title == 'Change your name?' && /Zephyr Finch/.test(conf.txt) && !conf.txt.includes('from') && conf.btns.includes('Yes, change it') && conf.name == oldName, 'OK asks a plain Yes to change to the new name, and the name has not changed yet', conf);
await E(`[...$('dlgR').children].find(b=>b.textContent=='Yes, change it').click();0`);
const renamed = await J(`return {name:ME.name, stored:JSON.parse(localStorage.getItem('gw_name')), left:nameState().left, dlg:$('dlg').hidden}`);
ok(renamed.name == 'Zephyr Finch' && renamed.stored == 'Zephyr Finch' && renamed.left == 1 && renamed.dlg, 'only Yes changes the name, and one change is left on the first day', renamed);
/* no changes left today: available is said, but OK does not open the Yes question */
await E(`nameSaveState({day:nmDay(),n:2,max:2,left:0,first:true});openNameFlow();const i=$('dlgB').querySelector('[data-k=nmi]');i.value='Misty Vale';i.dispatchEvent(new Event('input',{bubbles:true}));0`);
await p.waitForTimeout(400);
ok(await E(`/available/i.test($('dlgB').querySelector('[data-k=nmstat]').textContent)&&/no name changes left/i.test($('dlgB').querySelector('[data-k=nmstat]').textContent)`), 'with both changes used the flow still says the name is available, and that no changes are left');
await E(`[...$('dlgR').children].find(b=>b.textContent=='OK').click();0`);
const blocked = await J(`return {title:$('dlgT').textContent, name:ME.name}`);
ok(blocked.title == 'Please enter your name' && blocked.name == 'Zephyr Finch', 'OK with no changes left does not open the Yes question and changes nothing', blocked);
await E(`dlgCancel();0`);

/* ---- loadouts: fixed popup, Edit for name and icon; main-menu loadout is the game default ---- */
await E(`(()=>{const base=cleanAp({}), sp=splitAp(base);
  ME.name='Zephyr Finch'; ME.loadouts=[{id:'lw',name:'Winter',ic:'snow',ap:{...sp.l,ol:8,st:4}},{id:'ls',name:'Summer',ic:'leaf',ap:{...sp.l,ol:0,st:2,sh:3}}];
  ME.savedLo=JSON.parse(JSON.stringify(ME.loadouts)); ME.cur='lw'; ME.savedCur='lw'; ME.person=sp.p; ME.ap=joinAp(sp.p,ME.loadouts[0].ap); syncSavedSnap(); menuSync(); lookSave(); 0})()`);
await E(`$('loBtn').click();0`);
const pop = await J(`return {sizes:document.querySelectorAll('#loPop .loSizes button,#loPop [data-sz]').length, edits:document.querySelectorAll('#loPop .loEdit').length, w:$('loPop').getBoundingClientRect().width, form:getComputedStyle(document.querySelector('#loPop .loForm')).display}`);
ok(pop.sizes == 0 && pop.edits == 2 && pop.form == 'none', 'the loadouts popup is fixed with no resizing, and an Edit button on each loadout', pop);
await E(`$('loEdit-lw').click();document.querySelector('#loIc-lw-star').click();$('loSet-lw').click();0`);
const iconOnly = await J(`const l=ME.loadouts.find(l=>l.id=='lw');return {name:l.name,ic:l.ic,closed:!document.querySelector('#loPop .loCard.editing'),err:$('loErr-lw').hidden}`);
ok(iconOnly.name == 'Winter' && iconOnly.ic == 'star' && iconOnly.closed && iconOnly.err, 'Edit can change only the icon and keeps the loadout name', iconOnly);
await E(`lookRestore();loPopClose();closeCustNow();menuSync();0`);

/* main menu Winter starts a game as Winter; a lobby pick is for that lobby only */
await E(`SET.role='h';SET.soloWho='ai';SET.mon=1;hostGame(1);0`);
const g0 = await J(`return {id:lobLoadNow()&&lobLoadNow().id, load:lobLoadName(), p:LB.players[0].load, ol:LB.players[0].ap.ol, st:LB.players[0].ap.st}`);
ok(g0.id == 'lw' && g0.load == 'Winter' && g0.p == 'Winter' && g0.ol === 8 && g0.st === 4, 'a new game starts from the main-menu loadout (Winter)', g0);
await E(`lobbyPickLoadout('ls');0`);
const g1 = await J(`return {id:lobLoadNow().id, cur:ME.cur, savedCur:ME.savedCur, load:lobLoadName(), p:LB.players[0].load, ol:LB.players[0].ap.ol, st:LB.players[0].ap.st, stored:JSON.parse(localStorage.getItem('gw_loadout'))}`);
ok(g1.id == 'ls' && g1.cur == 'lw' && g1.savedCur == 'lw' && g1.load == 'Summer' && g1.p == 'Summer' && g1.ol === 0 && g1.st === 2 && g1.stored == 'lw', 'a pick in the lobby changes this lobby only and leaves the main-menu loadout alone', g1);
await E(`SET.len=30;startNight();0`);
const night = await J(`const e=G.setup&&G.setup.ents&&G.setup.ents.find(e=>e.own==Net.id||e.own);return {phase:G.phase, ol:e&&e.ap.ol, st:e&&e.ap.st}`);
ok(night.ol === 0 && night.st === 2, 'the night actually starts with the loadout picked in the lobby (Summer)', night);
await E(`toMenu(1);menuScene();hostGame(1);0`);
const g2 = await J(`return {id:lobLoadNow().id, load:lobLoadName()}`);
ok(g2.id == 'lw' && g2.load == 'Winter', 'the next game starts from the main-menu loadout again, not the last lobby pick', g2);
await E(`toMenu(1);menuScene();menuLoadoutGo(1);0`);
const sw = await J(`return {cur:ME.cur, name:$('mloName').textContent}`);
ok(sw.cur == 'ls' && sw.name == 'Summer', 'sliding the main menu to Summer changes the main-menu loadout', sw);
await E(`hostGame(1);0`);
const g3 = await J(`return {id:lobLoadNow().id, load:lobLoadName(), ol:LB.players[0].ap.ol}`);
ok(g3.id == 'ls' && g3.load == 'Summer' && g3.ol === 0, 'whatever loadout is on the main menu is the game default (Summer)', g3);
await E(`toMenu(1);menuScene();0`);

/* ---- stats: Simple / Detailed, remembered, layout fits ---- */
await E(`openCust();0`);
const simple = await J(`return {tab:CUST.tab, view:STP.view, keys:[...$('stats').children].map(r=>r.dataset.k), sels:[...$('stTabs').querySelectorAll('button')].map(b=>b.getAttribute('aria-selected')), stored:localStorage.getItem('gw_statview')}`);
ok(simple.tab == 'name' && simple.view == 'simple' && simple.keys.join() == 'speed,stamina,health,strength,footing,warm,noise,guard' && simple.sels.join() == 'true,false' && simple.stored == null, 'stats open on Simple with the big things (speed, stamina, toughness, strength, footing, warmth, noise, protection)', simple);
await E(`document.querySelector('#stDetailed').click();0`);
const det = await J(`return {keys:[...$('stats').children].map(r=>r.dataset.k), sels:[...$('stTabs').querySelectorAll('button')].map(b=>b.getAttribute('aria-selected')), stored:JSON.parse(localStorage.getItem('gw_statview'))}`);
ok(det.keys.length >= 17 && det.keys.includes('sight') && det.keys.includes('night') && det.keys.includes('hearing') && det.keys.includes('heat') && det.keys.includes('hide') && det.keys.includes('seen') && det.sels.join() == 'false,true' && det.stored == 'detailed', 'Detailed shows every detail, including Eyesight and Night sight', det);
ok(!det.keys.some(k => ['hit', 'far', 'shot', 'range', 'mag', 'from', 'glow', 'lure', 'ties', 'tie'].includes(k)), 'Detailed still keeps the numbers of the thing in your hands on its own card');
await E(`custGo('body');closeCustNow();openCust();0`);
const re1 = await J(`return {tab:CUST.tab, grp:CUST.grp, keys:[...$('stats').children].map(r=>r.dataset.k), sel:document.querySelector('#stDetailed').getAttribute('aria-selected')}`);
ok(re1.tab == 'name' && re1.grp == 'person' && re1.sel == 'true' && re1.keys.includes('sight'), 'leaving and coming back starts on Name and keeps Detailed');
await E(`document.querySelector('#stSimple').click();closeCustNow();openCust();0`);
const re2 = await J(`return {tab:CUST.tab, n:$('stats').children.length, sel:document.querySelector('#stSimple').getAttribute('aria-selected'), stored:JSON.parse(localStorage.getItem('gw_statview'))}`);
ok(re2.tab == 'name' && re2.n == 8 && re2.sel == 'true' && re2.stored == 'simple', 'Simple is remembered too when Customize reopens on Name');
await E(`document.querySelector('#stDetailed').click();0`);
await p.reload(); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
if (await p.isVisible('#wY')) await E(`$('wY').click();0`);
await E(`S.calm=1;menuScene();show('menu');openCust('body');0`);
const re3 = await J(`return {tab:CUST.tab, view:STP.view, keys:[...$('stats').children].map(r=>r.dataset.k), sel:document.querySelector('#stDetailed').getAttribute('aria-selected')}`);
ok(re3.tab == 'body' && re3.view == 'detailed' && re3.sel == 'true' && re3.keys.includes('sight'), 'the stats tab stays Detailed after a page reload (and an explicit page still opens that page)');
for (const [w, h] of [[1280, 720], [360, 740], [844, 390]]) {
  await p.setViewportSize({width: w, height: h}); await p.waitForTimeout(120);
  await E(`if(!$('cust').hidden)closeCustNow();menuScene();show('menu');openCust('body');statsShow(true);0`); await p.waitForTimeout(80);
  for (const view of ['simple', 'detailed']) {
    await E(`document.querySelector('#st${view == 'simple' ? 'Simple' : 'Detailed'}').click();0`); await p.waitForTimeout(80);
    const lay = await J(`const R=e=>e.getBoundingClientRect(),pn=R($('spanel')),tb=R($('stTabs')),rows=[...$('stats').children].map(R),W=innerWidth,H=innerHeight;
      return {ok:pn.left>=-.5&&pn.top>=-.5&&pn.right<=W+.5&&pn.bottom<=H+.5,tabsIn:tb.left>=pn.left-.5&&tb.right<=pn.right+.5&&tb.top>=pn.top-.5&&tb.bottom<=pn.bottom+.5,noOverlap:rows.every(r=>r.top>=tb.bottom-.5||r.bottom<=tb.top+.5),n:rows.length,sel:document.querySelector('#stTabs [aria-selected=true]').dataset.v}`);
    ok(lay.ok && lay.tabsIn && lay.noOverlap && lay.sel == view && lay.n == (view == 'simple' ? 8 : 17), w + 'x' + h + ' ' + view + ': the stats tabs and every row fit the panel', lay);
  }
}
await E(`closeCustNow();0`);
} catch (e) { fails++; console.log('FAIL threw: ' + (e && e.stack || e)); }
await b.close(); if (errs.length) { fails++; console.log('FAIL page errors: ' + errs.slice(0, 3).join(' | ')) }
console.log(fails ? fails + ' failed' : 'owner follow-ups ok'); process.exit(fails ? 1 : 0);
