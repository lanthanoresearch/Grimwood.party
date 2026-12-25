// Modes, live: starts server/server.js on a random port and plays with real browsers (one browser, a context each).
//   1. Lobby: invite a friend, take the invite back (the card goes), invite again and Join; the host hears a bell,
//      sees a toast and the new row lit; a player already in hears the next one come too; the host removes someone
//      (they are told, everyone sees them go, and they cannot come back); someone leaving is heard as well.
//   2. The public game (its clock: test-public-clock): Play > The public game with nobody there starts it; a second
//      person's tap takes them into that same night at once, and one AI makes way (as many people as before).
//   3. Joining rules: an Escape night lets nobody in once it is on (they wait, with the reason), a Hunt night does.
// Usage: node scripts/test-modes-live.mjs [outDir] [parts=1,2,3]   (after node scripts/build.mjs; cd server && npm install)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const SLOW = +process.env.SLOW || 1;   // SLOW=4 on a very busy machine: every wait is that much longer
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-modes-live'); mkdirSync(out, {recursive: true});
const PARTS = (process.argv[3] || '1,2,3').split(',').map(Number);
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-ml-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const DESK = {viewport: {width: 1280, height: 720}}, PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
/* the logic runs by hand (no frame loop under __T); bells are counted (modeTone) */
const DRIVE = `(function drive(){const t=performance.now();if(!window.__away)PB.used=t;try{if(G.phase=='rise'){capHide();resScene(G.R,false)}else if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
const SPY = `window.__tones=[];{const t0=modeTone;modeTone=(k,v)=>{__tones.push(k);t0(k,v)}}{const t0=toast;toast=(t,...a)=>{(window.__toasts=window.__toasts||[]).push(String(t));return t0(t,...a)}}`;
async function player(name, ctxOpt = DESK) {
  const ctx = await b.newContext(ctxOpt), p = await ctx.newPage(); p.setDefaultTimeout(60000 * SLOW);
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|AudioContext/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.goto(url, {timeout: 180000 * SLOW});
  await p.waitForFunction(() => window.__E, null, {timeout: 180000 * SLOW});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;${SPY}`); await E(DRIVE);
  const until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms * SLOW) { try { if (await E(expr)) return true } catch (e) {} await p.waitForTimeout(150) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,in:LB.in,kind:Net.kind,jn:$('jn')&&$('jn').textContent,toasts:(window.__toasts||[]).slice(-4),screens:['menu','play','lobby','end','dlg'].filter(i=>$(i)&&!$(i).hidden)})`)) } catch (e) {} return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'online and signed in', 60000);
  return {p, E, until, name};
}
const shot = async (P, n) => { await sleep(400); try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 60000}); log('shot', n) } catch (e) { log('shot failed', n, e.message.split('\n')[0]) } };
const close = async (...Ps) => { for (const P of Ps) try { await P.p.context().close() } catch (e) {} };
const clickCard = (P, id, label) => P.E(`(()=>{const n=NC.list.find(n=>n.id.startsWith(${JSON.stringify(id)}));if(!n)return 0;const b=[...n.el.querySelectorAll('.nca button')].find(b=>b.textContent==${JSON.stringify(label)});b&&b.click();return !!b})()`);
const tones = (P, k) => P.E(`__tones.filter(t=>t==${JSON.stringify(k)}).length`);
const toasted = (P, re) => P.E(`(window.__toasts||[]).some(t=>${re}.test(t))`);

/* 1. the lobby: invites, cancel, join and leave made obvious, removing someone */
async function part1() {
  log('--- part 1: the lobby');
  const A = await player('Ada'), B = await player('Bram', PHONE);
  const fb = await B.E('ME.fc');
  await A.E(`frAddFc('${fb}','Bram')`);
  await B.until(`NC.list.some(n=>n.id.startsWith('req'))`, 'Bram gets the friend request');
  await clickCard(B, 'req', 'Accept');
  await A.until(`FR.fr.some(f=>f.name=='Bram'&&f.st=='on')`, 'Ada and Bram are friends');
  await A.E(`SET.open=false;SET.max=6;SET.fill=true;SET.who='ai';SET.mode='obj';hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'Ada has a code');
  const code = await A.E('LB.code');
  /* invite, then take it back: the card goes from Bram's screen */
  await A.E(`frOpen()`); await A.until(`!$('fr').hidden&&!!$('frL').querySelector('[data-k^=i]')`, 'the panel has Invite on Bram');
  await A.E(`$('frL').querySelector('[data-k^=i]').click()`);
  await B.until(`NC.list.some(n=>n.id.startsWith('inv'))`, 'Bram gets the invite as a card');
  await A.until(`!!$('frL').querySelector('[data-k^=u]')`, 'Ada\'s button now says Cancel invite');
  ok(/Cancel invite/.test(await A.E(`$('frL').querySelector('[data-k^=u]').textContent`)), 'the button reads Cancel invite');
  await shot(A, '01-cancel-invite');
  await A.E(`$('frL').querySelector('[data-k^=u]').click()`);
  await B.until(`!NC.list.some(n=>n.id.startsWith('inv'))&&!FR.inv.length`, 'the invite is taken back: the card leaves Bram\'s screen');
  ok(await toasted(A, /taken back/), 'Ada is told the invite was taken back');
  await A.until(`!!$('frL').querySelector('[data-k^=i]')`, 'Invite is back on Bram\'s row');
  /* invite again (the server lets one person invite the same friend once every 20 s); this time Bram says Not now,
     then joins from a fresh invite */
  await sleep(21000);
  await A.E(`$('frL').querySelector('[data-k^=i]').click()`);
  await B.until(`NC.list.some(n=>n.id.startsWith('inv'))`, 'the second invite arrives');
  await clickCard(B, 'inv', 'Not now');
  await B.until(`!NC.list.some(n=>n.id.startsWith('inv'))`, 'Not now: the card goes');
  ok(await B.E(`G.phase=='menu'&&$('lobby').hidden`), 'and Bram stays where he was');
  await sleep(21000);
  await A.E(`FR.invTo={};frChanged()`); await A.until(`!!$('frL').querySelector('[data-k^=i]')`, 'Invite again');
  await A.E(`$('frL').querySelector('[data-k^=i]').click()`);
  await B.until(`NC.list.some(n=>n.id.startsWith('inv'))`, 'the third invite arrives');
  await A.E(`frClose()`);
  const t0 = await tones(A, 'join');
  await clickCard(B, 'inv', 'Join');
  await B.until(`!$('lobby').hidden&&LB.in&&LB.code=='${code}'`, 'Join takes Bram into Ada\'s lobby');
  await A.until(`LB.players.some(p=>p.name=='Bram')`, 'Bram in Ada\'s list');
  ok(await tones(A, 'join') > t0, 'Ada hears a bell when Bram joins');
  ok(await toasted(A, /Bram joined/), 'Ada sees "Bram joined"');
  ok(await A.E(`[...$('plist').querySelectorAll('li.fresh')].some(l=>/Bram/.test(l.textContent))`), 'Bram\'s row is lit up for a moment');
  await shot(A, '02-host-sees-join');
  /* Cleo joins by code: Bram (not the host) hears it too */
  const C = await player('Cleo', PHONE);
  await C.E(`openPlay();playView('join');joinCode('${code}')`);
  await C.until(`LB.in&&!$('lobby').hidden`, 'Cleo in the lobby');
  await B.until(`LB.players.some(p=>p.name=='Cleo')`, 'Bram sees Cleo in the list');
  await B.until(`__tones.includes('join')`, 'Bram hears the bell');
  ok(await toasted(B, /Cleo joined/), 'Bram sees "Cleo joined"');
  await shot(B, '03-player-sees-join-phone');
  ok(await A.E(`$('pcount').textContent`).then(t => /3/.test(t)), 'the count says 3: ' + await A.E(`$('pcount').textContent`));
  /* Ada removes Cleo */
  ok(await A.E(`[...$('plist').querySelectorAll('li')].some(l=>/Cleo/.test(l.textContent)&&l.querySelector('.kick'))`), 'Cleo\'s row has Remove for the host');
  ok(!(await B.E(`[...$('plist').querySelectorAll('.kick')].length`)), 'Bram has no Remove buttons');
  await A.E(`[...$('plist').querySelectorAll('li')].find(l=>/Cleo/.test(l.textContent)).querySelector('.kick').click()`);
  await A.until(`DLG.on&&/Remove Cleo/.test($('dlgT').textContent)`, 'the host is asked first');
  await shot(A, '04-remove-ask');
  await A.E(`[...$('dlgR').children].find(b=>/^Remove$/.test(b.textContent)).click()`);
  await C.until(`$('lobby').hidden&&!$('play').hidden&&!LB.code`, 'Cleo is out, back on Play');
  ok(await toasted(C, /removed you/), 'Cleo is told the host removed her');
  await B.until(`!LB.players.some(p=>p.name=='Cleo')`, 'Bram sees Cleo go');
  await B.until(`__tones.includes('leave')`, 'Bram hears her go');
  ok(await A.E(`!LB.players.some(p=>p.name=='Cleo')`), 'Cleo is gone from Ada\'s list');
  await C.E(`joinCode('${code}')`);
  await C.until(`/removed you/.test($('jn').textContent)`, 'Cleo cannot come back in: told why');
  await shot(C, '05-kicked-cannot-rejoin-phone');
  /* Bram leaves: Ada hears it */
  const l0 = await tones(A, 'leave');
  await B.E(`lobbyLeave()`);
  await A.until(`!LB.players.some(p=>p.name=='Bram')&&__tones.filter(t=>t=='leave').length>${l0}`, 'Ada hears Bram leave');
  ok(await toasted(A, /Bram left/), 'Ada sees "Bram left"');
  await close(A, B, C);
}

