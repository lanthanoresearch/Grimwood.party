// Load test for server/server.js: how many players can one CPU core relay?
// Starts the server (pinned to one CPU core when `taskset` exists, like the 1 vCPU box), then plays more and more
// 12-player games against it with plain WebSocket clients that send what the game sends:
//   host:    'host' (gets the code), 'lob' every 3 s, a state snapshot 's' 20 times a second (size measured from
//            the real game: a 12-person night packed by packEnt, about S_BYTES)
//   players: 'join', then input 'in' to the host about 33 times a second, 'ping' every 2 s
// At each step it measures the server's CPU (share of one core), memory, event-loop delay (the round trip of a
// ping the server answers itself, and how late snapshots arrive), and bandwidth in and out.
// With CADDY=/path/to/caddy it also puts Caddy in front, on the same core, the way the real server runs
// (HTTPS with a local certificate, reverse_proxy with flush_interval -1), and counts Caddy's CPU and memory too.
// Usage: [CADDY=/path/to/caddy] node scripts/load-test.mjs [maxRooms=16] [secondsPerStep=12] [cpu=3]
// Needs: cd server && npm install
import {spawn, fork} from 'node:child_process';
import {readFileSync, writeFileSync, mkdtempSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';

const root = resolve(new URL('..', import.meta.url).pathname);
const S_BYTES = 5100;      // one snapshot of a 12-person night, as packed by the game (measured: 5030-5074 bytes)
const IN_BYTES = 290;      // one input message (measured)
const IN_HZ = 33, S_HZ = 20, PER = 12;

/* ---------- worker: plays some games ---------- */
if (process.argv[2] == 'worker') {
  const WebSocket = createRequire(join(root, 'server/package.json'))('ws');
  const [url, roomsN, idBase] = [process.argv[3], +process.argv[4], +process.argv[5]];
  const st = {sent: 0, recv: 0, bin: 0, bout: 0, lag: [], rtt: [], up: 0};
  const pad = 'x'.repeat(S_BYTES - 120);
  const socks = [];
  const mk = (id, onMsg) => new Promise(res => {
    const ws = new WebSocket(url, {rejectUnauthorized: false}); socks.push(ws);
    ws.on('open', () => { st.up++; res(ws) });
    ws.on('message', d => { st.recv++; st.bin += d.length; try { onMsg(JSON.parse(d)) } catch (e) {} });
    ws.on('error', () => {});
  });
  const send = (ws, o) => { if (ws.readyState == 1) { const s = JSON.stringify(o); ws.send(s); st.sent++; st.bout += s.length } };
  for (let r = 0; r < roomsN; r++) {
    const hid = 'h' + (idBase + r);
    let code = null;
    const host = await mk(hid, m => { if (m.t == 'code') code = m.code; if (m.t == 'pong') st.rtt.push(Date.now() - m.c) });
    send(host, {t: 'host', from: hid, key: 'k' + hid + 'secretkey'});
    for (let i = 0; i < 100 && !code; i++) await new Promise(r => setTimeout(r, 50));
    if (!code) { console.error('no code'); continue }
    const P = [{id: hid, name: 'Host'}];
    const members = [];
    for (let i = 1; i < PER; i++) {
      const id = 'p' + (idBase + r) + '_' + i;
      const ws = await mk(id, m => {
        if (m.t == 's' && m.ts) st.lag.push(Date.now() - m.ts);
        if (m.t == 'pong') st.rtt.push(Date.now() - m.c);
      });
      send(ws, {t: 'join', from: id, code, name: 'P' + i, pid: id, role: 'h'});
      P.push({id, name: 'P' + i}); members.push([ws, id]);
    }
    const lob = () => send(host, {t: 'lob', from: hid, code, key: 'k' + hid + 'secretkey', ph: 'night', P, cfg: {ppl: 12, mon: 2, len: 20, open: true, name: 'Load ' + r, cap: 12}});
    lob(); setInterval(lob, 3000);
    /* snapshots, spread over the 50 ms so the rooms do not all fire at once */
    setTimeout(() => setInterval(() => send(host, {t: 's', from: hid, code, ts: Date.now(), gt: 1, E: [pad], D: [], V: []}), 1000 / S_HZ), Math.random() * 50);
    for (const [ws, id] of members) {
      setTimeout(() => setInterval(() => send(ws, {t: 'in', from: id, code, to: hid, eid: 1, I: {mx: .3, mz: 1, yaw: 1.234, pitch: -.1, fw: 1, sd: 0}, pad: 'x'.repeat(IN_BYTES - 150)}), 1000 / IN_HZ), Math.random() * 30);
      setTimeout(() => setInterval(() => send(ws, {t: 'ping', from: id, c: Date.now()}), 2000), Math.random() * 2000);
    }
  }
  process.send({ready: 1});
  setInterval(() => { process.send({st}); st.lag = []; st.rtt = []; st.sent = st.recv = st.bin = st.bout = 0 }, 1000);
  process.on('message', m => { if (m.stop) { for (const s of socks) try { s.terminate() } catch (e) {} process.exit(0) } });
} else {
  /* ---------- the controller ---------- */
  const maxRooms = +process.argv[2] || 16, secs = +process.argv[3] || 12, cpu = process.argv[4] ?? '3';
  const port = 30000 + Math.floor(Math.random() * 20000), CADDY = process.env.CADDY, tport = port + 1;
  const url = CADDY ? `wss://127.0.0.1:${tport}/ws` : `ws://127.0.0.1:${port}/ws`;
  const env = {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-load-')), GW_MAX_PLAYERS: '100000'};
  const pin = existsSync('/usr/bin/taskset') || existsSync('/bin/taskset');
  const srv = pin ? spawn('taskset', ['-c', cpu, process.execPath, join(root, 'server/server.js')], {env, stdio: ['ignore', 'pipe', 'pipe']})
    : spawn(process.execPath, [join(root, 'server/server.js')], {env, stdio: ['ignore', 'pipe', 'pipe']});
  let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
  for (let i = 0; i < 100 && !log.includes('server on'); i++) await new Promise(r => setTimeout(r, 100));
  /* the real server process (taskset execs node in place) */
  const pids = [srv.pid], HZ = 100;
  let cad = null;
  if (CADDY) {
    const dir = mkdtempSync(join(tmpdir(), 'gw-caddy-'));
    writeFileSync(join(dir, 'Caddyfile'), `{\n\tadmin off\n\tskip_install_trust\n\tauto_https disable_redirects\n\tstorage file_system ${dir}/data\n}\nhttps://127.0.0.1:${tport} {\n\ttls internal\n\tencode zstd gzip\n\treverse_proxy 127.0.0.1:${port} {\n\t\tflush_interval -1\n\t}\n}\n`);
    const cenv = {...process.env, HOME: dir, XDG_DATA_HOME: dir, XDG_CONFIG_HOME: dir, GOMAXPROCS: '1'};
    cad = pin ? spawn('taskset', ['-c', cpu, CADDY, 'run', '--config', join(dir, 'Caddyfile'), '--adapter', 'caddyfile'], {env: cenv, stdio: ['ignore', 'pipe', 'pipe']})
      : spawn(CADDY, ['run', '--config', join(dir, 'Caddyfile'), '--adapter', 'caddyfile'], {env: cenv, stdio: ['ignore', 'pipe', 'pipe']});
    let cl = ''; cad.stdout.on('data', d => cl += d); cad.stderr.on('data', d => cl += d);
    for (let i = 0; i < 100 && !/serving initial configuration|started background certificate/.test(cl); i++) await new Promise(r => setTimeout(r, 100));
    await new Promise(r => setTimeout(r, 1500));
    pids.push(cad.pid);
  }
  const cpuT = () => pids.reduce((a, pid) => { const f = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return a + (+f[11] + +f[12]) / HZ }, 0);
  const rss = () => pids.reduce((a, pid) => a + +(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8')) || [0, 0])[1] / 1024, 0);
  console.log(`server pid ${srv.pid} on :${port}${CADDY ? `, behind Caddy (pid ${cad.pid}, HTTPS on :${tport}); CPU and memory are both together` : ''}${pin ? ', pinned to CPU ' + cpu : ''}; ${PER}-player games; snapshot ${S_BYTES} B at ${S_HZ}/s, input at ${IN_HZ}/s`);
  console.log('games players  cpu%  rss MB  ping p50/p99 ms  snapshot late p50/p99 ms  in kB/s  out kB/s  msgs/s');
  const workers = [], rows = [];
  let rooms = 0, idBase = 0;
  const pct = (a, q) => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * q))] };
  for (const step of [1, 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32].filter(n => n <= maxRooms)) {
    const add = step - rooms; if (add <= 0) continue;
    /* new games in a worker process of their own (so the load generator is not the bottleneck) */
    const w = fork(new URL(import.meta.url).pathname, ['worker', url, String(add), String(idBase)]); idBase += add; rooms = step;
    const agg = {sent: 0, recv: 0, bin: 0, bout: 0, lag: [], rtt: []};
    w.on('message', m => { if (m.st) { const s = m.st; agg.sent += s.sent; agg.recv += s.recv; agg.bin += s.bin; agg.bout += s.bout; agg.lag.push(...s.lag); agg.rtt.push(...s.rtt) } });
    for (const o of workers) o.removeAllListeners('message'), o.on('message', m => { if (m.st) { const s = m.st; agg.sent += s.sent; agg.recv += s.recv; agg.bin += s.bin; agg.bout += s.bout; agg.lag.push(...s.lag); agg.rtt.push(...s.rtt) } });
    workers.push(w);
    await new Promise(r => w.once('message', r));
    await new Promise(r => setTimeout(r, 3000));   // settle
    for (const k in agg) agg[k] = Array.isArray(agg[k]) ? [] : 0;
    const c0 = cpuT(), t0 = Date.now();
    await new Promise(r => setTimeout(r, secs * 1000));
    const dt = (Date.now() - t0) / 1000, c = (cpuT() - c0) / dt * 100;
    const row = {games: rooms, players: rooms * PER, cpu: +c.toFixed(1), rss: +rss().toFixed(0), p50: pct(agg.rtt, .5), p99: pct(agg.rtt, .99), l50: pct(agg.lag, .5), l99: pct(agg.lag, .99),
      kin: +(agg.bout / dt / 1024).toFixed(0), kout: +(agg.bin / dt / 1024).toFixed(0), mps: +((agg.sent + agg.recv) / dt).toFixed(0)};
    rows.push(row);
    console.log(`${String(row.games).padStart(5)} ${String(row.players).padStart(7)} ${String(row.cpu).padStart(5)} ${String(row.rss).padStart(7)}  ${(row.p50 + '/' + row.p99).padStart(15)}  ${(row.l50 + '/' + row.l99).padStart(24)}  ${String(row.kin).padStart(7)}  ${String(row.kout).padStart(8)}  ${String(row.mps).padStart(6)}`);
    if (row.cpu > 92 || row.l99 > 250) { console.log('stopping: the core is saturated'); break }
  }
  /* players per percent of a core, from the busiest step under 80% (linear: the relay's work is per message) */
  const ok = rows.filter(r => r.cpu < 80 && r.cpu > 5), last = ok[ok.length - 1] || rows[rows.length - 1];
  const perPct = last.players / last.cpu, full = Math.floor(perPct * 100), cap = Math.floor(full * .6);
  console.log(`\none core here relays about ${full} players at 100% CPU (${perPct.toFixed(2)} players per % of a core)`);
  console.log(`with 40% headroom: about ${cap} players; out-bandwidth at that load about ${(last.kout / last.players * cap * 8 / 1024).toFixed(1)} Mbit/s`);
  for (const w of workers) try { w.send({stop: 1}) } catch (e) {}
  srv.kill(); if (cad) cad.kill(); setTimeout(() => process.exit(0), 500);
}
