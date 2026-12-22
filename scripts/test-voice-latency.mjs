// Voice latency, end to end (owner message 100: "it almost seems like it packages the thing up and sends it when you
// finish recording"). Two real pages in one headless Chromium talk through server/server.js; Wren speaks, Hollis
// listens. Wren's microphone is a generator in her own page (a buzzy 180 Hz voice-like tone, switched on and off
// sharply), so every syllable has a known start. Probes (AudioWorklets that note the first sample of each sound after
// a silence) sit along the path:
//   in    Wren: where the microphone enters the voice chain (the filter right behind the mic source node, which the
//         game may make again, vStall)
//   sent  Wren: what goes into the WebRTC track (after the mask and the gate)
//   recv  Hollis: Wren's voice as it comes out of the connection into Web Audio
//   ear   Hollis: after her volume / proximity gain (what goes to the speakers when echo cancelling is off)
//   loop  Hollis: after the echo-cancel loopback (what goes to the speakers with echo cancelling on), if there is one
//   tap   Hollis: "ear" through one more MediaStream hop, like the loop's probe has (loop - tap = the loop's own cost)
// Times are the audio clocks mapped to the shared wall clock (getOutputTimestamp), so they compare across pages.
// Cases, for each voice setting (no change, default male, default female):
//   open-first   open mic, a first word after 1.2 s of silence (the gate has to open)
//   open-cont    open mic, syllables in running speech (the gate stays open)
//   ptt-press    push to talk pressed while already speaking (press -> heard)
//   ptt-cold     the first press after the microphone was closed (a new game), the site allowed to use it
//   ptt-first    the same before the site may use the microphone (it opens on the press)
//   ptt-speak    push to talk held, then a word starts
// Prints milliseconds (median, min-max) per stage, and the receive side's jitter buffer from getStats.
// The machine running this is often very busy: compare runs made on the same machine; the in-graph numbers (in ->
// sent) do not depend on load much.
// Usage: node scripts/build.mjs && node scripts/test-voice-latency.mjs [label]   (MASKS=off,m,f  REPS=6  LOOP=1)
import {createRequire} from 'node:module';
import {mkdtempSync, writeFileSync, mkdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname);
const label = process.argv[2] || 'run';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MASKS = (process.env.MASKS || 'off,m,f').split(','), REPS = +(process.env.REPS || 6);
let fails = 0;
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };

const port = 20000 + Math.floor(Math.random() * 20000), DATA = mkdtempSync(join(tmpdir(), 'gw-lat-'));
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: root, DATA_DIR: DATA}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start\n' + srvLog); process.exit(1) }

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required',
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']});
const errs = [];
const stop = async code => { try { await b.close() } catch (e) {} srv.kill(); process.exit(code) };

