// Loadouts that come on by themselves, on the screen (docs/work/auto-loadout.md): saying when in Customize with the mouse, a
// finger, keys and a controller; alone; a host with somebody who joins, over the real server. On a computer and a phone both
// ways up: nothing cut off, nothing too small. The rules are in test-auto-loadout. The woods are not drawn (lib-nav).
// Usage: node scripts/test-auto-loadout-ui.mjs [size=desk|side|up] [shots=dir]     (needs: node scripts/build.mjs; cd server && npm install)
import {mkdirSync, mkdtempSync, writeFileSync, readFileSync, readdirSync, symlinkSync, rmSync} from 'node:fs';
import {resolve, join} from 'node:path'; import {tmpdir} from 'node:os'; import {spawn} from 'node:child_process';
import {navBoot, PAD} from './lib-nav.mjs';
const root = resolve(new URL('..', import.meta.url).pathname), arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1), shots = arg('shots'), only = arg('size');
let fails = 0; const ok = (c, what, x) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (!c && x !== undefined ? ' ' + JSON.stringify(x) : '')); if (!c) fails++ }, sleep = ms => new Promise(r => setTimeout(r, ms));
if (shots) mkdirSync(shots, {recursive: true});
const game = mkdtempSync(join(tmpdir(), 'gw-al-')); for (const f of readdirSync(root)) if (f != 'index.html' && f != '.git') symlinkSync(join(root, f), join(game, f));
writeFileSync(join(game, 'index.html'), readFileSync(join(root, 'index.html'), 'utf8').replace('await buildAssets(tick)', 'await 0'));
const port = 30000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: game, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-al-d-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d); for (let i = 0; i < 100 && !slog.includes('server on'); i++) await sleep(100);
const los = (on = {}) => [['l1', 'Everyday', 'moon', {st: 1}], ['l2', 'Cold gear', 'snow', {st: 2, ol: 8}], ['l3', 'The big hunter', 'mark', {st: 3}]].map(([id, name, ic, ap]) => ({id, name, ic, ap, ...(on[id] ? {on: on[id]} : {})}));
const store = (name, on) => ({name, loadouts: los(on), loadout: 'l1', person: {h: 0}});
const J = async (g, s) => JSON.parse(await g.E(`JSON.stringify((()=>{${s}})())`));
const until = async (g, x, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await g.E(x)) return true; await sleep(100) } return false };
/* words cut off, buttons off the screen or too small, in what is open */
const fit = (g, sel) => J(g, `const R=[],T=TOUCH?38:34;for(const e of document.querySelectorAll('${sel} button, ${sel} small, ${sel} span, ${sel} b, ${sel} p')){const r=e.getBoundingClientRect();if(!r.width||!r.height)continue;
  if(e.scrollWidth>e.clientWidth+1&&!e.children.length&&getComputedStyle(e).display!='inline')R.push('cut off: '+e.textContent);if(r.left<-1||r.right>innerWidth+1)R.push('off the side: '+e.textContent);if(e.tagName=='BUTTON'&&r.height<T)R.push('small '+Math.round(r.height)+': '+e.textContent)}return R`);
