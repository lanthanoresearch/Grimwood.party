// How long the page stands still for each thing picked on the character screen, and which functions take the time.
//   node scripts/measure-cust-lag.mjs [parts=sg:2,f:3,...] [root=<another built tree>]
import {createRequire} from 'node:module'; import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright'), arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']}), p = await b.newPage({viewport: {width: 480, height: 300}});
await p.addInitScript(() => { window.__T = 1; window.__KITLAZY = 1 }); await p.goto('file://' + resolve(arg('root', '.'), 'index.html')); await p.waitForFunction(() => window.__E, null, {timeout: 0}); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s); if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await E(`dlgClose();openCust('head');last=performance.now();running=true;requestAnimationFrame(frame);0`); await p.waitForTimeout(4000);
const c = await p.context().newCDPSession(p); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', {interval: 500});
const tot = new Map(); const P = arg('parts', 'hat:1,hat:3,sg:2,f:3,fg:1,f:4,hair:4,hair:5,beard:2,ol:2,ol:5,ol:7,top:2,sh:1,sx:1,b:1,h:1.05,sx:0').split(',').map(x => x.split(':'));
for (const [k, v] of P) {
  await c.send('Profiler.start'); const ms = await E(`(async()=>{const fr=[];let on=1,l=performance.now();const t=()=>{const n=performance.now();fr.push(n-l);l=n;on&&requestAnimationFrame(t)};requestAnimationFrame(t);const t0=performance.now();setAp(putOn(ME.ap,'${k}',${v}),['${k}']);const a=performance.now()-t0;await new Promise(r=>setTimeout(r,2200));on=0;fr.sort((a,b)=>b-a);return [a|0,...fr.slice(0,4).map(x=>x|0),fr.length]})()`).catch(e => String(e).slice(0, 200));
  const {profile: q} = await c.send('Profiler.stop'); const dt = q.timeDeltas, N = new Map(q.nodes.map(n => [n.id, n])), self = new Map(); q.samples.forEach((s, i) => { const f = N.get(s).callFrame.functionName || '(anon)'; self.set(f, (self.get(f) || 0) + dt[i] / 1e3) });
  for (const [f, t] of self) tot.set(f, (tot.get(f) || 0) + t); console.log(k, v, JSON.stringify(ms), [...self].filter(x => !/idle|program/.test(x[0])).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0] + ' ' + (x[1] | 0)).join(', '));
}
console.log('ALL', [...tot].filter(x => !/idle/.test(x[0])).sort((a, b) => b[1] - a[1]).slice(0, 16).map(x => x[0] + ' ' + (x[1] | 0)).join(', ')); await b.close();
