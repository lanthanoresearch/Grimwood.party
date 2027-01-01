// What you hear about each friend, and quiet hours (owner msg 126): the server's clock in several time zones, over midnight and over
// the change to summer time; pushes that go out and that do not; a page and data from before; then the page: the three choices on a
// friend (also with keys), Settings, no sound in the quiet hours, and that a friend is never told.
// Usage: node scripts/test-quiet-hours.mjs [outDir for pictures]     Needs: node scripts/build.mjs; cd server && npm ci
import {createRequire} from 'node:module'; import {mkdtempSync, writeFileSync, mkdirSync} from 'node:fs'; import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os'; import {spawn} from 'node:child_process'; import http from 'node:http'; import {createECDH, randomBytes} from 'node:crypto';
import {navBoot} from './lib-nav.mjs';
const root = resolve(new URL('..', import.meta.url).pathname), WebSocket = createRequire(join(root, 'server/package.json'))('ws'), out = process.argv[2];
let fails = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' :: ' + JSON.stringify(x))); if (!c) fails++ };
const sleep = ms => new Promise(r => setTimeout(r, ms)), DATA = mkdtempSync(join(tmpdir(), 'gw-quiet-'));
/* 1. the clock, as the server reads it */
{ const {makeSocial} = await import('../server/social.js');
  const S = await makeSocial({DATA: mkdtempSync(join(tmpdir(), 'gw-quiet-')), send() {}, log() {}, txt: t => String(t || ''), clip: v => v, wss: {clients: new Set()}, gameOf: () => null});
  const Q = (tz, a, b, of) => ({qh: {on: 1, a, b, tz, of}}), at = s => Date.parse(s), q = (...x) => S.quietIn(...x);
  const night = [1320, 480];   // 10 PM to 8 AM
  ok(q(Q('America/Chicago', ...night), at('2026-01-10T03:59:00Z')) === 60 && q(Q('America/Chicago', ...night), at('2026-01-10T04:00:00Z')) === 0, 'Chicago: it begins at ten in the evening there (a minute before: 60 seconds to go)');
  ok(q(Q('America/Chicago', ...night), at('2026-01-10T13:59:00Z')) === 0 && q(Q('America/Chicago', ...night), at('2026-01-10T14:00:00Z')) > 0, '... goes over midnight and ends at eight');
  ok(q(Q('Asia/Kolkata', ...night), at('2026-01-10T16:30:00Z')) === 0 && q(Q('Asia/Kolkata', ...night), at('2026-01-10T16:29:00Z')) === 60, 'Kolkata (a half hour zone) at its own ten');
  /* 8 March 2026: the clocks go forward in Chicago; eight in the morning is 13:00 UTC from then on */
  ok(q(Q('America/Chicago', ...night), at('2026-03-07T13:30:00Z')) === 0 && q(Q('America/Chicago', ...night), at('2026-03-08T13:30:00Z')) > 0, 'the day summer time starts: by the clock on the wall');
  ok(q(Q('America/Chicago', ...night), at('2026-10-31T13:30:00Z')) > 0 && q(Q('America/Chicago', ...night), at('2026-11-01T13:30:00Z')) === 0, 'the day it ends too');
  ok(q(Q('', ...night, 360), at('2026-01-10T04:00:00Z')) === 0 && q(Q('', ...night, 360), at('2026-01-10T03:00:00Z')) === 3600, 'a zone the server does not know: by its distance from UTC');
  ok(q(Q('Europe/Berlin', 540, 540), at('2026-01-10T08:00:00Z')) === Infinity && q({}) === Infinity && q({qh: {...Q('Europe/Berlin', 0, 1439).qh, on: 0}}) === Infinity, 'from and to the same, none, or switched off: never quiet'); }
