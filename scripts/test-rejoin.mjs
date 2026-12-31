// Who can join a night, and coming back to it (owner, message 75), through server/server.js with two browsers:
//   1. A night whose every place is held by a person or a monster is full (a bot would make way): the open list says Full (the row does nothing), and joining by code says
//      "That game is full". Nobody new gets in.
//   2. A night with empty places (Fill with bots off): a newcomer comes in at the start, as a living hunter, safe,
//      and the monster's life grows as for an extra hunter.
//   3. Alive, the page reloads (or the phone drops the tab): back as the same person, still alive, where
//      they stood (frozen meanwhile, no AI); nobody new was made.
//   4. Dead, leaves the game on purpose, joins again with the code: back as the same person, still dead (watching).
//      Never a second person for the same player.
// Usage: [NET=phone4g] [CPU=4] node scripts/test-rejoin.mjs [outDir]   (needs node scripts/build.mjs and the server's npm install)
//        NET puts the second player behind a shaped link (scripts/lib-netem.mjs: delay, jitter, loss) once loaded.
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {netem, PROFILES} from './lib-netem.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-rejoin'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-rejoin-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
const px = await netem({target: port, prof: PROFILES[process.env.NET] || null});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const stop = async code => { try { await b.close() } catch (e) {} srv.kill(); process.exit(code) };
const errs = [];
const PHONE = {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1};
/* the logic on a timer (no frame loop under __T), and the toasts as they show */
const setup = async P => {
  await P.p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await P.p.evaluate(() => window.__ready);
  if (await P.p.isVisible('#wY')) await P.E(`$('wY').click()`);
  await P.E(`ME.name=${JSON.stringify(P.name)};S.tut=1`);
  await P.E(`window.__toasts=[];new MutationObserver(()=>{const t=$('toast');if(!t.hidden&&t.textContent)__toasts.push(t.textContent)}).observe($('toast'),{childList:true,characterData:true,subtree:true,attributes:true});0`);
  await P.E(`(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.033)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(33,2*(performance.now()-t)))})();0`);
};
async function player(name, ctxOpts, via = port) {
  const ctx = await b.newContext(ctxOpts || {viewport: {width: 1024, height: 600}});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"med"') } catch (e) {} });
  await p.goto(`http://127.0.0.1:${via}/`, {timeout: 180000});
  const P = {p, name, E: s => p.evaluate(s => window.__E(s), s)};
  await setup(P);
  P.until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await P.E(expr)) return true } catch (e) {} await sleep(200) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await P.E(`JSON.stringify({phase:G.phase,me:!!G.me,waiting,room:Net.room,kind:Net.kind,code:LB.code,joining:LB.joining,party:store.get('party',null),match:!!store.get('match',null),shown:[...document.querySelectorAll('.scr,#wait,#menu,#play')].filter(e=>!e.hidden).map(e=>e.id),jn:$('jn')&&$('jn').textContent,toasts:window.__toasts})`)) } catch (e) {} return false };
  return P;
}
const shot = async (P, n) => { try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 60000}); log('shot', n) } catch (e) { log('shot failed', n) } };

