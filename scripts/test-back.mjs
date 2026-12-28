// Back-button test: the browser's (or Android's) Back must go up one step everywhere, and in a game it must ask
// "Leave the game?" (Stay keeps you in, and the next Back asks again). Runs twice: a desktop window and an
// emulated Android phone (touch, mobile). Starts server/server.js on a random port for the online cases.
//   Customize -> main menu; Settings -> closed; Play -> main menu; Advanced options -> the game setup;
//   lobby (online, alone) -> asks, Stay, asks again; a night alone online -> "This will close the entire game.";
//   a night with another player -> "The game keeps going for the others."; a solo night -> "This night ends here.";
//   Esc in a night pauses (it does not ask and does not touch history), Back while paused asks.
// Usage: node scripts/test-back.mjs [outDir] [two]   (two: only the part with another player)     (screenshots of the dialogs go to outDir, default ./.shots-back)
// Needs: node scripts/build.mjs first, and server dependencies (cd server && npm install).
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium, devices} = require('playwright');
const out = resolve(process.argv.slice(2).find(a => a != 'two') || '.shots-back'); mkdirSync(out, {recursive: true});
const root = resolve(new URL('..', import.meta.url).pathname);
const port = 20000 + Math.floor(Math.random() * 20000);
const url = `http://127.0.0.1:${port}/`;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0;
const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };

const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-back-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
if (!srvLog.includes('server on')) { console.error('server did not start:\n' + srvLog); process.exit(1) }

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const ANDROID = {...devices['Pixel 7'], viewport: {width: 863, height: 360}, screen: {width: 863, height: 360}};   // held sideways
async function page(name, ctxOpts) {
  const ctx = await b.newContext(ctxOpts);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  await p.goto(url, {timeout: 180000});
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`ME.name=${JSON.stringify(name)};S.tut=1;if(typeof lookSave=='function')lookSave();0`);
  /* under __T the frame loop does not run: drive the game logic by hand */
  await E(`setInterval(()=>{try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}},50)`);
  const until = async (expr, what, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(expr)) return true; await p.waitForTimeout(100) } ok(false, name + ': ' + what + ' (timed out)'); return false };
  /* Back the way a person does it: the browser's history, not a call into the game */
  const back = async () => { await until(`NAV.on`, 'the guard entry is there before Back'); await p.evaluate(() => history.back()); await p.waitForTimeout(400) };
  const vis = id => E(`!$('${id}').hidden`);
  return {p, E, until, back, vis, ctx, name};
}
const dlg = P => P.E(`DLG.on?$('dlgT').textContent+' | '+$('dlgP').textContent:''`);
const shot = async (P, n) => { try { await P.p.screenshot({path: `${out}/${n}.png`, timeout: 60000}); log('shot', n) } catch (e) { log('shot failed', n) } };

