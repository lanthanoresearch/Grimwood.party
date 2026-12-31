// Every page and pop-up of the menus at the sizes people play at, for looking at how consistent they are.
// Starts the real server with made-up players, opens the game as "Ada" and photographs each page (real drawing), and
// writes what does not fit (text cut off, buttons outside their card or the screen, small touch targets) to <size>.txt.
// Usage: node scripts/shots-pages.mjs outDir size=desk|side|up|small [only=friends,lobby,...]
//   fast=1: nothing is drawn in 3D (the woods and people stay black), for looking at layout: a part takes seconds
//   pops=1: leave the notices that come by themselves (a friend asks, an achievement) over the pages; tx=2: large text
//   parts: home play setup lobby friends cust set ctl misc    Needs: node scripts/build.mjs; cd server && npm install
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync, writeFileSync, readFileSync, readdirSync, symlinkSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {navInit} from './lib-nav.mjs';
const {chromium} = createRequire(import.meta.url)('playwright');
const root = resolve(new URL('..', import.meta.url).pathname), WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const out = resolve(process.argv[2]), sz = arg('size') || 'desk', fast = arg('fast') == '1', pops = arg('pops') == '1', tx = +arg('tx') || 1, only = arg('only') ? arg('only').split(',') : null, want = k => !only || only.includes(k);
mkdirSync(out, {recursive: true});
const VIEW = {desk: [1440, 810, 0], side: [844, 390, 1], up: [390, 844, 1], small: [667, 375, 1], tiny: [360, 640, 1], tab: [820, 1180, 1]}[sz];
const sleep = ms => new Promise(r => setTimeout(r, ms)), port = 30000 + Math.floor(Math.random() * 20000);
/* fast: the same files with a page that skips making the pictures (served, not swapped in the browser: a swapped page may not reach the server's socket) */
let gameRoot = root;
if (fast) { gameRoot = mkdtempSync(join(tmpdir(), 'gw-fast-')); for (const f of readdirSync(root)) if (f != 'index.html' && f != '.git') symlinkSync(join(root, f), join(gameRoot, f)); writeFileSync(join(gameRoot, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('await buildAssets(tick)', 'await 0')) }
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: gameRoot, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-pages-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
for (let i = 0; i < 100 && !slog.includes('server on'); i++) await sleep(100);
async function bot(i, name, ap) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = []; await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const send = (t, o = {}) => ws.send(JSON.stringify({t, from: 'bot' + i, ...o}));
  const wait = async (t, f = () => true) => { for (let k = 0; k < 200; k++) { const m = got.find(m => m.t == t && f(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(15) } return null };
  send('ping', {c: 1}); await wait('pong'); send('acct', {op: 'hello', name, ap}); const h = await wait('acct', m => m.op == 'hello');
  return {ws, send, me: h.me, tok: h.tok};
}
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [], notes = [], T0 = Date.now(); const LOG = console.log; console.log = (...a) => LOG(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a);
let bots = [];
try {
  const ctx = await b.newContext({viewport: {width: VIEW[0], height: VIEW[1]}, isMobile: !!VIEW[2], hasTouch: !!VIEW[2], deviceScaleFactor: VIEW[2] ? 1.5 : 1, serviceWorkers: 'block'}), p = await ctx.newPage();
  p.setDefaultTimeout(120000);
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push('console: ' + m.text()));
  if (fast) { await p.addInitScript(navInit, {store: {name: 'Ada'}, warned: true, ps: false}); }
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { if (!localStorage.gw_q) { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', '"Ada"'); localStorage.setItem('gw_set', JSON.stringify({warn: 1, tut: 1})); localStorage.setItem('gw_age', '{"v":"a"}') } } catch (e) {} });
  await p.goto(`http://127.0.0.1:${port}/`); await p.waitForFunction(() => window.__E, null, {timeout: 180000}); await p.evaluate(() => window.__ready); if (fast) await p.evaluate(() => window.__E('PR.te||={p:{},u:new Proxy({},{get:()=>({})})};0'));
  const E = s => p.evaluate(s => window.__E(s), s);
  if (!pops) await p.addStyleTag({content: '#nc,#achT,#toast{visibility:hidden!important}'});
  if (tx == 2) await E('S.txt=2;accApply();0');
  const until = async (x, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(x).catch(() => 0)) return true; await sleep(120) } notes.push('timed out: ' + x); console.log('timed out', x, await E('JSON.stringify([Net.kind,NET_SERVER,Net.tried,ACCT.ready,ME.fc,document.hidden])').catch(e => e.message)); return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, fast ? 8000 : 60000);
  const settle = () => p.evaluate(() => { for (const a of document.getAnimations()) try { if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish() } catch (e) {} });
  /* what does not fit on the screen that is open now */
  const check = () => p.evaluate(() => {
    const R = [], W = innerWidth, H = innerHeight, seen = e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return 0; if (e.checkVisibility && !e.checkVisibility({opacityProperty: true, visibilityProperty: true})) return 0; const x = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(H - 1, Math.max(0, r.top + r.height / 2)), t = document.elementFromPoint(x, y); return t && (e.contains(t) || t.contains(e)) };
    const nm = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + String(e.className.baseVal ?? e.className).split(' ')[0]) + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 34) + '"';
    const scr = e => { for (let q = e.parentElement; q; q = q.parentElement) { const o = getComputedStyle(q); if (/(auto|scroll)/.test(o.overflowY + o.overflowX) && (q.scrollHeight > q.clientHeight + 2 || q.scrollWidth > q.clientWidth + 2)) return q } return null };
    for (const e of document.querySelectorAll('button,input,a,h1,h2,h3,p,span,b,small,label')) {
      if (!seen(e)) continue; const r = e.getBoundingClientRect(), c = getComputedStyle(e), act = /^(BUTTON|INPUT|A)$/.test(e.tagName);
      if (!scr(e) && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) R.push('off screen: ' + nm(e));
      if (e.children.length == 0 && e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(c.overflowX)) R.push('cut off: ' + nm(e));
      if (act && 'ontouchstart' in window && (r.height < 32 || r.width < 32)) R.push('small to touch ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': ' + nm(e));
      if (e.children.length == 0 && e.textContent.trim() && parseFloat(c.fontSize) < 11) R.push('tiny text ' + c.fontSize + ': ' + nm(e));
    }
    return [...new Set(R)].slice(0, 30);
  });
  const shot = async (n, ticks = 6) => { if (!fast) await E(`for(let i=0;i<${ticks};i++)tick(1/15);0`).catch(e => notes.push(n + ' tick: ' + e.message.slice(0, 120))); await sleep(fast ? 120 : 350); await settle(); await sleep(60); await p.screenshot({path: `${out}/${sz}-${n}.png`}); const c = await check(); notes.push('## ' + n, ...c); console.log('shot', sz, n) };
  const step = async (n, code, wait = 0, ticks) => { try { await E(code + ';0'); if (wait) await sleep(wait); await shot(n, ticks) } catch (e) { notes.push('FAILED ' + n + ': ' + e.message.split('\n')[0]); console.log('failed', n, e.message.split('\n')[0]) } };
  console.log('ready');
  const looks = await E(`Array.from({length:22},()=>randAp())`);
  if (want('friends') || want('home')) {
    const N = ['Mara', 'Tobin', 'Petra', 'Callum', 'Ines', 'Ruth', 'Dale', 'Noor', 'Silas', 'June', 'Hale', 'Wes', 'Marabelle Q', 'Tomas', 'Odette', 'Bram'];
    for (let i = 0; i < N.length; i++) { const c = await bot(i, N[i], looks[i]); c.send('acct', {op: 'stat', tok: c.tok, d: {n: 1, s: 1, k: 0, m: 0, t: 900, w: 1800, x: 2, mp: i % 5}, ach: {first_night: Date.now() - 864e5, survivor: Date.now()}}); bots.push(c) }
    const fc = await E(`ME.fc`); for (const i of [0, 3, 4, 8, 9, 12]) bots[i].send('fr', {op: 'add', fc}); await until(`FR.rin.length>=6`);
    await E(`(async()=>{for(const n of ['Mara','Callum','Ines','Silas','June','Marabelle Q']){const r=FR.rin.find(r=>r.name==n);r&&frAnswer(r,true)}})()`); await until(`FR.fr.length>=6`);
    bots[1].send('fr', {op: 'add', fc}); await E(`frAddFc(${JSON.stringify(bots[2].me.fc)},'Petra')`);
    await E(`store.set('recent',[{fc:${JSON.stringify(bots[5].me.fc)},name:'Ruth',ap:${JSON.stringify(looks[5])},at:Date.now()-36e5},{fc:${JSON.stringify(bots[6].me.fc)},name:'Dale',ap:${JSON.stringify(looks[6])},at:Date.now()-864e5}]);0`);
    for (const c of bots.slice(6)) c.ws.close(); await sleep(400); console.log('people', await E(`FR.fr.length`));
  }
  await E(`S.tut=1;ME.ap=cleanAp({...ME.ap,hat:1});saveAll();menuScene();show('menu')`); await shot('home', 20);
  if (want('play')) {
    await step('play', `openPlay()`, 600); await step('play-join', `playView('join')`); await step('play-open-empty', `playView('open')`, 700);
    await step('play-open', `openList([{code:'AAAA',name:'Night owls',host:'Bram',hfc:'BRAM22',n:3,max:8,cap:7,ph:'lobby',mode:'classic',map:0,mon:1,len:20,at:Date.now()-60e3},{code:'BBBB',name:'The long dark weekend',host:'Marabelle Q',hfc:'WWWW22',n:9,max:12,cap:11,ph:'night',mode:'hunt',map:2,mon:2,len:30,late:0,taken:9,places:12,at:Date.now()-4e6},{code:'QQ22',name:'',host:'Sam',n:1,max:8,cap:7,ph:'lobby',mode:'reach',map:1,mon:1,len:20,at:Date.now()}])`);
    await step('history', `playView('choose');$('bHist').click()`, 300); await E(`$('hist').hidden=true;0`);
    await step('create-ask', `show('play');playView('choose');$('cCreate').click()`, 500); await E(`typeof dlgClose=='function'&&DLG.on&&dlgClose();0`);
    if (want('friends')) { await step('who-joins', `askCreate();$('dlgB').querySelector('.vispick [data-v=s]').click();$('dlgR').querySelector('.big').click()`, 500); await step('who-picked', `[...document.querySelectorAll('.wjr')].slice(1,4).forEach(b=>b.click())`, 100); await step('who-except', `$('dlgB').querySelector('.wjt [data-v=ex]').click();[...document.querySelectorAll('.wjr')].slice(0,2).forEach(b=>b.click())`, 100); await E(`dlgClose();0`) }
  }
  if (want('setup') || want('lobby')) {
    await step('setup', `createGame(false);LB.stage=1;lobbyUI()`, 700, 10);
    if (want('setup')) {
      await step('setup-2', `(()=>{const o=[...document.querySelectorAll('#lobby *')].filter(e=>e.scrollHeight>e.clientHeight+40&&/auto|scroll/.test(getComputedStyle(e).overflowY)).sort((a,b)=>b.scrollHeight-a.scrollHeight)[0];if(o)o.scrollTop=o.clientHeight*.85})()`);
      await step('setup-adv', `$('bAdv').click()`, 300); await step('setup-adv-2', `$('advO').scrollTop=600;$('advO').parentElement.scrollTop=600`); await E(`$('bAdvX').click();0`);
      await step('setup-saved', `$('bPre').click()`, 300); await E(`DLG.on&&dlgClose&&dlgClose();0`).catch(() => 0);
    }
    await E(`$('bStage').click();0`); await sleep(400);
    await E(`LB.players.push(...${JSON.stringify(looks.slice(0, 4).map((ap, i) => ({id: 'x' + i, pid: 'x' + i, name: ['Mara', 'Tobin', 'Callum', 'Marabelle Q'][i], ap, role: 'eheh'[i], fc: 'MARA2' + (i + 2)})))});lobbyUI();0`);
    await step('lobby', `lobbyUI()`, 300, 14);
    await step('lobby-settings', `$('bLobbySet').click()`, 300); await step('lobby-adv', `$('bSumAdv').click()`, 300); await E(`$('bAdvBack').click();$('bSetX').click();0`);
    await step('lobby-loadouts', `$('bLobLoad').click()`, 300); await E(`$('bLobLoX').click();0`);
    await step('lobby-invite', `$('bInv').click()`, 400); await E(`DLG.on&&dlgClose();$('fr').hidden||frClose(true);0`).catch(() => 0);
    await step('lobby-leave', `$('bLeave').click()`, 300); await E(`DLG.on&&dlgClose();0`).catch(() => 0);
    await E(`lobbyLeave();toMenu();0`).catch(() => 0); await sleep(300);
  }
  if (want('friends')) {
    await until(`FR.got&&FR.fr.length==6`); await step('friends', `frOpen()`, 1800); await step('friends-more', `frMore(FR.fr[0])`, 200); await E(`dlgClose();0`);
    await E(`$('frTD').click();0`); await until(`PROF.dir&&PROF.dir.L.length>0`); await sleep(1500); await shot('find');
    await E(`$('frQ').value='ma';$('frQ').oninput();0`); await until(`PROF.dir&&PROF.dir.q=='ma'`); await sleep(700); await shot('find-search');
    await E(`$('frQX').click();profOpen({id:${JSON.stringify(bots[0].me.id)}});0`); await until(`PROF.p&&!PROF.p.stub`); await sleep(1500); await shot('profile-friend');
    await E(`$('frTM').click();0`); await until(`PROF.p&&!PROF.p.stub&&!PROF.p.local`); await sleep(1500); await shot('profile-me'); await step('profile-me-2', `$('frV3').scrollTop=700;$('frV3').querySelector('.pfi')&&($('frV3').querySelector('.pfi').scrollTop=700)`);
    await E(`frClose(true);0`);
    await step('chat', `chpShow('dm',FR.fr[0].id)`, 400); await E(`chpClose();0`).catch(() => 0);
  }
  if (want('cust')) {
    await E(`toMenu();0`).catch(() => 0);
    await E(`openCust();0`); await sleep(700); const T = await E(`[...$('ctabs').querySelectorAll('[role=tab]')].map(b=>b.dataset.v||b.dataset.k||b.dataset.t||b.id||b.textContent.trim())`);
    notes.push('cust tabs: ' + T.join(', ')); await shot('cust', 14);
    for (let i = 0; i < T.length; i++) await step('cust-' + (i + 1) + '-' + String(T[i]).replace(/\W/g, '').slice(0, 12), `$('ctabs').querySelectorAll('[role=tab]')[${i}].click()`, 300, 12);
    await step('cust-menu', `$('bMore').click()`, 200); await step('cust-quick', `$('bDice').click()`, 500); await E(`DLG.on&&dlgClose();0`).catch(() => 0);
    await E(`toMenu();0`).catch(() => 0);
  }
  if (want('set')) { const T = await E(`setTabs().map(t=>t[0])`); for (const t of T) await step('set-' + t, `openSet(${JSON.stringify(t)})`, 200, 1); await E(`$('bDone').click();0`) }
  if (want('ctl')) { /* the lists of Settings, Controls, and further down the long tabs */
    for (const c of ['gen', 'touch', 'kb', 'pad']) { await step('ctl-' + c, `ctlTab='${c}';CTLM.open={touch:1,kb:1,pad:1};openSet('controls')`, 200, 1); if (c != 'gen') { await step('ctl-' + c + '2', `$('pane').scrollTop=$('pane').clientHeight*1.6`, 100, 1) } }
    await step('ctl-jobs', `ctlTab='kb';JUI.open={use:1};openSet('controls');$('pane').querySelector('.jobs').scrollIntoView({block:'center'})`, 200, 1);
    for (const t of ['graphics', 'voice', 'account', 'access']) await step('ctl-' + t + '2', `openSet('${t}');$('pane').scrollTop=1e4`, 200, 1);
    await E(`JUI.open={};CTLM.open={};ctlTab=null;$('bDone').click();0`);
  }
  if (want('misc')) {
    await step('ach', `achOpen()`, 500, 1); await E(`$('ach').hidden=true;0`); await step('news', `newsOpen()`, 500, 1); await E(`$('news').hidden=true;0`); await step('more', `moreOpen()`, 500, 1); await E(`$('more').hidden=true;0`);
    await step('share', `$('bShare').click()`, 400, 1); await E(`DLG.on&&dlgClose();0`).catch(() => 0); await step('how', `openHow(0)`, 300, 1); await step('how2', `$('hwK').scrollTop=1e4`, 100, 1); await step('howm', `howDraw.side=true;howDraw()`, 100, 1);
    for (const d of ['kb', 'pad', 'touch']) await step('how-' + d, `howDraw.side=false;DEV='${d}';howDraw()`, 100, 1); await step('how1', `DEV=TOUCH?'touch':'kb';openHow(1)`, 200, 1); await E(`openHow.f=0;$('how').hidden=true;paused=false;0`);
    await step('pause', `G.setup={code:'ABCD',open:false};pauseCode();show('pause')`, 200, 0); await step('wait', `show('wait');$('wt').textContent='Joining';$('wi').textContent='One moment.'`, 200, 0);
    await step('line', `show('line');$('lnPos').textContent=12;$('lnOf').textContent='of 31 in line';$('lnEst').textContent='about 4 min'`, 200, 0);
    await step('age', `show('warn');ageStep('ask')`, 200, 0); await step('age2', `ageStep('sure')`, 200, 0); await step('age3', `ageStep('parent')`, 200, 0);
  }
} catch (e) { errs.push(e.stack.split('\n').slice(0, 3).join(' ')) }
for (const c of bots) try { c.ws.close() } catch (e) {}
await b.close(); srv.kill(); if (fast) rmSync(gameRoot, {recursive: true, force: true});
writeFileSync(`${out}/${sz}${only ? '-' + only.join('_') : ''}.txt`, [...notes, 'ERRORS', ...errs].join('\n')); console.log(errs.length ? 'errors: ' + errs.slice(0, 6).join('\n') : 'no page errors');