const [A, B] = await Promise.all([player('Ada'), player('Bram', PHONE, px.port)]);
px.on = true; if (process.env.NET) log('Bram plays over', process.env.NET);
/* CPU=n: Bram's page runs n times slower (Chrome's CPU throttling, kept across his reloads), like a cheap phone */
if (+process.env.CPU > 1) { await (await B.p.context().newCDPSession(B.p)).send('Emulation.setCPUThrottlingRate', {rate: +process.env.CPU}); log('Bram\'s page slowed', process.env.CPU, 'times') }
await A.until(`Net.kind=='online'`, 'online'); await B.until(`Net.kind=='online'&&!!ME.id`, 'online with an account');
const night = async (fill, max) => {
  await A.E(`SET.open=true;SET.fill=${fill};SET.max=${max};SET.mon=1;SET.who='ai';SET.len=20;SET.name='Full Moon';hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a code');
  const code = await A.E('LB.code');
  await A.E(`$('bGo').click()`); await A.until(`G.phase=='play'`, 'night on');
  /* the monster stays far off and still: nobody dies unless the test says so */
  await A.E(`for(const m of monsters()){m.ai=null;m.pos=[170,terrainH(170,0),0]}0`);
  await sleep(3500);   // the host's lob (every 3 s) tells the server how full it is
  return code;
};

/* ---- 1. full of bots ---- */
log('--- 1: a full night');
let code = await night(true, 4);
ok(await A.E(`G.ents.length`) == 4 && await A.E(`nightFull()`), 'the night holds 4 (Ada, two bots, the monster): every place is taken');
/* a bot makes way for a person (94b-modes-ui), and nobody comes in mid-night where AI fills the places (lateOn, 94), so count these two as people for the rest of this night */
await A.E(`G.setup.ents.forEach(d=>{const e=G.ents.find(e=>e.id==d.id);if(d.ai&&!e.mon)d.ai=0});SET.fill=false;pushLobby()`); await sleep(1500);
ok(await A.E(`placesNow().full&&!botToFade()`), 'and nobody in it can make way');
await B.E(`openPlay();playView('open')`);
await B.until(`[...document.querySelectorAll('#olist .og')].some(b=>b.dataset.code=='${code}')`, 'the game is listed');
ok(await B.E(`(()=>{const b=[...document.querySelectorAll('#olist .og')].find(b=>b.dataset.code=='${code}');return b.classList.contains('isfull')&&/Full/.test(b.textContent)})()`), 'the open list says Full');
await shot(B, '1-open-list-full-740x360');
await B.E(`[...document.querySelectorAll('#olist .og')].find(b=>b.dataset.code=='${code}').click()`); await sleep(1500);
ok(await B.E(`G.phase=='menu'&&!LB.joining`), 'tapping the full game does not join it');
await B.E(`playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
await B.until(`/full/i.test($('jn').textContent)`, 'joining by code says the game is full', 15000);
log('   join says:', await B.E(`$('jn').textContent`));
ok(await B.E(`G.phase=='menu'`) && await A.E(`G.ents.length`) == 4, 'nobody new got in');
await shot(B, '1-join-full-740x360');
await A.E(`leaveGame()`); await B.E(`joinStop();playView('choose')`); await sleep(1000);

/* ---- 2. empty places ---- */
log('--- 2: a night with empty places');
code = await night(false, 5);
const life0 = await A.E(`monsters()[0].maxLife`);
ok(await A.E(`G.ents.length`) == 2 && !(await A.E(`nightFull()`)), 'Fill with bots off: Ada and the monster, three places empty');
await B.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
await B.until(`G.phase=='play'&&!!G.me&&!lateCover.on`, 'joined mid-night', 45000);
const bid = await B.E('G.me.id');
const sp = JSON.parse(await A.E(`(()=>{const e=G.ents.find(e=>e.id==${bid});return JSON.stringify({p:e.pos,alive:alive(e),mon:e.mon,w:waterAt(e.pos[0],e.pos[2]),m:min(...monsters().map(m=>dist(m.pos,e.pos)))})})()`));
log('   spawn', JSON.stringify(sp));
ok(sp.alive && !sp.mon && Math.hypot(sp.p[0] + 4.6, sp.p[2]) < 13 && sp.w == null && sp.m > 45, 'B came in alive, as a hunter, at the start of the night, out of the water, far from the monster');
ok(await A.E(`monsters()[0].maxLife`) == life0 + await A.E(`round(monLife()*(monBonus(2)-monBonus(1)))`) && await A.E(`monBonus(2)>monBonus(1)`), "the monster's life grew as for an extra hunter");
ok(await A.E(`G.ents.length`) == 3, 'three in the night now');

/* ---- 3. alive: the page reloads ---- */
log('--- 3: alive, the page reloads');
await B.E(`IN.yaw=1;IN.d.fwd=1`); await sleep(1500); await B.E(`IN.d={}`); await sleep(1500);
const before = JSON.parse(await A.E(`JSON.stringify(G.ents.find(e=>e.id==${bid}).pos)`));
px.on = false; await B.p.reload({timeout: 180000}); await setup(B); px.on = true;
await B.until(`G.phase=='play'&&!!G.me&&!waiting`, 'back in the night after the reload', 60000);
ok(await B.E('G.me.id') == bid && await B.E('alive(G.me)'), 'back as the same person, alive');
ok(await A.E(`G.ents.length`) == 3 && await A.E(`G.ents.filter(e=>e.name=='Bram').length`) == 1, 'nobody new: still three, one Bram');
const after = JSON.parse(await A.E(`JSON.stringify(G.ents.find(e=>e.id==${bid}).pos)`));
ok(Math.hypot(after[0] - before[0], after[2] - before[2]) < 3, 'where they were (frozen meanwhile)');
ok(await A.E(`(()=>{const e=G.ents.find(e=>e.id==${bid});return e.own==${JSON.stringify(await B.E('Net.id'))}&&!e.ai&&!e.away})()`), 'the host gave the person back to the player (no AI)');

/* ---- 4. dead: leaves, joins again ---- */
log('--- 4: dead, leaves, joins again');
/* (in Last man standing one of two people dying ends the night, the other has won: not here) */
await A.E(`lastN=()=>0;0`);
await A.E(`killH(G.ents.find(e=>e.id==${bid}),'claw')`);
await B.until(`!!G.me&&!alive(G.me)`, 'B sees itself dead');
await sleep(1500);
await B.E(`leaveGame()`); await B.until(`G.phase=='menu'`, 'B left');
await sleep(1000);
await B.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
await B.until(`G.phase=='play'&&!!G.me&&!lateCover.on`, 'B back in the night', 45000);
ok(await B.E('G.me.id') == bid && !(await B.E('alive(G.me)')), 'back as the same person, still dead');
ok(await A.E(`G.ents.length`) == 3 && await A.E(`G.ents.filter(e=>e.name=='Bram').length`) == 1, 'no second Bram, nobody new');
await sleep(1500);
await shot(B, '4-back-dead-740x360');
/* and by reload while dead */
px.on = false; await B.p.reload({timeout: 180000}); await setup(B); px.on = true;
await B.until(`G.phase=='play'&&!!G.me&&!waiting`, 'back again after a reload while dead', 60000);
ok(await B.E('G.me.id') == bid && !(await B.E('alive(G.me)')), 'a reload while dead: still dead');
ok(await A.E(`G.ents.length`) == 3, 'still three');

if (errs.length) { log('page errors:\n' + [...new Set(errs)].slice(0, 20).join('\n')); fails++ }
log(fails ? fails + ' failed' : 'rejoin ok');
await stop(fails ? 1 : 0);
