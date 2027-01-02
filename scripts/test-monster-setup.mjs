// Setting up a game in the browser (docs/work/monster-setup.md, owner messages 153 and 154): the waits offered follow the
// length of the night; the amounts button Custom is always there and brings the last own mix back.
// Usage: node scripts/test-monster-setup.mjs [outDir]   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = process.argv[2] && !process.argv[2].includes('=') && resolve(process.argv[2]); if (out) mkdirSync(out, {recursive: true});
let fails = 0; const errs = [], ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more === undefined ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const p = await (await b.newContext({viewport: {width: 1280, height: 720}})).newPage(); p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 600000}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), J = s => E(`JSON.stringify(${s})`).then(JSON.parse);
await E(`Net.tr=()=>{};if(!$('warn').hidden)$('warn').hidden=true;0`);
await p.addStyleTag({content: '*,*::before,*::after{animation:none!important;transition:none!important}'});
const shot = n => out && p.screenshot({path: `${out}/${n}.png`});
/* a real click on a choice, and what a row shows */
const tap = async (row, v, force) => { if (row == 'sLen') { await E(`{const r=$('sLen').querySelector('input');r.value=LENS.indexOf(${v});r.oninput()};0`); return }  await p.click(`#${row} [data-v="${v}"]`, {timeout: 30000, force}); await p.waitForTimeout(30) };
const row = r => J(`[...$('${r}').querySelectorAll('button[data-v]')].filter(b=>b.getBoundingClientRect().width).map(b=>b.dataset.v)`);
const on = r => J(`[...$('${r}').querySelectorAll('[aria-pressed=true]')].map(b=>b.dataset.v).join()`);
await E(`hostGame(1);0`);

/* ---------- when it wakes ---------- */
await tap('sMode', 'night'); await tap('sLen', 20); await tap('sWake', 180);
for (const [len, L, is] of [[20, '0,30,60,180,240,300', '180'], [5, '0,30,60', '60'], [2, '0,30,60', '60'], [10, '0,30,60,180,240,300', '180']]) { await tap('sLen', len); const a = (await row('sWake')).join(), c = await on('sWake'); ok(a == L && c == is, `${len} min: it can wake after ${a} s, and ${c} s is chosen`, [L, is]) }
await tap('sLen', 2); ok(await E(`!$('wakeH').hidden&&castNight().setup.wake==60`), 'a wait is missing: it says why, and the night starts with what is shown');
await tap('sWake', 30); await tap('sLen', 20); ok(await on('sWake') == '30', 'a wait chosen for the short night stays');
await tap('sMode', 'classic'); ok((await row('sWake')).length == 6 && await E(`$('wakeH').hidden`), 'without a length every wait is there');

