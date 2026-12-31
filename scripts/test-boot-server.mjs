// Server tests for semi games and for booting whoever killed you (owner messages 361, 362), no browser: starts
// server/server.js on a random port with a fresh data folder and made-up pages (sockets), and checks:
//   - semi, 'only people I pick': the picked see it in the open list and in friends' lists and come in; anybody else is
//     refused with one neutral answer, by code, peek, 'back' or the list; the lists never reach another page;
//   - 'everyone except': the other way round; the lists of a game stay when its host changes; an invite of the host lets in;
//   - boot: only a kill the host's page reported, only the answer of the one who died, once; out for good (code, another
//     tab, 'back', invite), also when they left before the answer, also the host's own page (the game is handed over);
//   - forgive: never asked about that person again; whoever made the game cannot be booted out of it, but in the public
//     game anybody can; the two switches; a device without an account; pages from before any of this.
// Usage: node scripts/test-boot-server.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const root = resolve(new URL('..', import.meta.url).pathname);
let req; try { req = createRequire(join(root, 'server/package.json')); req.resolve('ws') } catch (e) { req = createRequire('/home/user/Grimwood.party/server/package.json') }
const WebSocket = req('ws');
const port = 30000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-boot-'));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
for (let i = 0; i < 100 && !slog.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function client(id) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {id, ws, got, pid: 'd' + id + '00000',
    send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})),
    async wait(t, test = () => true, ms = 3000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(10) } return null },
    has: (t, test = () => true) => got.some(m => m.t == t && test(m)),
    clear() { got.length = 0 }};
  /* everything said so far has been dealt with */
  c.sync = async () => { const k = Math.random(); c.send('ping', {c: k}); await c.wait('pong', m => m.c == k) };
  await c.sync();
  return c;
}
async function device(id, name, tok, dv) {   // dv: which phone or computer it is (one that signs in to another account keeps it)
  const c = await client(id); c.send('acct', {op: 'hello', tok, name, dv: dv || 'device-of-' + id});
  const m = await c.wait('acct', m => m.op == 'hello'); c.me = m.me; c.tok = m.tok || tok; c.pid = 'a' + c.me.id; return c;
}
const joins = async (c, code) => { c.clear(); c.send('join', {code, name: c.id, pid: c.pid}); await c.sync(); const n = c.got.find(m => m.t == 'no'); return n ? n.why : 'in' };
const peeks = async (c, code) => { c.clear(); c.send('peek', {code, pid: c.pid}); await c.sync(); const m = c.got.find(m => m.t == 'peek' || m.t == 'no'); return m && (m.why || 'ok') };
const sees = async (c, code) => { c.clear(); c.send('list', {pid: c.pid}); const m = await c.wait('list'); return m.rooms.some(r => r.code == code) };
/* a game: h hosts it. lob: what its page says of it (o.cfg on top), with everyone who is in as people of the night */
async function game(h, {lv, cfg = {}, ph = 'lobby', key = 'key-of-' + h.id + '-00'} = {}) {
  h.clear(); h.send('host', {key, lv, pid: h.pid}); const code = (await h.wait('code')).code, g = {code, h, key, ph, cfg, in: [h]};
  g.lob = async (o = {}) => { Object.assign(g, o); g.h.send('lob', {code, key: g.key, ph: g.ph, P: g.in.map(c => ({id: c.id, name: c.id, fc: c.me && c.me.fc})), pids: Object.fromEntries(g.in.map((c, i) => [c.pid, i + 1])), mk: g.mk, cfg: {open: lv == 'pub', vis: lv == 'semi' ? 'semi' : undefined, max: 8, cap: 8, ...g.cfg}}); await g.h.sync() };
  g.add = async (...L) => { for (const c of L) { const r = await joins(c, code); if (r == 'in') g.in.push(c); else ok(false, c.id + ' could not come into the test game: ' + r) } await g.lob() };
  g.night = async () => { g.h.send('go', {code, setup: {ents: []}}); await g.lob({ph: 'night'}) };
  g.kill = async (k, v, o = {}) => { v.clear(); (o.by || g.h).send('slew', {code, v: {i: v.id, p: v.pid}, k: {i: k.id, p: k.pid}, vn: v.id, kn: k.id, e: 1}); await (o.by || g.h).sync(); await v.sync(); return v.got.find(m => m.t == 'boot' && m.op == 'ask') || null };
  await g.lob(); return g;
}
const befriend = async (a, b) => { a.send('fr', {op: 'add', fc: b.me.fc}); await a.sync(); b.send('fr', {op: 'ok', id: a.me.id}); await b.sync() };
const shows = async (c, f) => { c.clear(); c.send('fr', {op: 'list'}); const m = await c.wait('fr', m => m.op == 'list'); return m.fr.find(x => x.id == f.me.id) || {} };
try {
  const A = await device('pada', 'Ada'), B = await device('pbo', 'Bo'), C = await device('pcy', 'Cy'), D = await device('pdi', 'Di'), N = await client('pnoacc');
  for (const x of [B, C, D]) await befriend(A, x);

  /* ---------- semi: only the people picked ---------- */
  let g = await game(A, {lv: 'semi'});
  ok(!!await A.wait('semi', m => m.ask == 1 && m.code == g.code), 'semi: the host\'s page is asked for its lists');
  ok(await joins(B, g.code) == 'shut' && !await sees(B, g.code), 'semi, nobody picked yet: nobody comes in, and nobody sees it');
  for (const x of [B, C]) x.clear();
  A.send('semi', {code: g.code, way: 'only', only: [B.me.fc, N.pid], ex: [C.me.fc]}); await A.sync(); await B.sync(); await C.sync();
  ok(B.has('fr', m => m.op == 'up' && m.f.code == g.code) && !C.has('fr', m => m.op == 'up' && m.f.code), 'semi: a friend who was picked sees the game at once, one who was not sees only that Ada is online');
  ok(await sees(B, g.code) && !await sees(C, g.code) && !await sees(N, 'none') && await sees(N, g.code), 'semi: it is under Open games for the picked alone (a device without an account too)');
  { const b = await shows(B, A), c = await shows(C, A); ok(b.code == g.code && b.g.open === true && c.st == 'on' && !c.code && !c.g, 'semi: friends\' lists: the picked can join, the others see no game') }
  ok(await peeks(C, g.code) == 'shut' && await joins(C, g.code) == 'shut' && await peeks(B, g.code) == 'ok', 'semi: code or no code, somebody not picked is refused, and only told "shut"');
  C.clear(); C.send('back', {code: g.code, pid: C.pid}); C.send('role', {code: g.code, role: 'm'}); await C.sync();
  ok(C.got.filter(m => m.t == 'no' && m.why == 'shut').length == 2 && !C.has('lob'), 'semi: nor in by "back", nor by any other message');
  await g.add(B, N);
  for (const x of [A, B, N]) x.clear();
  A.send('semi', {code: g.code, way: 'only', only: [B.me.fc], ex: []}); await A.sync(); await B.sync();
  ok(!B.has('semi') && !N.has('semi') && !JSON.stringify(B.got).includes('"only"'), 'semi: the lists reach no other page');
  B.send('semi', {code: g.code, way: 'ex', only: [], ex: []}); await B.sync();
  ok(await joins(D, g.code) == 'shut', 'semi: a player who is not the host changes nothing');
  { A.clear(); B.send('fr', {op: 'inv', id: A.me.id, code: g.code}); await B.sync(); B.clear(); }
  await befriend(B, D); B.clear(); B.send('fr', {op: 'inv', id: D.me.id, code: g.code}); { const m = await B.wait('fr', m => m.op == 'inv'); ok(m.err == 'Di cannot join this game.', 'semi: only the host can ask in somebody who was not picked: ' + m.err) }
  A.clear(); A.send('fr', {op: 'inv', id: D.me.id, code: g.code}); { const m = await A.wait('fr', m => m.op == 'inv'); ok(m.ok && await joins(D, g.code) == 'in', 'semi: an invite of the host lets them in') }
  D.send('bye', {code: g.code}); await D.sync();

  /* ---------- semi: everyone except ---------- */
  A.send('semi', {code: g.code, way: 'ex', only: [], ex: [C.me.fc]}); await A.sync();
  ok(await sees(D, g.code) && !await sees(C, g.code) && await joins(C, g.code) == 'shut' && await joins(D, g.code) == 'in', 'everyone except: open and shown to all but the one left out, who hears the same line');
  g.in = [A, B, D]; await g.lob();
  { const C2 = await device('pcy2', 'Cy again', undefined, 'device-of-pcy'); ok(await joins(C2, g.code) == 'shut' && !await sees(C2, g.code), 'everyone except: nor on the same device with another account');
    A.send('semi', {code: g.code, way: 'ex', only: [], ex: [C.me.fc, N.pid]}); await A.sync(); ok(await joins(C2, g.code) == 'shut', 'and not after the list changed for somebody else either');
    A.send('semi', {code: g.code, way: 'ex', only: [], ex: []}); await A.sync(); ok(await joins(C2, g.code) == 'in', 'taken off the list of those left out: they come in'); C2.send('bye', {code: g.code}); await C2.sync(); C2.ws.close();
    A.send('semi', {code: g.code, way: 'ex', only: [], ex: [C.me.fc]}); await A.sync() }
  /* the host leaves: the lists stay */
  B.clear(); D.clear(); A.send('bye', {code: g.code}); await A.sync();
  const mig = await B.wait('mig'); ok(mig && mig.host == B.id && mig.mk == A.pid && !(await D.wait('mig')).mk, 'the host leaves: the next one hears who made the game, and nobody else does');
  Object.assign(g, {h: B, key: 'key-of-the-next-host', in: [B, D], mk: mig.mk, cfg: {open: true, vis: undefined}}); await g.lob();
  B.send('semi', {code: g.code, way: 'ex', only: [], ex: []}); await B.sync();
  ok(await joins(C, g.code) == 'shut' && !await sees(C, g.code) && await joins(A, g.code) == 'in', 'a new host (an older page too) keeps the lists as they are, and the one who made it can always come back');
  for (const x of [A, B, D]) { x.send('bye', {code: g.code}); await x.sync() }

  /* the server has just started again: the host's page brings its game back with a 'lob' under the code it had */
  for (const x of [A, B]) x.clear();
  const back = (h, code, o) => h.send('lob', {code, key: 'key-after-restart-0', ph: 'lobby', P: [{id: h.id, name: h.id}], cfg: {open: false, vis: 'semi', max: 8, cap: 8}, ...o});
  back(A, 'ZZ22', {semi: {way: 'ex', only: [], ex: [C.me.fc]}}); await A.sync();
  ok(await joins(C, 'ZZ22') == 'shut' && await joins(B, 'ZZ22') == 'in', 'after a restart of the server a semi game is back with its lists at once'); A.send('lob', {code: 'ZZ22', key: 'key-after-restart-0', ph: 'lobby', P: [], semi: {way: 'only', only: ['SECRET'], ex: []}, mk: A.pid, cfg: {vis: 'semi'}}); await A.sync(); await B.sync();
  ok(B.has('lob') && !B.got.some(m => 'semi' in m || 'mk' in m) && await joins(D, 'ZZ22') == 'in', 'and neither the lists nor who made it go to the others with the lobby'); for (const x of [A, B, D]) { x.send('bye', {code: 'ZZ22'}); await x.sync() }
  back(B, 'ZZ33', {mk: A.pid, semi: {way: 'only', only: [D.me.fc], ex: []}}); await B.sync();
  ok(await joins(A, 'ZZ33') == 'in' && await joins(D, 'ZZ33') == 'in' && await joins(C, 'ZZ33') == 'shut', 'the same from somebody who had taken it over: the people who were in it, and whoever made it'); for (const x of [A, B, D]) { x.send('bye', {code: 'ZZ33'}); await x.sync() }

  /* ---------- code only and public, as they were; and an older page that says no level ---------- */
  for (const [lv, open] of [['code', false], ['pub', true], [undefined, true], [undefined, false]]) {
    const q = await game(A, {lv, cfg: {open}});
    ok(await sees(C, q.code) == open && await joins(C, q.code) == 'in' && !A.has('semi'), (lv || 'an older page') + (open ? ', open: listed and open to everyone' : ', code only: not listed, and the code lets in'));
    for (const x of [A, C]) { x.send('bye', {code: q.code}); await x.sync() }
  }

  /* ---------- boot or forgive ---------- */
  g = await game(A, {lv: 'code'}); await g.add(B, C, D);
  ok(!await g.kill(C, B), 'no night, no question');
  await g.night();
  let q = await g.kill(C, B); ok(q && q.name == 'pcy' && !C.has('boot') && !D.has('boot'), 'a kill: the one who died is asked, and nobody else hears of it');
  C.send('boot', {code: g.code, n: q.n, yes: 1}); D.send('boot', {code: g.code, n: q.n, yes: 1}); await D.sync(); await C.sync();
  ok(!C.has('kicked') && !D.has('kicked'), 'nobody else can answer it');
  B.send('boot', {code: g.code, n: q.n + 7, yes: 1}); await B.sync(); ok(!C.has('kicked') && !D.has('kicked'), 'an answer to a question nobody asked does nothing');
  ok(!await g.kill(D, B, {by: B}) && !await g.kill(D, C, {by: C}), 'a claim that is not the host\'s is nothing');
  /* forgive */
  B.send('boot', {code: g.code, n: q.n, yes: 0}); await B.sync();
  B.send('boot', {code: g.code, n: q.n, yes: 1}); await B.sync(); ok(!C.has('kicked'), 'forgiven: they stay, and the answer cannot be changed');
  ok(!await g.kill(C, B), 'and nothing is asked about them again'); ok(!!await g.kill(C, D), 'somebody else they kill is still asked');
  q = await g.kill(D, B); ok(!!q, 'and so is the same person about somebody else');
  /* boot */
  A.clear(); C.clear(); D.clear(); B.send('boot', {code: g.code, n: q.n, yes: 1}); await B.sync();
  { const k = await D.wait('kicked'); ok(k && k.why == 'boot' && k.n == 'pbo' && k.code == g.code, 'boot: out, and told by whom they killed') }
  ok(!!await A.wait('bye', m => m.from == D.id && !m.drop) && C.has('bye', m => m.from == D.id) && !C.has('boot') && !!await B.wait('boot', m => m.op == 'done'), 'the others hear that they left, and nothing more');
  ok(await joins(D, g.code) == 'booted' && await peeks(D, g.code) == 'booted', 'not back in by the code');
  { const t = await device('pdi2', 'Di', D.tok); ok(await joins(t, g.code) == 'booted', 'nor in another tab'); t.clear(); t.send('back', {code: g.code, pid: t.pid}); await t.sync(); ok(t.has('no', m => m.why == 'booted'), 'nor as somebody coming back'); t.ws.close() }
  { const t = await device('pdi3', 'Dina', undefined, 'device-of-pdi'); ok(t.me.id != D.me.id && await joins(t, g.code) == 'booted' && await peeks(t, g.code) == 'booted', 'nor signed in to another account on the same device'); B.clear(); t.send('slew', {code: g.code, v: {p: B.pid}, k: {p: C.pid}}); await t.sync(); ok(!B.has('boot', m => m.op == 'ask'), 'nor can they say anything there'); t.ws.close() }
  A.clear(); A.send('fr', {op: 'inv', id: D.me.id, code: g.code}); ok(!!(await A.wait('fr', m => m.op == 'inv')).err && await joins(D, g.code) == 'booted', 'not even the host can ask them back');
  g.in = [A, B, C]; await g.lob({ph: 'res'}); await g.lob({ph: 'lobby'}); await g.night(); ok(await joins(D, g.code) == 'booted', 'and nights after it too');
  /* killed by the same person twice before it is answered: still the one question */
  q = await g.kill(B, C); { const q2 = await g.kill(B, C); ok(q && q2 && q2.n == q.n, 'killed by them again before the answer: the same question, not a second one'); C.clear(); await C.sync() }
  /* the one who made it */
  ok(!await g.kill(A, B), 'whoever made the game cannot be booted out of it: nothing is asked');
  { const mk = await device('pada2', 'Ada B', undefined, 'device-of-pada'); await g.add(mk); ok(!await g.kill(mk, B), 'nor when they come in with another account of theirs'); mk.send('bye', {code: g.code}); await mk.sync(); mk.ws.close(); g.in = g.in.filter(c => c != mk); await g.lob() }
  /* a later host's page cannot call it the public game to get round that */
  await g.lob({cfg: {pub: 1}}); ok(!await g.kill(A, B), 'a page that calls it the public game half way changes nothing'); await g.lob({cfg: {}});
  /* they leave before the answer; and a device with no account */
  await g.add(N); q = await g.kill(N, B); N.send('bye', {code: g.code}); await N.sync();
  A.clear(); B.send('boot', {code: g.code, n: q.n, yes: 1}); await B.sync(); await A.sync();
  ok(await joins(N, g.code) == 'booted', 'a killer who has left already is kept out all the same (by their device here)');
  ok(A.has('gone', m => m.id == N.id) && A.has('boot', m => m.op == 'out' && m.p == N.pid), 'and the host is told, so nobody stands there waiting for them');
  /* a page loaded again is asked again */
  q = await g.kill(C, B); ok(!q, '(forgiven for the whole game, the next night too)');
  q = await g.kill(B, C); { C.ws.close(); await sleep(50); const c2 = await device('pcy2', 'Cy', C.tok); c2.send('back', {code: g.code, pid: c2.pid}); const a = await c2.wait('boot', m => m.op == 'ask'); ok(a && a.n == q.n, 'the page of the one who died is loaded again: asked again');
    B.clear(); c2.send('boot', {code: g.code, n: a.n, yes: 1}); await c2.sync(); ok(!!await B.wait('kicked') && await joins(B, g.code) == 'booted', 'and can still answer'); c2.send('bye', {code: g.code}); await c2.sync() }
  A.send('bye', {code: g.code}); await A.sync();

  /* ---------- the host's own page, booted: the game is handed over ---------- */
  const E = await device('ped', 'Ed'), F = await device('pfay', 'Fay');
  g = await game(A, {lv: 'code'}); await g.add(E, F, D); E.clear(); F.clear(); D.clear();
  A.send('bye', {code: g.code}); await A.sync(); const m2 = await E.wait('mig'); await F.wait('mig');
  Object.assign(g, {h: E, key: 'key-of-ed-0000', in: [E, F, D], mk: m2.mk}); await g.lob(); await g.night();
  q = await g.kill(E, F); F.clear(); D.clear(); F.send('boot', {code: g.code, n: q.n, yes: 1}); await F.sync();
  ok(!!await E.wait('kicked') && !!await F.wait('mig', m => m.host == F.id) && !!await F.wait('bye', m => m.from == E.id && !m.drop), 'a host who took the game over can be booted: it is handed over as when a host leaves');
  E.clear(); E.send('lob', {code: g.code, key: g.key, ph: 'night', P: [], cfg: {}}); await E.sync(); ok(E.got.some(m => m.t == 'no') && await joins(E, g.code) == 'booted', 'and cannot take it back with its key');
  /* whoever hosts is gone for a moment (a reload) as somebody is booted who had left: the next host hears that they are not coming */
  D.clear(); D.send('back', {code: g.code, pid: D.pid}); await D.sync(); Object.assign(g, {h: F, key: 'key-of-fay-00000', in: [F, D]}); await g.lob(); await g.night(); await joins(N, g.code); g.in.push(N); await g.lob();
  q = await g.kill(N, D); N.ws.close(); F.ws.close(); await sleep(60); D.send('boot', {code: g.code, n: q.n, yes: 1}); await D.sync();
  { const f2 = await device('pfay2', 'Fay', F.tok, 'device-of-pfay'); f2.send('lob', {code: g.code, key: g.key, ph: 'night', P: [{id: f2.id}], pids: {[f2.pid]: 1, [N.pid]: 3}, cfg: {}}); f2.send('s', {code: g.code}); await f2.sync(); ok(f2.has('gone', m => m.pid == N.pid && !m.drop), 'booted while the host was away for a moment: told once it is back'); F.ws = f2.ws; for (const x of [f2, D]) { x.send('bye', {code: g.code}); await x.sync() } Object.assign(F, {id: f2.id, got: f2.got, send: f2.send, sync: f2.sync, wait: f2.wait, has: f2.has, clear: f2.clear}) }

  /* ---------- semi: off the list, left in the game, and then their connection drops ---------- */
  g = await game(A, {lv: 'semi'}); A.send('semi', {code: g.code, way: 'only', only: [D.me.fc, F.me.fc], ex: []}); await A.sync(); await g.add(D, F); await g.night();
  A.send('semi', {code: g.code, way: 'only', only: [F.me.fc], ex: []}); await A.sync(); D.ws.close(); await sleep(60); A.clear();
  { const d2 = await device('pdi4', 'Di', D.tok, 'device-of-pdi'); d2.send('back', {code: g.code, pid: d2.pid}); await d2.sync(); A.send('s', {code: g.code}); await A.sync(); ok(d2.has('no', m => m.why == 'shut') && A.has('gone', m => m.acc == D.me.id && !m.drop), 'taken off the list, then dropped out: not back in, and the host hears that nobody comes for their person'); d2.ws.close() }
  { const a3 = await device('pada3', 'Ada C', undefined, 'device-of-pada'); ok(await joins(a3, g.code) == 'in', 'semi: whoever made it can come in with another account of theirs'); a3.send('bye', {code: g.code}); await a3.sync(); a3.ws.close() }
  for (const x of [A, F]) { x.send('bye', {code: g.code}); await x.sync() }

  /* ---------- the switches ---------- */
  g = await game(A, {lv: 'code', cfg: {boot: false}}); await g.add(E, F); await g.night();
  ok(!await g.kill(E, F), '"Boot whoever kills you" off: nothing is asked');
  await g.lob({cfg: {boot: false, autob: true}}); E.clear(); await g.kill(E, F);
  ok(!!await E.wait('kicked', m => m.why == 'boot') && !F.has('boot') && await joins(E, g.code) == 'booted', '"Boot killers by itself" on: out at once, and nobody is asked');
  E.clear(); A.clear(); await g.kill(A, F); await A.sync(); ok(!A.has('kicked'), 'but never whoever made the game');
  for (const x of [A, F]) { x.send('bye', {code: g.code}); await x.sync() }

  /* ---------- the public game: nobody owns it ---------- */
  g = await game(A, {lv: 'pub', cfg: {pub: 1, open: true, boot: false, autob: true, pn: 5}}); await g.add(E, F); await g.night();
  A.send('kick', {code: g.code, to: E.id}); await A.sync(); await E.sync(); ok(!E.has('kicked'), 'the public game: its host\'s page removes nobody');
  q = await g.kill(A, E); ok(!!q, 'the public game: always asked, whatever its host\'s page says, and about whoever hosts too');
  E.clear(); F.clear(); A.clear(); E.send('boot', {code: g.code, n: q.n, yes: 1}); await E.sync();
  ok(!!await A.wait('kicked') && !!await E.wait('mig'), 'the public game: the hosting page is out and the game goes on with another');
  Object.assign(g, {h: E, key: 'key-of-ed-public', in: [E, F], cfg: {pub: 0, open: true}}); await g.lob(); F.clear(); E.send('kick', {code: g.code, to: F.id}); await E.sync(); await F.sync(); ok(!F.has('kicked'), 'the public game: a page that hosts it and says it is not public removes nobody either');
  A.clear(); A.send('pub', {pid: A.pid}); { const p = await A.wait('pub'); ok(p && p.code != g.code, 'and "The public game" never sends them back into that one') }
} catch (e) { console.log('FAIL', e); fails++ }
srv.kill();
if (/error/i.test(slog)) { console.log(slog.split('\n').filter(l => /error/i.test(l)).slice(0, 5).join('\n')); fails++ }
console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
