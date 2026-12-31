// Lobby and host test (owner message 99): leaving a game you host is quiet, and every game shows who hosts it.
// Starts server/server.js on a random port and plays with four pages: Ada (the owner), Bram and Cleo (her friends)
// and Dov (a stranger).
//   1. Ada hosts an open game, everyone joins; Ada leaves from the lobby. Everything that reaches Ada's page for the
//      next seconds is recorded (toasts, friend cards, dialogs, the Friends panel's game rows): at most one plain line,
//      nothing that invites her back into the game she just left, no card per friend.
//   2. The same mid-night, and after a hand-over (Bram hosts, leaves, Ada hosts now, then Ada leaves).
//   3. Friend presence about one game is one card per game ("Bram and Cleo are in Dov's game"), never for the game
//      you are in or just left; pushes likewise (the server's 'play' pushes for a game a friend is already in).
//   4. Who hosts: the Open games list, the join-with-code preview, friend cards and invites say "hosted by <name>"
//      (Friend marked); two games with the same name are told apart; after a hand-over the shown host updates.
//   5. The same while friends' connections drop and come back.
//   6. Games nobody named (what most people play): the name follows the host after a hand-over, and whoever took a game
//      over makes their own next one with their own name and settings.
//   7. Someone removed from a game: no way in is offered for it, but the host's next game (or an invite) lets them in.
//   9. The host's changes and the way leaving works (message 101) together, in a night: the host who leaves lies dead
//      and the others read one line with both facts; someone whose connection drops freezes and is never dead or an
//      AI's after the hand-over; someone removed drops dead, reads why (also when they were disconnected at the time),
//      is offered no way back in, and comes in again when the host invites them.
//  10. The host leaves in the lobby, and the next one knows everyone as well as the first did: someone they remove and ask
//      back gets in, and in their night a lost connection or a reload brings people back as themselves.
//   8. A share link on a slow or broken connection still goes in; a dropped connection does not close a lobby.
// Usage: node scripts/test-lobby-host.mjs [outDir] [parts=1,2,3,4,5,6,7,8,9,10]
// Needs: node scripts/build.mjs first, and server dependencies (cd server && npm install).
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const SLOW = +process.env.SLOW || 1;   // SLOW=4 on a very busy machine: every wait is that much longer
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-lobby-host'); mkdirSync(out, {recursive: true});
/* people's open games in the list: without the public game at the top and friends' private ones at the end */
const GAMES = `[...$('olist').children].filter(b=>/^[A-Z0-9]{4}$/.test(b.dataset.code))`;
const PARTS = (process.argv[3] || '1,2,3,4,5,6,7,8,9,10').replace('parts=', '').split(',').map(Number);
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000);
const url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-lh-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
let b = null;
const stop = async code => { try { if (b) await b.close() } catch (e) {} srv.kill(); process.exit(code) };
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

