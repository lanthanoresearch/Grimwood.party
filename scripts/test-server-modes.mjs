// Server tests for the open woods (the always-on public game: {t:'pub'}) and the host removing someone ({t:'kick'}).
// Usage: node scripts/test-server-modes.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-srv-')), GW_MAX_PLAYERS: '50'}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
for (let i = 0; i < 100 && !slog.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* a client: remembers every message; wait(t, test) resolves with the first matching one (also ones already in) */
async function client(id) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {id, ws, got,
    send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})),
    async wait(t, test = () => true, ms = 3000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(20) } return null },
    clear() { got.length = 0 }};
  c.send('ping', {c: 1}); await c.wait('pong');
  return c;
}
const lob = (c, code, key, P, extra = {}) => c.send('lob', {code, key, ph: 'lobby', P: P.map(id => ({id, name: id})), cfg: {ppl: 12, mon: 1, len: 20, open: true, name: 'T', cap: 12}, ...extra});

try {
  /* ---------- the open woods ---------- */
  const a = await client('a'), b = await client('b'), c = await client('c'), d = await client('d');
  a.send('pub', {pid: 'da'});
  const pa = await a.wait('pub'); ok(pa && pa.host == 1, 'no open woods yet: the first to ask is told to open them');
  b.send('pub', {pid: 'db'});
  const pb = await b.wait('pub'); ok(pb && pb.wait == 1, 'someone is opening them: the next one is told to wait a moment');
  a.send('host', {key: 'keyA-123456'}); const code = (await a.wait('code')).code;
  lob(a, code, 'keyA-123456', ['a'], {ph: 'night', cfg: {ppl: 8, max: 8, cap: 8, mon: 1, len: 0, open: true, name: 'The public game', pub: 1, pn: 1964321, left: 500, late: true, full: false, taken: 1}});
  await sleep(100);
  b.send('pub', {pid: 'db'});
  const pb2 = await b.wait('pub'); ok(pb2 && pb2.code == code, 'once they are open, everyone is sent there: ' + (pb2 && pb2.code));
  b.send('join', {code, name: 'b', pid: 'db'}); ok(!!(await a.wait('join', m => m.from == 'b')), 'and gets to the host');
  b.send('list'); const L = await b.wait('list'); ok(L && L.rooms.some(r => r.code == code && r.pub), 'the open woods are listed as the public game');
  const who = await c.wait('who', () => true, 5000); ok(who && who.pub == 2, 'everyone hears how many are in the open woods: ' + (who && who.pub));
  ok(who && who.pg && who.pg.n == 1964321 && who.pg.left > 490 && who.pg.left <= 500 && Math.abs(who.at - Date.now()) < 5000, 'which one is on, how long still, and the time: ' + JSON.stringify(who && who.pg));
  /* a second public game only when the first is full (of people) */
  lob(a, code, 'keyA-123456', ['a', 'b'], {ph: 'night', cfg: {ppl: 2, max: 2, cap: 2, mon: 1, len: 0, open: true, pub: 1, full: true, taken: 2}});
  await sleep(100);
  c.send('pub', {pid: 'dc'}); const pc = await c.wait('pub'); ok(pc && pc.host == 1, 'the open woods are full of people: a new one is opened');
  /* ---------- removing someone ---------- */
  d.send('host', {key: 'keyD-123456'}); const code2 = (await d.wait('code')).code;
  lob(d, code2, 'keyD-123456', ['d']);
  const e = await client('e'), f = await client('f');
  e.send('join', {code: code2, name: 'e', pid: 'de'}); f.send('join', {code: code2, name: 'f', pid: 'df'});
  ok(!!(await d.wait('join', m => m.from == 'e')) && !!(await d.wait('join', m => m.from == 'f')), 'e and f join d\'s game');
  e.send('kick', {code: code2, to: 'f'}); ok(!(await f.wait('kicked', () => true, 300)), 'only the host can remove someone');
  d.send('kick', {code: code2, to: 'e'});
  const ke = await e.wait('kicked'); ok(ke && ke.code == code2, 'the host removes e: e is told');
  ok(!!(await f.wait('bye', m => m.from == 'e')), 'the others see e go');
  d.send('s', {code: code2, gt: 1, E: []}); ok(!(await e.wait('s', () => true, 300)), 'e gets nothing more from that game');
  e.send('join', {code: code2, name: 'e', pid: 'de'}); const ne = await e.wait('no'); ok(ne && ne.why == 'kicked', 'e cannot come back in');
  const e2 = await client('e2'); e2.send('join', {code: code2, name: 'e', pid: 'de'}); const ne2 = await e2.wait('no');
  ok(ne2 && ne2.why == 'kicked', 'not even from a new connection with the same device');
  e2.send('peek', {code: code2, pid: 'de'}); ok(!!(await e2.wait('no', m => m.why == 'kicked')), 'peek says so too');
  /* only that game: the next one the same host makes lets them in */
  d.send('host', {key: 'keyD2-123456'}); const code3 = (await d.wait('code')).code; lob(d, code3, 'keyD2-123456', ['d']); await sleep(100);
  e2.send('join', {code: code3, name: 'e', pid: 'de'}); ok(!!(await d.wait('join', m => m.from == e2.id && m.code == code3)), 'the host\'s next game lets them in');
  f.send('kick', {code: code2, to: 'd'}); ok(!(await d.wait('kicked', () => true, 300)), 'a player cannot remove the host');
} catch (err) { fails++; console.error(err) }
srv.kill();
console.log(fails ? fails + ' failed' : 'server modes ok');
process.exit(fails ? 1 : 0);
