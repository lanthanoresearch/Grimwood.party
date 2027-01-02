// Friends test: starts server/server.js on a random port and plays with several browsers, in parts:
//   1. Accounts and friends: every page gets an account by itself (no sign-up); a request by friend code arrives as a
//      card and is accepted in one tap; a ?friend= link asks first; presence (online, in a lobby) with Join; an invite
//      from the Friends panel arrives as a card and Join takes the friend into the lobby; Add friend on someone in
//      the lobby list.
//   2. Parties: three people in a game; after a night everyone is on the results with the host; Play again takes
//      everyone into the next night; Change settings takes everyone back to the lobby; a member leaving on their own;
//      the host leaving to the main menu ends the party for the host (the others keep the game, someone else hosts);
//      a member whose page reloads in the lobby is back in the party by itself.
//   3. Another device: Use this account on another device shows a code, a QR code (decoded here when jsQR is
//      installed: QR_DECODER=/path/to/node_modules/jsqr/dist/jsQR.js) and a link; a fresh page signs in with the code
//      and gets the same account and friends; the Account and Notifications settings.
//   4. The service worker: a push message becomes a notification with the right words (a rude name filtered), with
//      the status-bar badge, and tapping an invite brings the open game forward into joining.
//   5. Reloads: the host's page reloading in the lobby takes its game back (everyone still together); a member reloading
//      on the results is back in the party and goes into the next night with everyone; a member reloading in the
//      middle of a night is back in the woods; after leaving on purpose a reload stays in the main menu.
//   6. Cards: nothing comes up during a night, an invite waits for the pause screen; the
//      Friends panel takes over from the cards; a card's time stops while the pointer is on it, and runs out in calm
//      mode (no animations) too.
//   7. Invite all my friends (owner message 374): the box in a private game's setup, with a friend online, one offline, one who
//      blocked the host; by mouse, keyboard, touch and controller; the box follows what is done by hand; no box in a public game.
// Each part runs in a browser of its own. Usage: node scripts/test-friends.mjs [outDir] [parts=1,2,3,4,5,6,7]
// Needs: node scripts/build.mjs first, and server dependencies (cd server && npm install).
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync, existsSync, readFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const SLOW = +process.env.SLOW || 1;   // SLOW=4 on a very busy machine: every wait is that much longer
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-friends'); mkdirSync(out, {recursive: true});
const PARTS = (process.argv[3] || '1,2,3,4,5,6,7').split(',').map(Number);
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000);
const url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-fr-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
let b = null;
const stop = async code => { try { if (b) await b.close() } catch (e) {} srv.kill(); process.exit(code) };
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