const errs = [];
const DESK = {viewport: {width: 1280, height: 720}};
const PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
const DRIVE = `(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
/* everything that can reach a player: toasts, friend cards, dialogs (kept in window.__seen with the time) */
const SPY = `(()=>{if(window.__seen)return;window.__seen=[];const at=()=>Math.round(performance.now());
  const t0=toast;toast=(t,s)=>{window.__seen.push({at:at(),k:'toast',t:String(t)});return t0(t,s)};
  const c0=ncCard;ncCard=o=>{window.__seen.push({at:at(),k:'card',id:o.id,t:o.title+(o.text?' | '+o.text:'')+(o.acts&&o.acts.length?' ['+o.acts.map(a=>a[0]).join('/')+']':'')});return c0(o)};
  const d0=dlgOpen;dlgOpen=o=>{window.__seen.push({at:at(),k:'dialog',t:o.title+' | '+(o.text||'')});return d0(o)};})()`;
async function player(name, ctxOpt = DESK) {
  const ctx = await b.newContext(ctxOpt);
  const p = await ctx.newPage(); p.setDefaultTimeout(60000 * SLOW);
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); if (!localStorage.getItem('gw_name')) localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  log('   ' + name + ' loading');
  await p.goto(url, {timeout: 240000 * SLOW});
  await p.waitForFunction(() => window.__E, null, {timeout: 240000 * SLOW});
  await p.evaluate(() => window.__ready);
  log('   ' + name + ' loaded');
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1`); await E(DRIVE); await E(SPY);
  const until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms * SLOW) { try { if (await E(expr)) return true } catch (e) {} await p.waitForTimeout(200) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,hold:LB.hold||"",host:LB.host,code:LB.code,in:LB.in,toast:$('toast').hidden?'':$('toast').textContent,fr:FR.fr.map(f=>f.name+':'+f.st+':'+(f.code||'')),nc:NC.list.map(n=>n.id),screens:['menu','play','lobby','end','wait','fr','dlg'].filter(i=>!$(i).hidden)})`)) } catch (e) {} return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'signed in', 90000);
  return {p, E, until, name};
}
const shot = async (P, n) => { await sleep(600); try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 90000}); log('shot', n) } catch (e) { log('shot failed', n, e.message.split('\n')[0]) } };
const close = async (...Ps) => { for (const P of Ps) try { await P.p.context().close() } catch (e) {} };
const seen = async (P, since) => (await P.E(`JSON.stringify(window.__seen.filter(s=>s.at>=${since}))`)).length ? JSON.parse(await P.E(`JSON.stringify(window.__seen.filter(s=>s.at>=${since}))`)) : [];
const now = P => P.E('Math.round(performance.now())');
async function befriend(A, ...Ps) {
  for (const P of Ps) {
    const fc = await P.E('ME.fc');
    await A.E(`frAddFc(${JSON.stringify(fc)},'')`);
    await P.until(`FR.rin.length>0`, 'gets the friend request');
    await P.E(`frAnswer(FR.rin[0],true)`);
    await A.until(`FR.fr.some(f=>f.fc==${JSON.stringify(fc)})`, A.name + ' and ' + P.name + ' are friends');
  }
}
async function hostAndJoin(H, Ps, name = '') {
  await H.E(`frClose(true);SET.open=true;SET.max=8;SET.fill=true;SET.who='ai';SET.mon=1;SET.len=20;SET.name=${JSON.stringify(name)};hostGame(0)`);
  await H.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, H.name + ' has a code');
  const code = await H.E('LB.code');
  for (const P of Ps) { await P.E(`frClose(true);toMenu();openPlay();playView('join');joinCode('${code}')`); await P.until(`LB.in&&!$('lobby').hidden&&LB.code=='${code}'`, P.name + ' in the lobby') }
  await H.until(`LB.players.length==${Ps.length + 1}`, 'everyone in the lobby');
  return code;
}
const freeAll = async (...Ps) => { for (const P of Ps) await P.E(`frClose(true);if(DLG.on)dlgClose(true);if(G.phase!='menu'||LB.code)leaveGame();toMenu();NC.list.slice().forEach(n=>ncDrop(n.id))`); await sleep(2000) };
const joinAll = async (code, Ps) => { for (const P of Ps) { await P.E(`frClose(true);openPlay();playView('join');joinCode('${code}')`); await P.until(`LB.in&&!$('lobby').hidden&&LB.code=='${code}'`, P.name + ' in the lobby') } };
/* the same player's page, loaded again */
async function again(P) {
  await P.p.reload({timeout: 240000 * SLOW}); await P.p.waitForFunction(() => window.__E, null, {timeout: 240000 * SLOW}); await P.p.evaluate(() => window.__ready);
  await P.E(`S.tut=1`); await P.E(DRIVE); await P.E(SPY);
}
/* someone new opening a share link; init: what their connection is like */
let linkN = 0;
async function linkPage(code, init) {
  const name = 'Link' + ++linkN, ctx = await b.newContext(PHONE), p = await ctx.newPage(); p.setDefaultTimeout(60000 * SLOW);
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.addInitScript(init);
  await p.goto(url + '?join=' + code, {timeout: 240000 * SLOW}); await p.waitForFunction(() => window.__E, null, {timeout: 240000 * SLOW}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`{const j=joinMsg;window.__jn=[];joinMsg=(t,...a)=>{if(t)window.__jn.push(t);return j(t,...a)}}`);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1`);
  /* the link starts once the loading screen is gone, however long that takes: the clocks below run from there */
  for (let i = 0; i < 900 && !(await E(`$('load').hidden`)); i++) await p.waitForTimeout(500);
  const until = async (expr, what, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms * SLOW) { try { if (await E(expr)) { ok(true, name + ': ' + what); return true } } catch (e) {} await p.waitForTimeout(200) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({net:Net.kind,want:WANT.code,joining:LB.joining,code:LB.code,in:LB.in,view:pView,jn:window.__jn,search:location.search,screens:['load','warn','menu','play','lobby'].filter(i=>!$(i).hidden)})`)) } catch (e) {} return false };
  return {p, E, until, name};
}
/* what the leaver sees in the 12 seconds after leaving */
async function watchLeaver(P, t, what) {
  await sleep(12000);
  const S = await seen(P, t);
  log('   ' + P.name + ' after ' + what + ':', S.length ? '' : '(nothing)');
  for (const s of S) log('     ' + s.k.padEnd(6), s.t);
  return S;
}

b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
try {
  /* (part 8 alone needs only the host: fewer pages, so it says something on a busy computer too) */
  const lone = PARTS.every(n => n == 8), A = await player('Ada'), B = lone ? A : await player('Bram', PHONE), C = lone ? A : await player('Cleo', PHONE), D = lone ? A : await player('Dov', PHONE);
  if (!lone) await befriend(A, B, C);
  if (PARTS.includes(1)) {
    log('--- part 1: the host leaves from the lobby');
    const code = await hostAndJoin(A, [B, C, D], 'Kestrel');
    await sleep(2000);
    const t = await now(A);
    await A.E(`$('bLeave').click()`); await A.until(`DLG.on`, 'Leave asks first');
    await A.E(`[...$('dlgR').children].find(b=>b.textContent=='Leave').click()`);
    await A.until(`G.phase=='menu'&&!LB.code`, 'Ada is out');
    await shot(A, '01a-the-one-line');
    const S = await watchLeaver(A, t, 'leaving her lobby');
    const hosts = []; for (const P of [B, C, D]) if (await P.E(`LB.host&&LB.code=='${code}'`)) hosts.push(P.name);
    const says = S.filter(s => s.k == 'toast').map(s => s.t);
    ok(hosts.length == 1 && says.length == 1 && says[0] == 'You left. ' + hosts[0] + ' is hosting now.', 'one plain line, naming the one who really hosts now (' + hosts + '): ' + says.join(' / '));
    await shot(A, '01-after-leaving-lobby');
    ok(!S.some(s => s.k == 'card' && /Join/.test(s.t)), 'no card invites Ada back into the game she left');
    ok(S.filter(s => s.k == 'toast' || s.k == 'card').length <= 1, 'at most one line after leaving');
  }
  if (PARTS.includes(2)) {
    log('--- part 2: the host leaves mid-night, and after a hand-over');
    const code = await hostAndJoin(A, [B, C, D], 'Kestrel');
    await A.E(`SET.fill=false;SET.late=true;pushLobby();0`);   // (where AI fills the empty places nobody comes in mid-night: lateOn, 94-play-flow; told to the others as the buttons do, or the next host still has the old rule)
    await A.E(`$('bGo').click()`);
    for (const P of [A, B, C, D]) await P.until(`G.phase=='play'`, P.name + ' night');
    await sleep(3000);
    let t = await now(A);
    await A.E(`leaveGame()`);
    await B.until(`LB.host&&G.host`, 'Bram hosts the night now');
    let S = await watchLeaver(A, t, 'leaving mid-night');
    await shot(A, '02-after-leaving-night');
    ok(!S.some(s => s.k == 'card' && /Join/.test(s.t)), 'mid-night: no card invites Ada back');
    ok(S.filter(s => s.k == 'toast' || s.k == 'card').length <= 1, 'mid-night: at most one line');
    /* Ada goes back in; Bram leaves; Ada hosts after the hand-over and leaves too */
    await A.E(`openPlay();playView('join');joinCode('${code}')`);
    await A.until(`G.phase=='play'&&LB.code=='${code}'`, 'Ada back in the night', 90000);
    await B.E(`leaveGame()`);
    await sleep(4000);
    const hostNow = await A.E('LB.host') ? A : await C.E('LB.host') ? C : D;
    log('   hosting after Bram left:', hostNow.name);
    t = await now(hostNow);
    await hostNow.E(`leaveGame()`);
    S = await watchLeaver(hostNow, t, 'leaving after a hand-over');
    const said = (S.find(s => s.k == 'toast') || {t: ''}).t, next = [A, C, D].find(P => P != hostNow && said.includes(P.name));
    ok(next && await next.E('LB.host'), 'the line names the one who really hosts next: ' + said);
    ok(!S.some(s => s.k == 'card' && /Join/.test(s.t)), 'after a hand-over: no card invites the leaver back');
    log('   the server on who hosts:\n' + srvLog.split('\n').filter(l => /host moved|gone quiet|silent|stopped/.test(l)).join('\n'));   // on a very slow machine it passes over a host whose night stands still for 10 s
    for (const P of [A, B, C, D]) await P.E(`if(G.phase!='menu'||LB.code)leaveGame()`);
  }
  if (PARTS.includes(5)) {
    log('--- part 5: after Ada leaves, her friends\' connections drop and come back (a phone waking, an update, a server restart)');
    const code = await hostAndJoin(A, [B, C, D], 'Kestrel');
    await A.E(`$('bGo').click()`);
    for (const P of [A, B, C, D]) await P.until(`G.phase=='play'`, P.name + ' night');
    await sleep(3000);
    const t = await now(A);
    await A.E(`leaveGame()`);
    await B.until(`LB.host&&G.host`, 'Bram hosts the night now');
    await sleep(3000);
    /* Cleo's and Dov's links drop: they come straight back into the night */
    for (const P of [B, C, D]) await P.E(`Net.sock.close()`);
    for (const P of [B, C, D]) await P.until(`Net.kind=='online'&&G.phase=='play'&&!waiting`, P.name + ' back in the night', 90000);
    await A.until(`FR.fr.filter(f=>f.st=='night').length>=2`, 'Ada sees her friends in the woods again', 60000);
    const S = await watchLeaver(A, t, 'leaving, while her friends reconnect');
    const E5 = JSON.parse(await C.E(`JSON.stringify(G.ents.filter(e=>['Bram','Cleo','Dov'].includes(e.name)).map(e=>({n:e.name,s:e.state,how:e.how||'',left:!!e.left,ai:!!e.ai})))`));
    ok(E5.length == 3 && E5.every(e => e.how != 'left' && !e.left && !e.ai), 'a dropped connection is not leaving: ' + JSON.stringify(E5));
    await shot(A, '09-after-leaving-friends-reconnect');
    ok(!S.some(s => s.k == 'card'), 'no card about the game Ada just left when her friends reconnect to it');
    for (const P of [A, B, C, D]) await P.E(`if(G.phase!='menu'||LB.code)leaveGame()`);
  }
  if (PARTS.includes(3)) {
    log('--- part 3: friends in one game are one card for that game');
    for (const P of [A, B, C, D]) await P.E(`frClose(true);if(G.phase!='menu'||LB.code)leaveGame();toMenu()`);
    await sleep(3000);
    let t = await now(A);
    const code = await hostAndJoin(D, [B, C], 'Kestrel');
    await A.until(`NC.list.some(n=>n.id=='pl${code}')`, 'Ada gets a card about the game her friends are in');
    await sleep(3000);
    const S = (await seen(A, t)).filter(s => s.k == 'card' && s.id.startsWith('pl'));
    log('   cards:', S.map(s => s.id + ' ' + s.t).join(' || '));
    ok(new Set(S.map(s => s.id)).size == 1, 'one card for the game, not one per friend');
    const cardTxt = await A.E(`NC.list.find(n=>n.id=='pl${code}').el.textContent`);
    ok(/(Bram and Cleo|Cleo and Bram) are in Kestrel/.test(cardTxt) && /Hosted by Dov/.test(cardTxt) && /Join/.test(cardTxt), 'the card: "Bram and Cleo are in Kestrel", hosted by Dov, with Join: ' + cardTxt);
    await shot(A, '03-one-card-per-game');
    /* "Not now" holds for that game: a friend going in later does not ask again */
    await A.E(`[...NC.list.find(n=>n.id=='pl${code}').el.querySelectorAll('button')].find(b=>b.textContent=='Not now').click()`);
    await C.E(`lobbyLeave()`); await sleep(2000); await A.E(`delete FRIN[FR.fr.find(f=>f.name=='Cleo').id]`);
    t = await now(A);
    await C.E(`openPlay();playView('join');joinCode('${code}')`); await C.until(`LB.in&&LB.code=='${code}'`, 'Cleo goes back in');
    await sleep(4000);
    ok(!(await seen(A, t)).some(s => s.k == 'card'), '"Not now" holds: no second card about the same game');
    /* Ada goes in: the card goes; she leaves: nothing about it comes back */
    await A.E(`frJoin('${code}','Bram')`);
    await A.until(`LB.in&&LB.code=='${code}'`, 'Ada joins from the card');
    ok(!(await A.E(`NC.list.some(n=>n.id=='pl${code}')`)), 'in the game: its card is gone');
    t = await now(A);
    await A.E(`lobbyLeave()`);
    const L = await watchLeaver(A, t, 'leaving a friend\'s game');
    ok(!L.some(s => s.k == 'card'), 'leaving: no card about the game just left');
    /* someone else goes in later: still nothing about the game she just left */
    await C.E(`lobbyLeave()`); await sleep(2500); t = await now(A);
    await C.E(`openPlay();playView('join');joinCode('${code}')`); await C.until(`LB.in&&LB.code=='${code}'`, 'Cleo back in');
    await sleep(4000);
    ok(!(await seen(A, t)).some(s => s.k == 'card'), 'a friend going (back) into the game Ada just left: no card');
    /* the same after a reload of her page: it still knows which game she just left */
    await A.p.reload({timeout: 240000 * SLOW}); await A.p.waitForFunction(() => window.__E, null, {timeout: 240000 * SLOW}); await A.p.evaluate(() => window.__ready);
    await A.E(`S.tut=1`); await A.E(DRIVE); await A.E(SPY);
    await A.until(`Net.kind=='online'&&ACCT.ready&&FR.fr.length>=2`, 'signed in again after a reload', 90000);
    await sleep(5000);
    await C.E(`lobbyLeave()`); await sleep(2500); t = await now(A);
    await C.E(`openPlay();playView('join');joinCode('${code}')`); await C.until(`LB.in&&LB.code=='${code}'`, 'Cleo back in again');
    await sleep(4000);
    ok(!(await seen(A, t)).some(s => s.k == 'card'), 'after a reload too: no card about the game she just left');
    await A.E(`openPlay();playView('open');listAsk()`);
    await A.until(`[...$('olist').children].some(b=>b.dataset.code=='${code}'&&/Go back in/.test(b.textContent))`, 'the Open games list offers "Go back in" for the game she left');
    for (const P of [B, C, D]) await P.E(`lobbyLeave()`);
  }
  if (PARTS.includes(4)) {
    log('--- part 4: every game shows who hosts it');
    for (const P of [A, B, C, D]) await P.E(`frClose(true);if(G.phase!='menu'||LB.code)leaveGame();toMenu()`);
    await sleep(2000);
    const cB = await hostAndJoin(B, [], 'Night owls'), cD = await hostAndJoin(D, [C], 'Night owls');
    await A.E(`openPlay();playView('open');LB.list=null;listAsk()`);
    await A.until(`['${cB}','${cD}'].every(c=>[...$('olist').children].some(b=>b.dataset.code==c))`, 'both games named "Night owls" listed');
    const rows = JSON.parse(await A.E(`JSON.stringify(${GAMES}.map(b=>({c:b.dataset.code,t:b.textContent,fr:!!b.querySelector('.hfr')})))`));
    const rb = rows.find(r => r.c == cB), rd = rows.find(r => r.c == cD);
    log('   rows:', rows.map(r => r.t).join(' || '));
    ok(rb && rd && /Night owls/.test(rb.t) && /Night owls/.test(rd.t) && /Hosted by Bram/.test(rb.t) && /Hosted by Dov/.test(rd.t), 'same name, told apart by who hosts them');
    ok(rb && rb.fr && rd && !rd.fr, 'the friend hosting one of them is marked as a friend');
    await shot(A, '04-open-games-hosts-desktop');
    ok(!rows.some(r => r.t.includes(r.c)), 'no code on the rows while the hosts tell them apart');
    /* two hosts with the same name as well: then the code tells them apart */
    const two = JSON.parse(await A.E(`(()=>{const L=LB.list;openList(['QQ22','WW33'].map(code=>({code,name:'Night owls',host:'Sam',n:1,cap:8,ph:'lobby',mode:'classic',map:0,at:Date.now()})));const t=${GAMES}.map(b=>b.textContent);LB.list=null;listAsk();return JSON.stringify(t)})()`));
    ok(two.length == 2 && /QQ22/.test(two[0]) && /WW33/.test(two[1]), 'same name and the same host name: the code tells them apart: ' + two.join(' || '));
    await C.E(`frClose(true)`); await B.E(`frClose(true)`);
    /* the join-with-code preview */
    await A.E(`playView('join');const i=$('codeIn');i.value='${cD}';i.oninput()`);
    await A.until(`/Hosted by Dov/.test($('jn').textContent)&&/Night owls/.test($('jn').textContent)`, 'the code preview: "Night owls", hosted by Dov');
    await shot(A, '05-code-preview-desktop');
    /* a hand-over: Dov leaves, Cleo hosts; the list says so */
    await D.E(`lobbyLeave()`);
    await C.until(`LB.host&&LB.code=='${cD}'`, 'Cleo hosts Dov\'s game now');
    await sleep(1500);
    await A.E(`playView('open');LB.list=null;listAsk()`);
    await A.until(`[...$('olist').children].some(b=>b.dataset.code=='${cD}'&&/Hosted by Cleo/.test(b.textContent)&&b.querySelector('.hfr'))`, 'after the hand-over the list says Cleo (a friend) hosts it');
    /* an invite says whose game it is */
    await B.E(`frInvite(FR.fr.find(f=>f.name=='Ada'))`);
    await A.until(`NC.list.some(n=>n.id=='inv${cB}')`, 'Ada gets Bram\'s invite');
    const it = await A.E(`NC.list.find(n=>n.id=='inv${cB}').el.textContent`);
    ok(/invited you to Night owls/.test(it) && /Hosted by Bram/.test(it), 'the invite names the game and whose it is: ' + it);
    await shot(A, '06-invite-card-desktop');
    /* the phone: the same list, sideways */
    await D.E(`openPlay();playView('open');LB.list=null;listAsk()`);
    await D.until(`[...$('olist').children].length>=2`, 'Dov sees the list');
    await shot(D, '07-open-games-hosts-phone');
    await D.E(`playView('join');const i=$('codeIn');i.value='${cB}';i.oninput()`);
    await D.until(`/Hosted by Bram/.test($('jn').textContent)`, 'Dov\'s code preview names Bram');
    await shot(D, '08-code-preview-phone');
  }
  if (PARTS.includes(6)) {
    log('--- part 6: games nobody named: the name follows the host, and the next game is your own again');
    await freeAll(A, B, C, D);
    /* everyone's own setup as a new player has it: no name, only Ada's games open */
    for (const P of [A, B, C]) await P.E(`SET.name='';SET.open=${P == A};SET.max=8;SET.who='ai';SET.fill=true;SET.opt={...SET.opt,map:1};svL()`);
    await A.E(`SET.opt.map=3;openPlay();$('cCreate').click();$('dlgB').querySelector('.vispick [data-v="1"]').click();$('dlgR').querySelector('.big').click()`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'Ada has a code');
    const code = await A.E('LB.code');
    ok(await A.E(`$('soloH').textContent`) == "Ada's night", "Ada's lobby is called Ada's night");
    await joinAll(code, [B, C]); await A.until(`LB.players.length==3`, 'three in the lobby');
    await C.until(`$('soloH').textContent=="Ada's night"`, "a joiner's lobby says Ada's night");
    await A.E(`$('bLeave').click()`); await A.until(`DLG.on`, 'Leave asks'); await A.E(`[...$('dlgR').children].find(b=>b.textContent=='Leave').click()`);
    let H, O;   // who hosts now, and the other one
    await B.until(`!LB.players.some(p=>p.name=='Ada')`, 'Ada is off the list');
    for (const [x, y] of [[B, C], [C, B]]) if (await x.E('LB.host')) { H = x; O = y }
    log('   hosting now:', H.name);
    await H.until(`$('soloH').textContent=="${H.name}'s night"`, `the game is ${H.name}'s night now`);
    await O.until(`$('soloH').textContent=="${H.name}'s night"`, `${O.name}'s lobby says so too`);
    const hs = (await seen(H, 0)).filter(s => s.k == 'toast').map(s => s.t), os = (await seen(O, 0)).filter(s => s.k == 'toast').map(s => s.t);
    ok(hs.includes('Ada left. You are hosting now.'), 'the new host reads who left: ' + hs.slice(-3).join(' / '));
    ok(os.includes(`Ada left. ${H.name} is hosting now.`), 'the other one too, in one line: ' + os.slice(-3).join(' / '));
    await shot(H, '10-new-host-default-name');
    await A.E(`playView('open');LB.list=null;listAsk()`);
    await A.until(`LB.list&&LB.list.some(r=>r.code=='${code}')&&[...$('olist').children].some(b=>/${H.name}'s night/.test(b.textContent))`, "Ada's list shows it as the new host's night");
    ok(!/Ada's night/.test(await A.E(`$('olist').textContent`)), "nothing in the list is called Ada's night");
    /* the game is open now: its new host cannot change its settings, and their own setup stays untouched */
    await H.E(`$('sMap').querySelector('[data-v="4"]').click()`);
    ok(await H.E(`SET.opt.map==3&&store.get('lobby',{}).opt.map==1&&!store.get('lobby',{}).open&&$('bLobbySet').hidden===false`), 'the settings of a game they took over stay locked while the lobby is open, and nothing leaks into their own setup');
    const t = await now(A);
    await A.E(`FR.inv=[{id:FR.fr.find(f=>f.name=='${H.name}').id,name:'${H.name}',code:'${code}',g:{},at:Date.now()}]`); ok(await A.E(`invLive().length==1`), 'an invite into the game its sender is in');
    await H.E(`lobbyLeave()`); await O.until('LB.host', O.name + ' hosts it next');
    await H.E(`openPlay();$('cCreate').click();$('dlgB').querySelector('.vispick [data-v="0"]').click();$('dlgR').querySelector('.big').click()`); await H.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&LB.code!='${code}'`, H.name + ' makes a game');
    const code2 = await H.E('LB.code');
    ok(await H.E(`$('soloH').textContent=="${H.name}'s night"&&!SET.open&&SET.opt.map==1&&SET.name==''`), `${H.name}'s own game: ${H.name}'s night, not listed, their own map`);
    await shot(H, '11-own-next-game');
    await A.until(`NC.list.some(n=>n.id=='pl${code2}')`, 'Ada hears about the new game');
    const card = await A.E(`NC.list.find(n=>n.id=='pl${code2}').o.title`), cards = (await seen(A, t)).filter(s => s.k == 'card');
    ok(card == H.name + ' opened a game', 'in one plain sentence: ' + card);
    ok(cards.every(s => s.id == 'pl' + code2), 'and about nothing else: ' + cards.map(s => s.t).join(' || '));
    await shot(A, '12-opened-a-game-card');
    await A.E(`NC.list.slice().forEach(n=>ncDrop(n.id));LB.list=null;listAsk()`);
    await A.until(`LB.list&&LB.list.length>0`, 'the list again'); await sleep(500);
    const rows = JSON.parse(await A.E(`JSON.stringify(${GAMES}.map(b=>b.textContent))`));
    ok(rows.length == 1 && rows[0].startsWith(O.name + "'s night"), 'one game listed, by its host: ' + rows.join(' || '));
    await shot(A, '13-list-after-default-names');
    await A.E(`frOpen()`); await A.until(`$('frL').querySelectorAll('.frr').length>=2`, 'the Friends panel'); await shot(A, '14-friends-panel-hosts');
    const fr = JSON.parse(await A.E(`JSON.stringify([...$('frL').querySelectorAll('.frt span')].map(s=>[s.textContent,s.scrollHeight<=s.clientHeight+1&&s.scrollWidth<=s.clientWidth+1]))`));
    ok(!fr.some(f => /Invited you/.test(f[0])), 'an invite into a game its sender has left is not offered any more');
    ok(fr.length >= 2 && fr.every(f => f[1]) && fr.every(f => /^Hosting a game/.test(f[0])), 'Friends: who hosts, in full: ' + fr.map(f => f[0]).join(' || '));
    await A.E(`FR.inv=[];frClose(true)`);
    /* a page that loads again while it hosts a game it took over goes on with that game, not with its own setup */
    await H.E(`lobbyLeave()`); await sleep(500); await joinAll(code, [H]);
    await O.E(`$('sMap').querySelector('[data-v="4"]').click()`); await sleep(2500);
    await again(O); await O.until(`LB.host&&LB.code=='${code}'&&!$('lobby').hidden`, O.name + "'s page loaded again: back in the game", 90000);
    ok(await O.E(`SET.opt.map==3&&SET.open&&store.get('lobby',{}).opt.map==1`), 'the same game as before the reload (its map, still listed), their own setup untouched');
    await O.E(`lobbyLeave()`); ok(await O.E(`SET.opt.map==1&&!SET.open`), 'out of it: their own setup');
    await freeAll(A, B, C, D);
  }
  if (PARTS.includes(7)) {
    log('--- part 7: removed from one game, not from the next');
    await freeAll(A, B, C, D);
    const code = await hostAndJoin(A, [B, C]);
    await A.E(`kickAsk(LB.players.find(p=>p.name=='Bram'))`); await A.E(`[...$('dlgR').children].find(b=>b.textContent=='Remove').click()`);
    await B.until(`!LB.code||$('lobby').hidden`, 'Bram is out');
    await B.E(`playView('open');LB.list=null;listAsk()`); await B.until(`[...$('olist').children].some(b=>b.dataset.code=='${code}')`, 'the game is in his list');
    const row = await B.E(`$('olist').querySelector('[data-code="${code}"]').textContent`);
    ok(/Removed/.test(row) && !/Go back in|Join/.test(row), 'no way in is offered: ' + row);
    await shot(B, '20-removed-list-phone');
    await B.E(`frOpen()`); await B.until(`$('frL').querySelectorAll('.frr').length>0`, 'his Friends panel'); await sleep(500);
    const acts = await B.E(`[...$('frL').querySelectorAll('.fra button')].map(b=>b.textContent).join(',')`);
    ok(!/Join|Go back/.test(acts), 'nor in Friends: ' + acts); await shot(B, '21-removed-friends-phone'); await B.E(`frClose(true)`);
    let t = await now(B); await C.E(`lobbyLeave()`); await sleep(1500); await joinAll(code, [C]); await sleep(3000);
    ok(!(await seen(B, t)).some(s => s.k == 'card'), 'and no card about it');
    await B.E(`openPlay();playView('join');joinCode('${code}')`); await B.until(`/removed you/.test($('jn').textContent)`, 'typing the code: the host removed you');
    /* the host asks him back into the same game after all */
    await A.E(`frInvite(FR.fr.find(f=>f.name=='Bram'))`); await B.until(`NC.list.some(n=>n.id=='inv${code}')`, 'the host invites him back');
    await B.E(`frJoin('${code}','Ada')`); await B.until(`LB.in&&!$('lobby').hidden&&LB.code=='${code}'`, 'and he is in');
    /* removed again; the host makes another game */
    await A.E(`kickDo(LB.players.find(p=>p.name=='Bram'))`); await B.until(`$('lobby').hidden`, 'removed again');
    await C.E(`lobbyLeave()`); await A.E(`lobbyLeave()`); await A.E(`$('cCreate').click();$('dlgB').querySelector('.vispick [data-v="1"]').click();$('dlgR').querySelector('.big').click()`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&LB.code!='${code}'`, 'Ada makes another game');
    const code2 = await A.E('LB.code');
    await A.E(`for(const k in FR.invSent)delete FR.invSent[k]`); await sleep(21000);   // the server takes one invite to the same friend every 20 s
    await A.E(`frInvite(FR.fr.find(f=>f.name=='Bram'))`); await B.until(`NC.list.some(n=>n.id=='inv${code2}')`, 'an invite into the new game', 40000);
    log('   invite:', await B.E(`NC.list.find(n=>n.id=='inv${code2}').el.textContent`)); await shot(B, '22-invite-after-removal');
    await B.E(`[...NC.list.find(n=>n.id=='inv${code2}').el.querySelectorAll('button')].find(b=>b.textContent=='Join').click()`);
    await B.until(`LB.in&&!$('lobby').hidden&&LB.code=='${code2}'`, 'Join on the invite: he is in the new game');
    await freeAll(A, B, C, D);
  }
  if (PARTS.includes(9)) {
    log('--- part 9: in a night: the host leaves, a connection drops, someone is removed');
    await freeAll(A, B, C, D);
    const code = await hostAndJoin(A, [B, C, D]);
    await A.E(`SET.fill=false;SET.late=true;SET.mode='hunt';svL();$('bGo').click()`);
    for (const P of [A, B, C, D]) await P.until(`G.phase=='play'`, P.name + ' night');
    await sleep(3000);
    const who = async (P, n) => JSON.parse(await P.E(`JSON.stringify((L=>L.map(e=>({id:e.id,s:e.state,how:e.how||'',away:!!e.away,left:!!e.left,ai:!!e.ai})))(G.ents.filter(e=>e.name==${JSON.stringify(n)})))`));
    /* the host leaves: dead where she stood, on every page, and the others read who left and who hosts */
    const idA = (await who(A, 'Ada'))[0].id;
    let t = {}; for (const P of [B, C, D]) t[P.name] = await now(P);
    await A.E(`leaveGame()`); await sleep(6000);
    const H = await B.E('LB.host') ? B : await C.E('LB.host') ? C : D, rest = [B, C, D].filter(P => P != H);
    log('   hosting now:', H.name);
    for (const P of [B, C, D]) { const e = (await who(P, 'Ada')).find(e => e.id == idA); ok(e && e.s == 'dead' && e.how == 'left' && !e.ai, `on ${P.name}'s page the host who left lies dead, no AI: ` + JSON.stringify(e)) }
    const last = async P => (await seen(P, t[P.name])).filter(s => s.k == 'toast').map(s => s.t);
    let L = await last(H); ok(L.includes('Ada left the game. You are hosting now.'), 'the new host reads both in one line: ' + L.join(' / '));
    for (const P of rest) { L = await last(P); ok(L.includes(`Ada left the game. ${H.name} is hosting now.`), P.name + ' too: ' + L.join(' / ')) }
    /* the new host's own connection drops for good: he freezes, the next one hosts, and he comes back as himself */
    const mate = rest[0], other = rest[1], idH = (await who(H, H.name))[0].id;
    for (const P of rest) t[P.name] = await now(P);
    await H.E(`if(!window.__W0){window.__W0=WebSocket;window.WebSocket=class extends __W0{constructor(u,p){super(window.__off?u.replace(/\\/ws$/,'/nowhere'):u,p)}}}window.__off=1;Net.sock.close()`);
    await sleep(12000);
    const H2 = await mate.E('LB.host') ? mate : other, O = H2 == mate ? other : mate;
    ok(await H2.E('LB.host&&G.host'), 'after a lost connection the next one hosts: ' + H2.name);
    let e = (await who(H2, H.name)).find(e => e.id == idH); ok(e && e.s != 'dead' && e.away && !e.left && !e.ai, H.name + ' stands frozen, alive, no AI: ' + JSON.stringify(e));
    L = await last(O); ok(L.some(x => x == `${H.name} disconnected. ${H2.name} is hosting now.`), O.name + ' reads both in one line: ' + L.join(' / '));
    await H.E(`window.__off=0`); await H.until(`Net.kind=='online'&&G.phase=='play'&&!waiting&&!LB.host`, H.name + ' is back, as a player', 90000); await sleep(3000);
    e = (await who(H2, H.name)).find(e => e.id == idH); ok(e && e.s != 'dead' && !e.away && !e.ai, 'the same person, theirs again: ' + JSON.stringify(e));
    /* Bram, the friend (or whoever is not hosting) is removed while his connection is gone; he hears why when he is back */
    const R = H, idR = idH;
    t.R = await now(R); await R.E(`window.__off=1;Net.sock.close()`);
    await H2.until(`G.ents.find(e=>e.id==${idR}).away`, R.name + ' disconnected');
    await H2.E(`kickDo({id:'',eid:${idR},name:'${R.name}',pid:Object.keys(G.pids).find(k=>k[0]!='-'&&G.pids[k]==${idR})})`);
    e = (await who(H2, R.name)).find(e => e.id == idR); ok(e && e.s == 'dead' && e.how == 'left', 'removed while disconnected: drops dead');
    await R.E(`window.__off=0`); await R.until(`G.phase=='menu'&&$('wait').hidden`, R.name + ' is out', 60000); await sleep(500);
    L = (await seen(R, t.R)).filter(s => s.k == 'toast').map(s => s.t); ok(L.some(x => /host removed you/.test(x)), 'and reads why: ' + L.join(' / '));
    ok(await R.E(`wasRemoved('${code}')&&!justLeft('${code}')`), 'no way back in is offered');
    await R.E(`openPlay();playView('open');LB.list=null;listAsk()`); await R.until(`/Removed/.test(($('olist').querySelector('[data-code="${code}"]')||{}).textContent)`, 'the list says Removed');
    /* O is removed while here */
    await H2.E(`kickDo(LB.players.find(p=>p.name=='${O.name}'))`); await O.until(`G.phase=='menu'&&!$('play').hidden`, O.name + ' is removed from the night');
    e = (await who(H2, O.name))[0]; ok(e && e.s == 'dead' && e.how == 'left' && !e.ai, 'and drops dead');
    ok(await O.E(`wasRemoved('${code}')`), 'nothing offers a way back in');
    /* asked back in by the host, it is one tap (the two must be friends) */
    if (!(await H2.E(`FR.fr.some(f=>f.name=='${R.name}')`))) await befriend(H2, R);
    await H2.E(`frInvite(FR.fr.find(f=>f.name=='${R.name}'))`); await R.until(`FR.inv.some(i=>i.code=='${code}')`, 'the host asks ' + R.name + ' back in');
    ok(!(await R.E(`wasRemoved('${code}')`)), 'the way in is open again');
    await R.E(`frJoin('${code}','${H2.name}')`); await R.until(`G.phase=='play'&&LB.code=='${code}'`, R.name + ' is in the night again', 90000);
    await sleep(2000); const all = await who(H2, R.name); ok(all.length == 2 && all.filter(e => e.s != 'dead').length == 1, 'a new person; the old body stays: ' + JSON.stringify(all));
    await shot(R, '40-back-after-removal');
    await freeAll(A, B, C, D);
  }
  if (PARTS.includes(10)) {
    log('--- part 10: the host left in the lobby: the next one knows who everyone is');
    await freeAll(A, B, C, D);
    const code = await hostAndJoin(A, [B, C]);
    await A.E(`lobbyLeave()`); await B.until(`LB.players.length==2&&!LB.players.some(p=>p.name=='Ada')`, 'Ada is off the list');
    const H = await B.E('LB.host') ? B : C, O = H == B ? C : B; log('   hosting now:', H.name);
    if (!(await H.E(`FR.fr.some(f=>f.name=='${O.name}')`))) await befriend(H, O);
    /* removed by the new host, and asked back */
    await H.E(`kickDo(LB.players.find(p=>p.name=='${O.name}'))`); await O.until(`$('lobby').hidden&&wasRemoved('${code}')`, O.name + ' is removed');
    await H.E(`frInvite(FR.fr.find(f=>f.name=='${O.name}'))`); await O.until(`FR.inv.some(i=>i.code=='${code}')`, 'and asked back');
    await O.E(`frJoin('${code}','${H.name}')`); ok(await O.until(`LB.in&&!$('lobby').hidden&&LB.code=='${code}'`, 'the invite lets ' + O.name + ' in', 15000), 'the invite lets ' + O.name + ' in');
    /* the same hand-over again, straight into a night: a lost connection, then a reload */
    await freeAll(H, O); const code2 = await hostAndJoin(A, [B, C]);
    await A.E(`lobbyLeave()`); await B.until(`LB.players.length==2&&!LB.players.some(p=>p.name=='Ada')`, 'Ada is off the list again');
    const N = await B.E('LB.host') ? B : C, P = N == B ? C : B;
    await N.E(`$('bGo').click()`); for (const x of [B, C]) await x.until(`G.phase=='play'`, x.name + ' night'); await sleep(2000);
    const mine = async () => JSON.parse(await N.E(`JSON.stringify(G.ents.filter(e=>e.name=='${P.name}').map(e=>({id:e.id,s:e.state,away:!!e.away,left:!!e.left,ai:!!e.ai})))`)), id = (await mine())[0].id;
    await P.E(`Net.sock.close()`); await N.until(`G.ents.find(e=>e.id==${id}).away`, P.name + ' freezes'); await P.until(`Net.kind=='online'&&G.phase=='play'&&!waiting`, P.name + ' is back', 60000); await sleep(3000);
    let L = await mine(); ok(L.length == 1 && L[0].id == id && !L[0].away && !L[0].ai && await P.E(`G.me.id==${id}`), 'after a lost connection: the same person, theirs again: ' + JSON.stringify(L));
    await again(P); await P.until(`G.phase=='play'&&LB.code=='${code2}'`, P.name + ' reloads and is back in the night', 90000); await sleep(3000);
    L = await mine(); ok(L.length == 1 && L[0].id == id && !L[0].away && !L[0].ai && await P.E(`G.me.id==${id}`), 'after a reload too: ' + JSON.stringify(L));
    await freeAll(A, B, C, D);
  }
  if (PARTS.includes(8)) {
    log('--- part 8: a share link always gets there; a dropped connection does not close a lobby');
    await freeAll(A, B, C, D);
    const code = await hostAndJoin(A, []);
    /* the first connection breaks just after it opens, the next one takes a while: what a slow phone gets */
    const FLAKY = () => { const W = WebSocket; let n = 0; window.WebSocket = class extends W { constructor(u, p) { super(++n == 2 ? u.replace(/\/ws$/, '/nowhere') : u, p); if (n == 1) this.addEventListener('open', () => setTimeout(() => this.close(), window.__cut || 0)) } } };
    const L = await linkPage(code, FLAKY);
    await L.until(`LB.in&&!$('lobby').hidden&&LB.code=='${code}'`, 'the link goes in once the connection is back', 120000);
    log('   said on the way:', (await L.E(`JSON.stringify(window.__jn||[])`)));
    await L.until(`!/[?&]join=/.test(location.search)`, 'and the address is clean again', 15000);
    /* the connection drops in the lobby, for the host and for the guest: both stay, and are together again */
    for (const P of [A, L]) await P.E(`window.__T=2;Net.sock.close()`);
    await sleep(300); await shot(A, '30-lobby-connection-dropped');
    ok(await A.E(`!$('lobby').hidden`) && await L.E(`!$('lobby').hidden`), 'nobody is thrown out of the lobby by a dropped connection');
    for (const P of [A, L]) await P.until(`Net.kind=='online'&&LB.code=='${code}'&&LB.players.length==2&&!$('lobby').hidden&&(LB.host?!$('bGo').disabled:!LB.lostAt)`, P.name + ' is back in the lobby with the other one', 30000);
    ok(await A.E(`$('bGo').textContent`) == 'Start the night', 'Start is back');
    /* the guest is back seconds before the host: it keeps asking, and they end up together (as after a server restart) */
    await A.E(`window.__s0=NET_SERVER;{const W=WebSocket;window.WebSocket=class extends W{constructor(u,p){super(window.__off?u.replace(/\\/ws$/,'/nowhere'):u,p)}}}window.__off=1;Net.sock.close()`); await L.E(`Net.sock.close()`);
    await L.until(`Net.kind=='online'&&LB.lostAt>0`, 'back before the host: asking again', 30000); ok(await L.E(`!$('lobby').hidden`), 'still in the lobby');
    await A.E(`window.__off=0`); await A.until(`Net.kind=='online'`, 'the host is back', 30000);
    await A.E(`LB.players=LB.players.slice(0,1)`); await L.until(`!LB.lostAt&&LB.players.length==2`, 'and the guest with it', 30000); await A.until(`LB.players.length==2`, 'the host sees both', 10000);
    await L.E(`lobbyLeave()`); await close(L);
    /* no connection while the page loads, then for some seconds after: the code is kept, and said */
    const L2 = await linkPage(code, () => { const W = WebSocket; window.WebSocket = class extends W { constructor(u, p) { super(window.__net ? u : u.replace(/\/ws$/, '/nowhere'), p) } } });
    await L2.until(`/Connecting to the game server/.test($('jn').textContent)`, 'no connection yet: it says it is connecting'); await shot(L2, '31-link-connecting');
    await sleep(7000); ok(await L2.E(`!$('pGo').hidden&&(WANT.code=='${code}'||LB.joining=='${code}')`) && (await L2.E('location.search')).includes('join=' + code), 'still there, with the code, seconds later');
    await L2.E(`window.__net=1`); await L2.until(`LB.in&&!$('lobby').hidden&&LB.code=='${code}'`, 'in, as soon as there is a connection', 40000);
    await close(L2);
    const L3 = await linkPage('ZZZZ', () => {}); await L3.until(`!$('pGo').hidden&&/That game is not there any more/.test($('jn').textContent)&&!$('bGoL').hidden`, 'a link to a game that is over says so', 60000);
    await L3.until(`!/[?&]join=/.test(location.search)`, 'and is done with', 15000); await close(L3);
  }
} catch (e) { console.error(e); fails++ }
for (const e of errs) log('page error:', e);
log(fails ? fails + ' FAILED' : 'lobby-host ok');
await stop(fails ? 1 : 0);
