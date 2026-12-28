// Join-anytime test: starts server/server.js on a random port and plays games in several browsers, in four parts:
//   1. A creates an open game and starts a night; B joins mid-night with the code, C from the open-games list.
//      Everyone sees everyone, the code stays the same, pause says "open game" and offers the link (no code).
//   2. After a night: Play again takes everyone into the next night; Change settings takes everyone to the lobby.
//   3. A ?join=CODE link mid-night; then the host leaves (the dialog) and the next host closes the tab: three
//      browsers in one night, someone else hosts each time, same code, the night goes on; the last one out closes it.
//   4. A private game is not listed; 'no such game' and 'full' come back at once; solo has no code; two monsters
//      have names of their own in the results.
// Each part runs in a browser of its own (closed after it), so the machine never carries more than three pages.
// Usage: node scripts/test-join.mjs [outDir] [parts=1,2,3,4]   (screenshots go to outDir, default ./.shots-join;
//        SHOTS=0 skips them, which needs much less memory: each screenshot of a night draws it in software)
// Needs: node scripts/build.mjs first, and server dependencies (cd server && npm install).
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const SLOW = +process.env.SLOW || 1;   // SLOW=4 on a very busy machine: every wait is that much longer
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
let b = null;   // the browser of the part that is running
const stop = async code => { try { if (b) await b.close() } catch (e) {} srv.kill(); process.exit(code) };
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

/* ---- browsers ---- */
const launch = () => chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
/* the detail tier the pages build with (TIER=low|med|high). Medium by default: on a starved shared test machine,
   pages built at low detail with the logic driven by timers (no frame loop) stalled for seconds at a time while their
   renderer's memory grew by GBs, solo as much as online (no network at all, file://); at medium they stayed near
   420 MB. The pages that crashed this test were those. */