/* page-side helpers, installed before the game loads */
function pageHelpers() {
  window.__T = 1;
  try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', JSON.stringify({v: 'a'})) } catch (e) {}
  /* the microphone is a generator in this page's own audio context */
  const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia = async c => {
    const AU = window.__AU; if (!c || !c.audio || !AU || !AU.ctx) return real(c);
    if (!window.__gen) {
      const x = AU.ctx, o = x.createOscillator(), lp = x.createBiquadFilter(), g = x.createGain(), d = x.createMediaStreamDestination();
      o.type = 'sawtooth'; o.frequency.value = 180; lp.type = 'lowpass'; lp.frequency.value = 3200; g.gain.value = 0;
      o.connect(lp); lp.connect(g); g.connect(d); o.start();
      window.__gen = g; window.__genD = d;
    }
    window.__getUM = (window.__getUM || 0) + 1;
    /* a copy of the track each time (the game stops its tracks when it closes the microphone) */
    return new MediaStream([window.__genD.stream.getAudioTracks()[0].clone()]);
  };
  window.__wall = t => { const ts = __AU.ctx.getOutputTimestamp(); return performance.timeOrigin + ts.performanceTime + (t - ts.contextTime) * 1000 };
  window.__now = () => performance.timeOrigin + performance.now();
  window.__on = {};
  /* a probe: the first sample of each sound after at least 60 ms of quiet */
  /* armed after 60 ms below the quiet level; fires at the first sample above the sound level (a sound can take a few
     samples to rise through the quiet level after a codec) */
  const SRC = `class P extends AudioWorkletProcessor{constructor(o){super();this.n=o.processorOptions.name;this.env=0;this.quiet=1e9;this.armed=true;this.dec=Math.exp(-1/(.008*sampleRate))}
    process(I){const x=I[0]&&I[0][0];const sr=sampleRate,Q=.06*sr;if(!x){this.quiet+=128;if(this.quiet>Q)this.armed=true;return true}
    for(let i=0;i<x.length;i++){const a=Math.abs(x[i]);this.env=a>this.env?a:this.env*this.dec;
      if(this.env<.006){if(++this.quiet>Q)this.armed=true}else this.quiet=0;
      if(this.armed&&this.env>.02){this.armed=false;this.port.postMessage({n:this.n,t:(currentFrame+i)/sr})}}return true}}
    registerProcessor('lat-probe',P)`;
  window.__probe = async (name, node) => {
    const x = __AU.ctx;
    if (!window.__pmod) window.__pmod = x.audioWorklet.addModule(URL.createObjectURL(new Blob([SRC], {type: 'text/javascript'})));
    await window.__pmod;
    window.__pn = window.__pn || {};
    const old = window.__pn[name]; if (old && old.from === node) return;
    if (old) try { old.from.disconnect(old.p) } catch (e) {}
    const p = new AudioWorkletNode(x, 'lat-probe', {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: {name}});
    const z = x.createGain(); z.gain.value = 0; p.connect(z); z.connect(x.destination);
    p.port.onmessage = e => (window.__on[e.data.n] = window.__on[e.data.n] || []).push(__wall(e.data.t));
    node.connect(p); window.__pn[name] = {p, from: node};
  };
  /* a pattern of syllables: on ms, off ms, n times, starting a little ahead */
  window.__burst = (on, off, n, lvl = .35) => {
    const AU = __AU, g = window.__gen.gain, t0 = AU.ctx.currentTime + .08;
    g.cancelScheduledValues(0); g.setValueAtTime(0, AU.ctx.currentTime);
    for (let k = 0; k < n; k++) { const t = t0 + k * (on + off) / 1000; g.setValueAtTime(lvl, t); g.setValueAtTime(0, t + on / 1000) }
    return (t0 + n * (on + off) / 1000 - AU.ctx.currentTime) * 1000;
  };
}

async function player(name) {
  const ctx = await b.newContext({viewport: {width: 1100, height: 650}});
  await ctx.grantPermissions(['microphone']);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|voice/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(pageHelpers);
  await p.goto(`http://127.0.0.1:${port}/`, {timeout: 300000, waitUntil: 'domcontentloaded'});
  await p.waitForFunction(() => window.__E, null, {timeout: 300000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`ME.name=${JSON.stringify(name)};S.tut=1;audioInit();AU.ctx&&AU.ctx.resume();window.__AU=AU;0`);
  const until = async (expr, what, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(expr)) return true; await sleep(150) } log('timed out:', name, what); ok(false, name + ': ' + what); return false };
  return {p, E, until, name};
}
const [A, B] = await Promise.all([player('Wren'), player('Hollis')]);
for (const P of [A, B]) await P.until(`Net.kind=='online'&&ACCT.ready`, 'online and signed in', 120000);
await A.E(`SET.open=false;SET.fill=false;SET.max=6;SET.mon=1;SET.who='ai';hostGame(0)`);
await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'a game code');
const code = await A.E('LB.code');
await B.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
await B.until(`!$('lobby').hidden&&LB.in`, 'in the lobby');
await A.until(`LB.players.length>=2`, 'both in the lobby');
const idA = await A.E('Net.id');
/* headphones are told from loudspeakers by name (no echo-cancel loop needed with them) */
if (await A.E(`typeof vIsHp=='function'`)) {
  const hp = ['Default - Headphones (Realtek(R) Audio)', 'Headset Microphone (HyperX Cloud II)', 'AirPods Pro', 'Galaxy Buds2', 'SteelSeries Arctis 7 Game', 'Default - Headset Earphone (Logitech G Pro X)'];
  const sp = ['Default - Speakers (Realtek(R) Audio)', 'Speakerphone', 'Headset earpiece', 'MacBook Pro Speakers', 'Microphone Array (Intel Smart Sound)', 'Fake Default Audio Input', 'JBL Flip 5', ''];
  const r = await A.E(`[${JSON.stringify(hp)}.map(vIsHp),${JSON.stringify(sp)}.map(vIsHp)]`);
  ok(r[0].every(Boolean) && !r[1].some(Boolean), 'headphones and headsets are told from loudspeakers by name (' + JSON.stringify(r) + ')');
}
/* both open mic (Hollis's generator stays silent, so her gate never opens; her microphone being open is what puts the
   echo-cancel loop in) */
