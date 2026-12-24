// The map at the end of the night on a slow phone: how long each finger waits for its answer, and what keeps the page
// busy meanwhile. The real frame loop runs, the page's processor is slowed down (cpu=4), real touches (CDP).
// Usage: node scripts/probe-end-freeze.mjs [size=390x844] [ppl=9] [cpu=4] [skip=1: the sunrise is skipped at once]
import {boot} from './lib-gp.mjs';
import {END_SCENE} from './lib-end-night.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const [w, h] = arg('size', '390x844').split('x').map(Number), cpu = +arg('cpu', 4), wait = ms => new Promise(r => setTimeout(r, ms));
const g = await boot({out: '.shots-gp/end', role: 'h', w, h, day: false, seed: 4, touch: 1, quality: arg('quality', 'low'), pre: `window.__KITLAZY=1;SET.max=${arg('ppl', 9)};SET.mon=1`}), {E, p} = g;
await E(END_SCENE); await E(`TOUCH=true;DEV='touch';document.body.classList.add('touch');0`);
await E(`__end.make({})`); if (arg('far', '')) await E(`{const f=${arg('far', '')};G.ents.forEach((e,i)=>{const T=e.trail||(e.trail=[]);T.push([Math.round((i%2?-1:1)*f*.7),Math.round((i%3-1)*f)])});0}`); await E(`__end.over('dawn')`);
const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', {rate: cpu});
await E(`window.__LT=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__LT.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({type:'longtask'});
 window.__EV=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(/pointerdown|click|pointerup/.test(e.name))__EV.push([e.name,Math.round(e.startTime),Math.round(e.processingStart-e.startTime),Math.round(e.duration)])}).observe({type:'event',durationThreshold:16,buffered:false});
 $('tbl').addEventListener('scroll',()=>{if(window.__sc)return;window.__sc=performance.now()});
 0`);
if (!+arg('gpu', 0)) await E(`renderScene=()=>{};0`);   // (software drawing stands for no phone's graphics card: only the page's own work counts)
await E(`running=true;last=performance.now();requestAnimationFrame(frame);0`);
await wait(+arg('see', 1500)); if (+arg('skip', 1)) await E(`skipFn&&skipFn();0`);
await p.waitForFunction(() => !document.getElementById('end').hidden, null, {timeout: 60000, polling: 30}); const t0 = await E(`performance.now()`);
if (+arg('prof', 0)) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {interval: 500}); await cdp.send('Profiler.start'); await wait(+arg('prof', 0));
  const P = (await cdp.send('Profiler.stop')).profile, N = new Map(P.nodes.map(n => [n.id, n])), up = new Map(); for (const n of P.nodes) for (const c of n.children || []) up.set(c, n.id);
  const self = new Map(), tot = new Map(); P.samples.forEach((id, i) => { const d = P.timeDeltas[i] / 1000, seen = new Set(); let n = N.get(id); const k = n => (n.callFrame.functionName || '(anon)') + ':' + n.callFrame.lineNumber; self.set(k(n), (self.get(k(n)) || 0) + d); for (let q = id; q; q = up.get(q)) { const f = k(N.get(q)); if (!seen.has(f)) { seen.add(f); tot.set(f, (tot.get(f) || 0) + d) } } });
  const top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 45).map(([k, v]) => k + ' ' + Math.round(v)).join(' | '); console.log('SELF', top(self)); console.log('TOTAL', top(tot)); await g.close(); process.exit(0) }
const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type == 'touchEnd' ? [] : [{x, y, id: 1}]});
const box = JSON.parse(await E(`JSON.stringify($('tbl').getBoundingClientRect())`));
const st = async () => JSON.parse(await E(`JSON.stringify([$('tbl').scrollTop,EN.mode,EN.hi,EN.at,!!NMAP.land,Math.round(performance.now()),[...OOPS.values()].map(o=>o.k+' '+o.n+' '+o.msg)])`));
const say = async s => console.log(s.padEnd(26), JSON.stringify(await st()));
console.log('open at', Math.round(t0), 'list', Math.round(box.width) + 'x' + Math.round(box.height), 'inside', await E(`$('tbl').scrollHeight`)); await say('at first');
for (let i = 0; i < 5; i++) {
  const x = box.x + box.width / 2, y = box.y + box.height * .8, a = Date.now(); await E('window.__sc=0;window.__s0=performance.now();0'); const b = Date.now();
  await T('touchStart', x, y); for (let k = 1; k <= 8; k++) { await T('touchMove', x, y - k * box.height * .07 * (i % 2 ? -1 : 1)); await wait(16) } await T('touchEnd'); const c = Date.now();
  await wait(60); console.log('  swipe', i, 'page answered a word in', b - a, 'ms, swipe took', c - b, 'ms, first scroll after', await E(`__sc?Math.round(__sc-__s0):'never'`)); await say('swiped');
}
const row = JSON.parse(await E(`JSON.stringify([...$('tbl').querySelectorAll('.rw')].map(b=>b.getBoundingClientRect()).map(r=>[r.x+60,r.y+r.height/2]).filter(q=>q[1]>${box.y}&&q[1]<${box.y + box.height}))`));
console.log('under the finger:', await E(`(e=>e&&(e.id||e.className||e.tagName))(document.elementFromPoint(${row[0]}))`));
await T('touchStart', ...row[0]); await T('touchEnd'); for (let i = 0; i < 12; i++) { await wait(250); await say('tapped a row') }
console.log('long tasks from the opening', await E(`JSON.stringify(__LT.filter(a=>a[0]>${t0}-200).map(a=>[a[0]-Math.round(${t0}),a[1]]))`));
console.log('events [name, wait, whole]', await E(`JSON.stringify(__EV)`));
await g.close(); process.exit(0);