const TIER = ['low', 'med', 'high'].includes(process.env.TIER) ? process.env.TIER : 'med';
const PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
async function player(name, opts = {}, path = '') {
  const ctx = await b.newContext(opts.ctx || {viewport: {width: 1024, height: 600}});
  const p = await ctx.newPage(); p.setDefaultTimeout(60000 * SLOW); p.setDefaultNavigationTimeout(180000 * SLOW);
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  /* (the name is there before the page starts, as a player's is: a ?join= link goes in as soon as the page can) */
  await p.addInitScript(([q, n]) => { window.__T = 1; try { localStorage.setItem('gw_q', JSON.stringify(q)); if (!localStorage.getItem('gw_name')) localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, [TIER, name]);
  await p.goto(url + path);
  await p.waitForFunction(() => window.__E, null, {timeout: 180000 * SLOW});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`ME.name=${JSON.stringify(name)};S.tut=1`);
  /* every toast, as it shows */
  await E(`window.__toasts=[];new MutationObserver(()=>{const t=$('toast');if(!t.hidden&&t.textContent)__toasts.push(t.textContent)}).observe($('toast'),{childList:true,characterData:true,subtree:true,attributes:true});0`);
  /* the messages that matter for joining, as they come (for the log when something times out) */
  await E(`window.__rx=[];const rx0=Net.rx.bind(Net);Net.rx=m=>{if(m&&/^(join|ok|no|hold|resume|add|mig|bye|line|turn)$/.test(m.t)&&(!m.to||m.to==Net.id))__rx.push((performance.now()/1000).toFixed(1)+' '+m.t+(m.t=='join'?':'+m.name:''));if(__rx.length>40)__rx.shift();return rx0(m)};0`);
  /* under __T the frame loop does not run: drive the game logic (not the drawing) by hand */
  /* a step every 50 ms, but never more than half the page's time, so a loaded machine still leaves it room to answer */
  await E(`(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`);
  const until = async (expr, what, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms * SLOW) { if (await E(expr)) return true; await p.waitForTimeout(150) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({now:(performance.now()/1000).toFixed(1),rx:__rx,toasts:__toasts,lc:!!lateCover.on,ph:G.phase,host:LB.host,code:LB.code,room:Net.room,joining:LB.joining,hold:LB.hold,jn:$('jn').textContent,net:Net.kind,players:LB.players.length,screen:['menu','play','lobby','end','wait','line'].filter(i=>!$(i).hidden)})`)) } catch (e) {} return false };
  return {p, E, until, name};
}
const SHOTS = process.env.SHOTS != '0';
/* a screenshot of what P shows, checked: 'want' says what must be on screen (and must still be after the picture: drawing
   the woods in software can stall a page so long that its connection drops, and then the picture is of the wrong
   screen). A page showing "Connection lost" is given time to get back in first; a wrong picture is taken again once. */
const shot = async (P, n, want = 'true') => {
  if (!SHOTS) return;
  const onScreen = () => P.E(`JSON.stringify({ok:!!(${want}),wait:!$('wait').hidden,screens:['menu','play','lobby','end','wait','line','pause','load','dlg'].filter(i=>$(i)&&!$(i).hidden)})`).then(JSON.parse).catch(() => ({ok: false, screens: ['?']}));
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 80 && (await onScreen()).wait; i++) await sleep(250);
    try { await P.E(`try{draw(.016)}catch(e){}`) } catch (e) {}
    try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 90000}) } catch (e) { log('shot failed', n, e.message.split('\n')[0]); return }
    const s = await onScreen();
    if (s.ok && !s.wait) { log('shot', n); return }
    log('shot', n, 'showed the wrong screen', JSON.stringify(s.screens), k ? '' : '(again)');
  }
  ok(false, 'screenshot ' + n + ' shows what it should');
};

/* The test runs in parts, each with fresh pages: a page of the game is heavy (the world, drawn in software here),
   and a few of them for many minutes is more than a shared test machine likes. parts=1,2,3,4 picks some. */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const close = async (...Ps) => { for (const P of Ps) try { await P.p.context().close() } catch (e) {} };
const people = P => P.E(`JSON.stringify(G.ents.filter(e=>!e.mon).map(e=>e.name).sort())`);
let live = [];
const endNight = async A0 => {
  await A0.E(`endGame('dawn');G.endAt=performance.now()-6000`);
  for (const P of live) await P.until(`G.phase=='rise'||G.phase=='res'`, 'night over');
  for (const P of live) await P.E(`if(G.phase=='rise'){capHide();skipBtn(false);resScene(G.R||result('dawn'),false)}`);
};
/* A: an open game; the server gives it its code; the night starts */
async function openNight(A) {
  /* places left empty (no bots): a night filled with bots takes nobody new (scripts/test-rejoin.mjs) */
  await A.E(`SET.open=true;SET.fill=false;SET.max=4;SET.mon=1;SET.who='ai';SET.len=20;SET.name='Night Owls';hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'got a code from the server');
  const code = await A.E('LB.code'); log('code', code);
  await A.E(`$('bGo').click()`);
  await A.until(`G.phase=='play'`, 'night started');
  ok(await A.E(`G.setup.code`) == code && await A.E('Net.room') == code, 'the night keeps the code (no match id room)');

  await A.p.waitForTimeout(1500);
  return code;
}
const joinBy = async (P, code) => { await P.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`) };

/* 1. joining in the middle of a night: by code and from the open games list; the pause card */
async function part1() {
  log('--- part 1: joining mid-night');
  const [A, B, C] = await Promise.all([player('Ada'), player('Bram', {ctx: PHONE}), player('Cleo', {ctx: {...PHONE, viewport: {width: 844, height: 390}}})]);
  for (const P of [A, B, C]) await P.until(`Net.kind=='online'`, 'connected');
  const code = await openNight(A);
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
  ok(bs.mate < 12, 'B spawned at the start, by the others');

  /* C joins mid-night from the open-games list */
  await C.E(`openPlay();playView('open')`);
  await C.until(`(LB.list||[]).some(r=>r.code=='${code}'&&r.ph=='night')&&!!document.querySelector('#olist .og')`, 'open list shows the game in progress');
  const row = await C.E(`JSON.stringify((LB.list||[]).find(r=>r.code=='${code}'))`); log('list row', row);
  ok(JSON.parse(row).n >= 2 && JSON.parse(row).host == 'Ada', 'open list counts the players (and Ada still hosts)');
  ok(/In the woods/.test(await C.E(`$('olist').textContent`)) && /Night Owls/.test(await C.E(`$('olist').textContent`)), 'open list says "In the woods" and the game name');
  await shot(C, 'open-games-844x390', `!$('play').hidden`);
  await C.p.setViewportSize({width: 640, height: 360}); await C.p.waitForTimeout(300); await shot(C, 'open-games-640x360', `!$('play').hidden`);
  await C.p.setViewportSize({width: 844, height: 390});
  /* what each side saw, for when it goes wrong */
  await A.E(`window.__jl=[];{const f=Net.on.join;Net.on.join=m=>{__jl.push([Date.now()%1e6,m.from,m.name,G.phase]);return f(m)}}`);
  await C.E(`window.__rx=[];{const f=Net.rx.bind(Net);Net.rx=m=>{if(m&&m.t!='s'&&m.t!='who')__rx.push([Date.now()%1e6,m.t,m.from,m.why||'']);return f(m)}}`);
  /* tap the row (the list refreshes every few seconds, so find it afresh) */
  await C.until(`(()=>{const b=[...document.querySelectorAll('#olist .og')].find(b=>b.dataset.code=='${code}');if(b)b.click();return !!b})()`, 'tapped the game in the list', 60000);
  if (!await C.until(`G.phase=='play'&&!!G.me`, 'joined mid-night from the list', 45000)) {
    log('   host got joins', await A.E(`JSON.stringify(__jl)`), 'players', await A.E(`JSON.stringify(LB.players.map(p=>p.name))`), 'phase', await A.E('G.phase'));
    log('   C got', await C.E(`JSON.stringify(__rx.slice(-20))`), 'C id', await C.E('Net.id'), 'now', await C.E('Date.now()%1e6'));
  }
  ok(await C.E('G.setup.code') == code, 'C is in the same game');
  await A.p.waitForTimeout(2500);

  /* everyone sees everyone */
  const people = P => P.E(`JSON.stringify(G.ents.filter(e=>!e.mon).map(e=>e.name).sort())`);
  const want = JSON.stringify(['Ada', 'Bram', 'Cleo']), sees = `JSON.stringify(G.ents.filter(e=>!e.mon).map(e=>e.name).sort())==${JSON.stringify(want)}`;
  let same = true; for (const P of [A, B, C]) same = await P.until(sees, 'sees Ada, Bram and Cleo', 20000) && same;
  log('A sees', await people(A)); log('B sees', await people(B)); log('C sees', await people(C));
  ok(same, 'all three see the same people, each other included');
  ok(await B.E(`G.ents.some(e=>e.name=='Cleo'&&dist(e.pos,G.ents.find(x=>x.name=='Cleo').pos)<1)`), 'B has Cleo in the world');
  ok(/Bram joined/.test(await A.E(`__toasts.join('|')`)) && /Cleo joined/.test(await B.E(`__toasts.join('|')`)), 'everyone is told who joined ("Bram joined" at the host, "Cleo joined" at Bram)');
  /* the newcomers took the empty places (4 players: 3 hunters and the monster) */
  const hs = JSON.parse(await A.E(`JSON.stringify(hunters().map(e=>e.name))`)), ms = await A.E(`monsters().length`);
  log('hunters at the host', hs);
  ok(hs.length == 3 && ms == 1 && ['Ada', 'Bram', 'Cleo'].every(n => hs.includes(n)), '4 in the night: Bram and Cleo took the empty places');
  ok(await B.E(`hunters().length`) == 3 && await C.E(`hunters().length`) == 3, 'and the others see the same 3 hunters');

  /* pause shows the code */
  await B.E(`togglePause(true)`);
  ok(await B.E(`!$('pcBox').hidden&&$('pcCode').hidden&&/Open game/.test($('pcBox').textContent)&&/Share the link/.test($('pcOpen').textContent)`), 'pause says "open game" and offers the link, no code (an open game is found under Open games)');
  await shot(B, 'pause-740x360', `!$('pause').hidden`);
  await B.p.setViewportSize({width: 390, height: 844}); await B.p.waitForTimeout(300); await shot(B, 'pause-390x844', `!$('pause').hidden`);
  await B.p.setViewportSize({width: 740, height: 360});
  await B.E(`togglePause(false)`);
  await A.E(`togglePause(true)`); /* (drawn in software, a picture this big can stop the page for so long that the server rightly gives the game to another: then there is no pause) */ await shot(A, 'pause-host-1024x600', `!$('pause').hidden&&!$('pcBox').hidden||!LB.host`); await A.E(`togglePause(false)`);

  await close(A, B, C);
}

/* 2. after a night: Play again with everyone, Change settings takes everyone to the lobby, same code throughout */
async function part2() {
  log('--- part 2: after a night');
  const [A, B, C] = await Promise.all([player('Ada'), player('Bram', {ctx: PHONE}), player('Cleo', {ctx: {...PHONE, viewport: {width: 844, height: 390}}})]);
  for (const P of [A, B, C]) await P.until(`Net.kind=='online'`, 'connected');
  await A.E(`SET.open=true;SET.fill=true;SET.max=4;SET.mon=1;SET.who='ai';SET.len=20;SET.name='Night Owls';hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'got a code from the server');
  const code = await A.E('LB.code');
  for (const P of [B, C]) { await joinBy(P, code); await P.until(`LB.in&&!$('lobby').hidden`, 'in the lobby', 30000) }
  await A.until(`LB.players.length==3`, 'host sees both');
  await A.E(`$('bGo').click()`);
  for (const P of [A, B, C]) await P.until(`G.phase=='play'&&!!G.me`, 'first night', 60000);
  const mid1 = await A.E('G.setup.mid');
  live = [A, B, C];
  /* the night ends; results: the host has Play again (the next night at once) and Change settings, the others Back to the lobby */
  await endNight(A);
  ok(await A.E(`$('bAgain').textContent=='Play again'&&!$('bLobby').hidden`) && await B.E(`$('bAgain').textContent=='Back to the lobby'&&$('bLobby').hidden`), 'results: host has Play again + Change settings, players have Back to the lobby');
  await A.until(`(()=>{Net.send('list');return (LB.list||[]).some(r=>r.code=='${code}'&&r.ph=='res')})()`, 'listed as between nights', 12000);
  await shot(A, 'results-host');
  await A.E(`$('bAgain').click()`);
  for (const P of live) await P.until(`G.phase=='play'&&G.setup&&G.setup.code=='${code}'&&Net.room=='${code}'`, 'Play again: second night, same code, everyone in');
  ok(await A.E('G.setup.mid') != mid1, 'second night is a new night (new world) under the same code');
  ok(await B.E(`!!G.me&&G.me.name=='Bram'`) && await C.E(`!!G.me&&G.me.name=='Cleo'`), 'B and C are in the second night as themselves');

  /* second night over: Change settings takes the host to the lobby, and everyone on the results follows */
  await endNight(A);
  await A.E(`$('bLobby').click()`); await sleep(200);
  /* Change settings opens setup for the host while the party stays in the lobby with the same code */
  ok(await A.E(`LB.code`) == code && await A.E('Net.room') == code && !(await A.E(`$('lobby').hidden`)) && await A.E(`LB.stage`) == 1, 'Change settings takes the host to the editable setup, still in the party and with the same code');
  for (const P of [B, C]) await P.until(`!$('lobby').hidden&&LB.players.length==3`, 'stayed in the lobby with the host', 15000);
  await shot(B, 'lobby-after-night');
  await A.E(`SET.opt={...SET.opt,map:0};svL()`);
  for (const P of [B, C]) await P.until(`LB.cfg&&LB.cfg.opt&&LB.cfg.opt.map==0`, 'players see the host change the map');
  await A.E(`$('bStage').click()`);
  await A.until(`LB.stage==0&&LB.locked==1&&!$('bGo').hidden`, 'host back in the lobby, settings locked again', 15000);
  ok(await A.E(`LB.players.length`) == 3 && await B.E(`LB.code`) == code && await C.E(`LB.code`) == code, 'everyone is still in the party after the host edits settings');
  await B.until(`$('sMap').querySelector('[aria-pressed=true]').dataset.v=='0'`, 'players see the changed map in their read-only summary', 15000);
  await A.E(`$('bGo').click()`);
  for (const P of live) await P.until(`G.phase=='play'&&G.setup&&G.setup.code=='${code}'`, 'third night, same code');
  ok(await C.E('G.setup.opt.map') == 0, 'the new map choice reached everyone');

  await close(A, B, C);
}