for (const P of [A, B]) await P.E(`vcSet('mode','open');vcSet('mask','off');vcSet('ec',${process.env.LOOP === '0' ? 0 : 1});0`);
await A.until(`VC.live&&!!VC.mic&&!!window.__gen`, 'voice on with the generator microphone (Wren)');
await B.until(`VC.live&&!!VC.mic`, 'voice on (Hollis)');
await B.until(`(VC.peers.get(${JSON.stringify(idA)})||{pc:{}}).pc.connectionState=='connected'&&!!VC.peers.get(${JSON.stringify(idA)}).src`, 'Hollis connected to Wren', 90000);
const PROBES_A = `(async()=>{await __probe('in',VC.mic.hpD||VC.mic.src);await __probe('sent',VC.mic.gate);return 1})()`;
const PROBES_B = `(async()=>{const P=VC.peers.get(${JSON.stringify(idA)});await __probe('recv',P.lp);await __probe('ear',P.vol);
  /* tap: the same sound through one more MediaStream hop inside the page: what the loop's own probe costs (so the
     loop's own delay is loop - ear - (tap - ear)) */
  if(!P.tapD){P.tapD=AU.ctx.createMediaStreamDestination();P.vol.connect(P.tapD);P.tapS=AU.ctx.createMediaStreamSource(P.tapD.stream)}await __probe('tap',P.tapS);
  if(VC.loop){if(!VC.loop.tap){const r=VC.loop.b.getReceivers()[0];if(r&&r.track){VC.loop.tap=AU.ctx.createMediaStreamSource(new MediaStream([r.track]))}}if(VC.loop.tap)await __probe('loop',VC.loop.tap)}return 1})()`;
await A.E(PROBES_A); await B.E(PROBES_B);
log('setup', JSON.stringify(await B.E(`({sr:AU.ctx.sampleRate,base:AU.ctx.baseLatency,out:AU.ctx.outputLatency,loop:!!VC.loop})`)));

/* RT=1 (root only): run the browser and the server at a real-time priority while measuring, so a machine busy with
   other work does not starve the audio threads (that makes every adaptive jitter buffer grow to hundreds of ms and
   hides what the game itself adds). Back to normal before the end. */
const rtTids = () => {
  const {execFileSync} = require('node:child_process'), {readdirSync} = require('node:fs');
  const ps = execFileSync('ps', ['-eo', 'pid=,ppid=']).toString().trim().split('\n').map(l => l.trim().split(/\s+/).map(Number));
  const mine = new Set([process.pid]); let grew = true;
  while (grew) { grew = false; for (const [p, pp] of ps) if (mine.has(pp) && !mine.has(p)) { mine.add(p); grew = true } }
  mine.delete(process.pid);
  const t = []; for (const p of mine) try { for (const x of readdirSync(`/proc/${p}/task`)) t.push(x) } catch (e) {}
  return t;
};
const setRT = (on, quiet) => { if (!process.env.RT) return; const {spawnSync} = require('node:child_process'); let n = 0; for (const t of rtTids()) if (!spawnSync('chrt', on ? ['-r', '-p', '1', t] : ['-o', '-p', '0', t]).status) n++; if (!quiet) log(on ? 'real-time priority for' : 'normal priority again for', n, 'threads') };
setRT(true);
/* after a change of priority the jitter buffers take a while to come down: talk for a while first */
await A.E(`__burst(250,120,30)`); await sleep(12000);
/* REPL=dir: keep the pages and run dir/cmd.mjs bodies as they appear (for looking into a problem without reloading) */
if (process.env.REPL) {
  const {existsSync, readFileSync, unlinkSync} = await import('node:fs');
  const dir = process.env.REPL; log('repl ready');
  for (;;) {
    await sleep(300);
    const f = join(dir, 'cmd.mjs'); if (!existsSync(f)) continue;
    const src = readFileSync(f, 'utf8'); unlinkSync(f);
    if (/^\s*exit/.test(src)) break;
    let res; try { res = await (new Function('A', 'B', 'sleep', 'log', 'idA', 'return (async()=>{' + src + '})()'))(A, B, sleep, log, idA) } catch (e) { res = 'ERR ' + e.message }
    writeFileSync(join(dir, 'out.txt'), typeof res == 'string' ? res : JSON.stringify(res, null, 1));
  }
}

