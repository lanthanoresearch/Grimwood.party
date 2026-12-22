// The server's side of a host whose page stops running in the middle of a night (the phone locks, the browser freezes
// a background tab) while its connection stays open (no browser; scripts/test-host-silent.mjs is the same with two
// real pages). Before, nothing ever closed, and everyone else sat in a frozen night for as long as that lasted.
//   - a host that keeps sending snapshots keeps the game, however long
//   - a host silent in the lobby keeps it (nothing runs there)
//   - a host silent for about 10 s in a night hands it on, to a player whose page runs (not to one that is silent
//     too), and everyone hears the old host as dropped (bye, drop:1)
//   - with nobody whose page runs, nobody gets it
// Usage: node scripts/test-host-silent-server.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-hsrv-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
for (let i = 0; i < 100 && !slog.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function client(id) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {id, ws, got, timers: [],
    send: (t, o = {}) => ws.readyState == 1 && ws.send(JSON.stringify({t, from: id, ...o})),
    /* a page that runs: says something every so often (players in a night ping every 4 s: 90-menu-ui hostWatch) */
    every(ms, f) { const t = setInterval(f, ms); c.timers.push(t); return t },
    stop() { for (const t of c.timers) clearInterval(t); c.timers = [] },
    has: (t, test = () => true) => got.some(m => m.t == t && test(m)),
    async wait(t, test = () => true, ms = 3000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(20) } return null }};
  c.send('ping', {c: 1}); await c.wait('pong');
  return c;
}
const lob = (c, code, key, P, ph) => c.send('lob', {code, key, ph, P: P.map(id => ({id, name: id})), cfg: {ppl: 6, max: 6, mon: 1, len: 20, open: false, name: 'T', cap: 6}, pids: ph == 'lobby' ? undefined : {['d' + c.id]: 1}});
async function game(n, ph, order) {
  const host = await client('h' + n), b = await client('b' + n), c = await client('c' + n);
  host.send('host', {key: 'key-' + n + '-123456'});
  const code = (await host.wait('code')).code;
  for (const p of [b, c]) { p.send('join', {code, name: p.id}); await host.wait('join', m => m.from == p.id) }
  lob(host, code, 'key-' + n + '-123456', order ? order(host, b, c) : [host.id, b.id, c.id], ph);
  await sleep(200);
  return {host, b, c, code};
}
try {
  /* 1. a host that keeps sending snapshots (about 20 a second) keeps the game */
  {
    const {host, b, c, code} = await game(1, 'night');
    host.every(50, () => host.send('s', {code, gt: 1, n: 1, E: []}));
    b.every(3000, () => b.send('ping', {c: 1}));
    await sleep(14000);
    ok(!b.has('mig') && !c.has('mig'), 'a host sending snapshots keeps the game (14 s)');
    for (const p of [host, b, c]) { p.stop(); p.ws.close() }
  }
  /* 2. a host silent in the lobby keeps it */
  {
    const {host, b, c} = await game(2, 'lobby');
    b.every(3000, () => b.send('ping', {c: 1}));
    await sleep(14000);
    ok(!b.has('mig'), 'a host silent in the lobby keeps the game (14 s)');
    for (const p of [host, b, c]) { p.stop(); p.ws.close() }
  }
  /* 3. a night whose host goes silent (its socket open, as a frozen page's is): the game goes to the player whose page
     runs (b pings), not to the one that is silent too (c, though the host lists c first) */
  {
    const {host, b, c, code} = await game(3, 'night', (h, b, c) => [h.id, c.id, b.id]);
    const s = host.every(50, () => host.send('s', {code, gt: 1, n: 1, E: []}));
    b.every(3000, () => b.send('ping', {c: 1}));
    await sleep(3000);
    clearInterval(s);
    const t0 = Date.now();
    const mig = await b.wait('mig', () => true, 20000);
    const after = (Date.now() - t0) / 1000;
    ok(mig && mig.host == b.id, `the game goes to the player whose page runs (${mig ? mig.host : 'nobody'}, after ${after.toFixed(1)} s)`);
    ok(mig && after > 8 && after < 16, 'after about 10 s of silence, not sooner');
    ok(!!(await c.wait('mig', m => m.host == b.id, 2000)), 'the silent player hears it too');
    ok(!!(await host.wait('mig', m => m.host == b.id, 2000)), 'the old host hears it (its page comes back in as a player when it runs again)');
    const bye = await c.wait('bye', m => m.from == host.id, 2000);
    ok(bye && bye.drop == 1, 'the others hear the old host as dropped (its person stands frozen)');
    /* the new host speaks for the game */
    lob(b, code, 'key-3b-123456', [b.id, c.id, host.id], 'night');
    b.every(50, () => b.send('s', {code, gt: 2, n: 2, E: []}));
    const sn = await c.wait('s', m => m.from == b.id, 3000);
    ok(!!sn, 'the new host\'s snapshots reach the others');
    /* the old host wakes and still thinks it hosts: its lob with the old key is refused */
    lob(host, code, 'key-3-123456', [host.id], 'night');
    const no = await host.wait('no', m => m.code == code, 3000);
    ok(no && no.why == 'nothost', 'the old host waking up is told it does not host any more');
    for (const p of [host, b, c]) { p.stop(); p.ws.close() }
  }
  /* 4. nobody else's page runs either: nobody gets it */
  {
    const {host, b, c, code} = await game(4, 'night');
    host.send('s', {code, gt: 1, n: 1, E: []});
    await sleep(14000);
    ok(!b.has('mig') && !c.has('mig'), 'with no other page running, the game is not handed to a frozen one');
    for (const p of [host, b, c]) { p.stop(); p.ws.close() }
  }
} catch (e) { console.log('FAIL', e.stack); fails++ }
srv.kill();
if (fails) { console.log(slog.split('\n').slice(-20).join('\n')); console.log(fails + ' failed'); process.exit(1) }
console.log('host-silent-server ok'); process.exit(0);
