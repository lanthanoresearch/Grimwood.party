// Lag, measured: a host and a player in one online night through server/server.js, each behind a shaped link
// (scripts/lib-netem.mjs: delay, jitter, loss, bandwidth), and numbers for what the player sees and feels:
//   - bandwidth: bytes a second down to the player and up from the host (and up from the player)
//   - input to screen: from pressing forward to your own person moving 1 cm on your screen (ms), and the same on the
//     host's own page (the floor: legs take a moment to get going wherever they run)
//   - others: how far behind the host's truth they are drawn (the best-fitting delay) and how far off the drawn path
//     is from the true one at that delay (mean, p95, max in cm: jerks, rubber-banding and warps show up here),
//     and frames where someone jumps more than 30 cm against where they really went (hitches)
//   - your own person against the host's truth (prediction: drawn ahead of the host, the error is the corrections)
//   - snapshot arrival: gaps between state packets at the player (p50, p95, max ms)
// Pages run their game logic (not the drawing) on timers at about 60 per second, as phones without a GPU would.
// Usage: node scripts/net-lag.mjs [clientProfile=phone4g] [hostProfile=wifi] [seconds=24]
//        (profiles: lan wifi phone4g phone150 phone3g; needs node scripts/build.mjs and the server's npm install)
//        CPU=4 slows the player's page down four times (Chrome's CPU throttling), like a cheap phone
import {createRequire} from 'node:module';
import {mkdtempSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {netem, PROFILES} from './lib-netem.mjs';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = resolve(new URL('..', import.meta.url).pathname);
const [cpName = 'phone4g', hpName = 'wifi', secs = '24'] = process.argv.slice(2);
const SECS = +secs || 24;
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + 's', ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const port = 20000 + Math.floor(Math.random() * 20000);
const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: process.env.LAG_ROOT || root, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-lag-'))}, stdio: ['ignore', 'pipe', 'pipe']});
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
for (let i = 0; i < 100 && !srvLog.includes('server on'); i++) await sleep(100);
if (!srvLog.includes('server on')) { console.error('server did not start\n' + srvLog); process.exit(1) }
const pxA = await netem({target: port, prof: PROFILES[hpName]}), pxB = await netem({target: port, prof: PROFILES[cpName]});
log('server', port, 'host via', pxA.port, hpName, '| player via', pxB.port, cpName);

const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
const errs = [];
const stop = async code => { try { await b.close() } catch (e) {} srv.kill(); pxA.close(); pxB.close(); process.exit(code) };
async function player(name, px) {
  const ctx = await b.newContext({viewport: {width: 800, height: 450}});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(name + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} });
  await p.goto(`http://127.0.0.1:${px.port}/`);
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`ME.name=${JSON.stringify(name)};S.tut=1`);
  /* the game logic on a timer with real time steps (no drawing); every step is recorded while __rec is on */
  await E(`window.__R=[];window.__S=[];window.__rec=0;{const rx0=Net.rx.bind(Net);Net.rx=m=>{if(m&&m.t=='s'&&__rec)__S.push(performance.now());return rx0(m)}}
    (function drive(){const t=performance.now(),dt=min(.05,max(.001,(t-(drive.l||t-16))/1000));drive.l=t;T0+=dt;
      try{if(G.phase!='menu'){if(G.phase=='cut')G.ct=max(G.ct,CUTL);logic(dt);if(__rec&&G.ents){const o={t:performance.timeOrigin+t};for(const e of G.ents)o[e.id]=[e.pos[0],e.pos[1],e.pos[2]];o.g=G.t;if(typeof NSY!='undefined'&&!LB.host){o.D=NSY.D;o.rt=NSY.rt;o.lg=NSY.lastGt;o.st=NSY.lastGt&&NSY.rt>NSY.lastGt?1:0}__R.push(o);if(window.__tick)__tick()}}}catch(e){console.error(e.stack||e)}
      setTimeout(drive,16)})();0`);
  const until = async (expr, what, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await E(expr)) return; await sleep(200) } log('timed out:', name, what); await stop(1) };
  return {p, E, until, name};
}
const [A, B] = await Promise.all([player('Host', pxA), player('Phone', pxB)]);
if (+process.env.CPU > 1) { const cdp = await B.p.context().newCDPSession(B.p); await cdp.send('Emulation.setCPUThrottlingRate', {rate: +process.env.CPU}); log('player page CPU slowed', process.env.CPU, 'times') }
await A.until(`Net.kind=='online'`, 'online'); await B.until(`Net.kind=='online'`, 'online');
await A.E(`SET.open=false;SET.fill=true;SET.max=5;SET.mon=1;SET.who='ai';SET.len=20;hostGame(0)`);
await A.until(`/^[A-Z0-9]{4}$/.test(LB.code)&&Net.room==LB.code`, 'code');
const code = await A.E('LB.code');
await B.E(`openPlay();playView('join');$('codeIn').value='${code}';joinCode('${code}')`);
await B.until(`!$('lobby').hidden&&LB.in`, 'in the lobby');
pxA.on = pxB.on = true;
await A.E(`$('bGo').click()`);
await A.until(`G.phase=='play'`, 'night'); await B.until(`G.phase=='play'&&!!G.me`, 'night');
/* the monster stands still far away (nobody dies while we measure); the AI hunters walk about as they like */
await A.E(`for(const m of monsters()){m.ai=null;m.pos=[160,terrainH(160,0),0]}0`);
/* it runs about out there instead, changing direction every second or two, now and then a leap (fast, sudden moves) */
await A.E(`window.__monT=0;{const m=monsters()[0];setInterval(()=>{if(!G.rin)return;const t=performance.now()/1000;if(t>__monT){__monT=t+.8+random()*1.4;const back=hypot(m.pos[0]-160,m.pos[2])>40;const a=back?atan2(160-m.pos[0],-m.pos[2]):random()*TAU;window.__monI={mx:sin(a),mz:cos(a),yaw:a,pitch:0,run:random()<.7?1:0,jumpHeld:random()<.2?1:0}}G.rin[m.id]={...__monI,jumpHeld:__monI.jumpHeld&&t<__monT-.4?1:0}},30)}0`);
await sleep(3000);
const bid = await B.E('G.me.id'), aid = await A.E('G.me.id');
/* the floor: the same press on the host's own page (legs take a moment to get going wherever they run) */
const press = `window.__lat=window.__lat||[];window.__tick=()=>{const k=window.__press;if(k&&!k.done&&dist(G.me.pos,k.p)>.01){k.done=1;__lat.push(performance.now()-k.t)}};0`;
await A.E(press); await A.E(`__rec=1`);
for (let i = 0; i < 4; i++) { await A.E(`IN.d={};IN.yaw=${i};0`); await sleep(900); await A.E(`window.__press={t:performance.now(),p:[...G.me.pos]};IN.d.fwd=1;0`); await sleep(700) }
await A.E(`IN.d={};__rec=0;window.__R=[]`);
const floor = JSON.parse(await A.E('JSON.stringify(__lat)'));
log('measuring for', SECS, 's; host person', aid, 'player person', bid);
/* the player presses forward now and then and we time until their own person moves on their own screen */
await B.E(press);
for (const P of [A, B]) { await P.E(`__rec=1`); }
pxA.stats.down = pxA.stats.up = pxB.stats.down = pxB.stats.up = 0;
const tStart = Date.now();
let k = 0;
while (Date.now() - tStart < SECS * 1000) {
  const yawA = Math.random() * 6.28, yawB = Math.random() * 6.28;
  await A.E(`IN.yaw=${yawA};IN.d.fwd=${k % 3 == 2 ? 0 : 1};IN.d.run=${k % 2}`);
  await B.E(`IN.d={};IN.yaw=${yawB};0`); await sleep(700);
  await B.E(`if(G.me&&alive(G.me)&&G.me.state=='ok'){window.__press={t:performance.now(),p:[...G.me.pos]};IN.d.fwd=1}0`);
  await sleep(1300); k++;
}
for (const P of [A, B]) await P.E(`__rec=0;IN.d={}`);
const dur = (Date.now() - tStart) / 1000;
const RA = JSON.parse(await A.E('JSON.stringify(__R)')), RB = JSON.parse(await B.E('JSON.stringify(__R)'));
const lat = JSON.parse(await B.E('JSON.stringify(__lat)')), arr = JSON.parse(await B.E('JSON.stringify(__S)'));