/* 2. a server, a push service, and people */
const pushed = [], ps = http.createServer((q, r) => { q.resume(); q.on('end', () => { pushed.push({to: q.url.slice(1), ttl: +q.headers.ttl}); r.writeHead(201).end() }) }); await new Promise(r => ps.listen(0, '127.0.0.1', r));
const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
/* an account from before: no oi, no qh, one friend muted the old way */
const {createHash} = await import('node:crypto'), H = s => createHash('sha256').update(s).digest('hex');
writeFileSync(join(DATA, 'accounts.json'), JSON.stringify({byId: {uold: {id: 'uold', name: 'Oldie', toks: {[H('old-token-1')]: 1}, fr: {ufay: 1}, mute: {ufay: 1}, np: {inv: 1}}, ufay: {id: 'ufay', name: 'Fay', toks: {[H('fay-token-1')]: 1}, fr: {uold: 1}}}}));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: port, BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA, GW_PUSH_TEST: '1', GW_BOOT_QUIET_MS: '0'}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d); for (let i = 0; i < 100 && !slog.includes('server on'); i++) await sleep(100);
async function dev(id, name, tok) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = []; await new Promise(r => ws.on('open', r)); ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {ws, got, send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})), fr: (op, o = {}) => c.send('fr', {op, ...o}),
    async wait(t, f = () => true, ms = 3000) { for (const t0 = Date.now(); Date.now() - t0 < ms;) { const m = got.find(m => m.t == t && f(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(15) } return null }};
  c.send('ping', {c: 1}); await c.wait('pong'); c.send('acct', {op: 'hello', tok, name}); const m = await c.wait('acct', m => m.op == 'hello'); c.me = m && m.me; c.tok = m && (m.tok || tok); return c;
}
const sub = p => { const e = createECDH('prime256v1'); e.generateKeys(); return {endpoint: `http://127.0.0.1:${ps.address().port}/${p}`, keys: {p256dh: e.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url')}} };
const rings = async (ms = 900) => { await sleep(ms); return pushed.splice(0) };
let N;
try {
  const old = await dev('o', 'Oldie', 'old-token-1'); old.fr('list'); const l = await old.wait('fr', m => m.op == 'list');
  ok(l && l.fr[0].mute === 1 && l.fr[0].oi === 0, 'an account from before: who was muted still is', l && l.fr[0]); old.ws.close();
  /* Dora has the game closed (a hidden page); Bram asks her in, again and again */
  const D = await dev('d', 'Dora'), B = await dev('b', 'Bram'); B.fr('add', {fc: D.me.fc}); await D.wait('fr', m => m.op == 'req'); D.fr('ok', {id: B.me.id}); await D.wait('fr', m => m.op == 'ok');
  D.fr('sub', {sub: sub('dora')}); await D.wait('fr', m => m.op == 'sub'); D.fr('here', {st: '', vis: 0}); pushed.length = 0;
  let nr = 0; const game = async () => { const code = 'QH' + String.fromCharCode(65 + nr) + 'K'; nr++; B.send('hi', {code, host: 1}); await sleep(120); B.send('lob', {code, P: [{id: 'b', name: 'Bram', role: 'h'}], cfg: {ppl: 4, open: 0, mon: 1, len: 20, opt: {}}, ph: 'lobby'}); await sleep(250); return code };
  const invite = async code => { B.got.length = 0; B.fr('inv', {id: D.me.id, code}); const r = await B.wait('fr', m => m.op == 'inv'); return r };
  const leave = async code => { B.send('bye', {code}); await sleep(150) };
  let c = await game(); let r = await rings(), i = await invite(c), r2 = await rings();
  ok(i && i.ok && r.length == 1 && r2.length == 1, 'told everything: going into a game rings, and an invite', [i, r, r2]); await leave(c);
  D.fr('mute', {id: B.me.id, v: 2}); const up = await D.wait('fr', m => m.op == 'up' && m.f.oi); ok(up && up.f.oi === 1 && up.f.mute === 0, 'only invites: a page from before sees a friend who is not muted'); await sleep(200);
  ok(!B.got.some(m => JSON.stringify(m).includes('"oi":1')), 'and the friend is not told');
  c = await game(); r = await rings(); await B.fr('uninv', {id: D.me.id, code: c}); await sleep(100); i = await invite(c); r2 = await rings();
  ok(!r.length && i.ok && r2.length == 1, 'only invites: going into a game does not ring, the invite does', [r, i, r2]);
  /* quiet hours now, by a clock far from this machine's; and what a page from before sends leaves them alone */
  const nowIn = tz => { const [h, m] = new Intl.DateTimeFormat('en-GB', {timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(new Date()).split(':').map(Number); return h * 60 + m }, TZ = 'Pacific/Auckland', m0 = nowIn(TZ), at = d => (m0 + d + 1440) % 1440;
  const again = async () => { B.fr('uninv', {id: D.me.id, code: c}); await sleep(100); const i = await invite(c); return [i && i.ok, await rings()] };
  D.fr('mute', {id: B.me.id, v: 0}); D.fr('np', {np: {inv: 1, req: 1, play: 1, on: 1, q: {on: 1, a: at(-60), b: at(60), tz: TZ, of: 0}}}); await D.wait('fr', m => m.op == 'np');
  let [k, R] = await again(); ok(k && !R.length, 'quiet hours: the invite arrives and nothing rings', R);
  const E1 = await dev('e', 'Edda'); E1.fr('add', {fc: D.me.fc}); await E1.wait('fr', m => m.op == 'add'); ok(!(await rings()).length, '... nor does a request');
  D.fr('np', {np: {inv: 1, req: 1, play: 1, on: 1}}); await D.wait('fr', m => m.op == 'np'); [k, R] = await again(); ok(k && !R.length, 'a page from before says nothing of them: they stay', R);
  D.fr('np', {np: {q: {on: 1, a: at(5), b: at(60), tz: TZ, of: 0}}}); await D.wait('fr', m => m.op == 'np'); [k, R] = await again(); ok(k && R.length == 1 && R[0].ttl <= 300, 'five minutes before: it rings, and is not kept longer than until they begin', R);
  D.fr('np', {np: {q: {on: 'x', a: 'nonsense', b: 9e9, tz: '../../etc', of: 'x'}}}); ok(!!(await D.wait('fr', m => m.op == 'np')), 'nonsense does no harm');
  D.fr('mute', {id: B.me.id, v: 1}); await sleep(100); D.fr('np', {np: {q: {on: 0}}}); await D.wait('fr', m => m.op == 'np'); [k, R] = await again(); ok(k && !R.length, 'nothing: not even an invite rings', R);
  /* 3. the page */
  if (out) mkdirSync(out, {recursive: true});
  N = await navBoot({w: 390, h: 844, touch: true, url, store: {name: 'Ada'}}); const {p, E} = N, until = async (x, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await E(x).catch(() => 0)) return true; await sleep(100) } return false };
  const pic = async (n, w, h) => { if (!out) return; if (w) { await p.setViewportSize({width: w, height: h}); await sleep(250) } await p.screenshot({path: `${out}/${n}.png`}) };
  ok(await until(`Net.kind=='online'&&ACCT.ready&&!!ME.fc`, 30000), 'the page is signed in');
  const fc = await E('ME.fc'); for (const x of [B, E1, D]) x.fr('add', {fc}); await until('FR.rin.length==3'); await E(`FR.rin.slice().forEach(r=>frAnswer(r,true));0`); ok(await until('FR.fr.length==3'), 'three friends');
  await E(`FR.t0=0;frOpen();[...document.querySelectorAll('.frr [data-k^=m]')].find(b=>b.dataset.k=='m'+FR.fr.find(f=>f.name=='Bram').id).click();0`); await pic('up-more');
  await p.tap('.actl button:has-text("What you hear")'); await sleep(200); ok(await E(`document.querySelectorAll('.hearl button').length==3&&document.querySelector('.hearl [aria-pressed=true]').dataset.v=='all'`), 'the dots of a friend: three choices, everything is on'); await pic('up-ask'); await pic('side-ask', 844, 390); await pic('desk-ask', 1280, 720); await p.setViewportSize({width: 390, height: 844});
  await p.tap('.hearl [data-v=inv]'); ok(await until(`FR.fr.find(f=>f.name=='Bram').oi==1`) && await until(`!!document.querySelector('.frmute[aria-label="Only invites"]')`), 'chosen by touch, and their row shows it'); await pic('up-row');
  /* the cards and the sound */
  await E(`frClose(true);window.__s=0;AU.ctx={state:'running'};achToastNext=()=>{};achChime=()=>{};accTestSound=()=>{window.__s++};frInvIn({id:FR.fr.find(f=>f.name=='Bram').id,fc:'x',name:'Bram',code:'ABCD',g:{}});0`);
  const inv = await E(`[NC.list.filter(n=>n.k=='inv').length,window.__s]`); ok(inv[0] == 1 && inv[1] == 1, 'only invites: the card comes, with its knock', inv);
  await E(`{const f=FR.fr.find(f=>f.name=='Bram');f.st='off';FR.offAt={};frUp({...f,st:'on'})}0`); ok(await E(`!NC.list.some(n=>n.k=='on')`), '... and none that they are online');
  await E(`{const f=FR.fr.find(f=>f.name=='Edda');f.st='off';FR.offAt={};frUp({...f,st:'on'})}0`); ok(await E(`NC.list.some(n=>n.k=='on')`), '... which another friend does get');
  /* Settings: quiet hours on, the sliders, the list */
  await E(`openSet('notify');0`); await p.evaluate(() => [...document.querySelectorAll('#pane .tog')].find(b => /^Quiet hours/.test(b.textContent)).click()); await sleep(200);
  ok(await E(`quietSet().on==1&&document.querySelectorAll('#pane input[type=range]').length==2`), 'Settings: quiet hours on, with from and to');
  await p.evaluate(() => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), I = [...document.querySelectorAll('#pane input[type=range]')], v = [Math.floor((m - 30) / 30) * 30, Math.floor((m + 60) / 30) * 30].map(x => (x + 1440) % 1440); I.forEach((i, k) => { i.value = v[k]; i.dispatchEvent(new Event('input')) }) });
  ok(await E(`quietNow()`), 'by the sliders it is quiet now'); await E(`document.querySelectorAll('#pane .sh')[2].scrollIntoView();0`); await sleep(600);
  for (const [n, w, h] of [['up', 390, 844], ['side', 844, 390], ['desk', 1280, 720]]) { await pic(n + '-settings', w, h); if (out) await E(`document.querySelectorAll('#pane .sh')[2].scrollIntoView();0`).then(() => pic(n + '-settings')) }
  await E(`window.__s=0;$('set').hidden=true;frInvIn({id:FR.fr.find(f=>f.name=='Edda').id,fc:'x',name:'Edda',code:'EFGH',g:{}});0`); const qi = await E(`[NC.list.some(n=>n.id=='invEFGH'),window.__s]`); ok(qi[0] && !qi[1], 'quiet hours in the menus: the card comes without a sound', qi);
  const Q = await E(`JSON.stringify(quietSet())`); await sleep(3500)/* (the choices go up after a moment, and the server writes them down a little later) */; const A = JSON.parse((await import('node:fs')).readFileSync(join(DATA, 'accounts.json'), 'utf8')), ada = Object.values(A.byId).find(a => a.name == 'Ada');
  ok(ada && ada.qh && ada.qh.on == 1 && ada.qh.a == JSON.parse(Q).a && ada.qh.tz == await p.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone), 'the server keeps them with the time zone of the device', ada && ada.qh);
  ok(ada && ada.set && ada.set.np && ada.set.np.q && ada.set.np.q.on == 1, 'and they go to your other devices with the account');
  /* with the keyboard: the seg of a friend in Settings */
  await p.setViewportSize({width: 1280, height: 720}); await E(`$('set').hidden=true;openSet('notify');0`); const id = await E(`FR.fr.find(f=>f.name=='Edda').id`); await p.focus(`[data-fid="${id}"] [data-v=no]`); await p.keyboard.press('Enter'); ok(await until(`FR.fr.find(f=>f.name=='Edda').mute==1`), 'by keyboard in Settings: nothing about Edda');
  await E(`NC.list.slice().forEach(n=>ncDrop(n.id));$('set').hidden=true;frInvIn({id:'${id}',fc:'x',name:'Edda',code:'EFGH',g:{}});0`); ok(await E(`!NC.list.some(n=>n.k=='inv')&&FR.inv.some(i=>i.id=='${id}')`), 'no card then, but the invite waits in Friends');
  ok(!N.errs.length, 'no errors on the page', N.errs.slice(0, 3));
} catch (e) { ok(false, 'the test ran: ' + (e.stack || e)); if (slog) console.log(slog.slice(-800)) }
if (N) await N.b.close(); srv.kill(); ps.close(); console.log(fails ? fails + ' failed' : 'all ok'); process.exit(fails ? 1 : 0);
