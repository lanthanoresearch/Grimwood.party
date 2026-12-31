// Server tests for who may come into a game and for booting whoever killed you (owner messages 361, 362, 372), no browser:
// starts server/server.js on a random port with a fresh data folder and made-up pages (sockets), and checks:
//   - two kinds of game: public (listed) and private (code or invite); a 'semi' game of a page from before is a private one;
//   - blocks: whoever the host blocked cannot come in and does not see the game, and is only told that it is full; the
//     public game keeps people apart only when there is another one;
//   - boot: only a kill the host's page reported, only the answer of the one who died, once; out for good (code, another
//     tab, 'back', invite), also when they left before the answer, also the host's own page (the game is handed over);
//   - forgive: never asked about that person again; whoever made a private game cannot be booted out of it, in a public one
//     anybody can; the two switches of a private game; a device without an account; pages from before any of this;
//   - three boots within a day in public games: a week out of those; what counts and what does not; the owner lifts it.
// Usage: node scripts/test-boot-server.mjs        Needs: cd server && npm install
import {spawn, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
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
let ipN = 0;
async function client(id, ip) {   // (everybody at an address of their own, as behind the real server's front)
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, {headers: {'x-forwarded-for': ip || '10.0.' + (++ipN >> 8) + '.' + (ipN & 255)}}), got = [];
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
async function device(id, name, tok, dv, ip) {   // dv: which phone or computer it is (one that signs in to another account keeps it)
  const c = await client(id, ip); c.send('acct', {op: 'hello', tok, name, dv: dv || 'device-of-' + id});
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

  /* ---------- a page from before that still makes a semi game ---------- */
  let g = await game(A, {lv: 'semi'});
  A.send('semi', {code: g.code, way: 'only', only: [B.me.fc], ex: []}); await A.sync();
  ok(!A.has('semi') && !await sees(B, g.code) && !await sees(C, g.code) && await joins(B, g.code) == 'in' && await joins(C, g.code) == 'in', 'a semi game of a page from before is a private one: not listed, and the code lets in');
  g.in = [A, B, C]; B.clear(); A.send('lob', {code: g.code, key: g.key, ph: 'lobby', P: [{id: A.id, name: 'x'}], semi: {way: 'only', only: ['SECRET'], ex: []}, mk: A.pid, cfg: {vis: 'semi', open: true, max: 8, cap: 8}}); await A.sync(); await B.sync();
  ok(B.has('lob') && !B.got.some(m => 'semi' in m || 'mk' in m || m.cfg && 'vis' in m.cfg) && !await sees(D, g.code), 'nothing of its lists is passed on, and it can never become a public one');
  for (const x of [A, B, C]) { x.send('bye', {code: g.code}); await x.sync() }
  A.send('lob', {code: 'ZZ22', key: 'key-after-restart-0', ph: 'lobby', P: [{id: A.id, name: 'x'}], cfg: {open: false, vis: 'semi', max: 8, cap: 8}, semi: {way: 'ex', only: [], ex: []}}); await A.sync();
  ok(!await sees(C, 'ZZ22') && await joins(C, 'ZZ22') == 'in', 'the same when the server has just started again'); for (const x of [A, C]) { x.send('bye', {code: 'ZZ22'}); await x.sync() }
  g = await game(A, {lv: 'code'}); { A.clear(); A.send('fr', {op: 'inv', id: B.me.id, code: g.code}); const m = await A.wait('fr', m => m.op == 'inv'), i = await B.wait('fr', m => m.op == 'inv'); ok(m.ok && i.inv.code == g.code && await joins(B, i.inv.code) == 'in', 'a private game: friends come in by invite') } for (const x of [A, B]) { x.send('bye', {code: g.code}); await x.sync() }

  /* ---------- blocked by the host ---------- */
  const X = await device('pxan', 'Xan'), Y = await device('pyve', 'Yve');
  A.send('fr', {op: 'blk', id: X.me.id, v: 1}); await A.sync();
  for (const lv of ['pub', 'code']) {
    g = await game(A, {lv});
    ok(await joins(X, g.code) == 'full' && await peeks(X, g.code) == 'full' && !await sees(X, g.code) && await sees(Y, g.code) == (lv == 'pub'), 'blocked by the host, ' + lv + ': not in, not listed, and told what a full game says');
    X.clear(); X.send('back', {code: g.code, pid: X.pid}); X.send('role', {code: g.code, role: 'm'}); await X.sync(); ok(X.got.filter(m => m.t == 'no' && m.why == 'full').length == 2 && !X.has('lob'), 'nor by "back" or any other message');
    ok(await joins(Y, g.code) == 'in', 'somebody else comes in'); A.send('bye', {code: g.code}); await A.sync();
    ok(!!await Y.wait('mig') && await joins(X, g.code) == 'in', 'and when another hosts it, so does the blocked one'); for (const x of [X, Y]) { x.send('bye', {code: g.code}); await x.sync() }
  }
  g = await game(X, {lv: 'pub'}); ok(await sees(A, g.code) && await joins(A, g.code) == 'in', 'whoever blocked somebody may still choose to join their game'); await g.lob(); for (const x of [A, X]) { x.send('bye', {code: g.code}); await x.sync() }
  /* a host who only took the game over: whoever is in its night comes back to it all the same */
  g = await game(Y, {lv: 'code'}); await g.add(A, X); await g.night(); A.clear(); Y.send('bye', {code: g.code}); await Y.sync(); await A.wait('mig'); Object.assign(g, {h: A, key: 'key-of-ada-0000', in: [A, X]}); await g.lob(); X.ws.close(); await sleep(60);
  { const x2 = await device('pxan2', 'Xan', X.tok, 'device-of-pxan'); x2.send('back', {code: g.code, pid: x2.pid}); await x2.sync(); ok(!x2.has('no') && !!await A.wait('back', m => m.from == 'pxan2'), 'back into a night they are in, though a new host blocked them'); x2.send('bye', {code: g.code}); await x2.sync(); Object.assign(X, x2, {tok: X.tok}) }
  A.send('bye', {code: g.code}); await A.sync();
  /* the public game: another one first, else the one there is */
  { const pub = async (h, key) => { const q = await game(h, {cfg: {pub: 1, open: true, pn: 5}, key}); return q }, to = async c => { c.clear(); c.send('pub', {pid: c.pid}); return (await c.wait('pub')).code };
    const p1 = await pub(A, 'key-public-one'); await p1.add(B); ok(await to(X) == p1.code && await joins(X, p1.code) == 'in', 'the public game: with nowhere else to go, blocked or not, the one there is'); X.send('bye', {code: p1.code}); await X.sync();
    const p2 = await pub(Y, 'key-public-two'); ok(await to(X) == p2.code && await to(C) == p1.code && await to(A) == p2.code, 'with another one: not together, and everyone else to the fullest');
    for (const [q, L] of [[p1, [A, B]], [p2, [Y]]]) for (const x of L) { x.send('bye', {code: q.code}); await x.sync() } }

  /* ---------- code only and public, as they were; and an older page that says no level ---------- */
  for (const [lv, open] of [['code', false], ['pub', true], [undefined, true], [undefined, false]]) {
    const q = await game(A, {lv, cfg: {open}});
    ok(await sees(C, q.code) == open && await joins(C, q.code) == 'in' , (lv || 'an older page') + (open ? ', open: listed and open to everyone' : ', code only: not listed, and the code lets in'));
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
  for (const x of [E, F]) { x.send('bye', {code: g.code}); await x.sync() }

  /* ---------- a public game somebody made: always asked, about whoever made it too ---------- */
  g = await game(A, {lv: 'pub', cfg: {boot: false, autob: true}}); await g.add(E, F); await g.night();
  q = await g.kill(E, F); ok(!!q && !E.has('kicked'), 'a public game: boot or forgive is on and never by itself, whatever its host set'); F.send('boot', {code: g.code, n: q.n, yes: 0}); await F.sync();
  q = await g.kill(A, F); A.clear(); F.send('boot', {code: g.code, n: q.n, yes: 1}); await F.sync(); { const k = await A.wait('kicked'); ok(k && k.why == 'boot' && k.b == 2 && !k.till, 'and its maker is out like anybody else (told: the second today)') }
  for (const x of [E, F]) { x.send('bye', {code: g.code}); await x.sync() }

  /* ---------- three boots within a day: a week out of public games ---------- */
  const FILE = join(DATA, 'public-boots.json'), file = () => JSON.parse(readFileSync(FILE, 'utf8')), tool = (...a) => spawnSync(process.execPath, [join(root, 'server/reports.mjs'), ...a], {env: {...process.env, DATA_DIR: DATA}, encoding: 'utf8'}).stdout;
  const H1 = await device('phost', 'Hal'), K = await device('pkim', 'Kim'), V = []; for (let i = 0; i < 5; i++) V.push(await device('pvic' + i, 'V' + i));
  /* one boot of k by v in a new game. o.lv; o.hit: did k's page send an attack? */
  const once = async (k, v, o = {}) => {
    const q = await game(H1, {lv: o.lv || 'pub', cfg: o.cfg, key: 'key-of-hal-0000'}); await q.add(k, v); await q.night();
    if (o.hit !== 0) { k.send('in', {code: q.code, eid: 2, I: {atk: 1, mx: 0}, to: H1.id}); await k.sync() }
    const a = await q.kill(k, v); k.clear(); v.send('boot', {code: q.code, n: a.n, yes: 1}); await v.sync(); const m = await k.wait('kicked');
    for (const x of [H1, v]) { x.send('bye', {code: q.code}); await x.sync() } return m };
  let k = await once(K, V[0]); ok(k.b == 1 && !k.till, 'the first boot in a public game counts');
  k = await once(K, V[0]); ok(k.b == 1, 'a second one by the same person does not');
  k = await once(K, V[1], {hit: 0}); ok(k && !k.b, 'nor one after a "kill" by somebody whose page never attacked: they are out of that game, and that is all');
  k = await once(K, V[1], {lv: 'code'}); ok(k && !k.b, 'nor one in a private game');
  { const v = await device('pv0b', 'V0 b', undefined, 'device-of-pvic0'); k = await once(K, v); ok(k.b == 1, 'nor by the same device with another account'); v.ws.close();
    const w = await device('pv0c', 'V0 c', undefined, undefined, '10.9.9.9'), x = await device('pv0d', 'V0 d', undefined, undefined, '10.9.9.9'); k = await once(K, w); ok(k.b == 2, 'somebody else counts'); k = await once(K, x); ok(k.b == 2, 'but not two people at one address'); w.ws.close(); x.ws.close() }
  { const L = file().by[K.pid].L; ok(L.length == 2 && !JSON.stringify(file()).includes('10.9.9.9') && !JSON.stringify(file()).includes('device-of'), 'addresses and devices are not written down as they are') }
  k = await once(K, V[2], {cfg: {pub: 1, open: true, pn: 5}, lv: undefined}); { const d = (k.till - Date.now()) / 864e5; ok(k.b == 3 && d > 6.99 && d <= 7, 'the third within a day, in any public game: out of them for a week, and told until when') }
  const why = async (c, t, o) => { c.clear(); c.send(t, {pid: c.pid, ...o}); await c.sync(); return c.got.find(m => m.t == 'no') || {} };
  g = await game(H1, {lv: 'pub'});
  { const a = await why(K, 'join', {code: g.code, name: 'K'}), b = await why(K, 'pub'), c = await why(K, 'host', {key: 'key-of-kim-0000', lv: 'pub'}); ok([a, b, c].every(m => m.why == 'week' && m.till == k.till) && !K.has('code'), 'joining a public game, the public game, making one: told that they are out, and until when') }
  ok(await peeks(K, g.code) == 'week', 'looking one up says the same');
  { K.clear(); K.send('host', {key: 'key-of-kim-0000', pid: K.pid}); const code = (await K.wait('code')).code, lob = async (code, cfg) => { K.clear(); K.send('lob', {code, key: 'key-of-kim-0000', ph: 'lobby', P: [{id: K.id, name: 'K'}], cfg: {max: 8, cap: 8, ...cfg}}); await K.sync(); return (K.got.find(m => m.t == 'no') || {}).why };
    ok(await lob(code, {open: true}) == 'week' && !await sees(H1, code) && await lob('ZZ33', {open: true}) == 'week' && await lob('ZZ34', {open: true, pub: 1, pn: 5}) == 'week' && !await sees(H1, 'ZZ33') && !await sees(H1, 'ZZ34'), 'nor by making one without saying that it is public, or under a code of their own');
    await lob('ZZ35', {open: false}); await lob('ZZ35', {open: false, pub: 1, pn: 5}); const n = await device('pnew', 'New'); n.send('pub', {pid: n.pid}); const p = await n.wait('pub'); ok(p && p.code != 'ZZ35', 'and nobody is sent into a private game that calls itself the public one'); n.ws.close(); K.send('bye', {code: 'ZZ35'}); await K.sync() }
  { const t = await device('pkim2', 'Kim', K.tok, 'device-of-new'); ok(await joins(t, g.code) == 'week', 'on another device of theirs too'); t.ws.close();
    const n = await device('pkim3', 'Kimmy', undefined, 'device-of-pkim'); ok(await joins(n, g.code) == 'week', 'a new account on the same device is still them'); n.ws.close() }
  { const o = await device('pvic1', 'V1', V[1].tok, 'device-of-pkim'); ok(await joins(o, g.code) == 'in', 'but not somebody else\'s own account there'); o.send('bye', {code: g.code}); await o.sync(); o.ws.close() }
  H1.send('bye', {code: g.code}); await H1.sync();
  g = await game(H1, {lv: 'code'}); ok(await joins(K, g.code) == 'in', 'private games still work'); for (const x of [H1, K]) { x.send('bye', {code: g.code}); await x.sync() }
  { const q = await game(K, {lv: 'code', key: 'key-of-kim-0000'}); ok(/^[A-Z0-9]{4}$/.test(q.code), 'making them too'); K.send('bye', {code: q.code}); await K.sync() }
  /* the owner lifts it; and a week that is over leaves nothing behind */
  ok(/pkim \[/.test(tool('boots')) && /may play/.test(tool('letin', K.me.id)) && /Nobody/.test(tool('boots')), 'the owner sees who is out, and lets them in again');
  g = await game(H1, {lv: 'pub'}); ok(await joins(K, g.code) == 'in', 'at once, without a restart'); for (const x of [H1, K]) { x.send('bye', {code: g.code}); await x.sync() }
  k = await once(K, V[3]); ok(k.b == 1, 'and they start again from nothing');
  { const j = file(); j.by[K.pid] = {name: 'Kim', L: [], at: Date.now() - 7 * 864e5, till: Date.now() + 1500}; writeFileSync(FILE, JSON.stringify(j)); g = await game(H1, {lv: 'pub'}); const was = await joins(K, g.code); await sleep(1600); ok(was == 'week' && await joins(K, g.code) == 'in', 'when the week is over they come in by themselves'); for (const x of [H1, K]) { x.send('bye', {code: g.code}); await x.sync() }
    k = await once(K, V[3]); ok(k.b == 1, 'with a clean count') }
  { const j = file(); j.by[K.pid].L[0].at -= 864e5; writeFileSync(FILE, JSON.stringify(j)); k = await once(K, V[4]); ok(k.b == 1, 'a boot more than a day old no longer counts') }
} catch (e) { console.log('FAIL', e); fails++ }
srv.kill();
if (/error/i.test(slog)) { console.log(slog.split('\n').filter(l => /error/i.test(l)).slice(0, 5).join('\n')); fails++ }
console.log(fails ? fails + ' failed' : 'all good'); process.exit(fails ? 1 : 0);