/* one case: run the speech on Wren, collect onsets on both pages, pair each "in" with the first onset after it */
const STAGES = ['sent', 'recv', 'ear', 'loop', 'tap'];
/* a key press, timed on the audio clock like the probes (the gate acts from the next block the audio thread renders) */
const PRESS = `(()=>{const t=__wall(AU.ctx.currentTime);dispatchEvent(new KeyboardEvent('keydown',{code:pttKey()}));return t})()`;
async function measure(kind, run) {
  setRT(true, true);                       // threads started since (a new microphone, a new connection) too
  await A.E(`window.__on={};0`); await B.E(`window.__on={};0`);
  const s0 = await stats(), t0 = Date.now(), n0 = {a: await A.E('VC.negs||0'), b: await B.E('VC.negs||0')};
  const marks = await run();               // wall times the delays are counted from (the "in" onsets if not given)
  await sleep(2500);
  const s1 = await stats(), dt = (Date.now() - t0) / 1000, n1 = {a: await A.E('VC.negs||0'), b: await B.E('VC.negs||0')};
  const jb = (x, y) => y && x && y.em > x.em ? 1000 * (y.d - x.d) / (y.em - x.em) : NaN;
  const net = {jb: jb(s0.r, s1.r), loop: jb(s0.lp, s1.lp), pps: (s1.out - s0.out) / dt, negs: n1.a - n0.a + n1.b - n0.b};
  const a = await A.E(`window.__on`), bb = await B.E(`window.__on`);
  const from = marks || a.in || [];
  if (process.env.DBG) { const z = from[0] || 0; log(kind, 'raw', JSON.stringify({from: from.map(v => +(v - z).toFixed(1)), ...Object.fromEntries(Object.entries({...a, ...bb}).map(([k, v]) => [k, v.map(x => +(x - z).toFixed(1))]))}), JSON.stringify(await B.E(`(()=>{const t=AU.ctx.getOutputTimestamp();return [t.contextTime,t.performanceTime,AU.ctx.currentTime,performance.now()]})()`))) }
  const on = {sent: a.sent || [], recv: bb.recv || [], ear: bb.ear || [], loop: bb.loop || [], tap: bb.tap || []};
  const d = {};
  for (const s of STAGES) {
    d[s] = from.map((t, k) => { const nx = from[k + 1] ?? Infinity, x = on[s].find(v => v >= t - 3 && v < Math.min(nx, t + 3000)); return x == null ? null : x - t }).filter(v => v != null);
  }
  return {kind, n: from.length, d, net};
}
const med = a => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1] };
const fmt = a => a.length ? `${med(a).toFixed(0).padStart(4)} (${Math.min(...a).toFixed(0)}-${Math.max(...a).toFixed(0)})` : '   -';
const pad = (x, n) => (x + ' '.repeat(n)).slice(0, Math.max(n, x.length + 1));
const rows = [];
const stats = async () => ({...(await B.E(`(async()=>{const P=VC.peers.get(${JSON.stringify(idA)});const st=await P.pc.getStats();let r={};st.forEach(x=>{if(x.type=='inbound-rtp'&&x.kind=='audio')r={d:x.jitterBufferDelay,em:x.jitterBufferEmittedCount,jb:x.jitterBufferEmittedCount?1000*x.jitterBufferDelay/x.jitterBufferEmittedCount:0,jbt:x.jitterBufferEmittedCount?1000*(x.jitterBufferTargetDelay||0)/x.jitterBufferEmittedCount:0,jbm:x.jitterBufferEmittedCount?1000*(x.jitterBufferMinimumDelay||0)/x.jitterBufferEmittedCount:0,proc:x.totalSamplesReceived?1000*(x.totalProcessingDelay||0)/x.jitterBufferEmittedCount:0,conc:x.concealedSamples,pk:x.packetsReceived}});
  let lp={};if(VC.loop){const s2=await VC.loop.b.getStats();s2.forEach(x=>{if(x.type=='inbound-rtp'&&x.kind=='audio')lp={d:x.jitterBufferDelay,em:x.jitterBufferEmittedCount,jb:x.jitterBufferEmittedCount?1000*x.jitterBufferDelay/x.jitterBufferEmittedCount:0}})}
  return {r,lp}})()`)), out: await A.E(`(async()=>{const P=[...VC.peers.values()][0];if(!P)return 0;const st=await P.pc.getStats();let n=0;st.forEach(x=>{if(x.type=='outbound-rtp'&&x.kind=='audio')n=x.packetsSent});return n})()`)});