/* ---- numbers ---- */
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN };
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
/* the host's truth for one person at an epoch time (linear between recorded steps) */
function truthAt(id, t) {
  let lo = 0, hi = RA.length - 1; if (!RA.length || t < RA[0].t || t > RA[hi].t) return null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (RA[m].t <= t) lo = m; else hi = m }
  const a = RA[lo][id], c = RA[hi][id]; if (!a || !c) return null;
  const f = (t - RA[lo].t) / Math.max(1e-6, RA[hi].t - RA[lo].t);
  return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f];
}
const d3 = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
/* how far behind (positive) or ahead (negative) the drawn path is, and how far off it is at that delay */
function fit(id, range) {
  let best = null;
  for (let D = range[0]; D <= range[1]; D += 10) {
    const E_ = []; for (const r of RB) { if (!r[id]) continue; const q = truthAt(id, r.t - D); if (q) E_.push(d3(r[id], q)) }
    if (E_.length < 50) continue; const m = mean(E_); if (!best || m < best.m) best = {D, m, E: E_};
  }
  if (!best) return null;
  /* hitches: a drawn step that differs from the true step over the same time by more than 30 cm */
  let hitch = 0, moved = 0;
  for (let i = 1; i < RB.length; i++) {
    const a = RB[i - 1], c = RB[i]; if (!a[id] || !c[id]) continue;
    const ta = truthAt(id, a.t - best.D), tc = truthAt(id, c.t - best.D); if (!ta || !tc) continue;
    const dv = [c[id][0] - a[id][0] - (tc[0] - ta[0]), c[id][2] - a[id][2] - (tc[2] - ta[2])];
    if (Math.hypot(dv[0], dv[1]) > .3) hitch++; if (d3(tc, ta) > .01) moved++;
  }
  /* the same with the best delay for each 2 s on its own (a delay that drifts slowly is not seen; a jerk is), and the
     drawn step against the true step frame by frame */
  const W = [], J = [];
  for (let t0 = RB[0].t; t0 < RB[RB.length - 1].t; t0 += 2000) {
    const rows = RB.filter(r => r.t >= t0 && r.t < t0 + 2000 && r[id]); if (rows.length < 20) continue;
    let bw = null;
    for (let D = range[0]; D <= range[1]; D += 10) { const e = rows.map(r => { const q = truthAt(id, r.t - D); return q ? d3(r[id], q) : null }).filter(x => x != null); if (e.length < 15) continue; const m = mean(e); if (!bw || m < bw.m) bw = {D, m, e} }
    if (!bw) continue; W.push(...bw.e);
    for (let i = 1; i < rows.length; i++) { const a = rows[i - 1], c = rows[i]; const ta = truthAt(id, a.t - bw.D), tc = truthAt(id, c.t - bw.D); if (ta && tc) J.push(Math.hypot(c[id][0] - a[id][0] - (tc[0] - ta[0]), c[id][2] - a[id][2] - (tc[2] - ta[2]))) }
  }
  /* smoothness, from the drawn path alone: how much the drawn speed jumps from one frame to the next against the
     frames around it (m/s, p95), and steps that go backwards against where it is heading while it moves (rubber-banding) */
  const sp = [], dir = [];
  for (let i = 1; i < RB.length; i++) { const a = RB[i - 1], c = RB[i]; if (!a[id] || !c[id]) continue; const dt = (c.t - a.t) / 1000; if (dt <= 0) continue; const v = [(c[id][0] - a[id][0]) / dt, (c[id][2] - a[id][2]) / dt]; sp.push(Math.hypot(v[0], v[1])); dir.push(v) }
  const noise = [], rev = [];
  for (let i = 4; i < sp.length - 4; i++) { const w = sp.slice(i - 4, i + 5).sort((x, y) => x - y)[4]; noise.push(Math.abs(sp[i] - w)); const m = [0, 0]; for (let k = i - 4; k <= i + 4; k++) { m[0] += dir[k][0]; m[1] += dir[k][1] } if (Math.hypot(m[0], m[1]) / 9 > 1 && dir[i][0] * m[0] + dir[i][1] * m[1] < 0) rev.push(i) }
  return {smooth: {speedNoiseP95: +pct(noise, .95).toFixed(2), reversals: rev.length}, delay: best.D, mean: +(best.m * 100).toFixed(1), p95: +(pct(best.E, .95) * 100).toFixed(1), max: +(Math.max(...best.E) * 100).toFixed(1), hitch, moved,
    win: {mean: +(mean(W) * 100).toFixed(1), p95: +(pct(W, .95) * 100).toFixed(1)}, stepErr: {p95: +(pct(J, .95) * 100).toFixed(1), max: +(Math.max(...J) * 100).toFixed(1)}};
}
const others = Object.keys(RA[0] || {}).filter(k => k != 't' && +k != bid);
const monId = String(await A.E('monsters()[0].id'));
const oth = others.map(id => ({id, mon: id == monId, ...fit(id, [0, 700])})).filter(o => o.delay != null && o.moved > 30);
const own = fit(String(bid), [-400, 700]);
const gaps = arr.slice(1).map((t, i) => t - arr[i]);
const R = {
  profile: {player: cpName, host: hpName, cpu: +process.env.CPU || 1}, seconds: +dur.toFixed(1),
  bandwidth: {playerDownKBs: +(pxB.stats.down / dur / 1024).toFixed(1), playerUpKBs: +(pxB.stats.up / dur / 1024).toFixed(1), hostUpKBs: +(pxA.stats.up / dur / 1024).toFixed(1)},
  inputToScreenMs: {floorOnHost: Math.round(pct(floor, .5)), n: lat.length, p50: Math.round(pct(lat, .5)), p95: Math.round(pct(lat, .95)), max: Math.round(Math.max(...lat))},
  snapshotGapMs: {n: arr.length, p50: Math.round(pct(gaps, .5)), p95: Math.round(pct(gaps, .95)), max: Math.round(Math.max(...gaps))},
  others: oth, othersAvg: oth.length ? {delay: Math.round(mean(oth.map(o => o.delay))), mean: +mean(oth.map(o => o.mean)).toFixed(1), p95: +mean(oth.map(o => o.p95)).toFixed(1), max: Math.max(...oth.map(o => o.max)),
    speedNoiseP95: +mean(oth.map(o => o.smooth.speedNoiseP95)).toFixed(2), reversals: oth.reduce((a, o) => a + o.smooth.reversals, 0),
    winMean: +mean(oth.map(o => o.win.mean)).toFixed(1), winP95: +mean(oth.map(o => o.win.p95)).toFixed(1), stepP95: +mean(oth.map(o => o.stepErr.p95)).toFixed(1), stepMax: Math.max(...oth.map(o => o.stepErr.max)), hitchesPerMin: +(oth.reduce((a, o) => a + o.hitch, 0) / oth.length / dur * 60).toFixed(1)} : null,
  own,
  buffer: RB[0] && RB[0].D != null ? {D: {min: Math.round(Math.min(...RB.map(r => r.D)) * 1000), mean: Math.round(mean(RB.map(r => r.D)) * 1000), max: Math.round(Math.max(...RB.map(r => r.D)) * 1000)}, starvedFrames: RB.filter(r => r.st).length} : null,
  corrections: await B.E(`typeof NSY=='undefined'?null:(()=>{const c=NSY.st.corr.map(v=>v*100).sort((a,b)=>a-b);return {n:c.length,p50:+(c[c.length>>1]||0).toFixed(1),p95:+(c[floor(c.length*.95)]||0).toFixed(1),snaps:NSY.st.snap}})()`),
  frames: {host: RA.length, player: RB.length},
};
console.log(JSON.stringify(R, null, 1));
if (process.env.DUMP) (await import('node:fs')).writeFileSync(process.env.DUMP, JSON.stringify({RA, RB, monId, bid}));
if (errs.length) console.log('page errors:\n' + [...new Set(errs)].slice(0, 20).join('\n'));
await stop(0);
