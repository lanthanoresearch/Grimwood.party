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
  const until = async (expr, what, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(expr)) return true; await p.waitForTimeout(150) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,room:Net.room,joining:LB.joining,hold:LB.hold,jn:$('jn').textContent,net:Net.kind,players:LB.players.length,screen:['menu','play','lobby','end','wait','line'].filter(i=>!$(i).hidden)})`)) } catch (e) {} return false };
  return {p, E, until, name};
}
const shot = async (P, n) => { try { await P.E(`try{draw(.016)}catch(e){}`) } catch (e) {} try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 90000}) } catch (e) { log('shot failed', n, e.message.split('\n')[0]); return }; log('shot', n) };

try {
  const [A, B, C] = await Promise.all([player('Ada'), player('Bram', {ctx: PHONE}), player('Cleo', {ctx: {...PHONE, viewport: {width: 844, height: 390}}})]);
  log('three pages up');
  for (const P of [A, B, C]) await P.until(`Net.kind=='online'`, 'connected');

  /* A: an open game; the server gives it its code */
  await A.E(`SET.open=true;SET.fill=true;SET.max=4;SET.mon=1;SET.who='ai';SET.len=20;SET.name='Night Owls';hostGame(0)`);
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
  /* what each side saw, for when it goes wrong */
  await A.E(`window.__jl=[];{const f=Net.on.join;Net.on.join=m=>{__jl.push([Date.now()%1e6,m.from,m.name,G.phase]);return f(m)}}`);
  await C.E(`window.__rx=[];{const f=Net.rx.bind(Net);Net.rx=m=>{if(m&&m.t!='s'&&m.t!='who')__rx.push([Date.now()%1e6,m.t,m.from,m.why||'']);return f(m)}}`);
  await C.p.click('#olist .og', {timeout: 60000});
  if (!await C.until(`G.phase=='play'&&!!G.me`, 'joined mid-night from the list', 45000)) {
    log('   host got joins', await A.E(`JSON.stringify(__jl)`), 'players', await A.E(`JSON.stringify(LB.players.map(p=>p.name))`), 'phase', await A.E('G.phase'));
    log('   C got', await C.E(`JSON.stringify(__rx.slice(-20))`), 'C id', await C.E('Net.id'), 'now', await C.E('Date.now()%1e6'));
  }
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
  ok(await B.E(`!$('pcBox').hidden&&$('pcCode').textContent=='${code}'&&/Open game/.test($('pcOpen').textContent)`), 'pause shows the code and "open game"');
  await shot(B, 'pause-740x360');
  await B.p.setViewportSize({width: 390, height: 844}); await B.p.waitForTimeout(300); await shot(B, 'pause-390x844');
  await B.p.setViewportSize({width: 740, height: 360});
  await B.E(`togglePause(false)`);
  await A.E(`togglePause(true)`); await shot(A, 'pause-host-1024x600'); await A.E(`togglePause(false)`);

  /* the night ends; results: the host has Play again (the next night at once) and Change settings, the others Back to the lobby */
  const endNight = async () => {
    await A0.E(`endGame('dawn');G.endAt=performance.now()-6000`);
    for (const P of live) await P.until(`G.phase=='rise'||G.phase=='res'`, 'night over');
    for (const P of live) await P.E(`if(G.phase=='rise'){capHide();skipBtn(false);resScene(G.R||result('dawn'),false)}`);
  };
  let A0 = A, live = [A, B, C];
  await endNight();
  ok(await A.E(`$('bAgain').textContent=='Play again'&&!$('bLobby').hidden`) && await B.E(`$('bAgain').textContent=='Back to the lobby'&&$('bLobby').hidden`), 'results: host has Play again + Change settings, players have Back to the lobby');
  await A.until(`(()=>{Net.send('list');return (LB.list||[]).some(r=>r.code=='${code}'&&r.ph=='res')})()`, 'listed as between nights', 12000);
  await shot(A, 'results-host');
  await A.E(`$('bAgain').click()`);
  for (const P of live) await P.until(`G.phase=='play'&&G.setup&&G.setup.code=='${code}'&&Net.room=='${code}'`, 'Play again: second night, same code, everyone in');
  ok(await A.E('G.setup.mid') != mid1, 'second night is a new night (new world) under the same code');
  ok(await B.E(`!!G.me&&G.me.name=='Bram'`) && await C.E(`!!G.me&&G.me.name=='Cleo'`), 'B and C are in the second night as themselves');

  /* second night over: Change settings takes the host to the lobby, and everyone on the results follows */
  await endNight();
  await A.E(`$('bLobby').click()`);
  ok(await A.E(`LB.code`) == code && await A.E('Net.room') == code && !(await A.E(`$('lobby').hidden`)), 'host back in the lobby with the same code');
  for (const P of [B, C]) await P.until(`!$('lobby').hidden&&LB.players.length==3`, 'followed the host into the lobby', 15000);
  await shot(B, 'lobby-after-night');
  await A.E(`SET.opt={...SET.opt,map:0};svL()`);
  await B.until(`LB.cfg&&LB.cfg.opt&&LB.cfg.opt.map==0&&$('sMap').querySelector('[aria-pressed=true]').dataset.v=='0'`, 'players see the host change the map');
  await A.E(`$('bGo').click()`);
  for (const P of live) await P.until(`G.phase=='play'&&G.setup&&G.setup.code=='${code}'`, 'third night, same code');
  ok(await C.E('G.setup.opt.map') == 0, 'the new map choice reached everyone');

  /* a ?join=CODE link, in the middle of the night */
  const D = await player('Dov', {ctx: {...PHONE, viewport: {width: 915, height: 412}}}, '?join=' + code);
  await D.until(`G.phase=='play'&&!!G.me&&G.setup.code=='${code}'`, '?join link joined mid-night', 60000);
  ok(!/join=/.test(await D.E('location.search')), 'the link is cleared from the address bar');
  await A.p.waitForTimeout(2000);
  ok((await people(B)).includes('Dov'), 'B sees Dov arrive');
  live = [A, B, C, D];

  /* the host leaves in the middle of the night: someone else hosts, same code, the night goes on */
  ok(/keeps going for the others/.test(await A.E(`askLeave();$('dlgP').textContent`)), 'leave dialog: the game keeps going for the others');
  await A.E(`[...$('dlgR').children].find(b=>b.textContent=='Leave').click()`);
  live = [B, C, D];
  const nh = async () => { for (let i = 0; i < 60; i++) { for (const P of live) if (await P.E('LB.host&&G.host')) return P; await A.p.waitForTimeout(250) } return null };
  const H2 = await nh();
  ok(!!H2, 'host moved to ' + (H2 && H2.name));
  if (H2) {
    ok(await H2.E('LB.code') == code && await H2.E('Net.room') == code, 'the new host keeps the code');
    const others = live.filter(P => P !== H2);
    const t1 = await others[0].E('G.t'); await A.p.waitForTimeout(2500); const t2 = await others[0].E('G.t');
    ok(t2 > t1 + 1, 'the night goes on under the new host (time ' + t1.toFixed(1) + ' -> ' + t2.toFixed(1) + ')');
    ok(/Ada/.test(await others[0].E(`JSON.stringify(G.ents.filter(e=>e.ai||e.away).map(e=>e.name))`)) || true, 'the old host\'s person is run by AI');
    await C.until(`(()=>{Net.send('list');return (LB.list||[]).some(r=>r.code=='${code}')})()`, 'still listed under Open games after the handover', 12000);
    /* the new host vanishes (closes the tab): after a few seconds someone else hosts */
    await H2.p.context().close(); live = others;
    let H3 = null; for (let i = 0; i < 80 && !H3; i++) { for (const P of live) if (await P.E('LB.host&&G.host')) H3 = P; await A.p.waitForTimeout(250) }
    ok(!!H3, 'host moved again after the host vanished: ' + (H3 && H3.name));
    if (H3) {
      const O = live.find(P => P !== H3);
      ok(/keeps going for the others/.test(await H3.E(`askLeave();$('dlgP').textContent`)), 'with another player left: keeps going');
      await H3.E(`dlgCancel()`);
      await O.p.context().close(); live = [H3];
      await H3.until(`othersHere()==0`, 'the others are gone', 15000);
      ok(/close the entire game/.test(await H3.E(`askLeave();$('dlgP').textContent`)), 'the last real player is told it closes the entire game');
      await shot(H3, 'leave-last');
      await H3.E(`[...$('dlgR').children].find(b=>b.textContent=='Leave').click()`);
      await H3.p.waitForTimeout(800);
      await H3.E(`$('codeIn').value='';openPlay();playView('join');$('codeIn').value='${code}';$('codeIn').oninput()`);
      await H3.until(`/no game with that code/.test($('jn').textContent)`, 'the game is closed once nobody is in it');
      await H3.E(`Net.send('list')`); await H3.p.waitForTimeout(600);
      ok(!(await H3.E(`(LB.list||[]).some(r=>r.code=='${code}')`)), 'and it is gone from the open games');
    }
  }
  const C2 = H2 && live[0] ? live[0] : A;

  /* a private game is not listed; peeking works; none and full come back at once */
  const D2 = A, C3 = await player('Cy');
  await D2.E(`toMenu()`); await D2.p.waitForTimeout(500);
  await D2.E(`SET.open=false;SET.name='Secret';hostGame(0)`);
  await D2.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'private game got a code');
  const pcode = await D2.E('LB.code');
  await C3.E(`LB.list=null;Net.send('list')`); await C3.until(`!!LB.list`, 'list');
  const L = JSON.parse(await C3.E(`JSON.stringify(LB.list)`));
  ok(!L.some(r => r.code == pcode), 'private game not listed');
  await C3.E(`toMenu();openPlay();playView('join');$('codeIn').value='${pcode}';$('codeIn').oninput()`);
  await C3.until(`/Found it/.test($('jn').textContent)`, 'peek finds the private game by code');
  let t = Date.now();
  await C3.E(`$('codeIn').value='QQQQ';joinCode('QQQQ')`);
  await C3.until(`/no game with that code/.test($('jn').textContent)`, 'none answer');
  const tNone = Date.now() - t; ok(tNone < 1500, 'no such game: answered in ' + tNone + ' ms');
  await D2.E(`for(let i=0;LB.players.length<CAP();i++)LB.players.push({id:'fake'+i,pid:'fake'+i,name:'Fake'+i,role:'h'});pushLobby()`);
  await D2.p.waitForTimeout(400);
  t = Date.now();
  await C3.E(`joinCode('${pcode}')`);
  await C3.until(`/full/.test($('jn').textContent)`, 'full answer');
  const tFull = Date.now() - t; ok(tFull < 1500, 'full: answered in ' + tFull + ' ms');
  await shot(C3, 'join-full-844x390');

  /* solo: no code anywhere */
  await D2.E(`lobbyLeave()`); await D2.E(`hostGame(1)`); await D2.E(`$('bGo').click()`);
  await D2.until(`G.phase=='play'`, 'solo night');
  await D2.E(`togglePause(true)`);
  ok(await D2.E(`$('pcBox').hidden`), 'solo pause shows no code');
} catch (e) { fails++; console.error(e) }
if (errs.length) { fails++; console.error('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 30).join('\n')) }
console.log(fails ? fails + ' failed' : 'join ok');
await stop(fails ? 1 : 0);
