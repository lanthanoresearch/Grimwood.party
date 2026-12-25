// Both seasons between two pages: the host picks a season, the guest waits in the lobby, sees it, and plays the same one;
// a third comes in the middle of the night (one page at a time takes the guest's place, so there are never more than two).
// Usage: node scripts/test-seasons-join.mjs [outDir]    (pictures of the guest's phone go there). Needs a build and server/node_modules.
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url), {chromium} = require('playwright');
const out = process.argv[2] && resolve(process.argv[2]); if (out) mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname), port = 20000 + Math.floor(Math.random() * 20000);
let bad = 0; const T0 = Date.now(), ok = (c, what, x) => { console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(4) + 's ' + (c ? 'ok   ' : 'FAIL ') + what + (x !== undefined && !c ? ': ' + JSON.stringify(x) : '')); if (!c) bad++ };
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-sea-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let sl = ''; srv.stdout.on('data', d => sl += d); srv.stderr.on('data', d => sl += d);
for (let i = 0; i < 100 && !sl.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
const errs = [], b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
async function player(name, ctx = {viewport: {width: 800, height: 450}}) {
  const c = await b.newContext(ctx), p = await c.newPage(); p.setDefaultTimeout(240000);
  p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ': ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s); if (await p.isVisible('#wY')) await E(`$('wY').click()`); await E(`ME.name=${JSON.stringify(name)};S.tut=1;0`);
  await E(`(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}else winTick()}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`);
  const until = async (x, what, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(x)) return true; await p.waitForTimeout(200) } ok(false, name + ': ' + what + ' (timed out)', await E(`JSON.stringify({ph:G.phase,net:Net.kind,room:Net.room})`)); return false };
  await until(`Net.kind=='online'`, 'connected'); return {p, E, until, J: async s => JSON.parse(await E(`JSON.stringify(${s})`)), close: () => c.close()};
}
const LOOK = `({sea:season(),opt:G.setup.opt.sea,ice:ICE.on,snow:+snowAt(20,20).toFixed(3)+ +snowAt(60,-35).toFixed(3),wx:G.setup.opt.wx,win:WIN.cur===WIN,cold:G.me.cold||0,on:coldOn(),n:G.ents.length,h:[...Array(8)].map((_,i)=>+terrainH(i*31,i*17).toFixed(3)).join()})`;
const pic = async (P, n) => { if (!out) return; await P.E(`try{draw(.016);draw(.016)}catch(e){console.error(e.stack)}`); await P.p.screenshot({path: `${out}/${n}.png`}) };
const A = await player('Ada');
for (const sea of [1, 0]) {
  const nm = sea ? 'winter' : 'summer', B = await player('Bram', PHONE);
  await A.E(`SET.open=true;SET.fill=false;SET.max=4;SET.mon=1;SET.who='ai';SET.len=20;SET.mode='hunt'/* (nobody leaving ends it) */;hostGame(0)`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a code');
  await A.E(`$('sSea').querySelector('[data-v="${sea}"]').click()`); const code = await A.E('LB.code');
  ok(await A.E(`$('sSea').querySelector('[aria-pressed=true]').dataset.v`) == sea && await A.E(`$('sSea').querySelectorAll('button').length`) == 2, nm + ': the host picks it, one of two');
  await B.E(`openPlay();playView('open')`); if (await B.until(`(LB.list||[]).some(r=>r.code=='${code}')&&!!document.querySelector('#olist .og')`, 'in the open games')) {
    ok(!!(await B.J(`LB.list.find(r=>r.code=='${code}').sea||0`)) == !!sea && /Winter/.test(await B.E(`$('olist').textContent`)) == !!sea, '  the list of open games ' + (sea ? 'says Winter' : 'says nothing')) }
  await B.E(`joinCode('${code}')`); await B.until(`!$('lobby').hidden&&$('sSea').querySelector('[aria-pressed=true]').dataset.v=='${sea}'`, 'the guest sees the season in the lobby');
  await B.p.waitForTimeout(500); await B.E(`partOpen.mapsec=1;partFold();$('sSea').scrollIntoView({block:'center'});0`); if (out) await B.p.screenshot({path: `${out}/lobby-guest-${nm}.png`});
  await A.E(`$('bGo').click()`); await A.until(`G.phase=='play'`, 'the night starts', 240000); await B.until(`G.phase=='play'&&!!G.me`, 'and for the guest', 240000);
  const t = await A.E('G.t'); await A.until(`G.t>${t}+4`, 'it goes on'); await B.until(`G.t>${t}+4`, 'it goes on for the guest');
  const a = await A.J(LOOK), g = await B.J(LOOK);
  ok(a.sea == sea && g.sea == sea && a.ice == g.ice && a.snow == g.snow && (a.snow > 0) == !!sea && a.win == !!sea && g.win == !!sea && a.h == g.h, '  the same woods on both pages, ' + (sea ? 'with snow and ice' : 'and no snow'), [a, g]);
  /* the cold: the host reckons it, the guest's own page shows it */
  await A.E(`for(const h of hunters())if(!h.mon){h.cold=${sea ? .9 : 0};h.life=100}0`); await B.p.waitForTimeout(2500);
  const c = [await A.J(`hunters().map(h=>+(h.cold||0).toFixed(2))`), await B.J(`[+(G.me.cold||0).toFixed(2),COLDV.f,coldOn()]`)];
  ok(sea ? c[0].every(x => x > .5) && c[1][0] > .5 && c[1][1] > 0 && c[1][2] : c[0].every(x => !x) && !c[1][0] && !c[1][1] && !c[1][2], '  ' + (sea ? 'cold on both, and frost at the edge of the guest\'s view' : 'nobody is cold on either'), c);

  await B.close();
  const C = await player('Cleo', PHONE); await C.E(`joinCode('${code}')`); await C.until(`G.phase=='play'&&!!G.me`, 'joins in the middle', 120000) || console.log('     the host then:', await A.E(`JSON.stringify({ph:G.phase,w:G.winner,room:Net.room,t:G.t})`));
  const l = await C.J(LOOK), a2 = await A.J(LOOK); ok(l.sea == sea && l.snow == a2.snow && l.h == a2.h && l.win == !!sea, '  who comes in the middle of the night has the same season', [l, a2]);
  /* (the pictures last: drawing one in software can stop a page for so long that somebody else has to host) */
  await pic(C, 'night-guest-' + nm); await C.close();
  await A.E(`LB.solo=false;toMenu();0`); await A.p.waitForTimeout(1500);
}
await b.close(); srv.kill();
const e = [...new Set(errs)]; ok(!e.length, 'no page errors', e.slice(0, 6)); console.log(bad ? bad + ' FAILED' : 'seasons join ok'); process.exit(bad ? 1 : 0);