for (const mask of MASKS) {
  await A.E(`vcSet('mode','open');vMaskSet(${JSON.stringify(mask)});VC.selfMute=false;0`);
  await A.E(PROBES_A); await B.E(PROBES_B);
  /* let the mask find the voice's pitch first (it follows the speaker over a few seconds) */
  await A.E(`__burst(250,120,12)`); await sleep(5500);
  const pk0 = (await stats()).r.pk || 0;
  /* (in ptt-press the voice is already there when the key goes down; in ptt-speak the key is held, then a word) */
  /* open mic: a first word after silence */
  rows.push({mask, ...(await measure('open-first', async () => { for (let k = 0; k < REPS; k++) { await A.E(`__burst(300,0,1)`); await sleep(1700) } return null }))});
  /* open mic: running speech */
  rows.push({mask, ...(await measure('open-cont', async () => { await A.E(`__burst(220,260,${REPS * 2})`); await sleep(REPS * 2 * 480 + 300); return null }))});
  /* push to talk: pressed while already speaking (the delay counts from the press) */
  await A.E(`vcSet('mode','ptt');VC.ptt=false;0`); await sleep(700);
  rows.push({mask, ...(await measure('ptt-press', async () => {
    await A.E(`__burst(${REPS * 1400 + 600},0,1)`); await sleep(400);
    const presses = [];
    for (let k = 0; k < REPS; k++) {
      presses.push(await A.E(PRESS));
      await sleep(500); await A.E(`dispatchEvent(new KeyboardEvent('keyup',{code:pttKey()}));0`); await sleep(900);
    }
    return presses;
  }))});
  /* push to talk, the first press after the microphone was closed (a new night, a new game) */
  if (mask == MASKS[0]) rows.push({mask, ...(await measure('ptt-cold', async () => {
    const presses = [];
    for (let k = 0; k < Math.min(REPS, 4); k++) {
      await A.E(`vMicStop();VC.ptt=false;0`); await sleep(1500);
      await A.E(`__burst(1500,0,1)`); await sleep(300);
      presses.push(await A.E(PRESS));
      await sleep(700); await A.E(`dispatchEvent(new KeyboardEvent('keyup',{code:pttKey()}));0`); await sleep(900);
    }
    await A.until(`!!VC.mic`, 'the microphone open again'); await A.E(PROBES_A);
    return presses;
  }))});
  /* push to talk, the first press ever (the site may not use the microphone yet: it opens on the press) */
  if (mask == MASKS[0]) rows.push({mask, ...(await measure('ptt-first', async () => {
    const presses = [];
    for (let k = 0; k < Math.min(REPS, 4); k++) {
      await A.E(`VC.perm='prompt';vMicStop();VC.ptt=false;0`); await sleep(1500);
      await A.E(`__burst(1500,0,1)`); await sleep(300);
      presses.push(await A.E(PRESS));
      await sleep(700); await A.E(`dispatchEvent(new KeyboardEvent('keyup',{code:pttKey()}));0`); await sleep(900);
    }
    await A.E(`VC.perm='granted';0`); await A.until(`!!VC.mic`, 'the microphone open again'); await A.E(PROBES_A);
    return presses;
  }))});
  /* push to talk held, then a word (also shows whether the jitter buffer is still swollen from the cases above) */
  rows.push({mask, ...(await measure('ptt-speak', async () => {
    await A.E(`dispatchEvent(new KeyboardEvent('keydown',{code:pttKey()}));0`); await sleep(300);
    for (let k = 0; k < REPS; k++) { await A.E(`__burst(250,0,1)`); await sleep(900) }
    await A.E(`dispatchEvent(new KeyboardEvent('keyup',{code:pttKey()}));0`);
    return null;
  }))});
  const st = await stats();
  log(`mask ${mask}: receive jitter buffer ${st.r.jb?.toFixed(1)} ms (target ${st.r.jbt?.toFixed(1)}, min ${st.r.jbm?.toFixed(1)}), decode+processing ${st.r.proc?.toFixed(1)} ms, concealed ${st.r.conc}, ${((st.r.pk - pk0) / 1)} packets; loop jitter buffer ${st.lp.jb?.toFixed(1) ?? '-'} ms`);
}