/* (the amounts and Custom: test-own-amounts) */
/* no tap in a row of choices makes one of that row appear or vanish */
const rows = await J(`[...document.querySelectorAll('#hostOnly .tl[id]')].map(e=>e.id)`); let odd = [];
for (const r of rows) for (const v of await row(r)) { const a = (await row(r)).join(); await E(`$('${r}').querySelector('[data-v="${v}"]').click();$('adv').hidden=true;dlgClose(true);0`); const c = (await row(r)).join(); if (c && a != c) odd.push(r + ' ' + v + ': ' + a + ' > ' + c) }
ok(!odd.length, 'no tap in a row makes a choice of that row come or go (' + rows.join(', ') + ')', odd);
/* ---------- how many monsters ---------- */
await E(`$('adv').hidden=true;SET.who='rand';SET.pick=[];lobbyUI();0`);
const seen = i => E(`$('${i}').getBoundingClientRect().height>0`), about = ['whoRow', 'wakeRow', 'castRow'];
await tap('sMode', 'classic'); await tap('sMon', 1);
ok((await row('sMon')).join() == '0,1,2,3' && await E(`$('sMon').getBoundingClientRect().top<$('sWho').getBoundingClientRect().bottom`), 'none, one, two or three, first of all');
await tap('sMon', 0); ok(await on('sMon') == '0' && !await seen('whoRow') && !await seen('wakeRow') && await E(`$('castRow').hidden&&!castNight().setup.ents.some(d=>d.mon)&&/no monster/.test($('tonite').textContent)`), 'none: nothing about it is asked, and the night has none', await J(`[$('tonite').textContent]`)); await shot('none');
ok(!/kill/.test(await E(`$('modeD').textContent`)), '  what the mode is, without it: ' + await E(`$('modeD').textContent`));
await tap('sMode', 'hunt'); ok(await on('sMon') == '1' && await seen('whoRow') && await E(`$('sMon').querySelector('[data-v="0"]').getAttribute('aria-disabled')=='true'`) && /Needs one/.test(await E(`$('sMon').textContent`)), 'the hunt needs one, and says so'); await shot('hunt');
await tap('sMon', 0, true); ok(await on('sMon') == '1' && await E(`castNight().setup.ents.filter(d=>d.mon).length`) == 1, '  tapping none there does nothing'); await tap('sMode', 'night'); ok(await on('sMon') == '0', '  and back in another mode there is none again');
await tap('sMon', 3); ok(await seen('whoRow') && await E(`castNight().setup.ents.filter(d=>d.mon).length`) == 3 && /three monsters/.test(await E(`$('tonite').textContent`)), 'three: three of them'); await shot('three');
/* what is the monster's own is under Advanced options, and goes back with the rest */
ok(await E(`(()=>{const b=(k,v)=>$('mcSet').querySelector('.mxall .mxs[data-k='+k+'] [data-v="'+v+'"]');b('t',3).click();b('h',2).click();const a=mcPlan(SET)[0].x.t==3&&mcPlan(SET)[0].x.h==2&&!/[0-9]/.test($('mcSet').querySelector('.mxall').textContent);mxAsk(-1);const P=v=>$('dlgB').querySelector('.mxr[data-k=p] [data-v="'+v+'"]');P(0).click();const c=castNight().setup.ents.find(d=>d.mon).mx,q=c.t==3&&c.h==2&&c.p===0;P(1).click();dlgClose(1);b('t',1).click();b('h',1).click();return a&&q&&mcPlan(SET)[0].x===undefined&&!$('sTough')&&!$('tMnv')&&!/onster/.test($('advSum').textContent)})()`), 'life and how brutal the AI is are with the monsters, in words; the power under More; Advanced options say nothing of it');
ok(await E(`(()=>{const o=SET.opt,c=SET.cast;SET.opt={...o,tough:3,hard:2,mnv:false};lobbyUI();const x=mcPlan(SET)[0].x,r=x.t==3&&x.h==2&&x.p===0&&SET.opt.tough==1&&SET.opt.hard==1&&SET.opt.mnv===undefined;SET.opt=o;SET.cast=c;lobbyUI();return r})()`), 'an older save: its strength, AI and power become each monster\'s');
/* with friends: picked by hand, up to as many as there are */
const card = (i, nm) => E(`mcAskWho(${i});[...$('dlgB').querySelectorAll('.mcl button')].find(b=>b.querySelector('b').textContent=='${nm}').click();0`);   // (94l: the card's button, then somebody in the list)
await E(`menuScene();hostGame(0);LB.code='KRTM';for(let i=0;i<4;i++)LB.players.push({...LB.players[0],id:'q'+i,pid:'z'+i,role:'m',name:'P'+i});SET.who='ai';SET.mon=3;SET.pick=[];lobbyUI();0`); for (const i of [1, 2, 3]) await card(i - 1, 'P' + i);
ok(await E(`SET.pick.join()`) == 'z1,z2,z3' && await E(`mwText(mwLobby())`) == 'Monsters: P1, P2 and P3', 'with friends: three people picked, one for each monster', await J(`[SET.pick,mwText(mwLobby())]`));
await card(0, 'P3'); ok(await E(`SET.pick.join()`) == 'z3,z2,z1', '  somebody who is another one already changes places', await J(`SET.pick`));
await tap('sMon', 2); ok(await E(`SET.pick.join()`) == 'z3,z2', '  two: the first two of them');
await E(`LB.locked=1;LB.stage=0;SET.mon=0;lobbyUI();0`); ok(await E(`!$('plist').querySelector('.mon')&&$('lwho').textContent=='No monster tonight'&&$('lwho').disabled`) && !await seen('roleRow'), '  none: nobody can be picked, and the lobby says so', await E(`$('lwho').textContent`)); await shot('friends-none');
//@more
ok(!errs.length, 'no page errors', errs.slice(0, 5));
await b.close(); console.log(fails ? fails + ' failed' : 'monster setup ok'); process.exit(fails ? 1 : 0);
