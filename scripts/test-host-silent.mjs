// A host whose page stops running in the middle of a night (the phone locks, the browser freezes a background tab)
// while its connection stays open: the browser still answers the server's pings, so nothing ever closed. Before,
// the others sat in a frozen night for as long as that lasted, with nothing on screen to say why.
// Through server/server.js with two browsers (the CDP debugger stops the host's page: no script runs, the socket stays open):
//   1. Within a few seconds the player sees that the host is not answering.
//   2. Soon after, the server hands the game to the player: the night runs on from their page.
//   3. When the old host's page wakes up it is not a second host: it comes back in as a player of the same night,
//      as the same person, and follows the new host.
// Usage: node scripts/test-host-silent.mjs [outDir]   (needs node scripts/build.mjs and the server's npm install)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-host-silent'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000);
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-silent-'))}, stdio: ['ignore', 'pipe', 'pipe']});
process.on('exit', () => srv.kill());
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const stop = async code => { try { await b.close() } catch (e) {} srv.kill(); process.exit(code) };
const errs = [];
async function player(name) {
  const ctx = await b.newContext({viewport: {width: 800, height: 450}});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  await p.goto(`http://127.0.0.1:${port}/`);
  const P = {p, name, E: s => Promise.race([p.evaluate(s => window.__E(s), s), sleep(180000).then(() => { throw new Error(name + ' page did not answer in 180 s: ' + s.slice(0, 80)) })])};
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  if (await p.isVisible('#wY')) await P.E(`$('wY').click()`);
  await P.E(`ME.name=${JSON.stringify(name)};S.tut=1`);
  await P.E(`window.__toasts=[];new MutationObserver(()=>{const t=$('toast');if(!t.hidden&&t.textContent)__toasts.push(t.textContent)}).observe($('toast'),{childList:true,characterData:true,subtree:true,attributes:true});0`);
  /* the logic on a timer (no frame loop under __T) */
  await P.E(`(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.033)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(33,2*(performance.now()-t)))})();0`);
  P.until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await P.E(expr)) return true } catch (e) {} await sleep(200) } ok(false, name + ': ' + what + ' (timed out)'); try { log('   state', await P.E(`JSON.stringify({phase:G.phase,host:G.host,lbhost:LB.host,waiting,room:Net.room,kind:Net.kind,shown:[...document.querySelectorAll('.scr,#wait')].filter(e=>!e.hidden).map(e=>e.id)})`)) } catch (e) {} return false };
  P.cdp = await ctx.newCDPSession(p);
  return P;
}
/* the night's clock moves on this page (a loaded machine runs the pages slowly: given time) */
const runs = async (P, what) => { const t = await P.E('G.t'); const r = await P.until(`G.t>${t}+.5`, what, 45000); if (!r) log('   clock', t, await P.E(`JSON.stringify({t:G.t,lastGt:NSY.lastGt,off:NSY.off,rt:NSY.rt,buf:NSY.buf.length,rx:performance.now()-G.rxAt})`)); return r };
const shot = async (P, n) => { try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 60000}); log('shot', n) } catch (e) { log('shot failed', n, e.message) } };

const A = await player('Ada'), B = await player('Bram');
await A.until(`Net.kind=='online'`, 'online'); await B.until(`Net.kind=='online'`, 'online');
await A.E(`SET.open=false;SET.fill=false;SET.max=4;SET.mon=1;SET.who='ai';SET.len=20;hostGame(0)`);
await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a code');
const code = await A.E('LB.code');
await A.E(`$('bGo').click()`); await A.until(`G.phase=='play'`, 'night on');
await A.E(`for(const m of monsters()){m.ai=null;m.pos=[170,terrainH(170,0),0]}0`);
await sleep(3500);
await B.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
await B.until(`G.phase=='play'&&!!G.me&&!lateCover.on`, 'Bram joined the night', 60000);
const aid = await A.E('G.me.id'), bid = await B.E('G.me.id');
ok(await runs(B, 'Bram follows the host\'s night'), 'Bram follows the host\'s night');

/* ---- the host's page stops (its socket stays open) ---- */
log('--- the host\'s page freezes');
const aid0 = await A.E('Net.id');
await A.cdp.send('Debugger.enable'); await A.cdp.send('Debugger.pause');
const tf = Date.now();
await B.until(`!$('stall').hidden`, 'Bram is told the host is not answering', 12000);
log('   told after', ((Date.now() - tf) / 1000).toFixed(1), 's:', await B.E(`$('stall').textContent`).catch(() => '?'));
await shot(B, '1-host-not-answering');
await B.until(`LB.host&&G.host&&G.phase=='play'`, 'the server hands the game to Bram', 30000);
log('   hosting after', ((Date.now() - tf) / 1000).toFixed(1), 's');
ok(await runs(B, 'the night runs on from Bram\'s page'), 'the night runs on from Bram\'s page');
ok(await B.E(`$('stall').hidden`), 'the notice is gone');
ok(await B.E(`(()=>{const e=G.ents.find(e=>e.id==${aid});return !!e&&!e.ai&&e.away&&e.state!='dead'})()`), 'Ada\'s person stands frozen while she is gone (no AI)');
log('   Ada on Bram\'s page', await B.E(`(()=>{const e=G.ents.find(e=>e.id==${aid});return JSON.stringify({own:e.own,ai:!!e.ai,away:e.away,ada:${JSON.stringify(aid0)},toasts:__toasts})})()`));
await shot(B, '2-hosting-now');

/* ---- the old host wakes up ---- */
log('--- the old host\'s page wakes up');
await A.cdp.send('Debugger.resume'); await A.cdp.send('Debugger.disable');
await A.until(`!G.host&&!LB.host&&G.phase=='play'&&!waiting&&!!G.me&&G.me.id==${aid}`, 'Ada is back in as a player, as the same person', 40000);
ok(await runs(A, 'Ada follows Bram\'s night'), 'Ada follows Bram\'s night');
ok(await B.E(`LB.host&&G.host`), 'Bram is still the only host');
ok(await B.E(`(()=>{const e=G.ents.find(e=>e.id==${aid});return !!e&&!e.ai&&!e.away&&e.own==${JSON.stringify(await A.E('Net.id'))}})()`), 'Ada plays her own person again');
ok(await B.E(`G.ents.length`) == await A.E(`G.ents.length`), 'both pages have the same people');
await shot(A, '3-ada-back');

if (errs.length) { log('page errors:\n' + [...new Set(errs)].slice(0, 20).join('\n')); fails++ }
log(fails ? fails + ' failed' : 'host-silent ok');
await stop(fails ? 1 : 0);