/* 2. the public game: what is on, one tap, AI make way, the next one by itself, waiting near the end */
async function part2() {
  log('--- part 2: the public game');
  const D = await player('Dov'), E_ = await player('Eve', PHONE), SLOW = 90000;
  ok(await D.E(`!$('bQuick')&&!/open woods|public/i.test($('menu').textContent)`), 'nothing on the main menu jumps into a public game');
  await D.E(`$('bPlay').click()`); await D.until(`!$('cPub').disabled`, 'the public game is on Play');
  ok(await D.E(`$('cPub').textContent.includes(pubTxt(pubGame(pubClock(pubTime()).n)))&&/Next: /.test($('cPub').textContent)`), 'it says what is on and what comes next: ' + await D.E(`$('cPub').innerText.replace(/\\n+/g,' / ')`));
  await shot(D, '06-play');
  await D.E(`playView('open')`); await D.until(`$('olist').firstChild==PBL`, 'and it stands at the top of the open list'); await shot(D, '06b-open-list'); await D.E(`playView('choose')`);
  await D.E(`$('cPub').click();$('pRole').querySelector('[data-v=h]').click()`); await shot(D, '06c-going-in');
  await D.until(`G.phase=='play'&&!!G.setup.pub`, 'Dov is in it, the night already on', SLOW);
  ok(await D.E(`(()=>{const g=pubGame(G.setup.pub.n);return g.mode==G.setup.mode&&g.map==G.setup.opt.map&&G.setup.seed==g.seed})()`), 'the game the clock says: ' + await D.E(`pubTxt(pubGame(G.setup.pub.n))+', '+modeClock()`));
  const ai0 = await D.E(`hunters().filter(h=>h.ai&&!h.own).length`), n0 = await D.E(`hunters().length`), g0 = await D.E('G.setup.pub.n');
  ok(ai0 >= 3, 'filled with AI: ' + ai0 + ' of ' + n0);
  await E_.E(`$('bPlay').click()`); await E_.until(`Net.who&&Net.who.pub>=1&&Net.who.pg&&Net.who.pg.n==${g0}&&/1 playing/.test($('cPub').textContent)`, 'Eve sees which one is on and that someone is in it', 20000);
  await shot(E_, '06d-play-phone');
  await E_.E(`$('cPub').click();$('pRole').querySelector('[data-v=h]').click()`);
  await E_.until(`G.phase=='play'&&!!G.setup.pub&&!!G.me`, 'Eve is in the same night, at once', SLOW);
  ok(await E_.E('LB.code') == await D.E('LB.code'), 'the same game: ' + await D.E('LB.code'));
  await D.until(`hunters().some(h=>h.name=='Eve')`, 'Dov has Eve in his night');
  ok(await D.E(`hunters().filter(h=>!h.left).length`) == n0, 'as many hunters as before: an AI made way (' + await D.E(`hunters().length`) + ')');
  ok(await D.E(`hunters().filter(h=>h.ai&&!h.own).length`) == ai0 - 1, 'one AI fewer');
  ok(await D.E(`__tones.includes('join')`), 'Dov hears Eve come into the woods');
  await E_.E(`paused=false;show(null);$('hud').hidden=false;for(let i=0;i<10;i++)tick(1/20)`);
  await shot(E_, '07-eve-in-the-woods-phone'); await E_.E(`$('hud').hidden=true`);
  /* (a page that stood still for a while on a busy machine is not the host any more: whoever is) */
  const host = async () => { for (const P of [D, E_]) if (await P.E('LB.host')) return P; return D };
  /* near its end: a third one waits, and sees when the next begins */
  await (await host()).E(`G.t=pubEndT()-60;for(const h of hunters())h.life=100;pushLobby()`);
  const H = await player('Hana'); await H.E(`$('bPlay').click()`); await (await host()).E(`if(!G.winner)G.t=min(G.t,pubEndT()-70)`); await H.until(`!$('cPub').disabled&&Net.who.pg`, 'Hana sees it'); await H.E(`$('cPub').click();$('pRole').querySelector('[data-v=h]').click()`);
  await H.until(`LB.hold&&/Begins in \\d:\\d\\d|Beginning now/.test($('jn').textContent)||G.phase!='menu'||LB.in`, 'Hana is not thrown into the last moments: she is told when the next begins', 30000);
  log('     ', await H.E(`$('jn').textContent+' | '+$('goM').textContent`)); await shot(H, '07b-waiting-for-the-next');
  /* over: the results, and by itself the next one, with all three */
  await (await host()).E(`if(!G.winner){if(modeId()=='night')G.t=pubEndT()-1;/* (there the creature comes back: only the dawn ends it) */else for(const m of monsters()){m.life=0;m.state='dead'}}`);
  await D.until(`G.phase=='res'`, 'over: Dov is on the results', SLOW);
  await D.until(`!PBE.hidden&&/^Next: /.test(PBE.textContent)&&$('bAgain').hidden`, 'they say what comes next and when: '); log('     ', await D.E('PBE.textContent')); await shot(D, '07c-results-next');
  await E_.until(`G.phase=='res'||G.phase!='menu'&&G.setup.pub.n>${g0}`, 'Eve too', SLOW * 2); if (await E_.E(`G.phase=='res'`)) await shot(E_, '07d-results-next-phone');
  for (const P of [D, E_, H]) await P.until(`G.phase=='play'&&G.setup.pub&&G.setup.pub.n>${g0}&&!!G.me`, P.name + ' is in the next one, without doing anything', 150000);
  ok(await D.E('G.setup.mode') != await D.E(`pubGame(${g0}).mode`), 'another mode: ' + await D.E(`pubTxt(pubGame(G.setup.pub.n))`));
  /* the host leaves: it goes on, and stays the public game */
  await D.E(`leaveGame()`); await E_.until(`LB.host||hunters().some(h=>h.name=='Dov'&&h.left)`, 'Dov leaves, the others play on', 30000);
  await sleep(3000); const X = await E_.E('LB.host') ? E_ : H, Y = X == E_ ? H : E_; await X.until(`LB.host&&LB.pub&&LB.pn==G.setup.pub.n`, X.name + ' hosts it now', 30000);
  ok(await D.E(`!LB.pub&&SET.name!='The public game'`), "Dov has his own setup back");
  /* one that missed the start of the next one comes after it by itself */
  await Y.E(`LB.cfg={...LB.cfg,pn:G.setup.pub.n};G.setup.pub.n--;PB.lag=1;1`); await Y.until(`G.phase=='menu'||LB.joining`, Y.name + ' missed the start: it goes in again', 30000); await Y.until(`G.phase=='play'&&!!G.me&&!!G.setup.pub`, '  and is there', SLOW);
  /* one of them alone in the menus as the host of it (the others left while it waited): it begins */
  ok(await D.E(`(()=>{const s0=startNight;let n=0;startNight=()=>{n++};Object.assign(LB,{host:true,solo:false,code:'ZZZZ',in:1,pubGo:0});pubOn(5);for(let i=0;i<5;i++)pubTick();startNight=s0;LB.code='';LB.host=false;pubOff();return n==1})()`), 'left alone with it in the menus, it begins');
  /* nobody at the page any more: no next one is started */
  for (const P of [X, Y]) await P.E(`window.__away=1;PB.used=-1e9`); await (await X.E('LB.host') ? X : Y).E(`G.t=pubEndT()-.5`);
  await X.until(`G.phase=='menu'`, 'nobody at the page: at the end it leaves the game instead of starting another', SLOW);
  await close(D, E_, H);
}