const shot = async (g, n) => { if (shots) { await sleep(150); await g.p.screenshot({path: join(shots, n + '.png')}) } };
let browser = null; const all = [];
const boot = async (size, name, on) => { const [w, h, touch] = {desk: [1440, 810, false], side: [844, 390, true], up: [390, 844, true]}[size]; const g = await navBoot({w, h, touch, url, browser, store: store(name, on)}); browser = g.b; all.push(g); await g.p.addStyleTag({content: '#nc,#achT{visibility:hidden!important}'}); await until(g, `Net.kind=='online'`); return g };
try {
for (const size of ['desk', 'side', 'up'].filter(s => !only || s == only)) {
  console.log('--- ' + size);
  /* (a name is one person's: another one for each size) */ const g = await boot(size, 'Ada ' + size), press = s => size == 'desk' ? g.p.click(s) : g.p.tap(s);
  /* ---------- Customize ---------- */
  await g.E(`openCust('top');0`); await press('#loBtn'); await shot(g, size + '-1-list');
  ok(await g.E(`[...document.querySelectorAll('.loWhenV')].map(e=>e.textContent).join()`) == 'Never,Never,Never', 'each loadout says when it comes on: never, to begin with');
  let bad = await fit(g, '#loPop'); ok(!bad.length, 'everything in the list fits', bad);
  await press('#loWhen-l2'); await press('#loW-l2-sea1'); await press('#loWhen-l3'); await press('#loW-l3-hunt'); await press('#loW-l3-reach');
  ok(await g.E(`document.querySelector('#loW-l3-sea1 small').textContent`) == 'Cold gear', 'a season somebody else has says whose it is'); await shot(g, size + '-2-open');
  bad = await fit(g, '#loPop'); ok(!bad.length, 'everything fits with it open', bad);
  await press('#loW-l3-sea1'); ok((await J(g, `return [document.querySelector('.loWs').textContent,$('loWhen-l2').children[1].textContent,$('loWhen-l3').children[1].textContent,!$('bCSave').disabled]`)).join('|') == 'Winter moved here from Cold gear.|Never|Winter, Hunt the monster, Escape|true', 'pressed there it moves, and says so', await J(g, `return [document.querySelector('.loWs').textContent,$('loWhen-l2').children[1].textContent,$('loWhen-l3').children[1].textContent]`));
  await shot(g, size + '-3-moved');
  if (size == 'desk') {   // keys, then a controller
    await g.p.keyboard.press('Shift+Tab'); await g.p.keyboard.press('Space'); ok((await J(g, `return ME.loadouts[2].on`)).join() == 'hunt,reach,sea0,sea1', 'with the keys', await J(g, `return [ME.loadouts[2].on,document.activeElement.id]`));
    await g.pad(PAD.A); ok((await J(g, `return ME.loadouts[2].on`)).join() == 'hunt,reach,sea1', 'with the controller', await J(g, `return [ME.loadouts[2].on,document.activeElement.id]`));
    await g.pad(PAD.Right); await g.pad(PAD.Down); ok(await g.E(`document.activeElement.classList.contains('loWb')`), 'and it goes from one to the next', await g.E(`document.activeElement.id`));
  }
  await g.E(`loGive(ME.loadouts,'l2','sea1');loPopClose();0`); await press('#bCSave'); await g.E(`closeCust();0`);
  ok(JSON.stringify(await J(g, `return JSON.parse(localStorage.gw_loadouts).map(l=>l.on||0)`)) == '[0,["sea1"],["hunt","reach"]]', 'kept with Save');
  /* ---------- alone ---------- */
  await g.E(`hostGame(1);SET.opt=seaPick(SET.opt,0);SET.mode='classic';svL();0`); ok(await g.E(`$('loadRow').hidden`), 'alone in summer nothing is said');
  await shot(g, size + '-4-alone-summer'); await g.E(`SET.opt=seaPick(SET.opt,1);svL();0`); await shot(g, size + '-5-alone-winter');
  ok(await g.E(`$('bLobLoad').textContent`) == 'Cold gearFor Winter' && await g.p.isVisible('#bLobLoad'), 'alone in winter it says which one came on', await g.E(`$('bLobLoad').textContent`));
  bad = await fit(g, '#loadRow'); ok(!bad.length, 'and it fits', bad);
  await press('#bLobLoad'); await shot(g, size + '-6-pick'); await press('#lobLoList .lobcard:first-child .lobpick'); ok(await g.E(`$('bLobLoad').textContent+lobPopOn()`) == 'Everyday', 'another one by hand', await g.E(`$('bLobLoad').textContent+lobPopOn()`));
  await g.E(`lobbyLeave();toMenu();0`);
  /* ---------- a host and somebody who joins ---------- */
  await g.E(`SET.mode='classic';SET.fill=false;saveSet();hostGame(0,false,'');0`); await until(g, `LB.code`); await g.E(`LB.locked=1;pushLobby();lobbyUI();0`);
  const j = await boot(size, 'Bea ' + size, {l3: ['hunt'], l2: ['sea1']}), code = await g.E('LB.code');
  await j.E(`window.__sent=[];{const s=Net.send;Net.send=function(t,...a){__sent.push(t);return s.call(this,t,...a)}}window.__ring=[];{const s=lobDress;lobDress=(h,ap,sig)=>{if(h===G.ents[1])__ring.push(ap.st);s(h,ap,sig)}}joinCode('${code}');0`);
  ok(await until(j, `!$('lobby').hidden&&LB.players.length==2`) && await until(g, `(LB.players.find(p=>/^Bea/.test(p.name))||{}).load=='Cold gear'`), 'somebody comes into a winter lobby and everybody sees them dressed for it', await J(g, `return LB.players.map(p=>[p.name,p.load])`));
  ok((await J(j, `return [$('bLobLoad').textContent,__ring.join(),__sent.filter(t=>t=='load').length]`)).join('|') == 'Cold gearFor Winter|2|0', 'dressed once, nothing to change', await J(j, `return [$('bLobLoad').textContent,__ring,__sent]`));
  bad = await fit(j, '#loadRow'); ok(!bad.length, 'your bar fits', bad); await shot(j, size + '-7-lobby');
  await g.E(`SET.mode='hunt';svL();0`); ok(await until(g, `LB.players.find(p=>/^Bea/.test(p.name)).load=='The big hunter'`), 'the host makes it a hunt: the hunter comes on');
  await sleep(3500); ok((await J(j, `return [$('bLobLoad').textContent,__ring.join(),__sent.filter(t=>t=='load').length]`)).join('|') == 'The big hunterFor Hunt the monster|2,3|1', 'changed once in the ring, told once', await J(j, `return [$('bLobLoad').textContent,__ring,__sent]`));
  await shot(j, size + '-8-lobby-hunt'); bad = await fit(j, '#loadRow'); ok(!bad.length, 'your bar fits', bad);
  await (size == 'desk' ? j.p.click('#bLobLoad') : j.p.tap('#bLobLoad')); await shot(j, size + '-9-lobby-pick'); bad = await fit(j, '#lobLo'); ok(!bad.length, 'the list fits', bad); await j.E(`lobPop('');0`);
  if (size == 'desk') {   // the first one into the public game: never saw a lobby, so it is said as the night begins
    await g.E(`lobbyLeave();toMenu();{const m=pubGame(pubStartAt(pubTime()).n).mode;for(const l of ME.loadouts)delete l.on;loGive(ME.loadouts,'l3',m);lookSave()}openPlay();pubFind();0`);
    ok(await until(g, `G.phase=='cut'&&G.me`, 90000) && (await J(g, `$('toast').hidden=true;modeIntro();return [G.me.ap.st,$('toast').hidden,$('toast').textContent]`)).join('|').startsWith('3|false|The big hunter is on for '), 'the first into the public game: dressed for it, and told once', await J(g, `return [G.phase,G.me&&G.me.ap.st,$('toast').hidden,$('toast').textContent]`));
  }
  for (const q of [g, j]) { ok(!q.errs.filter(e => !/WebSocket|ERR_|favicon/.test(e)).length, 'no page errors', q.errs.slice(0, 3)); await q.p.context().close() }
}
} catch (e) { ok(false, e.stack.split('\n').slice(0, 4).join(' ')); if (shots) for (const [i, g] of all.entries()) await g.p.screenshot({path: join(shots, 'failed-' + i + '.png')}).catch(() => 0) }
await browser?.close(); srv.kill(); rmSync(game, {recursive: true, force: true});
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