/* a pause in Wren's sound (her audio stopped for a moment, as when her page is hidden), then she talks again: the
   listener must not be left with a swollen jitter buffer (it went to 1.5 s for a minute; now the connection is made
   again within seconds) */
if (!process.env.NOPAUSE) {
  await A.E(`vcSet('mode','open');vMaskSet('off');0`);
  const drops0 = await B.E(`(VC.drops||[]).filter(d=>d[1]=='resync').length`);
  await A.E(`AU.ctx.suspend();0`); await sleep(1500); await A.E(`AU.ctx.resume();0`);
  await A.E(`__burst(250,120,60)`); await sleep(15000);
  await B.until(`(VC.peers.get(${JSON.stringify(idA)})||{pc:{}}).pc.connectionState=='connected'&&!!VC.peers.get(${JSON.stringify(idA)}).src`, 'Hollis connected to Wren after the pause', 60000);
  await sleep(3000);
  await A.E(PROBES_A); await B.E(PROBES_B);
  rows.push({mask: 'off', ...(await measure('after-pause', async () => { for (let k = 0; k < REPS; k++) { await A.E(`__burst(300,0,1)`); await sleep(1700) } return null }))});
  log('after the pause: resyncs', (await B.E(`(VC.drops||[]).filter(d=>d[1]=='resync').length`)) - drops0, 'drops', JSON.stringify(await B.E(`VC.drops||[]`)));
}

setRT(false);
/* the table */
const out = [`voice latency (${label}), ms from the sound entering Wren's microphone chain (ptt-press: from the key press); median (min-max)`,
  'mask  case         n   ' + STAGES.map(s => pad(s, 15)).join('') + 'jitterbuf  loop-jb  pkt/s  renegotiations'];
for (const r of rows) out.push(`${r.mask.padEnd(5)} ${r.kind.padEnd(11)} ${String(r.n).padStart(2)}   ` + STAGES.map(s => pad(fmt(r.d[s]), 15)).join('') + `${r.net.jb.toFixed(0).padStart(6)}    ${r.net.loop.toFixed(0).padStart(6)}  ${r.net.pps.toFixed(0).padStart(5)}  ${r.net.negs}`);
console.log(out.join('\n'));
mkdirSync(join(root, '.shots-voice'), {recursive: true});
writeFileSync(join(root, '.shots-voice', `latency-${label}.txt`), out.join('\n') + '\n');
for (const r of rows) ok(r.d.ear.length >= Math.max(1, r.n - 1), `${r.mask} ${r.kind}: heard ${r.d.ear.length}/${r.n}`);
ok(rows.every(r => !/ptt-(press|speak)/.test(r.kind) || !r.net.negs), 'talking never remakes or renegotiates the connection');
/* a microphone opening must not leave the listener's jitter buffer swollen (it once went to 1.5 s for minutes) */
{ const i = rows.findIndex(r => r.kind == 'ptt-first'), nx = rows[i + 1]; if (i >= 0 && nx) ok(nx.net.jb < 300, `after a first press the listener's jitter buffer stays small (${nx.net.jb.toFixed(0)} ms in the next case)`) }
{ const r = rows.find(r => r.kind == 'after-pause'); if (r) ok(r.net.jb < 300 && med(r.d.ear) < 400, `after a pause in the speaker's sound the voice is live again (${med(r.d.ear).toFixed(0)} ms, jitter buffer ${r.net.jb.toFixed(0)} ms)`) }
if (errs.length) { console.log(errs.slice(0, 10).join('\n')); ok(false, 'no page errors') }
console.log(fails ? fails + ' FAILED' : 'voice latency measured');
await stop(fails ? 1 : 0);
