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
// Usage: node scripts/test-lobby-host.mjs [outDir] [parts=1,2,3,4]
// Needs: node scripts/build.mjs first, and server dependencies (cd server && npm install).
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-lobby-host'); mkdirSync(out, {recursive: true});
const PARTS = (process.argv[3] || '1,2,3,4').split(',').map(Number);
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
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); if (!localStorage.getItem('gw_name')) localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  log('   ' + name + ' loading');
  await p.goto(url, {timeout: 240000});
  await p.waitForFunction(() => window.__E, null, {timeout: 240000});
  await p.evaluate(() => window.__ready);
  log('   ' + name + ' loaded');
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1`); await E(DRIVE); await E(SPY);
  const until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await E(expr)) return true } catch (e) {} await p.waitForTimeout(200) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,in:LB.in,toast:$('toast').hidden?'':$('toast').textContent,fr:FR.fr.map(f=>f.name+':'+f.st+':'+(f.code||'')),nc:NC.list.map(n=>n.id),screens:['menu','play','lobby','end','wait','fr','dlg'].filter(i=>!$(i).hidden)})`)) } catch (e) {} return false };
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
  const A = await player('Ada'), B = await player('Bram', PHONE), C = await player('Cleo', PHONE), D = await player('Dov', PHONE);
  await befriend(A, B, C);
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
    await A.p.reload({timeout: 240000}); await A.p.waitForFunction(() => window.__E, null, {timeout: 240000}); await A.p.evaluate(() => window.__ready);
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
    const rows = JSON.parse(await A.E(`JSON.stringify([...$('olist').children].map(b=>({c:b.dataset.code,t:b.textContent,fr:!!b.querySelector('.hfr')})))`));
    const rb = rows.find(r => r.c == cB), rd = rows.find(r => r.c == cD);
    log('   rows:', rows.map(r => r.t).join(' || '));
    ok(rb && rd && /Night owls/.test(rb.t) && /Night owls/.test(rd.t) && /Hosted by Bram/.test(rb.t) && /Hosted by Dov/.test(rd.t), 'same name, told apart by who hosts them');
    ok(rb && rb.fr && rd && !rd.fr, 'the friend hosting one of them is marked as a friend');
    await shot(A, '04-open-games-hosts-desktop');
    ok(!rows.some(r => r.t.includes(r.c)), 'no code on the rows while the hosts tell them apart');
    /* two hosts with the same name as well: then the code tells them apart */
    const two = JSON.parse(await A.E(`(()=>{const L=LB.list;openList(['QQ22','WW33'].map(code=>({code,name:'Night owls',host:'Sam',n:1,cap:8,ph:'lobby',mode:'classic',map:0,at:Date.now()})));const t=[...$('olist').children].map(b=>b.textContent);LB.list=null;listAsk();return JSON.stringify(t)})()`));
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
} catch (e) { console.error(e); fails++ }
for (const e of errs) log('page error:', e);
log(fails ? fails + ' FAILED' : 'lobby-host ok');
await stop(fails ? 1 : 0);