async function run(tag, ctxOpts) {
  log('---', tag);
  const A = await page('Ada', ctxOpts);
  const {E, until, back, vis} = A;
  ok(!(await E('NAV.on')), tag + ': bare main menu keeps no extra history entry');

  await E(`openCust()`); await back();
  ok(!(await vis('cust')) && await vis('menu'), tag + ': Back from Customize -> main menu');

  await E(`openSet('gfx')`); await back();
  ok(!(await vis('set')), tag + ': Back closes Settings');

  await E(`openPlay();playView('join')`); await back();
  ok(await vis('play') && await E(`pView=='choose'`), tag + ': Back from Join a game -> the Play choices');
  await back();
  ok(await vis('menu') && !(await vis('play')), tag + ': Back from Play -> main menu');
  await A.p.waitForTimeout(600);
  ok(!(await E('NAV.on')), tag + ': back at the bare menu, the guard is gone');

  /* online lobby, alone: Advanced -> setup; then Back asks */
  await until(`Net.kind=='online'`, 'connected');
  await E(`openPlay();SET.open=false;SET.fill=true;SET.max=4;SET.who='ai';hostGame(0)`);
  await until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'got a code');
  const codeBefore = await E('LB.code');
  await E(`LB.locked=1;lobbyUI();0`);   // (the real lobby once it is opened)
  await E(`openAdv()`); await back();
  ok(!(await vis('adv')) && await vis('lobby'), tag + ': Back from Advanced -> the game setup');
  await back();
  ok(!(await E('DLG.on')) && await vis('lobby') && await E('LB.stage') === 1 && await E('LB.code') === codeBefore, tag + ': Back in an online lobby steps back to game settings with the game still there');
  await back();
  ok(await E('DLG.on') && /Leave the game\?/.test(await dlg(A)), tag + ': Back in those settings asks to leave the game');
  await back();
  ok(!(await E('DLG.on')) && await vis('lobby'), tag + ': Back with the question showing = Stay');
  await back();
  ok(await E('DLG.on'), tag + ': the next Back asks again');
  await E(`[...$('dlg').querySelectorAll('button')].find(b=>/Stay/.test(b.textContent)).click()`);
  await A.p.waitForTimeout(300);
  ok(!(await E('DLG.on')) && await vis('lobby'), tag + ': Stay keeps you in the lobby');
  await E(`$('bStage').click()`);   // back to the open lobby for the night

  /* a night, alone online: closing the whole game */
  await E(`$('bGo').click()`);
  await until(`G.phase=='play'`, 'night started', 60000);
  await back();
  const t1 = await dlg(A);
  ok(/This will close the entire game\./.test(t1), tag + ': last real player is told "This will close the entire game."');
  { const t0 = await E('G.t'); await A.p.waitForTimeout(1500); ok(await E('G.t') > t0 && !(await vis('pause')), tag + ': the night goes on while it asks') }
  await shot(A, tag + '-leave-last');
  await E(`[...$('dlg').querySelectorAll('button')].find(b=>/Stay/.test(b.textContent)).click()`);
  await A.p.waitForTimeout(300);
  ok(!(await E('DLG.on')) && await E(`G.phase=='play'&&!paused`) && !(await vis('pause')), tag + ': Stay keeps playing');
  await back();
  ok(await E('DLG.on'), tag + ': after Stay, Back asks again');
  await back(); await A.p.waitForTimeout(300);
  ok(!(await E('DLG.on')) && !(await E('paused')), tag + ': Back on the question is Stay, and the night goes on');
  /* Esc is pause, never the question, and leaves history alone */
  const h0 = await E('history.length');
  await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(300);
  ok(await vis('pause') && !(await E('DLG.on')), tag + ': Esc in a night opens the menu (no question)');
  ok(await E('history.length') == h0 && await E('NAV.on'), tag + ': Esc does not touch history');
  await back();
  ok(await E('DLG.on') && await vis('pause'), tag + ': Back in the menu asks to leave');
  await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(300);
  ok(!(await E('DLG.on')) && await vis('pause'), tag + ': Esc closes the question, the menu stays');
  await back();
  await E(`[...$('dlg').querySelectorAll('button')].find(b=>/Leave/.test(b.textContent)).click()`);
  await until(`G.phase=='menu'&&!$('menu').hidden`, 'Leave goes to the main menu');
  ok(true, tag + ': Leave goes to the main menu');

  /* a solo night */
  await E(`openPlay();hostGame(1)`); await E(`$('bGo').click()`);
  await until(`G.phase=='play'`, 'solo night started', 60000);
  await back();
  ok(/This night ends here\./.test(await dlg(A)), tag + ': solo night: "This night ends here."');
  { const t0 = await E('G.t'); await A.p.waitForTimeout(1500); ok(await E('G.t') > t0, tag + ': solo night: it goes on while it asks') }
  await E(`[...$('dlg').querySelectorAll('button')].find(b=>/Leave/.test(b.textContent)).click()`);
  await until(`G.phase=='menu'`, 'left the solo night');
  return A;
}

try {
  const two = process.argv.includes('two');   // only the part with two players
  const A = two ? await page('Ada', {viewport: {width: 1280, height: 720}}) : await run('desktop', {viewport: {width: 1280, height: 720}});
  const M = two ? await page('Bo', ANDROID) : await run('android', ANDROID);
  ok(await M.E(`DEV=='touch'||TOUCH0`), 'android: the page sees a touch device');

  /* with another player: the game goes on without you */
  log('--- with another player');
  await A.E(`openPlay();SET.open=false;SET.max=4;SET.who='ai';hostGame(0)`);
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'got a code');
  const code = await A.E('LB.code');
  await M.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
  await M.until(`LB.in&&!LB.host&&!$('lobby').hidden`, 'joined the lobby', 180000);
  await A.until(`LB.players.length==2`, 'host sees the second player', 90000);
  await A.E(`$('bGo').click()`);
  await M.until(`G.phase=='play'&&!!G.me`, 'member in the night', 180000);
  await M.back();
  ok(/The game keeps going for the others\./.test(await dlg(M)), 'member: "The game keeps going for the others."');
  await shot(M, 'android-leave-others');
  await M.back();
  await A.back();
  const th = await dlg(A);
  ok(/The game keeps going for the others\. Someone else will host it\./.test(th), 'host: "... Someone else will host it."');
  await shot(A, 'desktop-leave-others-host');
  await A.back();
} catch (e) { fails++; log('FAIL', e.stack || e) }
for (const e of errs) log('page error:', e);
try { await b.close() } catch (e) {}
srv.kill();
if (fails || errs.length) { console.log(`back FAILED (${fails} checks, ${errs.length} page errors)`); process.exit(1) }
console.log('back ok');
