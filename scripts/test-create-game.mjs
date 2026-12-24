// Create a game first, then its lobby (owner message 210, docs/work/create-game.md): setting a game up is only on the
// host's own page; it is a game once Create game is pressed.
//   1. Setting up: no code, nothing sent to the server, not in anyone's Open games, no invite, people, chat or code on
//      the screen; Back asks nothing and the choices are still there afterwards.
//   2. Create game: a code, in the list, people come in by code; a double click does not start the night.
//   3. The lobby: the rules are shown (and right) for host and guest, and cannot be changed any more.
//   4. Leave game asks first, Stay stays; Start game starts the night for both.
//   5. Back again before the server's answer came: no empty game stays behind.
//   6. Without a connection: Create game waits, and the setup is not lost. Alone: from the setup straight into the night.
// Starts server/server.js on a random port. Pictures of both screens go to outDir.
// Usage: node scripts/test-create-game.mjs [outDir]     (after node scripts/build.mjs; cd server && npm install)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url), {chromium} = require('playwright');
const SLOW = +process.env.SLOW || 1, root = resolve(new URL('..', import.meta.url).pathname), out = resolve(process.argv[2] || '.shots-create-game'); mkdirSync(out, {recursive: true});
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`, sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (c, what, more = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', what, c ? '' : more) };
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-cg-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let said = ''; srv.stdout.on('data', d => said += d); srv.stderr.on('data', d => said += d);
for (let i = 0; i < 100 && !said.includes('server on'); i++) await sleep(100);
if (!said.includes('server on')) { console.error('server did not start:\n' + said); srv.kill(); process.exit(1) }
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']}), errs = [];
const DRIVE = `(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(50,2*(performance.now()-t)))})()`;
async function player(name, viewport) {
  const p = await (await b.newContext({viewport})).newPage(); p.setDefaultTimeout(90000 * SLOW);
  p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ': ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } catch (e) {} }, name);
  await p.goto(url, {timeout: 240000 * SLOW}); await p.waitForFunction(() => window.__E, null, {timeout: 240000 * SLOW}); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;window.__sent=[];{const s=Net.send;Net.send=function(t,d){window.__sent.push(t);return s.call(this,t,d)}}`); await E(DRIVE);
  const until = async (expr, what, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms * SLOW) { try { if (await E(expr)) return true } catch (e) {} await sleep(150) } ok(false, name + ': ' + what + ' (timed out)'); return false };
  await until(`Net.kind=='online'`, 'online', 90000);
  return {p, E, until, name};
}
const list = async P => { await P.E(`LB.list=null;listAsk()`); await P.until(`LB.list`, 'has the list'); return JSON.parse(await P.E(`JSON.stringify(LB.list.filter(g=>/^[A-Z0-9]{4}$/.test(g.code)).map(g=>({code:g.code,name:g.name,n:g.n})))`)) };
const vis = (P, ids) => P.E(`JSON.stringify(${JSON.stringify(ids)}.filter(i=>{const e=$(i);return e&&e.checkVisibility()}))`).then(JSON.parse);
const PLAY = `if(G.phase!='menu')toMenu();openPlay()`, GAME = ['host', 'lob', 'bye', 'join', 'inv'];
let code = 1;
try {
  const A = await player('Ada', {width: 1280, height: 720}), B = await player('Bram', {width: 390, height: 844});

  console.log('--- 1. setting up');
  await B.E(PLAY + `;playView('open')`);
  await A.E(PLAY); await A.E(`SET.open=true;SET.max=6;SET.map=1;SET.fill=true;SET.who='rand';window.__sent=[]`);
  await A.p.click('#cCreate'); await A.until(`!$('lobby').hidden`, 'the setup is there');
  ok(await A.E(`$('bGo').textContent`) == 'Create game' && await A.E(`$('bLeave').innerText.trim()`) == 'Back', 'the big button says Create game, and there is a way back');
  await A.p.click('#sMode [data-v=night]'); await A.p.click('#sMap [data-v="4"]'); await A.p.click('#sMon [data-v="2"]');
  await sleep(4500 * SLOW);
  ok(await A.E(`LB.code==''&&!Net.room&&making()`), 'no code while setting up, also after a while');
  ok(!(await A.E(`JSON.stringify(window.__sent)`).then(JSON.parse)).some(t => GAME.includes(t)), 'the server is told nothing about it', await A.E(`JSON.stringify(window.__sent)`));
  ok((await list(B)).length == 0, 'nobody sees it in Open games');
  { const v = await vis(A, ['codeRow', 'code', 'bShareG', 'bInv', 'pbox', 'plist', 'roleRow', 'rules']); ok(!v.length, 'no code, invite, people, wish or finished rules on the screen', v.join()) }
  ok(await A.E(`chatGame()`) === '', 'no game chat');
  ok((await vis(A, ['modesec', 'mapsec', 'monsec', 'bAdv', 'bPre'])).length == 5, 'every choice is there');
  await A.p.screenshot({path: out + '/1-setup.png'});
  await A.p.click('#bLeave');
  ok(await A.E(`!DLG.on&&!$('play').hidden&&!LB.host`), 'Back asks nothing');
  await A.p.click('#cCreate');
  ok(await A.E(`SET.mode=='night'&&SET.opt.map==4&&SET.mon==2&&$('sMap').querySelector('[data-v="4"]').getAttribute('aria-pressed')=='true'`), 'the choices are still there');
  await A.p.keyboard.press('Escape'); await A.until(`!$('play').hidden&&!DLG.on`, 'Escape goes back too');
  await A.p.reload({timeout: 240000 * SLOW}); await A.p.waitForFunction(() => window.__E, null, {timeout: 240000 * SLOW}); await A.p.evaluate(() => window.__ready);
  await A.E(`S.tut=1;window.__sent=[];{const s=Net.send;Net.send=function(t,d){window.__sent.push(t);return s.call(this,t,d)}}`); await A.E(DRIVE); await A.until(`Net.kind=='online'`, 'online again', 90000);
  await A.E(PLAY); await A.p.click('#cCreate');
  ok(await A.E(`SET.mode=='night'&&SET.opt.map==4&&SET.mon==2`), 'and after loading the page again');

  console.log('--- 2. Create game');
  await A.p.dblclick('#bGo');
  await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'has a code'); const c = await A.E('LB.code'); await sleep(1500);
  ok(await A.E(`G.phase`) == 'menu', 'a double click on Create game does not start the night as well');
  ok(await A.E(`$('bGo').textContent`) == 'Start game' && await A.E(`$('bLeave').innerText.trim()`) == 'Leave game', 'now it says Start game and Leave game');
  { const L = await list(B); ok(L.length == 1 && L[0].code == c, 'now it is in Open games', JSON.stringify(L)) }
  await B.E(`playView('join');joinCode('${c}')`); await B.until(`LB.in&&!$('lobby').hidden&&LB.code=='${c}'`, 'comes in with the code'); await A.until(`LB.players.length==2`, 'sees Bram');

  console.log('--- 3. its lobby');
  for (const P of [A, B]) {
    const v = await vis(P, ['codeRow', 'bShareG', 'pbox', 'roleRow', 'rules', 'tonite']), w = await vis(P, ['hostOnly', 'bAdv', 'bPre', 'modesec', 'monsec']), t = await P.E(`$('rules').innerText`);
    ok(v.length == 6, P.name + ': code, share, people, wish and rules are there', v.join()); ok(!w.length, P.name + ': nothing to change any more', w.join());
    ok(/survive the night/i.test(t) && /farmland/i.test(t) && /2|two/i.test(t), P.name + ': the rules say what was chosen', t);
    await P.p.screenshot({path: `${out}/3-lobby-${P.name}.png`});
  }
  ok(await A.E(`(()=>{const k=JSON.stringify(SET);$('sMode').querySelector('[data-v=classic]').click();$('sMon').querySelector('[data-v="1"]').click();$('tFill').click();$('sMap').querySelector('[data-v="1"]').click();return k==JSON.stringify(SET)})()`), 'the rules stay as they are, whatever is pressed');
  await B.E(`$('sRole').querySelector('[data-v=m]').click()`); await A.until(`LB.players.some(p=>p.name=='Bram'&&p.role=='m')`, 'sees what Bram wants to be');

  console.log('--- 4. leave asks, start starts');
  await A.p.click('#bLeave'); await A.until(`DLG.on`, 'Leave game asks'); ok(/Bram will host/.test(await A.E(`$('dlgP').textContent`)), 'and says who hosts then', await A.E(`$('dlgP').textContent`));
  await A.p.keyboard.press('Escape'); await A.until(`!DLG.on`, 'stays'); ok(await A.E(`LB.code=='${c}'&&LB.host`), 'Escape stays in the lobby');
  await A.E(`$('bGo').click()`); for (const P of [A, B]) await P.until(`G.phase=='play'`, P.name + ' plays', 90000);
  ok(await A.E(`G.setup.mode=='night'&&G.ents.filter(e=>e.mon).length==2`) && await B.E(`G.setup.mode=='night'`), 'the night is the one that was set up');
  await A.E(`endGame('dawn');G.endAt=performance.now()-6000`); for (const P of [A, B]) await P.until(`G.phase=='rise'||G.phase=='res'`, 'night over', 90000);
  for (const P of [A, B]) await P.E(`if(G.phase=='rise'){capHide();skipBtn(false);resScene(G.R||result('dawn'),false)}`);
  ok(await A.E(`$('bLobby').textContent`) == 'Back to the lobby' && await A.E(`!$('bLobby').hidden&&!$('bAgain').hidden`), 'after it: Play again, or Back to the lobby');
  await A.E(`$('bLobby').click()`); for (const P of [A, B]) await P.until(`!$('lobby').hidden&&LB.code=='${c}'&&G.phase=='menu'&&LB.players.length==2`, 'back in the same lobby');
  ok(!(await vis(A, ['hostOnly'])).length && await A.E(`$('bGo').textContent`) == 'Start game', 'and it is the lobby, not the setup');
  ok(await A.E(`$('how').hidden&&!paused`) && await B.E(`$('how').hidden&&!paused`), 'the card of the first night does not lie over it');
  await B.E(`lobbyLeave()`); await A.until(`LB.players.length==1`, 'Bram left'); await A.E(`lobbyLeave()`);

  console.log('--- 5. gone before the answer');
  await A.E(`openPlay();$('cCreate').click();$('bGo').click();lobbyLeave()`); await sleep(2500);
  { const L = await list(B); ok(L.length == 0, 'no empty game stays behind', JSON.stringify(L)) }
  await A.E(`$('cCreate').click();$('bGo').click();lobbyLeave();$('cCreate').click()`); await sleep(2500);
  ok(await A.E(`making()&&!Net.room`) && (await list(B)).length == 0, 'also when the next one is being set up already');

  console.log('--- 6. no connection, and alone');
  await A.E(`window.__k=Net.kind;Net.kind='offline';netLost();lobbyUI()`);
  ok(await A.E(`$('bGo').disabled&&!$('lobby').hidden&&making()`), 'without a server Create game waits, the setup stays');
  await A.E(`Net.kind=window.__k;netUp();netLost();lobbyUI()`); await sleep(1500);
  ok(await A.E(`!$('bGo').disabled&&making()&&!LB.code`), 'back online: it can be created, and was not on its own');
  await A.p.click('#bLeave'); await A.E(`SET.soloWho='ai';SET.wake=0;$('bSolo').click()`);
  ok(await A.E(`$('bGo').textContent`) == 'Start the night' && !(await vis(A, ['codeRow', 'pbox', 'rules', 'gsec'])).length, 'alone: only the choices, and Start the night');
  await A.E(`$('bGo').click()`); await A.until(`G.phase=='play'`, 'plays alone at once', 90000);
  ok((await list(B)).length == 0, 'a night alone is in no list');
  ok(!errs.length, 'no page errors', errs.join('\n')); code = fails ? 1 : 0;
} catch (e) { console.log('FAIL', e.stack || e, errs.join('\n')); fails++ }
console.log(fails ? fails + ' failed' : 'create game ok'); await b.close(); srv.kill(); process.exit(code);
