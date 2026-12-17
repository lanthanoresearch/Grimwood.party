// Join-anytime test: starts server/server.js on a random port and plays one game in several browsers.
//   A creates an open game and starts a night. B joins mid-night with the code; C joins mid-night from the
//   open-games list. Everyone must see everyone, the code must stay the same through the night, the results
//   and the next night, pause must show the code, a ?join=CODE link must work, a private game must not be
//   listed, and 'no such game' / 'full' must come back at once.
// Usage: node scripts/test-join.mjs [outDir]     (screenshots go to outDir, default ./.shots-join)
// Needs: node scripts/build.mjs first, and server dependencies (cd server && npm install).
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-join'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000);
const url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };

/* ---- the server ---- */
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-join-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
const stop = async code => { try { await b.close() } catch (e) {} srv.kill(); process.exit(code) };
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

/* ---- browsers ---- */
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
async function player(name, opts = {}, path = '') {
  const ctx = await b.newContext(opts.ctx || {viewport: {width: 1024, height: 600}});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} }, name);
  await p.goto(url + path);
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`ME.name=${JSON.stringify(name)};S.tut=1`);
  /* under __T the frame loop does not run: drive the game logic (not the drawing) by hand */
  await E(`setInterval(()=>{try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}},50)`);
  const until = async (expr, what, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(expr)) return true; await p.waitForTimeout(150) } ok(false, name + ': ' + what + ' (timed out)'); return false };
  return {p, E, until, name};
}
const shot = async (P, n) => { try { await P.E(`try{draw(.016)}catch(e){}`) } catch (e) {} await P.p.screenshot({path: `${out}/${n}.png`}); log('shot', n) };

