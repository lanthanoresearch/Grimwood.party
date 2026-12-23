// Server unit tests (no browser): the site-wide cap and its first-come line, host hand-over, games closing when
// nobody is left, the per-game cap. Starts server/server.js with GW_MAX_PLAYERS=3 on a random port.
// Usage: node scripts/test-server.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-srv-')), GW_MAX_PLAYERS: '3'}, stdio: ['ignore', 'pipe', 'pipe']});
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
  /* three places on the whole site */
  const a = await client('a'), b = await client('b'), c = await client('c'), d = await client('d'), e = await client('e'), f = await client('f');
  a.send('host', {key: 'keyA-123456'});
  const code = (await a.wait('code')).code; ok(/^[A-Z0-9]{4}$/.test(code), 'a new game gets a code: ' + code);
  lob(a, code, 'keyA-123456', ['a']);
  b.send('join', {code, name: 'b'}); c.send('join', {code, name: 'c'});
  ok(!!(await a.wait('join', m => m.from == 'b')) && !!(await a.wait('join', m => m.from == 'c')), 'b and c reach the host (3 of 3 places taken)');
  lob(a, code, 'keyA-123456', ['a', 'b', 'c']);
  /* the site is full: d, e and f wait in line, first come first served */
  d.send('join', {code, name: 'd'}); await sleep(50); e.send('host', {key: 'keyE-123456'}); await sleep(50); f.send('join', {code, name: 'f'});
  const ld = await d.wait('line'), le = await e.wait('line'), lf = await f.wait('line');
  ok(ld && ld.pos == 1 && le && le.pos == 2 && lf && lf.pos == 3, 'site full: d, e, f are 1st, 2nd, 3rd in line');
  ok(ld && ld.want.t == 'join' && ld.want.code == code && le.want.t == 'host', 'the line remembers what each wanted');
  ok(ld && ld.est >= 10, 'with an estimate: ' + (ld && ld.est) + ' s');
  ok(!(await a.wait('join', m => m.from == 'd', 300)), 'd did not get into the game');
  /* no way around the line: a 'lob' for a code nobody holds is lined, other messages to it make no game */
  const z = await client('z'); z.send('s', {code: 'ZZZZ', gt: 1, E: []}); z.send('lob', {code: 'ZZQQ', key: 'abcdefghij', ph: 'lobby', P: [{id: 'z', name: 'z'}], cfg: {open: true}});
  ok(!!(await z.wait('line', () => true, 1500)), 'site full: a raw lob to a new code waits in line too');
  z.send('list'); const zl = await z.wait('list');
  ok(zl && !zl.rooms.some(r => r.code == 'ZZQQ' || r.code == 'ZZZZ'), 'and neither code became a game');
  z.send('unline'); z.ws.close(); await sleep(50);
  /* sent now and then: the first ones may be from before everybody was in line */
  const who = await a.wait('who', m => m.act == 3 && m.line == 3, 8000);
  ok(who && who.act == 3 && who.cap == 3 && who.line == 3, 'everyone hears the site is full (act 3 of 3, 3 waiting)');
  /* f leaves the line; c leaves the game: d's turn (e and f keep waiting) */
  f.send('unline'); await sleep(100);
  c.send('bye', {code});
  const td = await d.wait('turn');
  ok(td && td.want.code == code, 'a place came free: d (first in line) is told it is their turn');
  const le2 = await e.wait('line', m => m.pos == 1, 3000);
  ok(!!le2, 'e moves up to 1st');
  ok(!(await e.wait('turn', () => true, 400)), 'e does not get a turn while d holds the place');
  d.send('join', {code, name: 'd'});
  ok(!!(await a.wait('join', m => m.from == 'd')), 'd gets in with its reserved place');
  /* the host leaves: the game is handed to the first player the host listed, the code stays */
  lob(a, code, 'keyA-123456', ['a', 'b', 'd']);
  await sleep(100);
  a.send('bye', {code, host: 1});
  const mb = await b.wait('mig'), md = await d.wait('mig');
  ok(mb && mb.host == 'b' && md && md.host == 'b' && mb.code == code, 'host left: b hosts now, same code');
  ok(!!(await d.wait('bye', m => m.from == 'a')), 'the others hear the old host left (after the hand-over)');
  const te = await e.wait('turn', () => true, 3000);
  ok(!!te && te.want.t == 'host', 'a left the site: e gets its turn to create a game');
  /* the new host takes over with a key of its own; the old key no longer works */
  lob(b, code, 'keyB-123456', ['b', 'd']);
  b.send('peek', {code}); const pk = await b.wait('peek');
  ok(pk && pk.ok && pk.meta.n == 2, 'the game lives on under the new host (2 people)');
  const a2 = await client('a2'); lob(a2, code, 'keyA-123456', ['a2']);
  const nh = await a2.wait('no', m => m.why == 'nothost');
  ok(!!nh, 'the old host coming back with its old key is told someone else hosts');
  a2.send('bye', {code}); await sleep(50);
  /* only the host can send host-only messages */
  d.send('go', {code, setup: {}}); ok(!(await b.wait('go', () => true, 300)), 'a non-host cannot start a night');
  /* the host vanishes (no bye): after the grace time the game is handed on (in the lobby 60 s, so a slow phone
     reloading the page takes it back; not before 50 s) */
  b.ws.terminate();
  ok(!(await d.wait('mig', () => true, 50000)), 'host vanished in the lobby: nobody takes over for the first 50 s (room for a slow reload)');
  const md2 = await d.wait('mig', () => true, 15000);
  ok(md2 && md2.host == 'd', 'host vanished: after the grace time d hosts');
  ok(!!(await d.wait('bye', m => m.from == 'b' && m.drop)), 'and d hears b dropped');
  /* the last player leaves: the game closes at once */
  d.send('bye', {code}); await sleep(100);
  const g = await client('g'); g.send('peek', {code});
  const gone = await g.wait('no');
  ok(gone && gone.why == 'none', 'nobody left: the game is closed');
  /* per-game cap from the host's own count */
  e.send('host', {key: 'keyE-123456'}); const code2 = (await e.wait('code')).code;
  lob(e, code2, 'keyE-123456', ['e', 'x1'], {cfg: {cap: 2, open: false}});
  g.send('join', {code: code2, name: 'g'}); const full = await g.wait('no');
  ok(full && full.why == 'full', 'a game with as many people as it takes answers full at once');
  g.send('list'); const L = await g.wait('list');
  ok(L && !L.rooms.some(r => r.code == code2), 'a code-only game is not listed');
} catch (err) { fails++; console.error(err) }
srv.kill();
console.log(fails ? fails + ' failed' : 'server ok');
process.exit(fails ? 1 : 0);
