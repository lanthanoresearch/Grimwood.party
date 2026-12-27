// Server tests for the player directory, profiles, requests, blocks and privacy (no browser). Starts server/server.js
// on a random port with a fresh data folder (with a few accounts from before profiles, to check they migrate), then:
//   - the directory lists everyone with a name (not nameless device accounts), people online first, paged;
//     'new' lists the newest accounts first;
//   - search by name: any part, any case, accents ignored, the whole name first; by friend code: exact, with or
//     without the dash, and it also finds someone with no name yet;
//   - requests: anyone can ask anyone; accept makes friends; decline is quiet (the asker still sees "Asked",
//     asking again changes nothing and reaches nobody); a declined request can still be accepted later;
//     withdrawing it; requests run out after 30 days (checked on a stored old request);
//   - block: ends a friendship, drops requests both ways, the blocked person's requests go nowhere (and they are
//     not told), they stop finding you; unblock;
//   - profiles: look, code, totals, achievements; joined / started playing / friend count hidden by default and shown
//     when turned on; online status for everyone, friends or nobody; your own profile shows everything;
//   - totals from finished nights (nights, survived, monster nights and kills, time, distance, hits, maps, first night),
//     and achievements (only ever added, bad ids dropped);
//   - bad input: wrong types, huge strings, unknown ids, floods (rate limits) never crash the server;
//   - everything survives a server restart (accounts.json written atomically).
// Usage: node scripts/test-profiles.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync, writeFileSync, readFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000);
const DATA = mkdtempSync(join(tmpdir(), 'gw-prof-'));
const H = s => createHash('sha256').update(s).digest('hex');
/* accounts from before profiles: an old request (35 days ago, so it has run out), a few named players */
const old = Date.now() - 35 * 864e5;
writeFileSync(join(DATA, 'accounts.json'), JSON.stringify({byId: {
  uold1: {id: 'uold1', fc: 'OLDAAA', name: 'Élodie', toks: {[H('tok-old-1')]: 1}, made: old, seen: old, fr: {}, rin: {uold2: old}, st: {n: 3, s: 1, k: 2}},
  uold2: {id: 'uold2', fc: 'OLDBBB', name: 'Grandpa Joe', toks: {[H('tok-old-2')]: 1}, made: old - 1000, seen: old, fr: {}, rin: {}},
  /* thirty players for paging */
  ...Object.fromEntries(Array.from({length: 30}, (_, i) => ['uwalk' + i, {id: 'uwalk' + i, fc: 'WALK' + 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[i] + 'A', name: 'Walker ' + String(i).padStart(2, '0'), toks: {}, made: old + i, seen: old + i}])),
}}));

let srv = null, slog = '';
async function start() {
  srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
  srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
  for (let i = 0; i < 100 && !/server on http:\/\/127.0.0.1:\d+/.test(slog.split('shutting down').pop()); i++) await sleep(100);
}
async function stop() { srv.kill('SIGTERM'); await new Promise(r => srv.on('exit', r)); }
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function client(id) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {id, ws, got,
    send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})),
    async wait(t, test = () => true, ms = 3000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(15) } return null },
    clear() { got.length = 0 }};
  c.send('ping', {c: 1}); await c.wait('pong');
  return c;
}
async function device(id, name, tok, ap) {
  const c = await client(id);
  c.send('acct', {op: 'hello', tok, name, ap});
  const m = await c.wait('acct', m => m.op == 'hello');
  c.me = m && m.me; c.tok = m && (m.tok || tok);
  c.fr = (op, o = {}) => c.send('fr', {op, ...o});
  c.ask = async (op, o = {}, test = () => true) => { c.clear(); c.fr(op, o); return c.wait('fr', m => m.op == op && test(m)) };
  c.list = async () => { c.clear(); c.fr('list'); return c.wait('fr', m => m.op == 'list') };
  return c;
}
const names = r => (r && r.L || []).map(p => p.name);

