// Name rules, server side (no browser): random name to start; unique names (case, accents and spacing ignored);
// live availability checks; a confirmed change; two changes on the first day, one a day after; a normal save
// cannot get around the rule; everything survives a restart.
// Usage: node scripts/test-name-rules.mjs    Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000);
const DATA = mkdtempSync(join(tmpdir(), 'gw-name-'));
let srv = null, slog = '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function start() {
  srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
  srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
  for (let i = 0; i < 100 && !/server on http:\/\/127\.0\.0\.1:\d+/.test(slog.split('shutting down').pop()); i++) await sleep(100);
}
async function stop() { srv.kill('SIGTERM'); await new Promise(r => srv.on('exit', r)); }
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
async function client(id) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {id, ws, got,
    send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})),
    async wait(t, test = () => true, ms = 3000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(15) } return null },
    clear() { got.length = 0 }};
  c.send('ping', {c: 1}); await c.wait('pong');
  c.acct = async (op, o = {}) => { c.clear(); c.send('acct', {op, tok: c.tok, ...o}); return c.wait('acct', m => m.op == op) };
  return c;
}
async function device(id, name) {
  const c = await client(id);
  c.clear(); c.send('acct', {op: 'hello', tok: null, name, ap: {}, set: {}, at: Date.now()});
  const m = await c.wait('acct', m => m.op == 'hello');
  c.me = m && m.me; c.tok = m && (m.tok || null);
  return c;
}
try {
  await start();
  /* ---- a random name to start, and no two people with the same name ---- */
  const A = await device('a', 'Ada');
  ok(A.me && A.me.name == 'Ada' && A.me.fc, 'a new account keeps the name it asked for when it is free');
  const B = await device('b', '');
  ok(B.me && /^[A-Za-z]+ [A-Za-z]+$/.test(B.me.name) && B.me.name !== 'Ada', 'a new account without a name gets a random one: ' + (B.me && B.me.name));
  const B2 = await device('b2', 'Ada');
  ok(B2.me && B2.me.name && B2.me.name.toLowerCase() !== 'ada', 'a taken name on a new account is replaced by a free random one: ' + (B2.me && B2.me.name));
  const E = await device('e', 'Élodie'), E2 = await device('e2', 'Elodie'), C = await device('c', 'Cleo');
  ok(E.me.name == 'Élodie' && E2.me.name.toLowerCase() !== 'elodie', 'accents do not make a second name (Élodie / Elodie): ' + E2.me.name);

  /* ---- checking as you type ---- */
  let r = await B.acct('namecheck', {name: 'Ada', q: 1});
  ok(r && r.ok && r.avail === 0 && r.code == 'taken' && /taken/i.test(r.msg) && r.q === 1, 'check: a taken name is refused with a clear message (also any case): ' + JSON.stringify(r));
  r = await B.acct('namecheck', {name: 'Bram'});
  ok(r && r.ok && r.avail === 1 && r.can === 1 && /available/i.test(r.msg) && r.state.left == 2 && r.state.first, 'check: a free name is available, with 2 changes left on the first day: ' + JSON.stringify(r));
  r = await B.acct('namecheck', {name: B.me.name});
  ok(r && r.code == 'same' && r.avail === 0, 'check: your own name is not offered as a change');
  r = await B.acct('namecheck', {name: '   '});
  ok(r && r.code == 'bad' && r.avail === 0, 'check: an empty name is refused');

  /* ---- first day: two confirmed changes, then no more ---- */
  r = await B.acct('rename', {name: 'Bram'});
  ok(r && r.err && r.code == 'confirm' && B.me.name, 'a change without saying yes is refused');
  B.clear(); r = await B.acct('rename', {name: 'Bram', confirm: 1, q: 7});
  ok(r && r.ok && r.me.name == 'Bram' && r.me.nm.left == 1 && r.me.nm.n == 1 && r.q === 7, 'first day, change 1 of 2 works');
  r = await B.acct('namecheck', {name: 'Bram Two'});
  ok(r && r.avail === 1 && r.can === 1 && r.state.left == 1, 'after one change: one left today');
  r = await B.acct('rename', {name: 'Bram', confirm: 1});
  ok(r && r.err && r.code == 'same', 'changing to the same name changes nothing and uses nothing');
  r = await B.acct('rename', {name: 'Cleo', confirm: 1});
  ok(r && r.err && r.code == 'taken' && r.name == 'Bram', 'a taken name is refused and the old name stays');
  r = await A.acct('rename', {name: 'Ada Two', confirm: 1});
  ok(r && r.ok && r.me.name == 'Ada Two', 'A first change works (Ada Two)');
  r = await A.acct('rename', {name: 'Ada Three', confirm: 1});
  ok(r && r.ok && r.me.name == 'Ada Three' && r.me.nm.left == 0, 'A second change on the first day works (Ada Three), 0 left');
  r = await A.acct('rename', {name: 'Ada Four', confirm: 1});
  ok(r && r.err && r.code == 'limit' && r.state.left === 0 && /tomorrow/i.test(r.err) && r.name == 'Ada Three', 'third change on the first day is refused: ' + (r && r.err));
  r = await A.acct('namecheck', {name: 'Ada Four'});
  ok(r && r.avail === 1 && r.can === 0 && /no name changes left/i.test(r.msg), 'check: a free name still says no name changes are left today');
  r = await B2.acct('namecheck', {name: 'ADA  tHREE'});
  ok(r && r.avail === 0 && r.code == 'taken', 'names are unique ignoring case and spacing (ADA  tHREE)');

  /* ---- a normal save cannot get around the limit or uniqueness ---- */
  A.clear(); r = await A.acct('save', {name: 'Sneaky', ap: {sk: 3}, at: Date.now()});
  ok(r && r.nameErr && r.nameCode == 'limit' && r.me.name == 'Ada Three' && r.me.ap.sk == 3, 'save with a new name after the limit: the look saves, the name does not change');
  r = await B.acct('save', {name: 'Ada Three', ap: {sk: 4}, at: Date.now()});
  ok(r && r.nameErr && r.nameCode == 'taken' && r.me.name == 'Bram' && r.me.ap.sk == 4, 'save with a taken name: the name is refused, the look is saved');

  /* ---- a later day: one change, and the allowance comes back each day ---- */
  await stop();
  const file = join(DATA, 'accounts.json'), acc = JSON.parse(readFileSync(file, 'utf8'));
  const aid = A.me.id, bid = B.me.id, oldDay = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10), yday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  acc.byId[aid].made = Date.now() - 3 * 864e5; acc.byId[aid].nmc = {day: yday, n: 2};
  acc.byId[bid].made = Date.now() - 3 * 864e5; acc.byId[bid].nmc = {day: yday, n: 1};
  writeFileSync(file, JSON.stringify(acc));
  await start();
  const A2 = await client('a2'); A2.clear(); A2.send('acct', {op: 'hello', tok: A.tok, name: '', ap: {}, set: {}, at: 0});
  const h = await A2.wait('acct', m => m.op == 'hello'); A2.tok = A.tok;
  ok(h && h.me && h.me.name == 'Ada Three' && h.me.nm.max == 1 && h.me.nm.left == 1 && !h.me.nm.first, 'after a restart and on a later day: the name is kept and 1 change is allowed: ' + JSON.stringify(h && h.me && h.me.nm));
  r = await A2.acct('rename', {name: 'Ada Next', confirm: 1});
  ok(r && r.ok && r.me.name == 'Ada Next' && r.me.nm.left == 0 && r.me.nm.max == 1, 'later day: one change works');
  r = await A2.acct('rename', {name: 'Ada Again', confirm: 1});
  ok(r && r.err && r.code == 'limit' && /name change for today/i.test(r.err), 'later day: a second change on the same day is refused');
  const B3 = await client('b3'); B3.clear(); B3.send('acct', {op: 'hello', tok: B.tok, name: '', ap: {}, set: {}, at: 0});
  const hb = await B3.wait('acct', m => m.op == 'hello'); B3.tok = B.tok;
  ok(hb && hb.me && hb.me.name == 'Bram' && hb.me.nm.max == 1 && hb.me.nm.left == 1 && hb.me.nm.n == 0, 'old usage on an earlier day does not carry over: the new day starts fresh with 1 change');
  r = await B3.acct('rename', {name: 'Bram Next', confirm: 1});
  ok(r && r.ok && r.me.name == 'Bram Next' && r.me.nm.left == 0, 'the fresh day allows its 1 change');
  r = await B3.acct('rename', {name: 'Bram More', confirm: 1});
  ok(r && r.err && r.code == 'limit', 'and then refuses a second change that day');
  ok(!/TypeError|ReferenceError|social error/.test(slog), 'the server logged no errors');
} catch (e) { console.error(e); fails++ }
try { srv.kill() } catch (e) {}
if (fails) { console.error(fails + ' failed\n' + slog.split('\n').slice(-30).join('\n')); process.exit(1) }
console.log('name rules ok');
process.exit(0);