/* part 4 needs notifications, which only the full browser's headless mode shows (channel 'chromium') */
const launch = full => chromium.launch({...(full ? {channel: 'chromium'} : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const DESK = {viewport: {width: 1280, height: 720}};
const PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
const UPRIGHT = {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
async function player(name, ctxOpt = DESK, path = '', extra = {}) {
  const ctx = await b.newContext(ctxOpt);
  if (extra.perm) await ctx.grantPermissions(['notifications'], {origin: url.slice(0, -1)});
  const p = await ctx.newPage(); p.setDefaultTimeout(60000 * SLOW); p.setDefaultNavigationTimeout(180000 * SLOW);
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  if (SLOW > 1) await p.addInitScript(() => { try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  await p.addInitScript(n => { window.__T = 1; try { if (!localStorage.getItem('gw_q')) localStorage.setItem('gw_q', '"med"'); if (!localStorage.getItem('gw_name')) localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.goto(url + path);
  await p.waitForFunction(() => window.__E, null, {timeout: 180000 * SLOW});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1`);
  /* drive the game logic by hand (no frame loop under __T) */
  await E(`(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`);
  if (SLOW > 1) await E(`{const c0=ncCard;ncCard=o=>c0(o.ttl<3?o:{...o,ttl:(o.ttl||8)*${SLOW * 4}})}`);   // a card waits for a busy machine's screenshots and taps
  const until = async (expr, what, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms * SLOW) { try { if (await E(expr)) return true } catch (e) {} await p.waitForTimeout(150) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,in:LB.in,kind:Net.kind,waiting,toasts:[$('toast').textContent],party:store.get('party',null),match:!!store.get('match',null),acct:ACCT.ready,fc:ME.fc,fr:FR.fr.map(f=>f.name+':'+f.st),rin:FR.rin.length,nc:NC.list.map(n=>n.id),screens:['menu','play','lobby','end','wait','fr','dlg','set'].filter(i=>!$(i).hidden)})`)) } catch (e) {} return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'signed in automatically', 60000);
  return {p, E, until, name};
}
const shot = async (P, n) => { if (process.env.SHOTS == '0') return;   /* SHOTS=0: only the checks (a screenshot can hold a page up for a minute on a busy machine) */
  await sleep(500); /* screens slide in */ try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 60000}); log('shot', n) } catch (e) { log('shot failed', n, e.message.split('\n')[0]) } };
/* a page reloads (or Android throws the tab away): the same helpers again */
const DRIVE = `(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
const reload = async P => { const t = Date.now(); await P.p.reload(); await P.p.waitForFunction(() => window.__E, null, {timeout: 180000 * SLOW}); await P.p.evaluate(() => window.__ready); await P.E(`S.tut=1`); await P.E(DRIVE); log('   ' + P.name + '\'s page reloaded in ' + ((Date.now() - t) / 1000).toFixed(1) + ' s') };
const close = async (...Ps) => { for (const P of Ps) try { await P.p.context().close() } catch (e) {} };
const card = (P, id) => P.E(`!!NC.list.find(n=>n.id.startsWith(${JSON.stringify(id)}))`);
const clickCard = (P, id, label) => P.E(`(()=>{const n=NC.list.find(n=>n.id.startsWith(${JSON.stringify(id)}));if(!n)return 0;const b=[...n.el.querySelectorAll('.nca button')].find(b=>b.textContent==${JSON.stringify(label)});b&&b.click();return !!b})()`);
const endNight = async (A, Ps) => {
  await A.E(`endGame('dawn');G.endAt=performance.now()-6000`);
  for (const P of Ps) await P.until(`G.phase=='rise'||G.phase=='res'`, 'night over');
  for (const P of Ps) await P.E(`if(G.phase=='rise'){capHide();skipBtn(false);resScene(G.R||result('dawn'),false)}`);
  for (const P of Ps) await P.until(`G.phase=='res'&&!$('end').hidden`, 'results on screen');
};

/* 1. accounts, requests, presence, invites, Add friend in the lobby */
async function part1() {
  log('--- part 1: accounts and friends');
  const A = await player('Ada'), B = await player('Bram', PHONE);
  const fa = await A.E('ME.fc'), fb = await B.E('ME.fc');
  ok(fa != fb && await A.E('!!ME.tok&&!!ME.rc') && await A.E(`store.get('fc','')`) == fa, 'every page has an account of its own, made by itself: ' + fa + ', ' + fb);
  /* Ada adds Bram by code, from the Friends panel */
  await A.E(`$('bFr').click()`); await A.until(`!$('fr').hidden`, 'Friends panel opens');
  await A.p.fill('#frCode', fb.toLowerCase()); await A.p.click('#bFrAdd');
  await A.until(`/sent to Bram/.test($('frMsg').textContent)`, 'request sent');
  await B.until(`NC.list.some(n=>n.id.startsWith('req'))`, 'Bram gets a card');
  await shot(B, '01-request-card-phone');
  ok(await B.E(`$('frBadge').textContent=='1'&&!$('frBadge').hidden`), 'the menu\'s Friends button shows 1 waiting');
  ok(await clickCard(B, 'req', 'Accept'), 'Bram accepts on the card');
  await A.until(`FR.fr.some(f=>f.name=='Bram'&&f.st=='on')`, 'Ada sees Bram online');
  await A.until(`/Bram accepted/.test($('frMsg').textContent)&&!NC.list.length`, 'Ada hears that Bram accepted, in her open Friends panel (no card over it)');
  await B.until(`FR.fr.some(f=>f.name=='Ada')`, 'Bram has Ada as a friend');
  /* Cleo arrives with Ada's friend link: asked first, then sent */
  const C = await player('Cleo', UPRIGHT, '?friend=' + fa);
  await C.until(`DLG.on&&/Add Ada/.test($('dlgT').textContent)`, 'the ?friend= link asks: Add Ada as a friend?');
  await shot(C, '02-friend-link-upright');
  await C.E(`[...$('dlgR').children].find(b=>/Send request/.test(b.textContent)).click()`);
  await A.until(`FR.rin.some(r=>r.name=='Cleo')`, 'Ada gets Cleo\'s request');
  await A.until(`!$('fr').hidden&&[...$('frL').querySelectorAll('.frr')].some(r=>/Cleo/.test(r.textContent)&&r.querySelector('.go'))`, 'the request shows in Ada\'s panel with Accept');
  await shot(A, '03-panel-request-desktop');
  await A.E(`[...$('frL').querySelectorAll('.frr')].find(r=>/Cleo/.test(r.textContent)).querySelector('.go').click()`);
  await C.until(`FR.fr.some(f=>f.name=='Ada')`, 'Cleo and Ada are friends');
  /* presence: Ada opens a lobby; Bram sees it with Join */
  await A.E(`frClose();SET.open=false;SET.max=6;SET.fill=true;SET.who='ai';hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'Ada has a game code');
  const code = await A.E('LB.code');
  await B.until(`FR.fr.some(f=>f.name=='Ada'&&f.st=='lobby'&&f.code==${JSON.stringify(code)})`, 'Bram sees Ada in a lobby, with the code (a code-only game: friends can still join)');
  await B.E(`frOpen()`); await sleep(400);
  await shot(B, '04-panel-presence-phone');
  ok(await B.E(`[...$('frL').querySelectorAll('.frr')].some(r=>/Ada/.test(r.textContent)&&/In.a.lobby/.test(r.textContent)&&r.querySelector('.go'))`), 'Ada\'s row: In a lobby, with Join');
  await B.E(`frClose()`);
  /* an invite: Ada, in her lobby, invites Bram from the panel */
  await A.E(`$('bInv').click()`); await A.until(`!$('fr').hidden`, 'Invite friends opens the panel');
  await shot(A, '05-panel-in-lobby-desktop');
  await A.E(`[...$('frL').querySelectorAll('.frr')].find(r=>/Bram/.test(r.textContent)).querySelector('[data-k^=i]').click()`);
  await B.until(`NC.list.some(n=>n.id.startsWith('inv'))`, 'Bram gets the invite as a card');
  await shot(B, '06-invite-card-phone');
  await clickCard(B, 'inv', 'Join');
  await B.until(`G.phase=='menu'&&!$('lobby').hidden&&LB.in&&LB.code==${JSON.stringify(code)}`, 'Join on the invite takes Bram into Ada\'s lobby');
  await A.until(`LB.players.some(p=>p.name=='Bram')`, 'Ada sees Bram in her lobby');
  /* someone new in the lobby: no button on their row (owner message 170), their profile has it */
  const D = await player('Dov', PHONE);
  await D.E(`openPlay();playView('join');joinCode('${code}')`);
  await B.until(`LB.players.some(p=>p.name=='Dov'&&p.fc)`, 'Bram sees Dov (with his friend code) in the lobby');
  ok(await B.E(`(l=>!!l&&!l.querySelector('.fmk')&&!/friend/i.test(l.textContent))([...$('plist').querySelectorAll('li')].find(l=>/Dov/.test(l.textContent)))`), 'Dov is not a friend: his row offers nothing and says nothing about it');
  ok(await B.E(`[...$('plist').querySelectorAll('li')].some(l=>/Ada/.test(l.textContent)&&l.querySelector('.fmk')?.getBoundingClientRect().width>10)`), 'Ada\'s row has the mark of a friend');
  await shot(B, '07-lobby-add-friend-phone');
  await B.E(`[...$('plist').querySelectorAll('li')].find(l=>/Dov/.test(l.textContent)).querySelector('.pnb').click()`);
  await B.until(`$('frV3').querySelector('[data-k=add]')&&!$('frV3').querySelector('[data-k=add]').disabled`, 'a tap on Dov\'s name opens his profile, with Add friend');
  await B.E(`$('frV3').querySelector('[data-k=add]').click()`); await B.until(`$('frV3').querySelector('[data-k=cancel]')`, 'asked: the profile says so and can take it back');
  await B.E(`frClose(true)`); ok(await B.E(`!/asked/i.test($('plist').textContent)`), 'the lobby itself says nothing about the request');
  await D.until(`NC.list.some(n=>n.id.startsWith('req'))`, 'Dov gets Bram\'s request');
  await clickCard(D, 'req', 'Accept');
  await B.until(`FR.fr.some(f=>f.name=='Dov')`, 'Bram and Dov are friends');
  /* offline */
  await close(C);
  await A.until(`FR.fr.some(f=>f.name=='Cleo'&&f.st=='off')`, 'Cleo closing the game: Ada sees her offline');
  await close(A, B, D);
}

/* 2. parties: everyone stays with the host through two nights and back to the lobby; the host leaving */
async function part2() {
  log('--- part 2: parties');
  const A = await player('Ada'), B = await player('Bram', PHONE), C = await player('Cleo', PHONE);
  await A.E(`SET.open=false;SET.max=6;SET.fill=true;SET.who='ai';SET.mon=1;SET.len=20;hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'code');
  const code = await A.E('LB.code');
  for (const P of [B, C]) { await P.E(`openPlay();playView('join');joinCode('${code}')`); await P.until(`LB.in&&!$('lobby').hidden`, 'in the lobby') }
  await A.until(`LB.players.length==3`, 'three in the lobby');
  await A.E(`$('bGo').click()`);
  for (const P of [A, B, C]) await P.until(`G.phase=='play'`, 'night 1');
  await endNight(A, [A, B, C]);
  await B.until(`[...$('tbl').querySelectorAll('.rwf')].some(w=>w.textContent.includes(${JSON.stringify(await C.E('ME.name'))})&&w.querySelector('.rwp')&&!w.querySelector('.fmk'))`, 'the results open the profile of the people you played with');
  ok(await B.E(`$('tbl').clientHeight>=$('tbl').scrollHeight-2||$('tbl').clientHeight>150`), 'the results list keeps its height on a phone held sideways: ' + await B.E(`$('tbl').clientHeight+' of '+$('tbl').scrollHeight`));
  await shot(B, '08-results-played-with-phone');
  ok(await B.E(`$('bAgain').textContent=='Back to the lobby'&&!$('bAgain').hidden`) && await A.E(`$('bAgain').textContent=='Play again'&&!$('bLobby').hidden`), 'the host has Play again and Change settings; the others Back to the lobby');
  /* Play again: everyone, straight into the next night */
  await A.E(`$('bAgain').click()`);
  for (const P of [A, B, C]) await P.until(`G.phase=='play'&&G.setup.code==${JSON.stringify(code)}`, 'night 2 with everyone, same code');
  /* the pause screen: Friends, and the panel over it, with the people in this game */
  for (const [P, n] of [[A, 'desktop'], [B, 'phone']]) {
    await P.E(`togglePause(true)`); await P.until(`!$('pause').hidden&&!$('bFrP').hidden`, 'the pause screen has Friends (' + n + ')');
    await shot(P, '19-pause-' + n);
    await P.E(`$('bFrP').click()`); await P.until(`!$('fr').hidden&&/In this game/i.test($('frL').textContent)`, 'Friends over the pause screen lists the people in this game');
    await shot(P, '20-pause-friends-' + n);
    await P.E(`frClose();togglePause(false)`);
  }
  await endNight(A, [A, B, C]);
  /* Change settings: everyone back to the lobby with the host */
  await A.E(`$('bLobby').click()`);
  for (const P of [B, C]) await P.until(`G.phase=='menu'&&!$('lobby').hidden&&LB.in`, 'back in the lobby with the host');
  ok(await A.E(`LB.players.length`) == 3, 'the party is all there: 3 in the lobby');
  await shot(C, '09-back-in-lobby-phone');
  /* the page reloads (or Android throws the tab away): straight back into the party */
  await C.p.reload(); await C.p.waitForFunction(() => window.__E, null, {timeout: 180000 * SLOW}); await C.p.evaluate(() => window.__ready);
  await C.until(`G.phase=='menu'&&!$('lobby').hidden&&LB.in&&LB.code==${JSON.stringify(code)}`, 'Cleo reloads the page in the lobby: she is back in the party by herself', 40000);
  await A.until(`LB.players.length==3&&LB.players.some(p=>p.name==${JSON.stringify(await C.E('ME.name'))})`, 'and the host lists her again');
  /* a member leaves on their own */
  await C.E(`lobbyLeave()`);
  await A.until(`LB.players.length==2`, 'Cleo leaving on her own: the party goes on without her');
  /* the host leaves to the main menu: the party ends for the host; Bram keeps the game and hosts it now */
  await A.E(`$('bLeave').click()`); await A.until(`DLG.on`, 'Leave asks first');
  ok(/keeps going/.test(await A.E(`$('dlgP').textContent`)), 'the question says the game keeps going for the others');
  await A.E(`[...$('dlgR').children].find(b=>b.textContent=='Leave').click()`);
  await A.until(`G.phase=='menu'&&!LB.code`, 'Ada is out');
  await B.until(`LB.host&&LB.code==${JSON.stringify(code)}`, 'Bram hosts the game now, same code');
  await A.E(`hostGame(0)`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'Ada makes a new game');
  await sleep(1500);
  ok(await A.E(`LB.players.length`) == 1 && await A.E('LB.code') != code, 'Ada\'s new game does not pull the old party in');
  await close(A, B, C);
}

/* 3. another device, and the settings */
async function part3() {
  log('--- part 3: another device');
  const A = await player('Ada'), F = await player('Finn', PHONE);
  await A.E(`frAddFc(${JSON.stringify(await F.E('ME.fc'))})`); await F.until(`FR.rin.length`, 'request'); await F.E(`frAnswer(FR.rin[0],true)`);
  await A.until(`FR.fr.length==1`, 'Ada has a friend');
  await A.E(`openSet('account')`); await sleep(300);
  await shot(A, '10-settings-account-desktop');
  await A.E(`[...$('pane').querySelectorAll('button')].find(b=>/Get a code/.test(b.textContent)).click()`);
  await A.until(`DLG.on&&/another device/.test($('dlgT').textContent)&&!!$('dlg').querySelector('.qr svg')`, 'a code and a QR code');
  const sc = (await A.E(`$('dlg').querySelector('.lnc').textContent`)).replace(/-/g, '');
  ok(/^[A-Z0-9]{8}$/.test(sc), 'the sign-in code: ' + sc);
  await shot(A, '11-signin-code-desktop');
  const QR = process.env.QR_DECODER;
  if (QR && existsSync(QR)) {
    await A.p.addScriptTag({content: readFileSync(QR, 'utf8')});
    const got = await A.p.evaluate(async () => {
      const s = document.querySelector('#dlg .qr svg'), img = new Image(), n = 400;
      img.src = 'data:image/svg+xml;base64,' + btoa(new XMLSerializer().serializeToString(s)); await img.decode();
      const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(img, 0, 0, n, n);
      const r = window.jsQR(g.getImageData(0, 0, n, n).data, n, n); return r && r.data;
    });
    ok(got == url + '?signin=' + sc, 'the QR code reads as the sign-in link: ' + got);
  } else log('(QR decoding skipped: set QR_DECODER to jsQR.js)');
  await A.E(`dlgClose()`);
  /* a fresh device: Settings, Account, Sign in with another account */
  const D = await player('Stranger', UPRIGHT);
  const own = await D.E('ME.id');
  await D.E(`openSet('account')`); await sleep(200);
  await D.E(`[...$('pane').querySelectorAll('button')].find(b=>/^Sign in$/.test(b.textContent)).click()`);
  await D.until(`DLG.on&&!!$('dlg').querySelector('input')`, 'the sign-in box');
  await D.p.fill('#dlg input', sc.slice(0, 4).toLowerCase() + ' ' + sc.slice(4).toLowerCase());
  await shot(D, '12-signin-box-upright');
  await D.E(`[...$('dlgR').children].find(b=>b.textContent=='Sign in').click()`);
  await D.until(`ME.id==${JSON.stringify(await A.E('ME.id'))}&&ME.name==${JSON.stringify(await A.E('ME.name'))}`, 'the new device is Ada now (name and all; the second Ada of a run has another name: names are unique)');
  await D.until(`FR.fr.some(f=>f.name=='Finn')`, 'with Ada\'s friends');
  ok(await D.E(`ACCT.accs.some(a=>a.id==${JSON.stringify(own)})`), 'the device keeps its own account to switch back to');
  await shot(D, '13-signed-in-upright');
  await D.E(`dlgClose()`); await D.E(`drawSet()`); await sleep(200);
  await shot(D, '14-settings-account-upright');
  await D.E(`openSet('notify')`); await sleep(200);
  await shot(D, '15-settings-notify-upright');
  await F.E(`openSet('account')`); await sleep(200); await shot(F, '16-settings-account-phone');
  await F.E(`openSet('notify')`); await sleep(200); await shot(F, '17-settings-notify-phone');
  await A.E(`$('bDone').click();frOpen()`); await sleep(300); await shot(A, '18-panel-desktop');
  await close(A, F, D);
}

/* 4. the service worker: push messages become notifications; tapping one brings the game forward */
async function part4() {
  log('--- part 4: service worker');
  const A = await player('Ada', DESK, '', {perm: true});
  await A.E(`navigator.serviceWorker.register('sw.js')`);
  await A.p.evaluate(() => navigator.serviceWorker.ready);
  let sw = A.p.context().serviceWorkers()[0];
  for (let i = 0; !sw && i < 50; i++) { await sleep(100); sw = A.p.context().serviceWorkers()[0] }
  ok(!!sw, 'the service worker runs');
  if (!sw) return close(A);
  /* with the game open on the screen nothing is shown (the game shows it itself, and nothing rings during a night:
     test-push-quiet): the page goes elsewhere meanwhile */
  await A.p.goto('about:blank');
  const push = d => sw.evaluate(async d => { self.dispatchEvent(new PushEvent('push', {data: JSON.stringify(d)})); const n0 = (await self.registration.getNotifications()).length; for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, i ? 250 : 400)); if ((await self.registration.getNotifications()).length > n0) break } return (await self.registration.getNotifications()).map(n => ({title: n.title, body: n.body, tag: n.tag, actions: n.actions.map(a => a.title), data: n.data})) }, d);
  let N = await push({k: 'inv', n: 'Bram', c: 'ABCD', id: 'u1', ff: true});
  const inv = N.find(n => n.tag == 'invABCD');
  ok(inv && inv.title == 'Bram invited you' && /ABCD/.test(inv.body) && inv.actions[0] == 'Join' && inv.data.url == './?join=ABCD', 'an invite: "Bram invited you", with Join: ' + JSON.stringify(inv));
  N = await push({k: 'inv', n: 'Bram', c: 'EFGH', id: 'u1', ff: true, gn: 'Night owls', h: 'Dov', o: 1});
  const io = N.find(n => n.tag == 'invEFGH');
  ok(io && /Night owls, hosted by Dov/.test(io.body) && !/EFGH/.test(io.body) && io.data.url == './?join=EFGH', 'an invite into an open game: its name and host, no code: ' + (io && io.body));
  /* a friend's own game that nobody named: no name is repeated, nothing says "hosted by" twice */
  N = await push({k: 'inv', n: 'Bram', c: 'JKLM', id: 'u1', ff: true, h: 'Bram', own: 1, o: 1});
  const iu = N.find(n => n.tag == 'invJKLM'); ok(iu && iu.body == 'Tap to join their game.', 'an invite into their own unnamed game: ' + (iu && iu.body));
  N = await push({k: 'play', n: 'Bram', c: 'NPQR', id: 'u1', g: 'lobby', h: 'Bram', own: 1});
  const pu = N.find(n => n.tag == 'playNPQR'); ok(pu && pu.title == 'Bram opened a game' && pu.body == 'Join before the night starts.', 'a friend opening one: ' + (pu && pu.title + ' / ' + pu.body));
  N = await push({k: 'req', n: 'fuckface', id: 'u2', ff: true});
  const rq = N.find(n => n.tag == 'requ2');
  ok(rq && !/fuck/i.test(rq.title) && / wants to be friends$/.test(rq.title) && rq.actions[0] == 'Accept', 'a request from a rude name: the name is filtered: ' + (rq && rq.title));
  N = await push({k: 'play', n: 'Cleo', c: 'WXYZ', id: 'u3', g: 'lobby'});
  ok(N.some(n => n.title == 'Cleo is in a lobby' && n.tag == 'playWXYZ'), '"Cleo is in a lobby" (one notification per game)');
  N = await push({k: 'on', n: 'Dov', id: 'u4'});
  ok(N.some(n => n.title == 'Dov is online' && n.data.url == './?fr=1'), '"Dov is online", opening the Friends panel');
  ok(await sw.evaluate(async () => (await self.registration.getNotifications()).every(n => /icons\/badge-96\.png/.test(n.badge))), 'every notification has the status-bar badge');
  /* tapping the invite while the game is open: the game asks to join */
  /* (kept hold of: the game clears old notifications away once it is open) */
  await sw.evaluate(async () => { self.__inv = (await self.registration.getNotifications()).find(n => n.tag == 'invABCD') });
  await A.p.goto(url, {timeout: 180000}); await A.p.waitForFunction(() => window.__E, null, {timeout: 180000}); await A.p.evaluate(() => window.__ready); await A.until(`Net.kind=='online'&&ACCT.ready`, 'the game is open again', 60000);
  await sw.evaluate(async () => { self.dispatchEvent(new NotificationEvent('notificationclick', {notification: self.__inv, action: 'join'})) });
  await A.until(`!$('play').hidden&&LB.joining=='ABCD'||/no game with that code|not there any more/.test($('jn').textContent)`, 'tapping the invite brings the game into joining that code');
  await close(A);
}

/* 5. reloads: a party survives the page reloading */
async function part5() {
  log('--- part 5: reloads');
  const A = await player('Ada'), B = await player('Bram', PHONE), C = await player('Cleo', UPRIGHT);
  await A.E(`SET.open=false;SET.max=6;SET.fill=true;SET.who='ai';SET.mon=1;SET.len=20;hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'code');
  const code = await A.E('LB.code');
  for (const P of [B, C]) { await P.E(`openPlay();playView('join');joinCode('${code}')`); await P.until(`LB.in&&!$('lobby').hidden`, 'in the lobby') }
  /* the host's page reloads in the lobby: its game back, with the same people (they say they are still here) */
  await reload(A);
  await A.until(`!$('lobby').hidden&&LB.code==${JSON.stringify(code)}&&LB.host`, 'Ada\'s page reloads in the lobby: she hosts her game again, same code', 40000);
  await A.until(`LB.players.length==3`, 'with Bram and Cleo still in it', 20000);
  await shot(A, '21-host-reloaded-lobby-desktop');
  /* a member reloads on the results: back in the party, and into the next night with everyone */
  await A.E(`$('bGo').click()`);
  for (const P of [A, B, C]) await P.until(`G.phase=='play'`, 'a night');
  await endNight(A, [A, B, C]);
  await reload(B);
  await B.until(`LB.in&&/back in/i.test($('jn').textContent)`, 'Bram reloads on the results: back in the party', 40000);
  await shot(B, '22-member-reloaded-results-phone');
  await A.until(`LB.players.length==3`, 'Ada\'s party has Bram again');
  await A.E(`$('bAgain').click()`);
  await B.until(`G.phase=='play'&&G.setup.code==${JSON.stringify(code)}`, 'Play again takes Bram into the next night with everyone');
  /* a member reloads in the middle of a night: back in the woods as the same person */
  await reload(C);
  await C.until(`G.phase=='play'&&G.me&&G.me.own==Net.id`, 'Cleo reloads in the middle of the night: back in the woods', 60000);
  /* leaving on purpose: a reload does not bring you back */
  await endNight(A, [A, B, C]);
  await C.E(`leaveGame()`); await sleep(2500);
  await reload(C); await sleep(6000);
  ok(await C.E(`G.phase=='menu'&&!$('menu').hidden&&!LB.code`), 'after leaving on purpose, a reload stays in the main menu');
  await close(A, B, C);
}

/* 6. cards: when they can be answered, how long they stay, and never over the Friends panel */
async function part6() {
  log('--- part 6: cards');
  const A = await player('Ada'), D = await player('Dov');
  await A.E(`frAddFc(${JSON.stringify(await D.E('ME.fc'))})`); await D.until(`FR.rin.length`, 'request'); await D.E(`frAnswer(FR.rin[0],true)`);
  await A.until(`FR.fr.length==1`, 'Ada and Dov are friends');
  await D.E(`SET.role='h';hostGame(1);$('bGo').click()`); await D.until(`G.phase=='play'`, 'Dov plays alone');
  await A.E(`SET.open=false;SET.max=6;SET.who='ai';hostGame(0)`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'code');
  await A.E(`frInvite(FR.fr[0])`);
  await D.until(`NC.later.some(n=>n.id.startsWith('inv'))`, 'Dov gets the invite in the middle of his night, and it waits');
  await sleep(1500);
  ok(await D.E(`!NC.list.length&&!$('nc').querySelector('.ncard')`), 'nothing comes up while he plays');
  await D.E(`togglePause(true)`);
  await D.until(`!!$('nc').querySelector('.nca .go')`, 'paused: the card has Join now');
  await shot(D, '23-pause-card-desktop');
  await D.E(`$('bFrP').click()`);
  await D.until(`!$('fr').hidden&&!NC.list.length`, 'the Friends panel takes over from the card');
  ok(await D.E(`[...$('frL').querySelectorAll('.frr')].some(r=>/Invited you/.test(r.textContent)&&r.querySelector('.go'))`), 'the panel has the invite with Join');
  await D.E(`frClose();togglePause(false)`);
  /* time: a card waits while the pointer is on it, and goes in calm mode too (no animations) */
  await A.E(`document.documentElement.classList.add('calm');for(const n of [...NC.list])ncDrop(n.id);ncCard({id:'t1',k:'yes',title:'One',ttl:1.5});ncCard({id:'t2',k:'req',title:'Two',acts:[['Accept','big',()=>{}]],ttl:1.5})`);
  await sleep(300); await A.p.hover('.ncard[data-id=t2]'); await sleep(2600); await A.until(`!NC.list.some(n=>n.id=='t1')`, 'the card nobody points at goes', 10000);
  ok(await A.E(`NC.list.length==1&&NC.list[0].id=='t2'`), 'calm mode: a card goes when its time is up; the one under the pointer waits');
  await A.p.mouse.move(5, 700);
  await A.until(`!NC.list.length`, 'and goes once the pointer leaves', 6000);
  await close(A, D);
}

/* 7. all friends at once into a private game */
async function part7() {
  log('--- part 7: invite all my friends');   // (names of their own: the server gives a name out once)
  const A = await player('Nell', {...DESK, hasTouch: true}), B = await player('Otto', UPRIGHT), D = await player('Pia', PHONE), X = await player('Quin', PHONE), P = A.p, box = `$('tInvAll')`;
  const at = () => A.E(`JSON.stringify([!${box}.hidden,String(${box}.disabled),${box}.querySelector('small').textContent])`), is = async (on, small, what) => { await A.until(`!FR.lot`, 'answered'); const v = await at(); ok(v == JSON.stringify([true, String(on), small]), what + ' ' + v) };
  const make = async open => { await A.E(`toMenu();createGame(${open},'Owls');LB.stage=1;LB.locked=0;lobbyUI()`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a code'); return A.E('LB.code') };
  const cards = async (Q, n, what) => { await sleep(500); ok(await Q.E(`FR.inv.length`) == n, what) };
  await A.E(`window.toasts=[];{const t0=toast;toast=(...a)=>{window.toasts.push(a[0]);return t0(...a)}}`); const said = () => A.E(`window.toasts.splice(0).join(' | ')`);
  /* nobody yet */
  await make(false); ok(await A.E(`${box}.hidden&&!$('bInvS').hidden&&$('bInvS').textContent=='Add friends'`), 'no friends yet: no box, and the button says Add friends');
  await P.click('#bInvS'); ok(await A.E(`!$('fr').hidden&&!!$('frL').querySelector('[data-k=nfind]')`), 'which opens the ways to find some'); await A.E(`frClose()`);
  for (const Q of [B, D, X]) { await Q.E(`frAddFc('${await A.E('ME.fc')}','Nell')`); await A.until(`FR.rin.length`, 'asked'); await A.E(`frAnswer(FR.rin[0],true)`); await Q.until(`FR.fr.length==1`, 'friends') }
  await A.until(`FR.fr.length==3&&!${box}.hidden`, 'the box is there with the first friend'); await is(false, '3 friends', 'to be pressed, with how many it reaches');
  await X.E(`Net.send('fr',{op:'blk',id:FR.fr[0].id,v:1})`); await D.p.context().close(); await A.until(`FR.fr.length==2&&FR.fr.some(f=>f.st=='off')`, 'Quin blocks Nell, Pia goes offline'); await is(false, '2 friends', 'the number follows'); await said();
  /* in every size, with large text */
  for (const [w, h] of [[360, 740], [390, 844], [844, 390], [1280, 720]]) for (const t of [0, 2]) {
    await P.setViewportSize({width: w, height: h}); await A.E(`S.txt=${t || 1};document.documentElement.classList.toggle('tx1',false);document.documentElement.classList.toggle('tx2',${!!t});lobbyUI()`); await sleep(250);
    const v = await A.E(`(()=>{const b=${box},r=b.getBoundingClientRect(),s=b.querySelector('span'),i=b.querySelector('small').getBoundingClientRect(),o=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return JSON.stringify({in:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,h:r.height,cut:s.scrollWidth>s.clientWidth+1||i.right>r.right||b.scrollHeight>b.clientHeight+3,top:!!o&&b.contains(o)})})()`), j = JSON.parse(v);
    ok(j.in && j.h >= 44 && !j.cut && j.top, `${w}x${h}${t ? ', large text' : ''}: the box is whole and can be pressed ${v}`); await shot(A, `70-box-${w}x${h}${t ? '-big' : ''}`);
  }
  await A.E(`document.documentElement.classList.remove('tx2');S.txt=1`);
  /* the mouse: at once, one message, once each */
  await P.click('#tInvAll'); await is(true, '2 friends invited', 'pressed: everybody is invited, and there is nothing left to press'); const s1 = await said(); ok(/^Invited 2 friends\. One is offline[^|]*$/.test(s1), 'one message for all: ' + s1);
  await B.until(`NC.list.some(n=>n.id.startsWith('inv'))`, 'Otto has the usual card'); await shot(A, '71-ticked'); await cards(B, 1, 'one invite'); await cards(X, 0, 'nothing for Quin, who blocked Nell');
  /* by hand: the box says so */
  const otto = `FR.fr.find(f=>f.name=='Otto')`; await A.E(`frUninvite(${otto})`); await is(false, '1 of 2 invited', 'Otto taken back by hand: it can be pressed again and says how many'); await cards(B, 0, 'his is gone');
  await A.E(`frInvite(${otto})`); await is(true, '2 friends invited', 'and by hand again: done'); await cards(B, 1, 'he has it'); await said();
  /* one the server refuses is not shown as sent (asked twice within 20 seconds) */
  await A.E(`{const f=${otto};delete FR.invTo[f.id];frInvite(f)}`); await A.until(`!FR.invTo[${otto}.id]`, 'a refused invite'); await is(false, '1 of 2 invited', 'refused: the box does not count it'); await said();
  await P.click('#tInvAll'); await is(true, '2 friends invited', 'pressed again: all of them'); await cards(B, 1, 'still one'); await said();
  /* the keyboard: both taken back by hand, Space invites them */
  await A.E(`for(const f of FR.fr)if(invOut(f,LB.code))frUninvite(f)`); await is(false, '2 friends', 'both taken back by hand'); await cards(B, 0, 'Otto\'s is gone'); await said();
  /* one by hand, then the rest: he gets no second one */
  await A.E(`frInvite(${otto})`); await sleep(300); await B.E(`window.got=0;{const f0=frInvIn;frInvIn=i=>{window.got++;f0(i)}}`); await P.touchscreen.tap(...await A.E(`(r=>[r.x+40,r.y+20])(${box}.getBoundingClientRect())`)); await is(true, '2 friends invited', 'a finger: the rest too'); await sleep(300); ok(await B.E(`window.got`) == 0, 'Otto, who had one, does not get a second');
  /* he comes in; taking the rest back leaves him there */
  await clickCard(B, 'inv', 'Join'); await A.until(`LB.players.some(p=>p.name=='Otto')`, 'Otto comes in while the game is still being set up'); await is(true, '1 friend invited', 'who is here is not counted any more');
  const pad = `(()=>{const g=navigator.getGamepads,p={id:'Test pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[p];setDev('pad',1);${box}.focus();for(const v of [0,1,0]){p.buttons[0].pressed=!!v;p.buttons[0].value=v;for(let i=0;i<3;i++)padPoll(.05)}navigator.getGamepads=g;setDev('kb',1);return 0})()`;
  await A.E(`for(const f of FR.fr)if(invOut(f,LB.code))frUninvite(f)`); await sleep(200); await A.E(pad); await is(true, '1 friend invited', 'the controller\'s A: who has not come yet is invited'); ok(await B.E(`LB.in&&LB.code==${JSON.stringify(await A.E('LB.code'))}`), 'Otto is still in');
  /* a new game: off again. Ticked before it has its code, it waits for that */
  await B.E(`lobbyLeave()`); await sleep(300); await make(false); await is(false, '2 friends', 'the next private game starts with nobody invited');
  await A.E(`toMenu();createGame(false,'Quick');LB.stage=1;lobbyUI();if(LB.code)throw 1;${box}.click()`); await A.until(`LB.code&&!FR.lot`, 'code and invites'); await is(true, '2 friends invited', 'pressed before the code was there: sent once it is'); const q = await A.E('LB.code');
  await B.until(`FR.inv.some(i=>i.code=='${q}')`, 'Otto\'s invite has the code of the new game'); await B.E(`frJoin('${q}','Nell')`); await A.until(`LB.players.some(p=>p.name=='Otto')`, 'and it lets him in');
  /* more friends than places: who comes too late is told so */
  await A.E(`while(ROOM()>2&&SET.max>2)SET.max--;lobbyUI();pushLobby()`); await X.E(`frJoin('${q}','Nell')`); await X.until(`!LB.joining&&/That game is full/.test(document.body.innerText)`, 'the last place taken: the next one is told that it is full'); ok(await A.E(`LB.players.length`) == 2, 'and only two are in');
  await make(true); ok(await A.E(`${box}.hidden`), 'a public game has no such box');
  await close(A, B, X);
}

try {
  for (const [i, f] of [[1, part1], [2, part2], [3, part3], [4, part4], [5, part5], [6, part6], [7, part7]]) {
    if (!PARTS.includes(i)) continue;
    b = await launch(i == 4);
    try { await f() } catch (e) { fails++; log('FAIL part ' + i + ' threw: ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' | ')) }
    await b.close(); b = null;
  }
} catch (e) { fails++; log('FAIL', e.stack || e) }
if (errs.length) { fails++; console.error('page errors:\n' + [...new Set(errs)].slice(0, 20).join('\n')) }
if (fails) { console.error(fails + ' failed. server log:\n' + srvLog.split('\n').slice(-20).join('\n')); await stop(1) }
log('friends ok'); await stop(0);