try {
  await start();
  const ada = await device('a1', 'Ada', null, {sk: 2, hair: 3, top: 2});
  const bram = await device('b1', 'Bram'), cleo = await device('c1', 'Cleo'), adam = await device('d1', 'adam smith');
  const anon = await device('n1', '');   // a device that never set a name

  /* ---- migration ---- */
  const e1 = await device('o1', '', 'tok-old-1');
  ok(e1.me && e1.me.id == 'uold1' && e1.me.pv && e1.me.pv.made === 0 && e1.me.pv.on == 'all' && e1.me.st.m === 0 && e1.me.st.n == 3, 'an account from before profiles gets privacy defaults (all off, online to everyone) and keeps its totals');
  const el = await e1.list();
  ok(el && !el.rin.length, 'its 35-day-old request has run out');
  e1.ws.close(); await sleep(150);

  /* ---- the directory ---- */
  let d = await bram.ask('dir', {});
  ok(d && d.ok && d.n >= 35 && !names(d).includes('') && !names(d).includes('Bram'), 'the directory lists everyone with a name, not nameless accounts and not yourself: ' + names(d).join(', '));
  ok(d && ['Ada', 'Cleo', 'adam smith', anon.me.name].every(n => names(d).slice(0, 4).includes(n)) && names(d).indexOf('Élodie') > 3, 'people who are online come first (Élodie and the stored players are offline)');
  const gj = await bram.ask('dir', {q: 'grandpa'});
  ok(d && d.L.find(p => p.name == 'Ada').pr.st == 'on' && !d.L.find(p => p.name == 'Ada').pr.code && gj && gj.L[0].pr.st == 'off' && !gj.L[0].pr.seen, 'strangers see only "online" or "offline" (no game, no last seen)');
  ok(d && d.L.find(p => p.name == 'Ada').ap && d.L.find(p => p.name == 'Ada').ap.hair == 3, 'each row carries the look (for the portrait)');
  d = await bram.ask('dir', {sort: 'new', off: 24});
  ok(d && names(d)[d.L.length - 1] == 'Grandpa Joe', 'Newest first, the last page ends with the oldest account');
  d = await bram.ask('dir', {sort: 'new'});
  ok(d && names(d)[0] == anon.me.name && names(d)[1] == 'adam smith' && d.n == 36, 'Newest first: the newest account first (the random-named one), then adam smith; 36 named players');
  /* search */
  d = await bram.ask('dir', {q: 'ADA'});
  ok(d && names(d)[0] == 'Ada' && names(d).includes('adam smith') && !names(d).includes('Cleo'), 'search by name, any case: "ADA" finds Ada first, then adam smith');
  d = await bram.ask('dir', {q: 'smi'});
  ok(d && names(d).length == 1 && names(d)[0] == 'adam smith', 'any part of the name: "smi" finds adam smith');
  d = await bram.ask('dir', {q: 'elodie'});
  ok(d && names(d)[0] == 'Élodie', 'accents ignored: "elodie" finds Élodie');
  d = await bram.ask('dir', {q: cleo.me.fc.slice(0, 3) + '-' + cleo.me.fc.slice(3).toLowerCase()});
  ok(d && d.L[0] && d.L[0].id == cleo.me.id && d.code == cleo.me.id, 'search by friend code (dash and lower case are fine) finds Cleo');
  d = await bram.ask('dir', {q: anon.me.fc});
  ok(d && d.L[0] && d.L[0].id == anon.me.id && d.L[0].name == anon.me.name && /\S/.test(d.L[0].name), 'a friend code finds someone, and a new account always has a name: ' + (anon.me.name || ''));
  d = await bram.ask('dir', {q: 'zzzz-nobody'});
  ok(d && d.ok && d.n == 0, 'no match: an empty list, not an error');
  /* paging: thirty Walkers (from the stored accounts) */
  d = await bram.ask('dir', {q: 'walker'});
  const d2 = await bram.ask('dir', {q: 'walker', off: 24});
  ok(d && d.n == 30 && d.L.length == 24 && d2 && d2.L.length == 6 && new Set([...names(d), ...names(d2)]).size == 30, 'paged: 24 a page, the second page has the rest, nobody twice');

  /* ---- requests ---- */
  let r = await ada.ask('add', {fc: bram.me.fc});
  const req = await bram.wait('fr', m => m.op == 'req');
  ok(r && r.ok && req && req.r.id == ada.me.id, 'Ada asks Bram (anyone can ask anyone); Bram gets it live');
  d = await bram.ask('dir', {q: 'Ada'});
  ok(d && d.L[0].rel == 'in', 'in Bram\'s directory, Ada shows as asking him');
  d = await ada.ask('dir', {q: 'Bram'});
  ok(d && d.L[0].rel == 'out', 'in Ada\'s, Bram shows as asked');
  bram.clear(); bram.fr('no', {id: ada.me.id}); const bl = await bram.wait('fr', m => m.op == 'list');
  let al = await ada.list();
  ok(bl && !bl.rin.length && al && al.rout.some(x => x.id == bram.me.id), 'Bram declines: gone from his list; Ada still sees "Asked" (a quiet no)');
  bram.clear(); r = await ada.ask('add', {fc: bram.me.fc});
  ok(r && r.ok && r.again && !(await bram.wait('fr', m => m.op == 'req', 600)), 'asking again after a no: "Asked" for Ada, nothing reaches Bram');
  d = await bram.ask('dir', {q: 'Ada'});
  ok(d && d.L[0].rel == '', 'Bram sees Ada as a stranger again (he can still add her)');
  bram.clear(); bram.fr('add', {fc: ada.me.fc}); r = await bram.wait('fr', m => m.op == 'ok' || m.op == 'add');
  ok(r && r.ok && r.id == ada.me.id, 'Bram changes his mind and adds Ada: friends at once');
  al = await ada.list();
  ok(al && al.fr.some(f => f.id == bram.me.id) && !al.rout.length, 'Ada\'s list: Bram is a friend, nothing waiting');
  /* withdraw */
  await cleo.ask('add', {fc: ada.me.fc}); await ada.wait('fr', m => m.op == 'req');
  cleo.fr('cancel', {id: ada.me.id}); await sleep(150);
  al = await ada.list();
  ok(al && !al.rin.length, 'Cleo takes her request back: it leaves Ada\'s list');

  /* ---- profiles and privacy ---- */
  ada.send('acct', {op: 'stat', tok: ada.tok, d: {n: 1, s: 1, t: 1250, w: 2400, x: 7, mp: 2}, ach: {first_night: 1700000000000, 'bad id!': 1}});
  await ada.wait('acct', m => m.op == 'stat');
  ada.send('acct', {op: 'stat', tok: ada.tok, d: {n: 1, m: 1, k: 3, t: 900, mp: 2}});
  const st2 = await ada.wait('acct', m => m.op == 'stat');
  ok(st2 && st2.me.st.n == 1, 'a second finished night within a minute does not count twice');
  let p = await cleo.ask('prof', {id: ada.me.id});
  ok(p && p.ok && p.p.name == 'Ada' && p.p.fc == ada.me.fc && p.p.ap.hair == 3 && p.p.st.n == 1 && p.p.st.s == 1 && p.p.st.t == 1250 && p.p.st.w == 2400 && p.p.st.x == 7 && p.p.st.mp[2] == 1, 'Cleo opens Ada\'s profile: name, code, look and totals from play');
  ok(p && p.p.ach.first_night && !p.p.ach['bad id!'], 'achievements: kept, a bad id dropped');
  ok(p && p.p.made === undefined && p.p.first === undefined && p.p.nfr === undefined, 'joined, started playing and friend count: hidden by default');
  ok(p && p.p.pr && p.p.pr.st == 'on' && p.p.rel == '', 'online status shows to everyone by default (as "online")');
  r = await ada.ask('pv', {pv: {made: 1, first: 1, nfr: 1}});
  ok(r && r.ok && r.pv.made == 1 && r.pv.nfr == 1, 'Ada turns all three on');
  p = await cleo.ask('prof', {fc: ada.me.fc});
  ok(p && p.p.made > 0 && p.p.first > 0 && p.p.nfr == 1, 'now Cleo sees when Ada joined, when she started playing and that she has 1 friend (by code too)');
  r = await ada.ask('pv', {pv: {made: 0, on: 'fr'}});
  p = await cleo.ask('prof', {id: ada.me.id});
  const pb = await bram.ask('prof', {id: ada.me.id});
  ok(p && p.p.made === undefined && p.p.first > 0 && !p.p.pr && pb && pb.p.pr && pb.p.pr.st == 'on', 'online to friends only: Cleo sees no status, Bram (a friend) does; joined off again');
  r = await ada.ask('pv', {pv: {on: 'no'}});
  const bu = await bram.wait('fr', m => m.op == 'up' && m.f.id == ada.me.id, 1500);
  ok(r && r.pv.on == 'no' && bu && bu.f.st == 'off', 'online to nobody: Bram sees her as offline at once');
  r = await ada.ask('pv', {pv: {on: 'everyone!', made: 'yes'}});
  ok(r && r.pv.on == 'no' && r.pv.made == 1, 'a bad privacy value is ignored');
  await ada.ask('pv', {pv: {on: 'all', made: 0, first: 0, nfr: 0}});
  p = await ada.ask('prof', {id: ada.me.id});
  ok(p && p.p.made > 0 && p.p.nfr == 1 && p.p.pv && p.p.pv.on == 'all', 'your own profile shows everything, and your privacy settings');
  p = await ada.ask('prof', {id: 'u-nobody'});
  ok(p && p.err, 'an unknown player: a clear error');

  /* ---- block ---- */
  await cleo.ask('add', {fc: ada.me.fc}); await ada.wait('fr', m => m.op == 'req');
  r = await ada.ask('blk', {id: cleo.me.id, v: 1});
  al = await ada.list();
  ok(r && r.ok && al && !al.rin.length && al.blk.some(x => x.id == cleo.me.id), 'Ada blocks Cleo: her request goes, Cleo is on Ada\'s blocked list');
  ada.clear(); r = await cleo.ask('add', {fc: ada.me.fc});
  ok(r && r.ok && !r.err && !(await ada.wait('fr', m => m.op == 'req', 600)), 'Cleo asks again: she is not told, and nothing reaches Ada');
  d = await cleo.ask('dir', {q: 'Ada'});
  p = await cleo.ask('prof', {id: ada.me.id});
  ok(d && !names(d).includes('Ada') && p && p.err, 'Cleo no longer finds Ada, nor opens her profile');
  r = await ada.ask('add', {fc: cleo.me.fc});
  ok(r && /blocked/.test(r.err || ''), 'Ada cannot send a request to someone she blocked (she is told to unblock first)');
  await bram.ask('blk', {id: ada.me.id, v: 1});
  ok(!!(await ada.wait('fr', m => m.op == 'gone' && m.id == bram.me.id)), 'blocking a friend ends the friendship (Ada sees Bram go)');
  r = await ada.ask('blk', {id: cleo.me.id, v: 0});
  d = await cleo.ask('dir', {q: 'Ada'});
  ok(r && r.ok && d && names(d).includes('Ada'), 'unblock: Cleo finds Ada again');

  /* ---- bad input never crashes ---- */
  for (const m of [{op: 'dir', q: {x: 1}}, {op: 'dir', q: 'x'.repeat(100000).slice(0, 5000), off: 'a'}, {op: 'prof', id: ['x']}, {op: 'prof', fc: 42}, {op: 'blk', id: null, v: 1},
    {op: 'pv', pv: 'all'}, {op: 'pv', pv: null}, {op: 'add', fc: {}}, {op: 'no', id: 5}])
    bram.fr(m.op, m);
  bram.send('acct', {op: 'stat', tok: bram.tok, d: {n: 1, k: 'lots', t: -5, w: 1e12, mp: 'x'}, ach: 'nope'});
  bram.send('acct', {op: 'save', tok: bram.tok, ach: {['x'.repeat(50)]: 1, ok_one: 'when'}});
  await sleep(300);
  const bs = await bram.ask('prof', {id: bram.me.id});
  ok(bs && bs.ok && bs.p.st.n == 1 && bs.p.st.k == 0 && bs.p.st.t == 0 && bs.p.st.w == 40000 && bs.p.ach.ok_one > 0 && Object.keys(bs.p.ach).length == 1, 'nonsense in totals and achievements is clamped or dropped');
  let errs = 0; bram.clear();
  for (let i = 0; i < 60; i++) bram.fr('dir', {q: 'a'});
  await sleep(500); errs = bram.got.filter(m => m.op == 'dir' && m.err).length;
  ok(errs > 0, 'a flood of searches is slowed down (' + errs + ' of 60 told to wait)');
  ok(!/social error|TypeError|ReferenceError/.test(slog), 'the server logged no errors');

  /* ---- a restart keeps everything ---- */
  await stop();
  ok(existsSync(join(DATA, 'accounts.json')) && !existsSync(join(DATA, 'accounts.json.tmp')) && JSON.parse(readFileSync(join(DATA, 'accounts.json'), 'utf8')).byId[ada.me.id], 'saved on shutdown (written to a temporary file, then moved into place)');
  await start();
  const ada2 = await device('a9', '', ada.tok);
  p = await ada2.ask('prof', {id: ada2.me.id});
  al = await ada2.list();
  ok(p && p.p.st.n == 1 && p.p.ach.first_night && p.p.pv.on == 'all' && al && al.blk.length == 0, 'after a restart: totals, achievements and privacy are all there');
} catch (e) { console.error(e); fails++ }
try { srv.kill() } catch (e) {}
if (fails) { console.error(fails + ' failed\n' + slog.split('\n').slice(-30).join('\n')); process.exit(1) }
console.log('profiles ok');
process.exit(0);
