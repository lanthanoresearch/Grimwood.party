// Disconnecting and leaving a night (owner message 101), live: starts server/server.js on a random port and plays one
// night with three real browser pages (a context each): Ada hosts (desktop), Bram plays on a phone, Cleo is the monster
// (a second monster is an AI). No AI ever plays any of them. One by one, each way of going:
//   1. Bram's phone locks (the page hidden): he freezes where he is; everyone sees "Bram", "Disconnected"; back in
//      sight he is straight in the night again (nothing pauses it), and on his pause screen he counts as there too.
//   2. Bram's page freezes (no word at all): his person freezes within seconds, and is his again when it wakes.
//   3. Cleo closes her tab (the monster): it stands frozen, still named Cleo; the others are told she disconnected.
//   4. Bram reloads his page: his person stands frozen until he is back in it, exactly as it was.
//   5. Bram taps Leave: he drops dead with no blood; everyone hears "Bram left the game."; his own profile still opens.
//   6. Bram joins again with the code: a new person, his old body stays where it fell.
//      Then he leaves again with no signal at that moment: it still counts as leaving once his page is online.
//   7. Ada (the host) leaves: Bram hosts now, and Ada lies dead where she left.
//   8. The night ends: the results name everyone as themselves, "Left the game" for those who left.
// Usage: node scripts/test-leave-live.mjs [outDir]   (after node scripts/build.mjs; cd server && npm install)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-leave-live'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-lv-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }
log('server on', port);

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const DESK = {viewport: {width: 960, height: 540}}, PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
/* the logic runs by hand (no frame loop under __T); window.__stop stands for a page the phone froze */
const DRIVE = `(function drive(){const t=performance.now();try{if(!window.__stop&&G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
const SPY = `{const t0=toast;toast=(t,...a)=>{(window.__toasts=window.__toasts||[]).push(String(t));return t0(t,...a)}}`;
async function player(name, ctxOpt = DESK) {
  const ctx = await b.newContext(ctxOpt), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|AudioContext/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.goto(url, {timeout: 180000});
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;${SPY}`); await E(DRIVE);
  const until = async (expr, what, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await E(expr)) return true } catch (e) {} await p.waitForTimeout(200) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,in:LB.in,kind:Net.kind,toasts:(window.__toasts||[]).slice(-4),screens:['menu','play','lobby','end','dlg','pause','fr'].filter(i=>$(i)&&!$(i).hidden)})`)) } catch (e) {} return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'online and signed in', 90000);
  return {p, E, until, name};
}
const shot = async (P, n) => { await sleep(500); try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 90000}); log('shot', n) } catch (e) { log('shot failed', n, e.message.split('\n')[0]) } };
const ent = n => `G.ents.find(e=>e.name=='${n}')`;
const hidden = (P, h) => P.E(`Object.defineProperty(document,'hidden',{configurable:true,get:()=>${h}});document.dispatchEvent(new Event('visibilitychange'))`);
const toasted = (P, re) => P.E(`(window.__toasts||[]).some(t=>${re}.test(t))`);
/* the Friends panel's row for a name: its line under the name, and whether it opens a person's profile */
const frLine = (P, n) => P.E(`(()=>{const r=[...$('frL').querySelectorAll('.frr')].find(r=>r.querySelector('b')&&r.querySelector('b').textContent=='${n}');return r?(r.querySelector('.frt span')||{}).textContent||'':null})()`);

/* ...once the list has caught up with the night */
const frIs = async (P, n, t) => { let v; for (let i = 0; i < 60 && (v = await frLine(P, n)) != t; i++) await sleep(500); if (v != t) log('   ' + n + ' reads', JSON.stringify(v)); return v == t };

try {
  const A = await player('Ada'), B = await player('Bram', PHONE), C = await player('Cleo');
  await A.E(`SET.open=false;SET.max=6;SET.fill=true;SET.mon=2;SET.who='pick';SET.mode='classic';SET.len=30;SET.wake=180;SET.late=true;hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&!$('lobby').hidden`, 'Ada has a game');
  const code = await A.E('LB.code');
  for (const P of [B, C]) { await P.E(`openPlay();playView('join');joinCode('${code}')`); await P.until(`LB.in&&!$('lobby').hidden`, 'in the lobby') }
  await A.until(`LB.players.length==3`, 'three people in the lobby');
  await A.E(`SET.who='pick';SET.pick=[LB.players.find(p=>p.name=='Cleo').pid];$('bGo').click()`);
  for (const P of [A, B, C]) await P.until(`G.phase=='play'&&!!G.me`, 'the night is on', 120000);
  ok(await A.E(`${ent('Cleo')}.mon&&monsters().length==2&&aiIsBot(monsters().find(m=>m.name!='Cleo').id)`), 'Cleo is a monster, an AI the second');
  const bram = await A.E(`${ent('Bram')}.id`);
  await sleep(3000);

  /* nobody in this night is ever played by an AI unless they were a bot from the start */
  const noAI = async (P, when) => ok(await P.E(`!G.ents.some(e=>e.ai&&!aiIsBot(e.id))`), 'no AI plays a real person (' + when + ')');
  const at = n => A.E(`${ent(n)}.pos.slice()`), far = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]);

  log('--- 1. Bram\'s phone locks');
  await B.E(`window.__stop=1`); await hidden(B, true);
  await A.until(`${ent('Bram')}.afk==1&&${ent('Bram')}.away&&${ent('Bram')}.own`, 'the host: Bram is frozen at once', 60000);
  await C.until(`${ent('Bram')}.afk==1`, 'Cleo\'s page knows');
  await C.E(`frOpen()`); await C.until(`!$('fr').hidden&&!!$('frL').querySelector('.frr')`, 'Cleo\'s Friends panel');
  await C.until(`/Disconnected/.test([...$('frL').querySelectorAll('.frr')].map(r=>r.textContent).join('|'))`, 'Friends: Bram "Disconnected"');
  ok(await frIs(C, 'Bram', 'Disconnected'), 'Cleo\'s Friends, In this game: "Bram" with "Disconnected" (not an AI row)');
  await shot(C, '01-friends-bram-disconnected');
  await C.E(`frClose(true)`);
  await sleep(1500); const pos1 = await at('Bram'); await sleep(8000); const pos2 = await at('Bram');
  ok(far(pos1, pos2) < .1 && await A.E(`${ent('Bram')}.state=='ok'`), 'he stands where he stopped (' + far(pos1, pos2).toFixed(2) + ' m in 8 s)');
  await noAI(A, 'phone locked');
  await hidden(B, false); await B.E(`window.__stop=0`);
  await A.until(`!${ent('Bram')}.away`, 'back in sight: there again', 60000);
  ok(await B.E(`!paused&&$('pause').hidden&&G.phase=='play'`), 'Bram is straight back in the night, no pause screen in the way');
  await B.E(`togglePause(true)`); await sleep(4000);
  ok(await A.E(`!${ent('Bram')}.away&&${ent('Bram')}.state=='ok'`), 'on his pause screen: still there (standing still)');
  await B.E(`togglePause(false)`); await B.until(`!G.me.afk&&!G.me.away`, 'Bram plays', 60000);

  log('--- 2. Bram\'s page freezes');
  await B.E(`window.__stop=1`); await B.E(`window.__aw=Net.send;Net.send=(t,...a)=>t=='aw'||t=='in'?0:window.__aw.call(Net,t,...a)`);
  const tq = await A.E('G.t');
  /* (the host's night runs slower than real time here: its time is what counts) */
  await A.until(`${ent('Bram')}.afk==1&&${ent('Bram')}.away`, 'a page that says nothing: frozen within seconds', 120000);
  log('   after ' + (await A.E('G.t') - tq).toFixed(1) + ' s of the night'); await noAI(A, 'page frozen');
  await B.E(`Net.send=window.__aw;window.__stop=0`);
  await A.until(`!${ent('Bram')}.away`, 'it wakes up: Bram plays again', 60000);

  log('--- 3. Cleo (the monster) closes her tab');
  await C.p.context().close();
  await A.until(`!${ent('Cleo')}.own&&${ent('Cleo')}.away`, 'Cleo\'s monster is frozen', 60000);
  await B.until(`(window.__toasts||[]).some(t=>/^Cleo disconnected\\.$/.test(t))`, 'Bram is told: "Cleo disconnected."');
  await sleep(1500); const c1 = await at('Cleo'); await sleep(5000); const c2 = await at('Cleo');
  ok(far(c1, c2) < .1 && await B.E(`${ent('Cleo')}.name=='Cleo'&&alive(${ent('Cleo')})`), 'it stands still, alive, still Cleo'); await noAI(A, 'tab closed');

  log('--- 4. Bram reloads his page');
  await B.E(`IN.st=1`); await A.until(`${ent('Bram')}.crouch`, 'Bram crouches', 60000);
  const pb = await at('Bram');
  await B.p.reload({timeout: 180000}); await B.p.waitForFunction(() => window.__E, null, {timeout: 180000}); await B.p.evaluate(() => window.__ready);
  await A.until(`${ent('Bram')}.away`, 'while it loads he is frozen', 60000);
  ok(await A.E(`${ent('Bram')}.crouch&&alive(${ent('Bram')})&&!${ent('Bram')}.left`), 'still crouched, alive: a reload is not leaving');
  if (await B.p.isVisible('#wY')) await B.E(`$('wY').click()`);
  await B.E(`S.tut=1;${SPY}`); await B.E(DRIVE); await B.until(`Net.kind=='online'`, 'online again', 90000);
  await B.E(`G.phase=='menu'&&!waiting&&!LB.joining&&(openPlay(),$('bBack2').onclick())`);
  await B.until(`G.phase=='play'&&G.me&&G.me.id==${bram}`, 'Bram is back in his own person', 90000);
  await A.until(`!${ent('Bram')}.away&&${ent('Bram')}.own`, 'the host: Bram plays himself again', 60000);
  ok(far(pb, await at('Bram')) < 1 && await A.E(`${ent('Bram')}.crouch`), 'exactly where and how he was (crouched)');
  await B.E(`IN.st=0`);

  log('--- 5. Bram taps Leave');
  const bfc = await B.E('ME.fc'), blood = await A.E('G.blood.length');
  await B.E(`togglePause(true)`); await sleep(500);
  await B.E(`askLeave()`); ok(/Your character dies when you leave/.test(await B.E(`$('dlg').textContent`)), 'the question says what leaving does');
  await shot(B, '03-leave-question-phone');
  await A.E(`window.__ev=[];{const f=fxHook;fxHook=e=>{window.__ev.push(e.type+(e.n?':'+e.n:''));return f(e)}}`);
  await B.E(`[...$('dlg').querySelectorAll('button')].find(b=>b.textContent=='Leave').click()`);
  await A.until(`${ent('Bram')}.state=='dead'&&${ent('Bram')}.how=='left'&&!${ent('Bram')}.own`, 'Bram drops dead', 60000);
  await A.until(`(window.__toasts||[]).includes('Bram left the game.')`, 'everyone hears "Bram left the game."');
  await sleep(6000);
  ok(await A.E('G.blood.length') == blood && !(await A.E(`window.__ev.some(t=>/^(blood|burst|gib|dead|mdead|snd:scream|snd:crunch|snd:hurt)$/.test(t))`)), 'no blood, no scream, no kill');
  await A.E(`frOpen()`); await A.until(`!$('fr').hidden&&/Bram/.test($('frL').textContent)`, 'Ada\'s Friends panel lists Bram');
  ok(await frIs(A, 'Bram', 'Left the game') && await frIs(A, 'Cleo', 'Disconnected'), 'Ada\'s Friends: Bram "Left the game", Cleo "Disconnected"');
  ok(await A.E(`(r=>!!r&&!!r.querySelector('.kick'))([...$('frL').querySelectorAll('.frr')].find(r=>r.querySelector('b')&&r.querySelector('b').textContent=='Cleo'))`), 'the host can remove Cleo, who is disconnected');
  await shot(A, '05-friends-host');
  await A.E(`[...$('frL').querySelectorAll('.frr')].find(r=>r.querySelector('b')&&r.querySelector('b').textContent=='Bram').querySelector('.frt').click()`);
  await A.until(`PROF.want&&PROF.want.fc=='${bfc}'&&PROF.want.ai==null`, 'his row opens Bram\'s own profile, not an AI\'s');
  await A.E(`frClose(true)`);

  log('--- 6. Bram joins again');
  await A.E(`SET.fill=false;0`);   /* (while bots fill the empty places nobody joins during a night) */
  await B.E(`openPlay();playView('join');joinCode('${code}')`);
  await B.until(`G.phase=='play'&&G.me&&G.me.id!=${bram}&&alive(G.me)`, 'Bram is in as a new person', 120000);
  ok(await B.E(`(e=>e&&e.state=='dead'&&e.name=='Bram')(G.ents.find(e=>e.id==${bram}))`), 'his old body lies there on his page too');
  ok(await A.E(`hunters().filter(h=>h.name=='Bram'&&alive(h)).length==1&&G.ents.find(e=>e.id==${bram}).state=='dead'`), 'one living Bram, the old body stays dead');
  ok(await B.E(`(e=>e.away&&alive(e)&&!e.ai)(${ent('Cleo')})`), 'someone joining late sees Cleo\'s monster frozen');

  log('--- 6b. Bram taps Leave with no signal, and joins once more');
  const b2 = await B.E('G.me.id'), me2 = `G.ents.find(e=>e.id==${b2})`;
  await B.E(`Net.sock.close();leaveGame()`);   // the connection is gone as he taps it: his 'bye' goes nowhere
  await A.until(`${me2}.state=='dead'&&${me2}.how=='left'`, 'the page says it left once it is online again: he drops dead, not frozen for good', 60000);
  await B.until(`Net.kind=='online'&&!lvLeftGet()`, 'and the page has nothing left to say', 60000);
  await B.E(`openPlay();playView('join');joinCode('${code}')`);
  await B.until(`G.phase=='play'&&G.me&&G.me.id!=${b2}&&G.me.id!=${bram}&&alive(G.me)`, 'in once more, as a new person', 120000);
  await sleep(3000); ok(await B.E(`alive(G.me)&&!G.me.left`) && await A.E(`hunters().filter(h=>h.name=='Bram'&&alive(h)&&!h.left).length==1`), 'and he stays alive');

  log('--- 7. Ada (the host) leaves');
  await B.E(`G.phase=='play'`); await A.E(`leaveGame()`);
  await B.until(`LB.host&&G.host`, 'Bram hosts now', 60000);
  await B.until(`${ent('Ada')}.state=='dead'&&${ent('Ada')}.how=='left'`, 'Ada drops dead', 60000);
  ok(await B.E(`(window.__toasts||[]).some(t=>/^Ada left the game\\. You are hosting now\\.$/.test(t))`), 'Bram is told both things in one line');
  await noAI(B, 'after the hand-over'); ok(await B.E(`G.ents.filter(e=>aiIsBot(e.id)).every(e=>e.ai)&&${ent('Cleo')}.away`), 'the bots play on, Cleo stays frozen');
  await sleep(3000);

  log('--- 8. The night ends');
  await B.E(`endGame('people')`);
  /* the sunrise plays by the frame loop (not run here): straight to the results */
  await B.until(`G.phase=='rise'`, 'the sunrise', 90000);
  await B.E(`capHide();skipBtn(false);resScene(G.R,false)`);
  await B.until(`!$('end').hidden`, 'the results', 90000);
  const R = JSON.parse(await B.E(`JSON.stringify(RS.R||G.R)`)), pr = R.P.find(p => p.n == 'Ada');
  ok(pr && !pr.ai && pr.how == 'left' && R.M.some(m => m.n == 'Cleo'), 'the results: Ada by name, not AI; Cleo\'s monster by name');
  ok(/Ada[^]*?Left the game/.test(await B.E(`$('tbl').innerText`)), 'the results say "Left the game"');
  ok(!(await B.E(`aiPeople().some(p=>/Ada|Cleo|Bram/.test(p.name))`)), 'no AI profile for Ada, Cleo or Bram');
  await shot(B, '06-results-phone');
  await sleep(1500);
  ok(/night counted for an account that left/.test(srvLog), 'the server counted the night for the accounts of those gone (Ada, Cleo)');
} catch (e) { fails++; log('FAIL exception', e.stack || e) }
for (const e of errs) { fails++; log('FAIL', e) }
await b.close(); srv.kill();
log(fails ? fails + ' failed' : 'leave live ok');
process.exit(fails ? 1 : 0);
