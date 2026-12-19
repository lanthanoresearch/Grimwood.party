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
  await p.addInitScript(qq => { window.__T = 1; try { localStorage.setItem('gw_q', JSON.stringify(qq)) } catch (e) {} }, q);
  const t0 = Date.now();
  await p.goto('file://' + dir + '/index.html');
  const tParse = Date.now() - t0;
  await p.waitForFunction(() => window.__E, null, {timeout: 600000});
  await p.evaluate(() => window.__ready);
  const tMenu = Date.now() - t0;
  const E = s => p.evaluate(s => window.__E(s), s);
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
  await pStart('go');
  const start = JSON.parse(await E(`(()=>{const a=performance.now();S.tut=1;SET.fill=true;SET.max=${max};SET.mon=1;SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';SET.opt.hard=1;SET.opt.comp=1;SET.len=20;
    hostGame(1);const b=performance.now();$('bGo').click();const c=performance.now();return JSON.stringify({host:b-a,go:c-b})})()`));
  await pStop('go');
  for (let i = 0; i < 60 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  /* first drawn frames of the night: what the player sees as a hitch right after the sunset */
  await pStart('first');
  const first = JSON.parse(await E(`(()=>{const r=[];for(let i=0;i<5;i++){const a=performance.now();tick(${dt});r.push(performance.now()-a)}gl.finish();return JSON.stringify(r)})()`));
  await pStop('first');
  /* online host: snapshots packed every frame they are due (as with people connected), sent nowhere */
  await E(`G.setup.solo=false;window.__sz=[];{const S0=Net.send;Net.send=(t,d)=>{if(t=='s'){__sz.push(JSON.stringify(d).length)}else S0.call(Net,t,d)}}0`);
  /* --spans a,b,c: time those functions per frame (wrapped in the page) and print what the slowest frames spent */
  const spans = (arg('spans', '') || '').split(',').filter(Boolean);
  if (spans.length) await E(`window.__sp={};window.__spF=[];${spans.map(n => n.includes('.') ? `{const o=${n.split('.').slice(0, -1).join('.')},k='${n.split('.').pop()}',f=o[k];o[k]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{__sp['${n}']=(__sp['${n}']||0)+performance.now()-t}}}` : `{const f=${n};${n}=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{__sp['${n}']=(__sp['${n}']||0)+performance.now()-t}}}`).join(';')};0`);
  await pStart('frames');
  const res = JSON.parse(await E(`(()=>{const L=[],D=[],N=[];let pk=0;
    for(let i=0;i<${frames};i++){for(const h of hunters())h.life=Math.max(h.life,50);T0+=${dt};padPoll(${dt});
      const a=performance.now();logic(${dt});const b=performance.now();draw(${dt});const c=performance.now();
      if(i%30==29)gl.finish();/* keep the GPU queue from growing without bound */
      L.push(b-a);D.push(c-b);if(window.__sp){__spF.push(__sp);window.__sp={}}}
    const st=a=>{const s=[...a].sort((x,y)=>x-y);return{avg:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2),p50:+s[s.length>>1].toFixed(2),p95:+s[Math.floor(s.length*.95)].toFixed(2),max:+s[s.length-1].toFixed(2)}};
    const T=L.map((x,i)=>x+D[i]);const hitch=[];T.forEach((x,i)=>{if(x>50)hitch.push([i,+L[i].toFixed(1),+D[i].toFixed(1),...(window.__spF?[Object.entries(__spF[i]).filter(e=>e[1]>3).map(e=>e[0]+'='+e[1].toFixed(0)).join(' ')]:[])])});
    return JSON.stringify({logic:st(L),draw:st(D),total:st(T),hitch:hitch.slice(0,30),nHitch:hitch.length,people:G.ents.length,alive:G.ents.filter(alive).length,snaps:__sz.length})})()`));
  await pStop('frames');
  console.log(JSON.stringify({dir: dir.split('/').pop(), w, h, cpu, q: qn, role, tParse, tMenu, start, first: first.map(x => +x.toFixed(1)), ...res, errs: errs.slice(0, 5)}));
} finally { await b.close() }
