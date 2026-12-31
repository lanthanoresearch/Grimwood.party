// Voices through the server ('vr', server/chat.js) and somebody whose line can hardly carry the game: the real server, plain Node,
// and a made-up slow line in front of one listener. What waits for such a line waits in the system's buffers, where the server does
// not see it, so every voice too many makes the whole night late (it was 7 seconds after half a minute of four people talking).
//   - on 75 kB a second, 55 of them the game's: four people talk, and the game stays in time; whoever is let through comes whole;
//   - on a good line that only stutters (350 ms, every 2.5 s) nothing of a voice is left out;
//   - several people who send as much as they can to one listener do not fill that listener's line.
// Usage: node scripts/test-voice-slow.mjs   (about 50 s)
import {mkdtempSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import net from 'node:net';
const root = resolve(process.env.GAME || new URL('..', import.meta.url).pathname);
let req; try { req = createRequire(join(root, 'server/package.json')); req.resolve('ws') } catch (e) { req = createRequire('/home/user/Grimwood.party/server/package.json') }
const WebSocket = req('ws'), sleep = ms => new Promise(r => setTimeout(r, ms)), port = 30000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-slow-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let slog = ''; srv.stdout.on('data', d => slog += d); srv.stderr.on('data', d => slog += d); for (let i = 0; i < 300 && !slog.includes('server on'); i++) await sleep(100);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'FAIL  ') + t); if (!c) bad++ };
/* the line: so many bytes a second to the listener, and nothing at all for `stall` ms every 2.5 s */
const line = {rate: 1e9, stall: 0};
const proxy = net.createServer(c => {
  const s = net.connect(port, '127.0.0.1'); let left = 0, last = Date.now(); c.pipe(s); s.pause();
  const t = setInterval(() => { const n = Date.now(); if (n % 2500 < line.stall) { last = n; return } left = Math.min(line.rate * .1, left + (n - last) * line.rate / 1e3); last = n; while (left > 0) { const b = s.read(Math.min(s.readableLength || 1, Math.max(1, left | 0))) || s.read(); if (!b) break; left -= b.length; c.write(b) } }, 10);
  for (const x of [s, c]) { x.on('error', () => {}); x.on('close', () => { clearInterval(t); s.destroy(); c.destroy() }) }
}).listen(0, '127.0.0.1'); await new Promise(r => proxy.on('listening', r));
async function person(id, p = port) {
  const ws = new WebSocket(`ws://127.0.0.1:${p}/ws`), got = []; await new Promise(r => ws.on('open', r));
  const c = {id, ws, on: null, bytes: 0, send: (t, o = {}) => ws.send(JSON.stringify({t, from: id, ...o})), async wait(t, f = () => true) { for (let i = 0; i < 800; i++) { const m = got.find(m => m.t == t && f(m)); if (m) return m; await sleep(10) } throw new Error('no ' + t) }};
  ws.on('message', d => { c.bytes += d.length; const m = JSON.parse(d); if (c.on) c.on(m); else got.push(m) });
  c.send('acct', {op: 'hello', name: id}); const tok = (await c.wait('acct')).tok; c.send('acct', {op: 'age', tok, v: 'a'}); await c.wait('acct', m => m.op == 'age'); return c;
}
try {
  const H = await person('host1'), L = []; for (let i = 0; i < 6; i++) L.push(await person('pl' + i)); const V = await person('slow', proxy.address().port);
  H.send('host', {key: 'hostkey-123456'}); const code = (await H.wait('code')).code; H.send('lob', {code, key: 'hostkey-123456', ph: 'lobby', P: [{id: 'host1', name: 'H'}], cfg: {open: false, max: 12}}); for (const c of [...L, V]) c.send('join', {code, name: c.id}); await sleep(300);
  let late = [], vr = {}; V.on = m => { if (m.t == 's') late.push(Date.now() - m.at); if (m.t == 'vr') (vr[m.from] = vr[m.from] || []).push(m.q) };
  const every = (ms, f) => { const t0 = Date.now(); let k = 0; const i = setInterval(() => { while (Date.now() - t0 >= k * ms) f(k++) }, 8); return () => clearInterval(i) };
  const pad = 'x'.repeat(2700), piece = 'A'.repeat(220), night = every(50, () => H.send('s', {code, at: Date.now(), pad})), talk = n => every(40, q => { for (const c of L.slice(0, n)) c.send('vr', {code, to: ['slow'], q, c: 0, d: [piece, piece]}) });
  const lateBy = () => { const a = late.sort((x, y) => x - y), r = [a[a.length >> 1], a[Math.floor(a.length * .95)]]; late = []; return r }, voices = () => { const v = vr; vr = {}; return v };
  line.rate = 250e3; line.stall = 350; let stop = talk(1); await sleep(10000); stop(); await sleep(500); let v = voices(), n = (v.pl0 || []).length; ok(n >= 245, `a line that stutters, but has room: ${n} of 250 pieces of a voice get there`);
  line.rate = 75e3; line.stall = 0; await sleep(1000); lateBy(); voices(); stop = talk(4); await sleep(10000); const a = lateBy(); voices(); await sleep(14000); const b = lateBy(); v = voices(); stop();
  ok(a[1] < 1500 && b[1] < 800 && b[0] < 500, `four people talk to somebody whose line has room for one: the game is late by ${a} ms at first and ${b} after ten seconds (half of it, 95 of 100)`);
  const whole = Object.values(v).map(q => { let g = 0; for (let i = 1; i < q.length; i++) if (q[i] == q[i - 1] + 1) g++; return [q.length, g / Math.max(1, q.length - 1)] }).sort((x, y) => y[0] - x[0])[0] || [0, 0]; ok(whole[0] > 100 && whole[1] > .95, `and one of them is heard, in one piece (${whole[0]} of 350, ${Math.round(whole[1] * 100)} % without a hole)`);
  line.rate = 1e9; await sleep(4000); const big = 'A'.repeat(690), b0 = V.bytes, t0 = Date.now(); stop = every(50, q => { for (const c of L) c.send('vr', {code, to: ['slow'], q, c: 0, d: [big, big]}) }); await sleep(5000); stop(); const kb = (V.bytes - b0) / (Date.now() - t0) - 55; ok(kb < 90, `six people who send all they can to one: ${Math.round(kb)} kB a second get there, not 170`);
  night(); ok(!/error/i.test(slog), 'no errors in the server\'s log');
} catch (e) { ok(false, e.stack || e) }
console.log(bad ? bad + ' failed' : 'voices leave the game its line'); srv.kill(); process.exit(bad ? 1 : 0);
