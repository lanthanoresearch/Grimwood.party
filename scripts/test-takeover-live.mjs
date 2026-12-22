// Someone leaves a night and the AI plays for them (owner message 97), live: starts server/server.js on a random port
// and plays one night with three real browser pages (a context each): Ada hosts (desktop), Bram plays on a phone,
// Cleo is the monster (a second monster is an AI). One by one, each way of going:
//   1. Bram's phone locks (the page hidden): the AI takes his person at once; everyone else sees him as himself with
//      "Away, AI playing"; back on the pause screen the AI keeps playing; Resume, and he has his person again.
//   2. Bram's page freezes (no word at all): the AI takes over within seconds, and gives it back when it wakes.
//   3. Cleo closes her tab (the monster): the AI plays her monster, still named Cleo; the others are told.
//   4. Bram taps Leave: the AI plays him; Ada's Friends panel still lists him and opens HIS profile (not an AI's).
//   5. Bram comes back with the code: his own person, where the AI left it.
//   6. Ada (the host) leaves: Bram hosts now, and the AI plays Ada, listed as Ada.
//   7. The night ends: the results name everyone as themselves, profiles for the people, none marked AI.
// Usage: node scripts/test-takeover-live.mjs [outDir]   (after node scripts/build.mjs; cd server && npm install)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-takeover'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-tk-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const DESK = {viewport: {width: 1280, height: 720}}, PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
/* the logic runs by hand (no frame loop under __T); window.__stop stands for a page the phone froze */
const DRIVE = `(function drive(){const t=performance.now();try{if(!window.__stop&&G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
const SPY = `{const t0=toast;toast=(t,...a)=>{(window.__toasts=window.__toasts||[]).push(String(t));return t0(t,...a)}}`;
async function player(name, ctxOpt = DESK) {
  const ctx = await b.newContext(ctxOpt), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|AudioContext/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.goto(url, {timeout: 180000});
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;${SPY}`); await E(DRIVE);
  const until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await E(expr)) return true } catch (e) {} await p.waitForTimeout(200) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,in:LB.in,kind:Net.kind,toasts:(window.__toasts||[]).slice(-4),screens:['menu','play','lobby','end','dlg','pause','fr'].filter(i=>$(i)&&!$(i).hidden)})`)) } catch (e) {} return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'online and signed in', 90000);
  return {p, E, until, name};
}
const shot = async (P, n) => { await sleep(500); try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 90000}); log('shot', n) } catch (e) { log('shot failed', n, e.message.split('\n')[0]) } };
const ent = n => `G.ents.find(e=>e.name=='${n}')`;
const hidden = (P, h) => P.E(`Object.defineProperty(document,'hidden',{configurable:true,get:()=>${h}});document.dispatchEvent(new Event('visibilitychange'))`);
const toasted = (P, re) => P.E(`(window.__toasts||[]).some(t=>${re}.test(t))`);
/* the Friends panel's row for a name: its line under the name, and whether it opens a person's profile */
const frLine = (P, n) => P.E(`(()=>{const r=[...$('frL').querySelectorAll('.frr')].find(r=>r.querySelector('b')&&r.querySelector('b').textContent=='${n}');return r?(r.querySelector('.frt span')||{}).textContent||'':null})()`);

try {
  const A = await player('Ada'), B = await player('Bram', PHONE), C = await player('Cleo');
  await A.E(`SET.open=false;SET.max=6;SET.fill=true;SET.mon=2;SET.who='pick';SET.mode='classic';SET.len=30;SET.wake=180;SET.late=true;hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&!$('lobby').hidden`, 'Ada has a game');
  const code = await A.E('LB.code');
  for (const P of [B, C]) { await P.E(`openPlay();playView('join');joinCode('${code}')`); await P.until(`LB.in&&!$('lobby').hidden`, 'in the lobby') }
  await A.until(`LB.players.length==3`, 'three people in the lobby');
  await A.E(`SET.pick=[LB.players.find(p=>p.name=='Cleo').pid];$('bGo').click()`);
  for (const P of [A, B, C]) await P.until(`G.phase=='play'&&!!G.me`, 'the night is on', 120000);
  ok(await A.E(`${ent('Cleo')}.mon&&monsters().length==2&&aiIsBot(monsters().find(m=>m.name!='Cleo').id)`), 'Cleo is a monster, an AI the second');
  const bram = await A.E(`${ent('Bram')}.id`);
  await sleep(3000);

  log('--- 1. Bram\'s phone locks');
  await B.E(`window.__stop=1`); await hidden(B, true);
  await A.until(`${ent('Bram')}.afk==1&&!!${ent('Bram')}.ai&&${ent('Bram')}.own`, 'the host: the AI plays for Bram at once', 6000);
  await C.until(`${ent('Bram')}.afk==1`, 'Cleo sees Bram away');
  await C.E(`frOpen()`); await C.until(`!$('fr').hidden&&!!$('frL').querySelector('.frr')`, 'Cleo\'s Friends panel');
  await C.until(`/Away, AI playing/.test([...$('frL').querySelectorAll('.frr')].map(r=>r.textContent).join('|'))`, 'Friends: Bram "Away, AI playing"');
  ok(await frLine(C, 'Bram') == 'Away, AI playing', 'Cleo\'s Friends, In this game: "Bram" with "Away, AI playing" (not an AI row)');
  ok(!(await C.E(`aiPeople().some(p=>p.name=='Bram')`)), 'Bram is not among the AI people');
  await shot(C, '01-friends-bram-away');
  await C.E(`frClose(true)`);
  const pos1 = await A.E(`${ent('Bram')}.pos.slice()`);
  await sleep(4000);
  const pos2 = await A.E(`${ent('Bram')}.pos.slice()`);
  log('   the AI moved Bram ' + Math.hypot(pos1[0] - pos2[0], pos1[2] - pos2[2]).toFixed(1) + ' m in 4 s');
  await hidden(B, false); await B.E(`window.__stop=0`);
  await B.until(`paused`, 'Bram comes back to his pause screen');
  await sleep(3500);
  ok(await A.E(`${ent('Bram')}.afk==1`), 'on his pause screen: the AI goes on playing for him');
  await B.E(`togglePause(false)`);
  await A.until(`!${ent('Bram')}.ai&&!${ent('Bram')}.away`, 'Resume: Bram has his person again', 10000);
  await B.until(`!G.me.afk&&!G.me.away`, 'Bram\'s page knows it is his again', 10000);

  log('--- 2. Bram\'s page freezes');
  await B.E(`window.__stop=1`);
  const tq = await A.E('G.t');
  /* (the host's night runs slower than real time here: its time is what counts) */
  await A.until(`${ent('Bram')}.afk==1&&!!${ent('Bram')}.ai`, 'a page that says nothing: the AI takes over within seconds', 120000);
  log('   after ' + (await A.E('G.t') - tq).toFixed(1) + ' s of the night', await A.E(`JSON.stringify({alive:alive(${ent('Bram')}),afk:${ent('Bram')}.afk,t:G.t,from:${ent('Bram')}.tkFrom,live:${ent('Bram')}.tkLive,iq:${ent('Bram')}.iqT})`));
  await sleep(2500);
  ok(await A.E(`${ent('Bram')}.afk==1`), 'and keeps playing for him while his page stays frozen');
  await B.E(`window.__stop=0`);
  await A.until(`!${ent('Bram')}.ai`, 'it wakes up: Bram plays again', 30000);

  log('--- 3. Cleo (the monster) closes her tab');
  await C.p.context().close();
  await A.until(`!!${ent('Cleo')}.ai&&!${ent('Cleo')}.own&&${ent('Cleo')}.away`, 'the AI plays Cleo\'s monster', 20000);
  ok(await A.E(`${ent('Cleo')}.ai.idx==monsters().indexOf(${ent('Cleo')})`), 'as the monster it is (first or second)');
  await B.until(`(window.__toasts||[]).some(t=>/Cleo left\\. AI plays for them/.test(t))`, 'Bram is told Cleo left and the AI plays for her');
  ok(await B.E(`${ent('Cleo')}.name=='Cleo'`), 'still Cleo on Bram\'s page');

  log('--- 4. Bram taps Leave');
  await B.E(`leaveGame()`);
  await A.until(`!!${ent('Bram')}.ai&&!${ent('Bram')}.own`, 'the AI plays for Bram, gone');
  const pg = await A.E(`${ent('Bram')}.pos.slice()`);
  await A.E(`frOpen()`); await A.until(`!$('fr').hidden&&/Bram/.test($('frL').textContent)`, 'Ada\'s Friends panel lists Bram');
  ok(await frLine(A, 'Bram') == 'Away, AI playing', 'Ada\'s Friends: "Bram", "Away, AI playing"');
  ok(/Cleo/.test(await A.E(`$('frL').textContent`)) && await frLine(A, 'Cleo') == 'Away, AI playing', 'and Cleo, the same');
  await shot(A, '02-friends-host-two-away');
  const bfc = await B.E('ME.fc');
  await A.E(`[...$('frL').querySelectorAll('.frr')].find(r=>r.querySelector('b')&&r.querySelector('b').textContent=='Bram').querySelector('.frt').click()`);
  await A.until(`PROF.want&&PROF.want.fc=='${bfc}'`, 'his row opens Bram\'s own profile (his friend code)');
  ok(await A.E(`PROF.want.ai==null`), 'not an AI profile');
  await A.until(`PROF.p&&!PROF.p.stub&&/Bram/.test($('fr').textContent)`, 'the profile comes from the server', 20000);
  ok(!(await A.E(`/AI player|AI monster|played by the computer/.test($('frV3').textContent)`)), 'nothing on it says AI');
  await shot(A, '03-profile-bram');
  await A.E(`frClose(true)`);

  log('--- 5. Bram comes back');
  await sleep(2000);
  const pb = await A.E(`${ent('Bram')}.pos.slice()`);
  log('   the AI moved Bram ' + Math.hypot(pg[0] - pb[0], pg[2] - pb[2]).toFixed(1) + ' m while he was gone');
  await B.E(`openPlay();playView('join');joinCode('${code}')`);
  await B.until(`G.phase=='play'&&G.me&&G.me.id==${bram}`, 'Bram is back in his own person', 90000);
  await A.until(`${ent('Bram')}.own&&!${ent('Bram')}.ai`, 'the host: Bram plays himself again', 30000);
  const pc = await A.E(`${ent('Bram')}.pos.slice()`);
  ok(Math.hypot(pc[0] - pb[0], pc[2] - pb[2]) < 25, 'from where the AI left him (' + Math.hypot(pc[0] - pb[0], pc[2] - pb[2]).toFixed(1) + ' m on, while his page built the woods)');
  ok(await A.E(`hunters().filter(h=>h.name=='Bram').length==1`), 'one Bram, not a second person');
  await shot(B, '04-bram-back-phone');

  log('--- 6. Ada (the host) leaves');
  await A.E(`leaveGame()`);
  await B.until(`LB.host&&G.host`, 'Bram hosts now', 30000);
  await B.until(`!!${ent('Ada')}.ai&&${ent('Ada')}.away&&!${ent('Ada')}.own`, 'the AI plays Ada', 20000);
  ok(await B.E(`!aiIsBot(${ent('Ada')}.id)&&!aiIsBot(${ent('Cleo')}.id)`), 'Ada and Cleo are people, not bots');
  await B.E(`frOpen()`); await B.until(`!$('fr').hidden&&/Ada/.test($('frL').textContent)`, 'Bram\'s Friends lists Ada');
  ok(await frLine(B, 'Ada') == 'Away, AI playing', 'Bram\'s Friends: "Ada", "Away, AI playing"');
  await shot(B, '05-friends-phone-after-handover');
  await B.E(`frClose(true)`);
  await sleep(3000);

  log('--- 7. The night ends');
  await B.E(`endGame('people')`);
  /* the sunrise plays by the frame loop (not run here): straight to the results */
  await B.until(`G.phase=='rise'`, 'the sunrise', 90000);
  await B.E(`capHide();skipBtn(false);resScene(G.R,false)`);
  await B.until(`!$('end').hidden`, 'the results', 90000);
  const R = JSON.parse(await B.E(`JSON.stringify(RS.R||G.R)`));
  const pr = R.P.find(p => p.n == 'Ada'), mr = R.M.find(m => m.n == 'Cleo');
  ok(pr && !pr.ai && mr, 'the results: Ada by name, not AI; Cleo\'s monster by name');
  ok(!(await B.E(`aiPeople().some(p=>/Ada|Cleo|Bram/.test(p.name))`)), 'no AI profile for Ada or Cleo');
  ok(await B.E(`(FR.res||[]).filter(r=>!r.ai&&/^[A-Z0-9]{6}$/.test(r.fc)).length>=2`), 'Ada\'s and Cleo\'s rows have their own profile (and Add friend)');
  await shot(B, '06-results-phone');
  await sleep(1500);
  ok(/night counted for an account that left/.test(srvLog), 'the server counted the night for the accounts of those who left (Ada, Cleo)');
} catch (e) { fails++; log('FAIL exception', e.stack || e) }
for (const e of errs) { fails++; log('FAIL', e) }
await b.close(); srv.kill();
log(fails ? fails + ' failed' : 'takeover live ok');
process.exit(fails ? 1 : 0);
