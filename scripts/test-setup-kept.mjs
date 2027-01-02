// How a game is set up is kept on the device, whatever happens in between, until somebody presses Reset (owner message 489; 94o-setup-reset).
// Everything is pressed on the real page, then the page is loaded again. Usage: node scripts/test-setup-kept.mjs   (after node scripts/build.mjs)
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x == null ? '' : ' ' + JSON.stringify(x))); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const c = await b.newContext({viewport: {width: 1100, height: 700}}), p = await c.newPage(); p.on('pageerror', e => ok(false, 'page error: ' + e.message));
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; for (const [k, v] of [['q', 'low'], ['warn', 1], ['news', 1], ['age', {y: 1990, m: 1}]]) if (localStorage.getItem('gw_' + k) == null) localStorage.setItem('gw_' + k, JSON.stringify(v)) });
const open = async () => { await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready) }, E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify(${s})`));
const KEYS = `({mode:SET.mode,len:SET.len,max:setHn(SET),fill:SET.fill,late:SET.late,wake:SET.wake,sec:SET.sec,mon:SET.mon,goals:SET.goals,opt:SET.opt,gf:SET.gf,cast:mcSaved()})`;
const setup = solo => E(`LB.solo=${solo ? 1 : 0};LB.host=true;LB.code='';LB.stage=1;LB.locked=0;LB.players=[{id:Net.id,pid:myPid(),name:'Ada',role:'e'}];show('lobby');lobbyUI();0`), press = (id, v) => id == 'sLen' || id == 'sMax' ? E(`{const r=$('${id}').querySelector('input');r.value=${id == 'sLen' ? `LENS.indexOf(${v})` : v};r.oninput()};0`) : E(`(()=>{const q=$('${id}'),b=${v == null ? 'q' : `q.querySelector('button[data-v="${v}"]')`};if(!b)throw Error('no ${id} ${v ?? ''}');b.click();return 0})()`);
await open(); await setup(0); const fresh = await J(KEYS);
for (const [i, v] of [['sMode', 'hunt'], ['tGunFull'], ['sMode', 'night'], ['sLen', 10], ['sMap', 4], ['sSea', 1], ['sWx', 5], ['sMax', 11], ['sMon', 2], ['tFill'], ['sWake', 60], ['sDark', 3], ['sSpr', 2], ['sLives', 3], ['tFFM'], ['sLeg', 4], ['s_nw', 4], ['s_na', 1], ['tGunFull'], ['sKit', 7]]) await press(i, v);
const a = await J(KEYS); ok(a.mode == 'night' && a.len == 10 && a.opt.map == 4 && a.max == 11 && a.mon == 2 && a.opt.dark == 3 && a.opt.lives == 3 && a.opt.nw == 4 && a.opt.gunfull, 'a whole setup was pressed together', a);
await open(); ok(JSON.stringify(await J(KEYS)) == JSON.stringify(a), 'the page loaded again: all of it is there', await J(KEYS));
await setup(0); ok(JSON.stringify(await J(KEYS)) == JSON.stringify(a), 'and on the setup itself'); await setup(1); await setup(0); ok(JSON.stringify(await J(KEYS)) == JSON.stringify(a), 'looking at a night alone changes none of it', await J(KEYS));
await press('sMode', 'hunt'); ok((await J('SET.opt')).gunfull === false, 'Hunt has the empty guns it was given'); await press('sMode', 'night'); ok(JSON.stringify(await J(KEYS)) == JSON.stringify(a), 'another mode and back: nothing lost', await J(KEYS));
await E(`pubOn(3);saveSet();0`); ok((await J('SET.name')) == 'The public game', 'in the public game its setup is another'); await open(); ok(JSON.stringify(await J(KEYS)) == JSON.stringify(a), 'after the public game, and a page closed in the middle of it, it is still there', await J(KEYS));
await E(`pubOn(4);saveSet();pubOff();0`); ok(JSON.stringify(await J(KEYS)) == JSON.stringify(a), 'and after leaving it');
await setup(0); await press('bAdvR'); let d = await J(KEYS); ok(d.opt.dark == 1 && d.opt.lives == 1 && d.opt.spr == 0 && d.opt.nw == 2 && d.opt.kit == 0 && !d.opt.ffm && d.opt.map == 4 && d.mode == 'night' && d.max == 11 && d.opt.wx == a.opt.wx, 'Reset under Advanced: those, and no main one', d); ok(await E(`$('bAdvR').disabled&&!$('bMainR').disabled`), 'then it has nothing left to do, the other one has');
await press('bMainR'); ok((await J('setHn(SET)')) == 11 && await E(`!$('dlg').hidden`), 'the other one asks first'); await p.evaluate(() => [...document.querySelectorAll('#dlg button')].find(b => b.textContent == 'Reset').click()); d = await J(KEYS);
ok(d.mode == 'classic' && d.max == 7 && d.mon == 1 && d.opt.map == 1 && d.opt.sea == 0 && d.opt.wx == 0 && d.wake == 0 && d.fill, 'and puts the main options back', d); ok(await E(`$('bMainR').disabled`), 'nothing left for it either', d);
await open(); ok(JSON.stringify((await J(KEYS)).opt) == JSON.stringify(d.opt), 'the defaults are kept as well');
/* in Settings */
await E(`S.bright=1.5;S.units='met';S.turn=true;S.kb={drop:['KeyK',null]};saveAll();SET.max=5;SET.opt={...SET.opt,dark:3};saveSet();openSet('game');0`);
const rows = await p.evaluate(() => [...document.querySelectorAll('#pane .sr')].filter(r => [...r.querySelectorAll('button')].some(b => b.textContent == 'Reset')).map(r => r.querySelector('.srl').firstChild.textContent)); ok(rows.length == 3, 'Settings, Game has the three of them', rows);
for (const i of [0, 1, 2]) { await p.evaluate(i => [...document.querySelectorAll('#pane .sr button')].filter(b => b.textContent == 'Reset')[i].click(), i); await p.evaluate(() => [...document.querySelectorAll('#dlg button')].find(b => b.textContent == 'Reset').click()); await p.waitForTimeout(80) }
const z = await J(`({m:SET.max,d:SET.opt.dark,b:S.bright,u:S.units,t:S.turn,k:S.kb.drop})`); ok(z.m == 8 && z.d == 1 && z.b == 1 && z.u == 'imp' && z.t === false && z.k && z.k[0] == 'KeyK', 'each puts back its own, and the keys stay', z);
await b.close(); console.log(fails ? fails + ' FAILED' : 'setup-kept ok'); process.exit(fails ? 1 : 0);