/* 3. joining rules: Escape is closed once on, Hunt is open */
async function part3() {
  log('--- part 3: joining rules');
  const F = await player('Fay'), G_ = await player('Gus', PHONE);
  for (const [mode, late] of [['reach', 0], ['hunt', 1]]) {
    await F.E(`if(G.phase!='menu')toMenu();SET.open=true;SET.max=6;SET.fill=false;SET.who='ai';SET.late=true;SET.mode='${mode}';SET.len=10;hostGame(0)`);
    await F.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&!$('lobby').hidden`, 'Fay has a ' + mode + ' game');
    const code = await F.E('LB.code');
    await F.E(`$('bGo').click()`);
    await F.until(`G.phase=='play'`, mode + ': the night is on', 60000);
    await G_.E(`if(G.phase!='menu')toMenu();openPlay();playView('join');joinCode('${code}')`);
    if (late) await G_.until(`G.phase=='play'&&G.setup&&G.setup.code=='${code}'`, 'Hunt: Gus joins mid-night', 60000);
    else {
      await G_.until(`/once a night is on/.test($('jn').textContent)`, 'Escape: Gus is told nobody joins once it is on');
      ok(await F.E(`!hunters().some(h=>h.name=='Gus')`), 'and he is not in the night');
      await shot(G_, '08-escape-no-late-join-phone');
      await G_.E(`joinStop&&joinStop()`);
    }
  }
  await close(F, G_);
}

try {
  if (PARTS.includes(1)) await part1();
  if (PARTS.includes(2)) await part2();
  if (PARTS.includes(3)) await part3();
} catch (e) { fails++; log('FAIL exception', e.stack || e) }
for (const e of errs) { fails++; log('FAIL', e) }
await b.close(); srv.kill();
log(fails ? fails + ' failed' : 'modes live ok');
process.exit(fails ? 1 : 0);
