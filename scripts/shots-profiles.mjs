// Screenshots of the Friends panel's tabs, Find players and profiles, at desktop and phone sizes.
// Starts server/server.js on a random port with a fresh data folder, fills it with players (each with a look made by
// the game's own randAp, totals from "played" nights, achievements; some online, one a friend, one asking, one asked),
// then opens the game as "Ada" and takes pictures:
//   friends, find (browse), find (search), profile (a stranger), profile (a friend), your profile, your profile with
//   the optional details on, a blocked player, the lobby's people, the results row.
// Usage: node scripts/shots-profiles.mjs [outDir] [sizes=desk,side,up]     Needs: node scripts/build.mjs; cd server && npm install
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-profiles'); mkdirSync(out, {recursive: true});
const SIZES = ((process.argv.find(a => a.startsWith('sizes=')) || '').slice(6) || 'desk,side,up').split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 30000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-shp-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
for (let i = 0; i < 100 && !slog.includes('server on'); i++) await sleep(100);
const errs = [];

/* a player outside the browser: an account over the WebSocket */
async function bot(i, name, ap) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const send = (t, o = {}) => ws.send(JSON.stringify({t, from: 'bot' + i, ...o}));
  const wait = async (t, f = () => true) => { for (let k = 0; k < 200; k++) { const m = got.find(m => m.t == t && f(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(15) } return null };
  send('ping', {c: 1}); await wait('pong');
  send('acct', {op: 'hello', name, ap}); const h = await wait('acct', m => m.op == 'hello');
  return {ws, send, wait, me: h.me, tok: h.tok, fr: (op, o) => send('fr', {op, ...o})};
}

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const VIEW = {desk: {viewport: {width: 1280, height: 720}}, side: {viewport: {width: 740, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 2}, up: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2}};
let looks = null, bots = [], ada = null;
for (const sz of SIZES) {
  const ctx = await b.newContext(VIEW[sz]), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(sz + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(sz + ' console: ' + m.text()));
  await p.addInitScript(t => { window.__T = 1; try { localStorage.setItem('gw_q', '"med"'); localStorage.setItem('gw_name', '"Ada"'); if (t) localStorage.setItem('gw_tok', JSON.stringify(t)) } catch (e) {} }, ada && ada.tok);
  await p.goto(url);
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;ME.ap=cleanAp({...ME.ap,st:0,hat:1});saveAll();menuScene();0`);
  const until = async (x, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(x).catch(() => 0)) return true; await sleep(150) } console.log('timed out:', x); return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 60000);
  const tick = (n, dt = 1 / 30) => E(`for(let i=0;i<${n};i++)tick(${dt});0`);
  const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r() }))));
  const shot = async n => { await sleep(700); await settle(); await sleep(200); await settle(); await p.screenshot({path: `${out}/${sz}-${n}.png`}); console.log('shot', sz + '-' + n) };
  if (!looks) {
    /* the first size: make the world of players (looks from the game's own random maker) */
    ada = {tok: await E(`ME.tok`), id: await E(`ME.id`), fc: await E(`ME.fc`)};
    looks = await E(`Array.from({length:30},()=>randAp())`);
    const NAMES = ['Mara', 'Tobin', 'Petra', 'Callum', 'Ines', 'Ruth', 'Dale', 'Noor', 'Silas', 'June', 'Hale', 'Wes', 'Marabel', 'Tomas', 'Odette', 'Bram', 'Cleo', 'Ezra', 'Fen', 'Greta', 'Hugo', 'Isla', 'Jory', 'Kit', 'Lark', 'Milo'];
    for (let i = 0; i < NAMES.length; i++) {
      const c = await bot(i, NAMES[i], looks[i]);
      /* some nights played */
      const nights = (i * 7) % 13;
      for (let k = 0; k < nights && k < 1; k++) c.send('acct', {op: 'stat', tok: c.tok, d: {n: 1, s: i % 3 ? 1 : 0, k: i % 4 == 0 ? 2 : 0, m: i % 4 == 0 ? 1 : 0, t: 900 + i * 61, w: 1800 + i * 140, x: i % 5, mp: i % 5}, ach: Object.fromEntries(['first_night', 'survivor', 'tree_climber', 'night_owl', 'the_long_walk', 'bled_out'].slice(0, i % 7).map((a, j) => [a, Date.now() - j * 864e5]))});
      bots.push(c);
    }
    await sleep(400);
    /* Mara is a friend, Tobin asks Ada, Ada asks Petra; Mara shows her details */
    bots[0].fr('add', {fc: ada.fc}); await sleep(200);
    await E(`(()=>{const r=FR.rin.find(r=>r.name=='Mara');r&&frAnswer(r,true)})()`); await sleep(300);
    bots[0].fr('pv', {pv: {made: 1, first: 1, nfr: 1}});
    bots[1].fr('add', {fc: ada.fc});
    await E(`frAddFc(${JSON.stringify(bots[2].me.fc)},'Petra')`);
    /* the others drift off: only a few stay online */
    for (const c of bots.slice(8)) c.ws.close();
    await sleep(500);
    /* Ada's own totals: a few nights, with achievements */
    for (let k = 0; k < 1; k++) await E(`acct('stat',{d:{n:1,s:1,k:0,m:0,t:1430,w:2650,x:6,mp:1},ach:{first_night:Date.now()-3*864e5,survivor:Date.now()-864e5,quiet_feet:Date.now()}})`);
  }
  await until(`FR.got&&FR.fr.length==1&&FR.rin.length==1`, 15000);
  await tick(20, 1 / 15);
  /* the Friends tab */
  await E(`frOpen()`); await shot('01-friends');
  /* Find players: browsing, then a search by name and by code */
  await E(`$('frTD').click()`); await until(`PROF.dir&&PROF.dir.L.length>0`); await sleep(2500); await shot('02-find');
  await E(`$('frQ').value='ma';$('frQ').oninput()`); await until(`PROF.dir&&PROF.dir.q=='ma'`); await sleep(1500); await shot('03-find-ma');
  await E(`$('frQ').value=${JSON.stringify(bots[5].me.fc.slice(0, 3).toLowerCase() + '-' + bots[5].me.fc.slice(3))};$('frQ').oninput()`); await until(`PROF.dir&&PROF.dir.L.length==1`); await sleep(800); await shot('04-find-code');
  await E(`$('frQ').value='zzzz';$('frQ').oninput()`); await until(`PROF.dir&&PROF.dir.q=='zzzz'`); await shot('05-find-none');
  await E(`$('frQX').click()`); await until(`PROF.dir&&PROF.dir.q==''`);
  /* a stranger's profile, from the list */
  await E(`$('frDL').querySelector('.dr[data-id="${bots[4].me.id}"] .drb')?.click()||profOpen({id:${JSON.stringify(bots[4].me.id)}})`); await until(`PROF.p&&!PROF.p.stub`); await sleep(2000); await shot('06-prof-stranger');
  if (sz == 'up') { await E(`$('frV3').scrollTop=600`); await shot('06b-prof-stranger-scrolled'); await E(`$('frV3').scrollTop=0`) }
  /* back to the list, then a friend's profile (her details on) and the one asking */
  await E(`frClose()`); await sleep(300);
  await E(`profOpen({id:${JSON.stringify(bots[0].me.id)}})`); await until(`PROF.p&&!PROF.p.stub`); await sleep(2000); await shot('07-prof-friend');
  await E(`profOpen({id:${JSON.stringify(bots[1].me.id)}})`); await until(`PROF.p&&!PROF.p.stub`); await sleep(2000); await shot('08-prof-asking');
  /* your own profile, then with the three details on */
  await E(`$('frTM').click()`); await until(`PROF.p&&!PROF.p.stub&&!PROF.p.local`); await sleep(2000); await shot('09-prof-me');
  if (sz == 'desk') { await E(`PROF.edit=true;profDraw()`); await shot('10-prof-me-name'); await E(`PROF.edit=false;profDraw()`) }
  await E(`$('frV3').querySelector('[data-k=pvmade]').click()`); await sleep(400); await E(`$('frV3').querySelector('[data-k=onfr]').click()`); await sleep(400);
  await E(`$('frV3').querySelector('.pfi').scrollTop=1e4;$('frV3').scrollTop=1e4`); await shot('11-prof-me-private');
  await E(`$('frV3').querySelector('[data-k=pvmade]').click()`); await sleep(200); await E(`$('frV3').querySelector('[data-k=onall]').click()`); await sleep(300);
  /* block from a profile, then the blocked profile */
  if (sz == 'desk') {
    await E(`profOpen({id:${JSON.stringify(bots[6].me.id)}})`); await until(`PROF.p&&!PROF.p.stub`); await sleep(1500);
    await E(`$('frV3').querySelector('[data-k=blk]').click()`); await sleep(300); await shot('12-block-ask');
    await E(`DLG.on&&[...$('dlgR').children].find(b=>b.textContent=='Block').click()`); await sleep(600); await shot('13-blocked');
    await E(`$('frV3').querySelector('[data-k=unblk]').click()`); await sleep(400);
  }
  await E(`frClose(true)`);
  /* the lobby's people: a name opens a profile */
  await E(`hostGame(0);LB.players.push({id:'x1',pid:'x1',name:'Mara',ap:${JSON.stringify(looks[0])},role:'h',fc:${JSON.stringify(bots[0].me.fc)}},{id:'x2',pid:'x2',name:'Tobin',ap:${JSON.stringify(looks[1])},role:'e',fc:${JSON.stringify(bots[1].me.fc)}});lobbyUI()`);
  await sleep(1500); await shot('14-lobby');
  await E(`[...$('plist').querySelectorAll('.pnb')][0]?.click()`); await until(`PROF.p&&!PROF.p.stub`); await sleep(1500); await shot('15-lobby-prof');
  await E(`frClose()`);
  /* an open game that lets people in only between nights: a link to share, no code; the setting in the main options */
  await E(`SET.open=true;SET.late=false;lobbyUI();$('tLate').scrollIntoView({block:'center'})`); await shot('16-lobby-open');
  await E(`SET.open=false;SET.late=true;store.set('lobby',SET);lobbyUI()`);
  await E(`lobbyLeave();toMenu()`); await sleep(300);
  /* the pause card of an open game (no code) and of a private one */
  await E(`G.setup={code:'ABCD',open:true};pauseCode();show('pause')`); await shot('17-pause-open');
  await E(`G.setup.open=false;pauseCode()`); await shot('18-pause-code');
  await E(`G.setup=null;show('menu')`); await sleep(200);
  await ctx.close();
}
for (const c of bots) try { c.ws.close() } catch (e) {}
await b.close(); srv.kill();
if (/social error|TypeError/.test(slog)) errs.push('server: ' + slog.split('\n').filter(l => /error/i.test(l)).slice(0, 5).join(' | '));
if (errs.length) { console.log('errors:\n' + errs.join('\n')); process.exit(1) }
console.log('shots ok');
