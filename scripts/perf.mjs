// Frame-time and load-time measurement, for comparing builds on a phone-like and a desktop-like setup.
// Boots a built index.html headlessly (window.__T: the frame loop does not run, frames are driven by hand),
// measures page load to the menu, the start of a busy night (12 people, AI on, the host packing snapshots
// as for a real online night), then drives frames and times logic() and draw() separately.
// Usage: node scripts/perf.mjs [--dir .] [--w 844 --h 390] [--cpu 4] [--q low] [--role h|m] [--frames 300] [--max 12]
// Prints one JSON line. Only one browser at a time; the numbers are only comparable on the same machine.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d };
const dir = resolve(arg('dir', '.')), w = +arg('w', 844), h = +arg('h', 390), cpu = +arg('cpu', 4), q = arg('q', 'low'),
  role = arg('role', 'h'), frames = +arg('frames', 300), max = +arg('max', 12), dt = 1 / 30;
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files',
  '--autoplay-policy=no-user-gesture-required', '--in-process-gpu', ...(process.env.QA_EXTRA ? process.env.QA_EXTRA.split(' ') : [])]});
const errs = [];
try {
  const p = await b.newPage({viewport: {width: w, height: h}});
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() == 'error' && errs.push(m.text()));
  const cdp = await p.context().newCDPSession(p);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate: cpu});
  /* the page's main-thread CPU time (ms): unlike wall time it does not grow when the machine is busy with other work */
  await cdp.send('Performance.enable');
  const ct = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name == 'ThreadTime').value * 1000;
  await p.addInitScript(qq => { window.__T = 1; window.__KITLAZY = 1; try { localStorage.setItem('gw_q', JSON.stringify(qq)) } catch (e) {} }, q);
  const t0 = Date.now(), c0 = await ct();
  await p.goto('file://' + dir + '/index.html');
  const tParse = Date.now() - t0;
  await p.waitForFunction(() => window.__E, null, {timeout: 600000});
  await p.evaluate(() => window.__ready);
  const tMenu = Date.now() - t0, cMenu = await ct() - c0;
  const E = s => p.evaluate(s => window.__E(s), s);
  const log = m => process.env.PERF_LOG && console.error((Date.now() - t0) + ' ms: ' + m);
  log('menu');
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  /* --prof go|first|frames: a CPU profile of that phase (self and inclusive time by function) */
  const prof = arg('prof', ''), top = +arg('top', 40);
  const pStart = async ph => { if (prof != ph) return; await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {interval: 200}); await cdp.send('Profiler.start') };
  const pStop = async ph => { if (prof != ph) return;
    const {profile} = await cdp.send('Profiler.stop'), self = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n]));
    const dts = profile.timeDeltas, par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
    const inc = new Map(); let js = 0; const key = f => (f.functionName || '(anon)') + ':' + (f.lineNumber + 1);
    profile.samples.forEach((id, i) => { const d = dts[i] || 0, seen = new Set(); let n = byId.get(id); const nm = n.callFrame.functionName; if (nm == '(program)' || nm == '(idle)') return; js += d;
      self.set(key(n.callFrame), (self.get(key(n.callFrame)) || 0) + d);
      for (; n; n = byId.get(par.get(n.id))) { const k = key(n.callFrame); if (!seen.has(k)) { seen.add(k); inc.set(k, (inc.get(k) || 0) + d) } } });
    const fmt = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, v]) => (v / 1000).toFixed(0).padStart(6) + 'ms  ' + k).join('\n');
    console.log('profile ' + ph + ': ' + (js / 1000).toFixed(0) + ' ms in script or GL calls\n-- self --\n' + fmt(self) + '\n-- inclusive --\n' + fmt(inc)) };
  const qn = await E(`Object.keys(QUAL).find(k=>QUAL[k]===Q)`);
  /* start a night: everything from Go to the first playable frame (the sunset film skipped, not drawn) */
  await pStart('go'); const cg = await ct();
  const start = JSON.parse(await E(`(()=>{const a=performance.now();S.tut=1;SET.fill=true;SET.max=${max};SET.mon=1;SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';SET.opt.hard=1;SET.opt.comp=1;SET.len=20;
    hostGame(1);const b=performance.now();$('bGo').click();const c=performance.now();return JSON.stringify({host:b-a,go:c-b})})()`));
  start.cpu = await ct() - cg; await pStop('go'); log('night started');
  for (let i = 0; i < 60 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  /* first drawn frames of the night: what the player sees as a hitch right after the sunset */
  await pStart('first');
  const first = []; for (let i = 0; i < 5; i++) { const c = await ct(); await E(`tick(${dt});${i == 4 ? 'gl.finish();' : ''}0`); first.push(await ct() - c) }
  await pStop('first'); log('first frames');
  /* online host: snapshots packed every frame they are due (as with people connected), sent nowhere */
  await E(`G.setup.solo=false;window.__sz=[];{const S0=Net.send;Net.send=(t,d)=>{if(t=='s'){__sz.push(JSON.stringify(d).length)}else S0.call(Net,t,d)}}0`);
  /* --spans a,b,c: time those functions per frame (wrapped in the page) and print what the slowest frames spent */
  const spans = (arg('spans', '') || '').split(',').filter(Boolean);
  if (spans.length) await E(`window.__sp={};window.__spF=[];${spans.map(n => n.includes('.') ? `{const o=${n.split('.').slice(0, -1).join('.')},k='${n.split('.').pop()}',f=o[k];o[k]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{__sp['${n}']=(__sp['${n}']||0)+performance.now()-t}}}` : `{const f=${n};${n}=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{__sp['${n}']=(__sp['${n}']||0)+performance.now()-t}}}`).join(';')};0`);
  await pStart('frames');
  /* --warm N: frames first, not measured (one-off work after the start: fine meshes of worn things, terrain tiles) */
  const warm = +arg('warm', 90), cw = await ct();
  if (warm) await E(`for(let i=0;i<${warm};i++){for(const h of hunters())h.life=Math.max(h.life,50);T0+=${dt};padPoll(${dt});logic(${dt});draw(${dt});if(i%30==29)gl.finish()}0`);
  const warmCpu = Math.round(await ct() - cw); log('warm');
  /* frames one by one: wall time of logic() and draw() measured in the page, and the CPU the whole frame took */
  const L = [], D = [], C = [], F = [];
  for (let i = 0; i < frames; i++) {
    const c = await ct();
    const r = JSON.parse(await E(`(()=>{for(const h of hunters())h.life=Math.max(h.life,50);T0+=${dt};padPoll(${dt});
      const a=performance.now();logic(${dt});const b=performance.now();draw(${dt});const c=performance.now();${i % 30 == 29 ? 'gl.finish();' : ''}
      const sp=window.__sp||{};window.__sp={};return JSON.stringify([b-a,c-b,sp])})()`));
    C.push(await ct() - c); L.push(r[0]); D.push(r[1]); F.push(r[2]);
    if (i % 50 == 49) log('frame ' + (i + 1));
  }
  const st = a => { const s = [...a].sort((x, y) => x - y); return {avg: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p50: +s[s.length >> 1].toFixed(2), p95: +s[Math.floor(s.length * .95)].toFixed(2), max: +s[s.length - 1].toFixed(2)} };
  const hitch = []; C.forEach((x, i) => { if (x > 50) hitch.push([i, +x.toFixed(1), +L[i].toFixed(1), +D[i].toFixed(1), Object.entries(F[i]).filter(e => e[1] > 3).map(e => e[0] + '=' + e[1].toFixed(0)).join(' ')]) });
  const res = {warm, warmCpu, cpuFrame: st(C), logic: st(L), draw: st(D), hitch: hitch.slice(0, 30), nHitch: hitch.length,
    ...JSON.parse(await E(`JSON.stringify({people:G.ents.length,alive:G.ents.filter(alive).length,snaps:__sz.length,kitJobs:KITQ?KITQ.jobs.size:-1})`).catch(() => E(`JSON.stringify({people:G.ents.length,alive:G.ents.filter(alive).length,snaps:__sz.length})`)))};
  await pStop('frames');
  console.log(JSON.stringify({dir: dir.split('/').pop(), w, h, cpu, q: qn, role, tParse, tMenu, cMenu: Math.round(cMenu), start, first: first.map(x => +x.toFixed(1)), ...res, errs: errs.slice(0, 5)}));
} finally { await b.close() }