/* 3. a ?join=CODE link mid-night, then the host leaves (the dialog) and the next host vanishes (closes the tab):
   three browsers in one night, the code and the night go on, and the game closes when the last one leaves */
async function part3() {
  log('--- part 3: a link, and hosts leaving mid-night');
  const [A, B] = await Promise.all([player('Ada'), player('Bram', {ctx: PHONE})]);
  for (const P of [A, B]) await P.until(`Net.kind=='online'`, 'connected');
  const code = await openNight(A);
  await joinBy(B, code);
  await B.until(`G.phase=='play'&&!!G.me`, 'B joined mid-night by code', 60000);
  /* a ?join=CODE link, in the middle of the night */
  const D = await player('Dov', {ctx: {...PHONE, viewport: {width: 915, height: 412}}}, '?join=' + code);
  await D.until(`G.phase=='play'&&!!G.me&&G.setup.code=='${code}'`, '?join link joined mid-night', 60000);
  ok(!/join=/.test(await D.E('location.search')), 'the link is cleared from the address bar');
  await A.p.waitForTimeout(2000);
  { const pb = await people(B); ok(pb.includes('Dov'), 'B sees Dov arrive'); if (!pb.includes('Dov')) log('   B sees', pb, '| host has', await people(A), '| Dov is', await D.E('myName()')) }
  live = [A, B, D];

  /* the host leaves in the middle of the night: someone else hosts, same code, the night goes on */
  /* (on a starved test machine a page can stall long enough for the server to count its host as gone and hand the
     game on before Ada leaves; then the hand-over toasts below were already shown to someone else, earlier) */
  const early = srvLog.includes('game ' + code + ' host moved') || !await A.E('LB.host&&G.host');
  if (early) log('note: the server moved the host before Ada left (her page stalled): skipping the hand-over toast checks');
  ok(/keeps going for the others/.test(await A.E(`askLeave();$('dlgP').textContent`)), 'leave dialog: the game keeps going for the others');
  await A.p.waitForTimeout(200);
  ok(await A.E(`document.activeElement&&document.activeElement.textContent`) == 'Stay', 'keys start on Stay, not Leave');
  await A.E(`[...$('dlgR').children].find(b=>b.textContent=='Leave').click()`);
  live = [B, D];
  await sleep(1500); await close(A);   // gone for good (and a page less to carry)
  const nh = async () => { for (let i = 0; i < 60; i++) { for (const P of live) if (await P.E('LB.host&&G.host')) return P; await sleep(250) } return null };
  const H2 = await nh();
  ok(!!H2, 'host moved to ' + (H2 && H2.name));
  if (H2) {
    ok(await H2.E('LB.code') == code && await H2.E('Net.room') == code, 'the new host keeps the code');
    const others = live.filter(P => P !== H2);
    /* (a busy machine plays it slower than the clock: what counts is that it does not stand still) */
    const t1 = await others[0].E('G.t'); let t2 = t1; for (let k = 0; k < 10 * SLOW && t2 <= t1 + 1; k++) { await sleep(1000); t2 = await others[0].E('G.t') }
    ok(t2 > t1 + 1, 'the night goes on under the new host (time ' + t1.toFixed(1) + ' -> ' + t2.toFixed(1) + ')');
    ok(await H2.E(`(()=>{const e=G.ents.find(e=>e.name=='Ada');return !!(e&&!e.ai&&!e.own&&(e.how=='left'||e.away))})()`), 'the old host\'s person dropped dead as they left, no AI (at the new host)');
    if (!early) {
    /* (a page busy elsewhere may not have read its messages yet: give it a moment) */
    for (let i = 0; i < 40 && !/is hosting now/.test(await others[0].E(`__toasts.join('|')`)); i++) await sleep(250);
    const ht = await H2.E(`__toasts.join('|')+' rx '+__rx.join(',')`), ot = await others[0].E(`__toasts.join('|')+' rx '+__rx.join(',')`);
    /* (a page on a loaded machine can stall so long that the server takes its leaving as a drop: then "Ada disconnected") */
    const hok = /Ada (left the game|disconnected)\b[^|]*You are hosting now/.test(ht);
    ok(hok, 'the new host is told in one toast that Ada left and they host now' + (hok ? '' : ' (saw: ' + ht + ')'));
    const ook = /Ada (left the game|disconnected)\. \w+ is hosting now/.test(ot);
    ok(ook, 'the others are told in one line who left and who hosts now' + (ook ? '' : ' (saw: ' + ot + ')'));
    }
    await others[0].until(`(()=>{Net.send('list');return (LB.list||[]).some(r=>r.code=='${code}')})()`, 'still listed under Open games after the handover', 12000);
    /* the new host vanishes (closes the tab): after a few seconds someone else hosts */
    await H2.p.context().close(); live = others;
    let H3 = null; for (let i = 0; i < 80 && !H3; i++) { for (const P of live) if (await P.E('LB.host&&G.host')) H3 = P; await sleep(250) }
    ok(!!H3, 'host moved again after the host vanished: ' + (H3 && H3.name));
    if (H3) {
      live = [H3];
      await H3.until(`othersHere()==0`, 'the others are gone', 15000);
      ok(/close the entire game/.test(await H3.E(`askLeave();$('dlgP').textContent`)), 'the last real player is told it closes the entire game');
      await shot(H3, 'leave-last');
      await H3.E(`[...$('dlgR').children].find(b=>b.textContent=='Leave').click()`);
      await H3.p.waitForTimeout(800);
      await H3.E(`$('codeIn').value='';openPlay();playView('join');$('codeIn').value='${code}';$('codeIn').oninput()`);
      await H3.until(`/no game with that code|not there any more/.test($('jn').textContent)`, 'the game is closed once nobody is in it');
      await H3.E(`Net.send('list')`); await H3.p.waitForTimeout(600);
      ok(!(await H3.E(`(LB.list||[]).some(r=>r.code=='${code}')`)), 'and it is gone from the open games');
    }
  }
  await close(A, B, D);
}

