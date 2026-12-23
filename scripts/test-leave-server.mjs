// Leaving or losing the connection, as the game server tells it (owner message 101): a leave is never lost and never taken
// for a drop, whatever the host's page is doing at that moment, and a page that only changed networks is not gone at all.
// Starts server/server.js on a random port and talks to it with plain sockets (no browser).
// Usage: node scripts/test-leave-server.mjs        Needs: cd server && npm install
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const root = resolve(new URL('..', import.meta.url).pathname);
const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
const port = 30000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-lvs-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d);
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 100 && !slog.includes('server on'); i++) await sleep(100);
let fails = 0;
const ok = (c, what, more) => { console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more == null ? '' : ' :: ' + JSON.stringify(more))); if (!c) fails++ };
async function client(id) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`), got = [];
  await new Promise(r => ws.on('open', r));
  ws.on('message', d => { try { got.push(JSON.parse(d)) } catch (e) {} });
  const c = {id, ws, got,
    send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})),
    async wait(t, test = () => true, ms = 4000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const m = got.find(m => m.t == t && test(m)); if (m) { got.splice(got.indexOf(m), 1); return m } await sleep(20) } return null },
    clear() { got.length = 0 }};
  c.send('ping', {c: 1}); await c.wait('pong');
  return c;
}
const KEY = 'keyH-123456', dev = c => 'd' + c + '00000000';
/* a night: h hosts, the others are in it (known by their device ids) */
let nn = 0;
async function night(names) {
  const k = ++nn, L = []; for (const n of names) L.push(await client(n + k));
  const [h, ...o] = L; h.send('host', {key: KEY}); const code = (await h.wait('code')).code;
  const lob = (c, ids, ph = 'night', key = KEY) => c.send('lob', {code, key, ph, P: ids.map(id => ({id, name: id})), pids: Object.fromEntries(names.map((n, i) => [dev(n + k), i + 1])), cfg: {ppl: 8, mon: 1, len: 20, cap: 8, max: 8, open: true, name: 'T'}});
  lob(h, [h.id], 'lobby');
  for (const c of o) { c.send('join', {code, name: c.id, pid: dev(c.id)}); await h.wait('join', m => m.from == c.id) }
  h.send('go', {code, setup: {}}); lob(h, L.map(c => c.id)); h.send('s', {code, gt: 1, E: []});
  for (const c of o) await c.wait('s');
  for (const c of L) c.clear();
  return {k, L, code, lob, snap: c => c.send('s', {code, gt: 2, E: []})};
}
try {
  { const {L: [h, b, c], code, snap} = await night(['h', 'b', 'c']);
    b.send('bye', {code}); const m = await h.wait('bye', m => m.from == b.id); ok(m && !m.drop, 'Leave: the host hears a leave');
    snap(h); const g = await h.wait('gone', m => m.id == b.id); ok(g && !g.drop && g.pid == dev(b.id), 'and once more after its next snapshot, in case it was not running', g);
    snap(h); ok(!(await h.wait('gone', () => true, 300)), 'only once');
    c.ws.terminate(); const d = await h.wait('bye', m => m.from == c.id); ok(d && d.drop == 1, 'a dead socket: a drop'); snap(h); const e = await h.wait('gone', m => m.id == c.id); ok(e && e.drop == 1, 'the note says drop too', e); }

  { const {L: [h, b, c], code, lob, snap} = await night(['h', 'b', 'c']);
    h.ws.terminate(); await sleep(200); b.send('bye', {code}); await sleep(100); c.clear();
    const mig = await c.wait('mig', () => true, 12000); ok(mig && mig.host == c.id, 'the host drops, Bram leaves while nobody hosts, Cleo takes over');
    ok(!(await c.wait('bye', m => m.from == b.id, 300)), '(his bye went by before she hosted)');
    lob(c, [c.id, b.id], 'night', 'keyC-123456'); snap(c); const G = [await c.wait('gone', m => m.id == b.id), await c.wait('gone', m => m.id == h.id)];
    ok(G[0] && !G[0].drop && G[1] && G[1].drop == 1, 'the new host is told: Bram left, the old host dropped', G); }

  { const {k, L: [h, b, c], code, lob, snap} = await night(['h', 'b', 'c']);
    h.ws.terminate(); await sleep(100); b.send('bye', {code}); c.ws.terminate(); await sleep(100);
    /* the host's page reloaded: a new id, the old key; c is back before the night runs */
    const h2 = await client('hh' + k), c2 = await client(c.id + 'x'); h2.send('lob', {code, key: KEY, ph: 'night', P: [{id: h2.id, name: 'h'}], pids: {[dev('h' + k)]: 1, [dev('b' + k)]: 2, [dev('c' + k)]: 3}, cfg: {ppl: 8, cap: 8, max: 8}});
    await sleep(100); c2.send('back', {code, pid: dev(c.id)}); await h2.wait('back'); snap(h2);
    const g = await h2.wait('gone', m => m.id == b.id); ok(g && !g.drop && g.pid == dev('b' + k), 'a leave while the host\'s page reloads: told when its night runs again', g);
    ok(!(await h2.wait('gone', m => m.id == c.id, 300)), 'someone who dropped and is back is not said to be gone'); }

  { const {L: [h, b], code, snap} = await night(['h', 'b']);
    /* Leave tapped with no signal: the server only sees the socket die */
    b.ws.terminate(); const d = await h.wait('bye', m => m.from == b.id); snap(h); await h.wait('gone', m => m.drop == 1); ok(d && d.drop == 1, 'no signal as Leave is tapped: at first a drop');
    const b2 = await client(b.id); b2.send('gone', {code, pid: dev(b.id)}); const a = await b2.wait('gone', m => m.ok == 1); ok(a && !a.wait, 'online again, the page says it left: taken down', a);
    snap(h); const g = await h.wait('gone', m => m.id == b.id); ok(g && !g.drop, 'and the host is told it was a leave', g);
    const x = await client('xx'); x.send('gone', {code, pid: dev('nobody')}); ok(!!(await x.wait('gone', m => m.ok)), 'someone who was never in it: answered'); snap(h); ok(!(await h.wait('gone', () => true, 300)), 'and nobody is told anything');
    const y = await client('yy'); y.send('gone', {code, pid: 'a' + 'someone'}); const w = await y.wait('gone', m => m.ok); ok(w && w.wait, 'an account id the server has not checked: ask again', w); }

  { const {L: [h, b, c], code, snap} = await night(['h', 'b', 'c']);
    /* the phone changed networks: a new socket, and the old one dies later */
    const b2 = await client(b.id); b2.send('back', {code, pid: dev(b.id)}); await h.wait('back'); b.ws.terminate(); await sleep(200); snap(h);
    ok(!(await h.wait('bye', () => true, 400)) && !(await h.wait('gone', () => true, 200)), 'an old connection dying after the page is back on a new one: nobody is gone');
    /* and leaving while the old one still hangs there */
    const c2 = await client(c.id); c2.send('back', {code, pid: dev(c.id)}); await h.wait('back'); c2.send('bye', {code}); const m = await h.wait('bye', m => m.from == c.id); c.ws.terminate(); await sleep(200);
    ok(m && !m.drop && !(await h.wait('bye', () => true, 300)), 'leaving takes the old connection along: one leave, no drop after it', m); }

  { const {L: [h, b], code, snap} = await night(['h', 'b']);
    b.send('bye', {code}); await h.wait('bye'); b.send('join', {code, name: 'b', pid: dev(b.id)}); await h.wait('join'); snap(h);
    ok(!(await h.wait('gone', () => true, 300)), 'left and joined again at once: the new person is not said to be gone');
    b.ws.terminate(); await h.wait('bye', m => m.drop == 1); h.send('kick', {code, to: '', pid: dev(b.id)}); await sleep(50);
    const b2 = await client('b2'); b2.send('join', {code, name: 'b', pid: dev(b.id)}); const n = await b2.wait('no'); ok(n && n.why == 'kicked', 'someone disconnected and removed by the host stays out', n);
    b.clear(); const z = await client('zz'); z.send('join', {code, name: 'z', pid: dev('zz')}); await h.wait('join'); z.send('kick', {code, to: '', pid: dev(h.id)}); await sleep(50); z.send('peek', {code, pid: dev(h.id)}); ok(!!(await z.wait('peek')), 'nobody but the host can remove anyone'); }
} catch (e) { fails++; console.log('FAIL exception', e.stack || e) }
srv.kill();
if (/error/i.test(slog)) { fails++; console.log('FAIL server log:\n' + slog) }
console.log(fails ? fails + ' failed' : 'leave server ok');
process.exit(fails ? 1 : 0);