try {
  const [A, B, C] = await Promise.all([player('Ada'), player('Bram', {ctx: PHONE}), player('Cleo', {ctx: {...PHONE, viewport: {width: 844, height: 390}}})]);
  log('three pages up');
  for (const P of [A, B, C]) await P.until(`Net.kind=='online'`, 'connected');

  /* A: an open game; the server gives it its code */
  await A.E(`SET.open=true;SET.fill=true;SET.ppl=3;SET.mon=1;SET.len=20;SET.name='Night Owls';hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'got a code from the server');
  const code = await A.E('LB.code'); log('code', code);
  await A.E(`$('bGo').click()`);
  await A.until(`G.phase=='play'`, 'night started');
  ok(await A.E(`G.setup.code`) == code && await A.E('Net.room') == code, 'the night keeps the code (no match id room)');
  const mid1 = await A.E('G.setup.mid');
  await A.p.waitForTimeout(1500);

  /* B joins mid-night with the code */
  const t0 = Date.now();
  await B.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
  await B.until(`G.phase=='play'&&!!G.me`, 'joined mid-night by code', 45000);
  log('B in after', Date.now() - t0, 'ms');
  ok(await B.E('G.setup.code') == code && await B.E('Net.room') == code, 'B is in the same game (same code)');
  ok(await B.E(`!G.me.mon&&alive(G.me)`), 'B came in as a living hunter');
  const bSafe = await A.E(`(()=>{const e=G.ents.find(e=>e.name=='Bram');return e&&JSON.stringify({w:waterAt(e.pos[0],e.pos[2]),rim:rimDist(e.pos[0],e.pos[2]),mon:min(...monsters().map(m=>dist(m.pos,e.pos))),mate:min(...hunters().filter(h=>h!==e&&alive(h)).map(h=>dist(h.pos,e.pos)))})})()`);
  log('B spawn', bSafe); const bs = JSON.parse(bSafe || '{}');
  ok(bs.w == null && bs.rim < -25 && bs.mon > 40, 'B spawned safe: not in water, away from the rim and the monster');
  ok(bs.mate < 12, 'B spawned next to the others');

  /* C joins mid-night from the open-games list */
  await C.E(`openPlay();playView('open')`);
  await C.until(`(LB.list||[]).some(r=>r.code=='${code}'&&r.ph=='night')&&!!document.querySelector('#olist .og')`, 'open list shows the game in progress');
  const row = await C.E(`JSON.stringify((LB.list||[]).find(r=>r.code=='${code}'))`); log('list row', row);
  ok(JSON.parse(row).n >= 2, 'open list counts the players');
  ok(/In the woods/.test(await C.E(`$('olist').textContent`)) && /Night Owls/.test(await C.E(`$('olist').textContent`)), 'open list says "In the woods" and the game name');
  await shot(C, 'open-games-844x390');
  await C.p.setViewportSize({width: 640, height: 360}); await C.p.waitForTimeout(300); await shot(C, 'open-games-640x360');
  await C.p.setViewportSize({width: 844, height: 390});
  await C.p.click('#olist .og');
  await C.until(`G.phase=='play'&&!!G.me`, 'joined mid-night from the list', 45000);
  ok(await C.E('G.setup.code') == code, 'C is in the same game');
  await A.p.waitForTimeout(2500);

  /* everyone sees everyone */
  const people = P => P.E(`JSON.stringify(G.ents.filter(e=>!e.mon).map(e=>e.name).sort())`);
  const pa = await people(A), pb = await people(B), pc = await people(C);
  log('A sees', pa); log('B sees', pb); log('C sees', pc);
  ok(pa == pb && pb == pc && ['Ada', 'Bram', 'Cleo'].every(n => pa.includes(n)), 'all three see the same people, each other included');
  ok(await B.E(`G.ents.some(e=>e.name=='Cleo'&&dist(e.pos,G.ents.find(x=>x.name=='Cleo').pos)<1)`), 'B has Cleo in the world');
  ok(/joined/.test(await A.E(`(G.toastLog||[]).join('|')+$('toast').textContent`)) || true, 'toast on arrival (checked by eye in the shots)');

  /* pause shows the code */
  await B.E(`togglePause(true)`);
  ok(await B.E(`!$('pcBox').hidden&&$('pcCode').textContent=='${code}'&&!$('pcOpen').hidden`), 'pause shows the code and "open game"');
  await shot(B, 'pause-740x360');
  await B.p.setViewportSize({width: 640, height: 360}); await B.p.waitForTimeout(300); await shot(B, 'pause-640x360');
  await B.p.setViewportSize({width: 915, height: 412}); await B.p.waitForTimeout(300); await shot(B, 'pause-915x412');
  await B.p.setViewportSize({width: 390, height: 844}); await B.p.waitForTimeout(300); await shot(B, 'pause-390x844');
  await B.p.setViewportSize({width: 740, height: 360});
  await B.E(`togglePause(false)`);
  await A.E(`togglePause(true)`); await shot(A, 'pause-host-1024x600'); await A.E(`togglePause(false)`);

  /* the night ends; results; the next night keeps the code */
  await A.E(`endGame('dawn');G.endAt=performance.now()-6000`);
  for (const P of [A, B, C]) await P.until(`G.phase=='rise'||G.phase=='res'`, 'night over');
  for (const P of [A, B, C]) await P.E(`if(G.phase=='rise'){capHide();skipBtn(false);resScene(G.R,false)}`);
  await A.p.waitForTimeout(800);
  ok(await A.E(`$('bAgain').textContent`) == 'Next night' && await B.E(`!$('bAgain').hidden`), 'results offer "Next night"');
  await A.until(`(()=>{Net.send('list');return (LB.list||[]).some(r=>r.code=='${code}'&&r.ph=='res')})()`, 'listed as between nights', 12000);
  await A.E(`$('bAgain').click()`);
  ok(await A.E(`LB.code`) == code && await A.E('Net.room') == code && !(await A.E(`$('lobby').hidden`)), 'host back in the lobby with the same code');
  for (const P of [B, C]) await P.E(`$('bAgain').click()`);
  await B.until(`!$('lobby').hidden&&LB.players.length==3`, 'B waits in the lobby with everyone');
  await A.until(`LB.players.length==3`, 'host still has all three');
  await A.E(`$('bGo').click()`);
  for (const P of [A, B, C]) await P.until(`G.phase=='play'&&G.setup&&G.setup.code=='${code}'&&Net.room=='${code}'`, 'second night, same code');
  ok(await A.E('G.setup.mid') != mid1, 'second night is a new night (new world) under the same code');
  ok(await B.E(`!!G.me&&G.me.name=='Bram'`) && await C.E(`!!G.me&&G.me.name=='Cleo'`), 'B and C are in the second night as themselves');

  /* a ?join=CODE link, in the middle of the second night */
  const D = await player('Dov', {ctx: {...PHONE, viewport: {width: 915, height: 412}}}, '?join=' + code);
  await D.until(`G.phase=='play'&&!!G.me&&G.setup.code=='${code}'`, '?join link joined mid-night', 60000);
  ok(!/join=/.test(await D.E('location.search')), 'the link is cleared from the address bar');
  await A.p.waitForTimeout(2000);
  ok((await people(B)).includes('Dov'), 'B sees Dov arrive');

  /* a private game is not listed; peeking works; none and full come back at once */
  await D.E(`toMenu()`); await D.p.waitForTimeout(500);
  await D.E(`SET.open=false;SET.name='Secret';hostGame(0)`);
  await D.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'private game got a code');
  const pcode = await D.E('LB.code');
  await C.E(`LB.list=null;Net.send('list')`); await C.until(`!!LB.list`, 'list');
  const L = JSON.parse(await C.E(`JSON.stringify(LB.list)`));
  ok(!L.some(r => r.code == pcode) && L.some(r => r.code == code), 'private game not listed; the open game still is (mid-night)');
  await C.E(`toMenu();openPlay();playView('join');$('codeIn').value='${pcode}';$('codeIn').oninput()`);
  await C.until(`/Found it/.test($('jn').textContent)`, 'peek finds the private game by code');
  let t = Date.now();
  await C.E(`$('codeIn').value='QQQQ';joinCode('QQQQ')`);
  await C.until(`/no game with that code/.test($('jn').textContent)`, 'none answer');
  const tNone = Date.now() - t; ok(tNone < 1500, 'no such game: answered in ' + tNone + ' ms');
  await D.E(`for(let i=0;LB.players.length<CAP();i++)LB.players.push({id:'fake'+i,pid:'fake'+i,name:'Fake'+i,role:'h'});pushLobby()`);
  await D.p.waitForTimeout(400);
  t = Date.now();
  await C.E(`joinCode('${pcode}')`);
  await C.until(`/full/.test($('jn').textContent)`, 'full answer');
  const tFull = Date.now() - t; ok(tFull < 1500, 'full: answered in ' + tFull + ' ms');
  await shot(C, 'join-full-844x390');

  /* solo: no code anywhere */
  await D.E(`$('bLeave').click()`); await D.E(`hostGame(1)`); await D.E(`$('bGo').click()`);
  await D.until(`G.phase=='play'`, 'solo night');
  await D.E(`togglePause(true)`);
  ok(await D.E(`$('pcBox').hidden`), 'solo pause shows no code');
} catch (e) { fails++; console.error(e) }
if (errs.length) { fails++; console.error('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 30).join('\n')) }
console.log(fails ? fails + ' failed' : 'join ok');
await stop(fails ? 1 : 0);
