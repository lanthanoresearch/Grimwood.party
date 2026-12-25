// Every way into a game, with real browsers against server/server.js: the open list, the public game, a friend's open
// game, a friend's private game, an invite, a link, a link without a code, a code typed by hand. A game that needs no
// code never shows the code screen, not for one moment (every change of the screen is watched); one that needs it does.
// Usage: node scripts/test-join-ways.mjs [outDir] [only=list,public,friend,private,invite,link,nolink,code,gone]   (after build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const {chromium} = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-join-ways'); mkdirSync(out, {recursive: true});
const only = arg('only', '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);
const root = resolve(new URL('..', import.meta.url).pathname), port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const sleep = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
let fails = 0; const ok = (c, what) => { if (c) log('ok  ', what); else { fails++; log('FAIL', what) } };
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-jw-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
for (let i = 0; i < 150 && !slog.includes('server on'); i++) await sleep(100);
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const DRIVE = `(function drive(){const t=performance.now();try{if(G.phase!='menu'&&G.phase!='res'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(.05)}}catch(e){console.error(e.stack||e)}setTimeout(drive,max(60,2*(performance.now()-t)))})()`;
/* which screens showed: every change of a "hidden" anywhere is looked at the moment it happens */
const WATCH = `window.__seen=[];{const look=()=>{const v=$('play').hidden?null:['pChoose','pJoin','pOpen','pGo'].find(i=>!$(i).hidden);const s=!$('load').hidden?'load':v||['menu','lobby'].find(i=>!$(i).hidden)||'night';if(__seen[__seen.length-1]!=s)__seen.push(s)};new MutationObserver(look).observe(document.body,{attributes:true,attributeFilter:['hidden'],subtree:true});{const p0=playView;playView=v=>{p0(v);look()}}look()}`;
async function player(name, opt, q = '') {
  const ctx = opt.ctx || await b.newContext(opt), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|AudioContext/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(n => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)); localStorage.setItem('gw_warnOK', 'true') } catch (e) {} }, name);
  await p.goto(url + q, {timeout: 240000});
  await p.waitForFunction(() => window.__E, null, {timeout: 240000});
  await p.evaluate(s => window.__E(s), WATCH);
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`S.tut=1;0`); await E(DRIVE);
  const until = async (x, what, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await E(x)) return true } catch (e) {} await p.waitForTimeout(150) } ok(false, name + ': ' + what + ' (timed out) ' + await E(`JSON.stringify({ph:G.phase,host:LB.host,code:LB.code,in:LB.in,j:LB.joining,jn:$('jn').textContent,seen:__seen})`)); return false };
  await until(`Net.kind=='online'&&ACCT.ready&&/^[A-Z0-9]{6}$/.test(ME.fc)`, 'online', 90000);
  return {p, E, until, name, ctx};
}
const shot = async (P, n) => { await sleep(350); await P.p.screenshot({path: `${out}/${n}.png`, timeout: 90000}).catch(e => log('no shot', n)) };
const home = P => P.E(`(()=>{if(DLG.on)dlgClose(true);joinStop();if(G.phase!='menu')toMenu();else if(!$('lobby').hidden)lobbyLeave();show('menu');GOV.been.clear();store.del('party');__seen.length=0})()`);
const clean = async (P, how) => { const s = await P.E(`__seen.join(' > ')`); ok(!/pJoin/.test(s), how + ': no code screen (' + s + ')') };
try {
  const A = await player('Ada', {viewport: {width: 1280, height: 720}});
  let B = await player('Bram', {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true});
  ok(await B.E(`!$('bQuick')&&!/open woods|public game/i.test($('menu').textContent)`), 'the main menu has no public game on it'); await sleep(2500); await shot(B, '00-menu');
  const open = async (o, name) => { await A.E(`(()=>{if(G.phase!='menu')toMenu();SET.open=${o};SET.name=${JSON.stringify(name)};SET.max=6;SET.mode='classic';SET.who='ai';SET.fill=false;hostGame(0)})()`); await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)`, 'Ada has a code'); await sleep(500); return A.E('LB.code') };
  const slow = `if(!window.__s0){window.__s0=joinAsk;joinAsk=c=>setTimeout(()=>__s0(c),1200)}0`;   // hold the ask a moment, to see the screen
  let code = await open(true, 'Late night run');
  if (want('list')) {
    await home(B); await B.E(`$('bPlay').click();$('cOpen').click()`); await B.until(`$('olist').querySelector('[data-code="${code}"]')`, 'the open game is in the list'); await shot(B, '01-list');
    await B.E(`${slow};$('olist').querySelector('[data-code="${code}"]').click()`); await shot(B, '02-going-in');
    ok(await B.E(`$('goT').textContent`) == 'Late night run', 'the way in says which game'); await B.until(`!$('lobby').hidden&&LB.in`, 'in from the list'); await clean(B, 'list');
  }
  if (want('friend') || want('private') || want('invite')) {
    await B.E(`frAddFc('${await A.E('ME.fc')}','Ada')`); await A.until(`FR.rin.length`, 'the friend request'); await A.E(`frAnswer(FR.rin[0],true)`); await B.until(`FR.fr.some(f=>f.name=='Ada')`, 'friends');
  }
  if (want('friend')) {
    await home(B); await B.until(`FR.fr[0].code=='${code}'&&FR.fr[0].g&&FR.fr[0].g.open`, 'Ada\'s open game shows');
    await B.E(`frOpen()`); await B.until(`$('frL').querySelector('[data-k^=j]')`, 'Join on Ada'); await B.E(`$('frL').querySelector('[data-k^=j]').click()`);
    await B.until(`!$('lobby').hidden&&LB.in`, 'in through a friend'); await clean(B, 'friend, open game');
  }
  if (want('gone')) {
    await home(B); await B.E(`LB.peek=null;joinCode('ZZZ9')`); await B.until(`/not there/.test($('jn').textContent)`, 'a game that is gone says so'); await shot(B, '03-gone'); await clean(B, 'gone');
    await B.E(`$('bGoL').click()`); ok(await B.E(`!$('pOpen').hidden`), 'and Open games is one tap away');
  }
  if (want('private') || want('invite') || want('code')) code = await open(false, 'Friends only');
  if (want('private')) {
    await home(B); await B.until(`FR.fr[0].code=='${code}'&&FR.fr[0].g&&!FR.fr[0].g.open`, 'Ada\'s private game shows');
    await B.E(`$('bPlay').click();$('cOpen').click()`); await B.until(`$('olist').querySelector('.lock')`, 'it is in the list with a lock'); await shot(B, '04-list-locked');
    await B.E(`$('olist').querySelector('.lock').click()`); await B.until(`!$('pJoin').hidden&&$('codeIn').value==''&&/needs its code/.test($('jn').textContent)`, 'a friend\'s private game asks for the code'); await shot(B, '05-needs-code');
    await B.p.fill('#codeIn', code.toLowerCase()); await B.until(`LB.peek&&LB.peek.code=='${code}'`, 'the code is checked'); await shot(B, '06-code-typed');
    await B.E(`$('bJoin').click()`); await B.until(`!$('lobby').hidden&&LB.in`, 'in with the code');
  }
  if (want('invite')) {
    await home(B); await A.E(`FR.invTo={};frInvite(FR.fr[0])`); await B.until(`NC.list.some(n=>n.id.startsWith('inv'))`, 'the invite arrives');
    await B.E(`(()=>{const n=NC.list.find(n=>n.id.startsWith('inv'));[...n.el.querySelectorAll('button')].find(b=>b.textContent=='Join').click()})()`);
    await B.until(`!$('lobby').hidden&&LB.in`, 'in through an invite, private game'); await clean(B, 'invite');
  }
  if (want('code')) {
    await home(B); await B.E(`$('bPlay').click();$('cJoin').click()`); await B.p.fill('#codeIn', code); await B.E(`$('bJoin').click()`);
    await B.until(`!$('lobby').hidden&&LB.in`, 'in with a typed code'); ok(!/pGo/.test(await B.E(`__seen.join()`)), 'typed: the code screen stays until you are in');
  }
  if (want('link') || want('nolink')) {
    const ctx = B.ctx; await B.p.close(); await sleep(500);
    if (want('link')) { B = await player('Bram', {ctx}, '?join=' + code); await B.until(`!$('lobby').hidden&&LB.in`, 'in through a link'); await clean(B, 'link'); await home(B); await B.p.close(); await sleep(500) }
    if (want('nolink')) { B = await player('Bram', {ctx}, '?join='); await B.until(`!$('pJoin').hidden`, 'a link without its code asks for the code'); await shot(B, '07-link-no-code') }
  }
  if (want('public')) {
    await home(A); await home(B); await sleep(500);
    await A.E(`$('bPlay').click();$('cPub').click();$('pRole').querySelector('[data-v=h]').click()`); await A.until(`G.phase=='play'`, 'the public game, opened by the first', 120000); await clean(A, 'public, first in'); ok(!/lobby/.test(await A.E(`__seen.join()`)), 'and no setup screen either');
    await sleep(1500); await B.E(`$('bPlay').click()`); await shot(B, '08-play');
    await B.E(`$('cPub').click();$('pRole').querySelector('[data-v=h]').click()`); await B.until(`G.phase=='play'&&LB.code==${JSON.stringify(await A.E('LB.code'))}`, 'the public game, second in', 120000); await clean(B, 'public');
  }
} catch (e) { fails++; log('FAIL exception', e.stack || e) }
for (const e of errs) { fails++; log('FAIL', e) }
await b.close(); srv.kill();
log(fails ? fails + ' failed' : 'join ways ok'); process.exit(fails ? 1 : 0);
