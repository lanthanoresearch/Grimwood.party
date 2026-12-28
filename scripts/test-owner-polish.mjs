// Owner requests for this update: whole-head masks on the Head tab with clear compatibility, the gas mask's
// stamina help on its card, loadout previews on the main menu and your profile, and the feet stepping round
// when the person on the menu turns. Browser, low quality. Usage: node scripts/test-owner-polish.mjs
import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url))), require = createRequire(import.meta.url), {chromium} = require('playwright');
let fails = 0; const ok = (c, what, more) => { console.log((c ? '  ok    ' : '  FAIL  ') + what + (c || more == null ? '' : ': ' + JSON.stringify(more).slice(0, 300))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}}), errs = []; p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto(pathToFileURL(join(root, 'index.html')).href); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`S.calm=1; menuScene(); openCust('head'); 0`); await p.waitForTimeout(200);
const choices = k => E(`[...document.querySelectorAll('#cbody .cf[data-k=${k}] button[role=radio]')].map(b => b.getAttribute('aria-label'))`);
const clickChoice = (k, name) => E(`(()=>{const b=[...document.querySelectorAll('#cbody .cf[data-k=${k}] button[role=radio]')].find(b=>b.getAttribute('aria-label').split(' — ')[0]==${JSON.stringify(name)});if(!b)return false;b.click();return true})()`);

const head = await choices('hat');
ok(['Balaclava', 'Sack', 'Hockey mask', 'Gas mask', 'Beanie'].every(n => head.some(x => x.split(' — ')[0] === n)), 'Head tab has beanie, hockey mask, gas mask, balaclava and sack', head);
await E(`$('ctabs').querySelector('[data-v="mask"]').click(); 0`); await p.waitForTimeout(120);
const mask = await choices('f');
ok(!['Balaclava', 'Sack', 'Hockey mask', 'Gas mask'].some(n => mask.some(x => x.split(' — ')[0] === n)) && mask.includes('Bandana'), 'Mask tab keeps the eye and lower-face things, not the whole-head masks', mask);
await E(`$('ctabs').querySelector('[data-v="head"]').click(); 0`); await p.waitForTimeout(120);
ok(await clickChoice('hat', 'Balaclava') && await E(`ME.ap.f`) === 4, 'a balaclava can be picked on the Head tab');
ok(await clickChoice('hat', 'Beanie') && await E(`ME.ap.hat`) === 1 && await E(`ME.ap.f`) === 0, 'picking a beanie takes the balaclava off');
const bLabel = await E(`[...document.querySelectorAll('#cbody .cf[data-k=hat] button[role=radio]')].find(b=>b.getAttribute('aria-label').startsWith('Balaclava')).getAttribute('aria-label')`);
ok(/doesn't work with beanie/i.test(bLabel), 'the balaclava choice says plainly it does not work with the beanie', bLabel);
ok(await clickChoice('hat', 'Gas mask') && await E(`ME.ap.f`) === 3, 'the gas mask can be picked on the Head tab');
await p.waitForTimeout(80);
const card = await E(`({n:$('thN').textContent, s:[...$('thS').children].map(x=>x.textContent)})`);
ok(card.n === 'Gas mask' && card.s.some(x => /Stamina/.test(x)), 'the gas mask card shows its Stamina help', card);

/* main menu: show each saved loadout on the person */
await E(`(()=>{const base=ME.saved||ME.ap, sp=splitAp(base);
  ME.loadouts=[{id:'lw',name:'Winter',ic:'snow',ap:{...sp.l,ol:8}},{id:'ls',name:'Summer',ic:'leaf',ap:{...sp.l,ol:0,sh:3}}];
  ME.savedLo=JSON.parse(JSON.stringify(ME.loadouts)); ME.cur='lw'; ME.savedCur='lw'; ME.person=sp.p; ME.ap=joinAp(sp.p,ME.loadouts[0].ap); syncSavedSnap();
  menuSync(); 0})()`);
await E(`lookSave(); closeCust(); 0`); await p.waitForTimeout(150);
if (await E(`!!$('dlg')&&!$('dlg').hidden`)) await E(`$('dlg').querySelector('button').click()`);
const home = await E(`({vis:!$('mloPick').hidden, name:$('mloName').textContent, prev:$('mloPrev').disabled})`);
ok(home.vis && home.name === 'Winter' && !home.prev, 'the main menu shows the loadout picker with the current loadout name', home);
await E(`$('mloNext').click(); 0`); await p.waitForTimeout(150);
const home2 = await E(`({name:$('mloName').textContent, cur:ME.cur, ol:(G.ents[1].ap||{}).ol})`);
ok(home2.name === 'Summer' && home2.cur === 'ls' && home2.ol === 0, 'Next on the main menu shows the person in the next loadout', home2);
await E(`$('mloNext').click(); 0`); await p.waitForTimeout(150);
ok(await E(`$('mloName').textContent`) === 'Winter' && await E(`ME.cur`) === 'lw', 'the picker cycles back to the first loadout');

/* your profile: look at your person in each loadout */
await E(`frOpen('friends'); 0`); await p.waitForTimeout(120);
await E(`$('frTabs').querySelector('[data-v="me"]').click(); 0`);
await p.waitForFunction(() => window.__E("PROF.view == 'prof' && !$('fr').hidden"));
await p.waitForTimeout(250);
const prof = await E(`({n:[...document.querySelectorAll('#frV3 .pflo button')].map(b=>b.textContent), on:[...document.querySelectorAll('#frV3 .pflo button')].map(b=>b.getAttribute('aria-pressed'))})`);
ok(prof.n.join() === 'Winter,Summer' && prof.on.join() === 'true,false', 'your profile lists your loadouts with the current one marked', prof);
await E(`[...document.querySelectorAll('#frV3 .pflo button')].find(b=>b.textContent=='Summer').click(); 0`);
await p.waitForFunction(() => window.__E("ME.cur == 'ls'"));
await p.waitForTimeout(350);
const prof2 = await E(`({name:(document.querySelector('#frV3 .pflo button[aria-pressed=true]')||{}).textContent, cv:!!document.querySelector('#frV3 .pfst canvas'), key:PROF.stageKey})`);
ok(prof2.name === 'Summer' && prof2.cv, 'choosing a loadout on your profile shows your person in it', prof2);
await E(`frClose(true); 0`); await p.waitForTimeout(120);

/* turning on the menu: the feet step round instead of the whole figure spinning like a statue */
const step = await E(`(()=>{MENU.mode='home'; MENU.view='home'; MENU.spinT=MENU.spin+1.6; for(let i=0;i<90;i++){tick(1/60); if(G.ents[1].rig.ft.some(f=>f.s>=0)) return G.ents[1].rig.ft.map(f=>+f.s.toFixed(2))} return null})()`);
ok(!!step, 'turning the person on the menu starts a real step (a foot leaves its standing place)', step);
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''), errs.slice(0, 2));
console.log(fails ? fails + ' failed' : 'owner polish ok'); await Promise.race([b.close(), new Promise(r => setTimeout(r, 2500))]); process.exit(fails ? 1 : 0);
