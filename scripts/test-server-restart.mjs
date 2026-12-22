// The server restarting in the middle of a night (a deploy): every connection drops at once and the server forgets
// every game. Nobody may sit in a frozen night. Through server/server.js with two browsers (Ada hosts, Bram plays):
//   1. While the server is down: Bram is told the connection is lost (the wait screen, with a way out), Ada's night
//      runs on (her page hosts it).
//   2. The server comes back on the same address: Ada's page brings the game back under the same code, Bram's page
//      gets back in by itself, as the same person, and follows Ada's night again.
// Usage: node scripts/test-server-restart.mjs [outDir]   (needs node scripts/build.mjs and the server's npm install)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-server-restart'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000), data = mkdtempSync(join(tmpdir(), 'gw-restart-'));
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

let srv = null, srvLog = '';
async function server() {
  srvLog = '';
  srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']});
  srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
  for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
}
const serverStop = () => new Promise(r => { srv.once('exit', r); srv.kill('SIGTERM') });
await server();
process.on('exit', () => srv && srv.kill());
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const stop = async code => { try { await b.close() } catch (e) {} srv.kill(); process.exit(code) };
const errs = [];
async function player(name) {
  const ctx = await b.newContext({viewport: {width: 800, height: 450}});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  /* (the dropped connection itself is not an error of the page) */
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|Failed to load resource/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  await p.goto(`http://127.0.0.1:${port}/`);
  const P = {p, name, E: s => Promise.race([p.evaluate(s => window.__E(s), s), sleep(180000).then(() => { throw new Error(name + ' page did not answer in 180 s: ' + s.slice(0, 80)) })])};
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  if (await p.isVisible('#wY')) await P.E(`$('wY').click()`);
  await P.E(`ME.name=${JSON.stringify(name)};S.tut=1`);
  /* the logic on a timer (no frame loop under __T) */
  await P.E(`(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.033)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(33,2*(performance.now()-t)))})();0`);
  P.until = async (expr, what, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await P.E(expr)) return true } catch (e) {} await sleep(250) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await P.E(`JSON.stringify({phase:G.phase,host:G.host,lbhost:LB.host,waiting,room:Net.room,kind:Net.kind,shown:[...document.querySelectorAll('.scr,#wait')].filter(e=>!e.hidden).map(e=>e.id)})`)) } catch (e) {} return false };
  return P;
}
const runs = async (P, what) => { const t = await P.E('G.t'); return P.until(`G.t>${t}+.5`, what, 60000) };
const shot = async (P, n) => { try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 120000}); log('shot', n) } catch (e) { log('shot failed', n, e.message.split('\n')[0]) } };

const A = await player('Ada'), B = await player('Bram');
await A.until(`Net.kind=='online'`, 'online'); await B.until(`Net.kind=='online'`, 'online');
await A.E(`SET.open=false;SET.fill=false;SET.max=4;SET.mon=1;SET.who='ai';SET.len=20;hostGame(0)`);
await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a code');
const code = await A.E('LB.code');
await A.E(`$('bGo').click()`); await A.until(`G.phase=='play'`, 'night on', 180000);
/* the monster far away and idle: nobody dies while the test waits */
await A.E(`for(const m of monsters()){m.ai=null;m.pos=[170,terrainH(170,0),0]}0`);
await B.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
await B.until(`G.phase=='play'&&!!G.me&&!lateCover.on&&!waiting`, 'Bram joined the night', 180000);
const bid = await B.E('G.me.id');
ok(await runs(B, 'Bram follows the host\'s night'), 'Bram follows the host\'s night');

/* ---- the server goes down ---- */
log('--- the server stops');
await serverStop();
const down = Date.now();
ok(await B.until(`waiting&&!$('wait').hidden&&!$('bWL').hidden`, 'Bram is told the connection is lost', 30000), 'Bram is told the connection is lost, with a way out');
log('   told after', ((Date.now() - down) / 1000).toFixed(1), 's:', await B.E(`$('wt').textContent+' / '+$('wi').textContent`));
ok(await runs(A, 'Ada\'s night runs on without the server'), 'Ada\'s night runs on without the server');
await shot(B, '1-server-down');
await sleep(8000);   // a deploy takes a few seconds

/* ---- the server comes back ---- */
log('--- the server starts again');
await server();
const up = Date.now();
await A.until(`Net.kind=='online'`, 'Ada reconnects', 60000);
ok(await B.until(`Net.kind=='online'&&!waiting&&G.phase=='play'&&!!G.me&&G.me.id==${bid}`, 'Bram is back in the night as the same person', 90000), 'Bram is back in the night by himself, as the same person');
log('   back after', ((Date.now() - up) / 1000).toFixed(1), 's');
ok(await runs(B, 'Bram follows Ada\'s night again'), 'Bram follows Ada\'s night again');
ok(await A.E(`LB.host&&G.host&&LB.code==${JSON.stringify(code)}`) && !(await B.E('G.host')), 'Ada still hosts, under the same code');
ok(await A.E(`(()=>{const e=G.ents.find(e=>e.id==${bid});return !!e&&!e.ai})()`), 'Bram plays his own person on Ada\'s page (no AI)');
await shot(B, '2-back');

if (errs.length) { log('page errors:\n' + [...new Set(errs)].slice(0, 20).join('\n')); fails++ }
log(fails ? fails + ' failed' : 'server-restart ok');
await stop(fails ? 1 : 0);