/* 4. a private game is not listed; peeking works; 'none' and 'full' come back at once; solo has no code */
async function part4() {
  log('--- part 4: private games, instant answers, solo');
  const [D2, C3] = await Promise.all([player('Ada'), player('Cy', {ctx: {...PHONE, viewport: {width: 844, height: 390}}})]);
  for (const P of [D2, C3]) await P.until(`Net.kind=='online'`, 'connected');
  /* a private game is not listed; peeking works; none and full come back at once */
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
  await C3.until(`/no game with that code|not there any more/.test($('jn').textContent)`, 'none answer');
  const tNone = Date.now() - t; ok(tNone < 1500, 'no such game: answered in ' + tNone + ' ms');
  await D2.E(`for(let i=0;LB.players.length<CAP();i++)LB.players.push({id:'fake'+i,pid:'fake'+i,name:'Fake'+i,role:'h'});pushLobby()`);
  await D2.p.waitForTimeout(400);
  t = Date.now();
  await C3.E(`joinCode('${pcode}')`);
  await C3.until(`/full/.test($('jn').textContent)`, 'full answer');
  const tFull = Date.now() - t; ok(tFull < 1500, 'full: answered in ' + tFull + ' ms');
  await shot(C3, 'join-full-844x390');

  /* solo: no code anywhere; with two monsters, both have names of their own, to the end */
  await D2.E(`lobbyLeave()`); await D2.E(`SET.mon=2;SET.soloWho='ai';hostGame(1)`); await D2.E(`$('bGo').click()`);
  await D2.until(`G.phase=='play'`, 'solo night');
  await D2.E(`togglePause(true)`);
  ok(await D2.E(`$('pcBox').hidden`), 'solo pause shows no code');
  await D2.E(`togglePause(false)`);
  const mn = JSON.parse(await D2.E(`JSON.stringify(monsters().map(m=>m.name))`));
  ok(mn.length == 2 && mn[0] != mn[1], 'two monsters, two names: ' + mn.join(', '));
  live = [D2]; await D2.E(`monsters().forEach(m=>{m.life=0;m.state='dead'})`);
  await D2.until(`G.winner=='people'`, 'both monsters dead: the people win');
  await D2.E(`G.endAt=performance.now()-6000`);
  await D2.until(`G.phase=='rise'||G.phase=='res'`, 'night over');
  await D2.E(`if(G.phase=='rise'){capHide();skipBtn(false);resScene(G.R||result('people'),false)}`);
  const rt = await D2.E(`$('et').textContent+' | '+$('es').textContent+' | '+$('tbl').textContent`); log('results', rt);
  ok(/The monsters bled out/.test(rt) && /killed both/.test(rt) && /The first monster/.test(rt) && /The second monster/.test(rt), 'the results speak of both monsters and tell them apart');
  await close(D2, C3);
}

const PARTS = (process.argv.find(a => a.startsWith('parts=')) || 'parts=1,2,3,4').slice(6).split(',');
try {
  for (const [n, f] of [['1', part1], ['2', part2], ['3', part3], ['4', part4]]) if (PARTS.includes(n)) {
    b = await launch();
    try { await f() } catch (e) { fails++; log('FAIL part ' + n + ':', String(e.stack || e).split('\n').slice(0, 4).join(' / ')) }
    try { await b.close() } catch (e) {} b = null;
  }
} catch (e) { fails++; console.error(e) }
if (errs.length) { fails++; console.error('PAGE ERRORS:\n' + [...new Set(errs)].slice(0, 30).join('\n')) }
if (fails) console.log('server log:\n' + srvLog.split('\n').filter(l => /host moved|error|closed/i.test(l)).slice(-20).join('\n'));
console.log(fails ? fails + ' failed' : 'join ok');
await stop(fails ? 1 : 0);
