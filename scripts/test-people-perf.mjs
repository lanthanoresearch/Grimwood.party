// Build-time budget for people: how long a new body, its hair and each worn item take to build on this
// machine (the frame loop builds at most a couple of bodies and heads of hair and one worn item per
// frame, so each should stay well under ~30 ms), and how long drawing a crowd takes once everything is
// cached. Usage: node scripts/test-people-perf.mjs [q=low|med|high] [n=8]
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const q = arg('q', ''), N = +arg('n', 8);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 320, height: 240}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 400000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
for (let i = 0; i < 120 && !(await E('G.ents&&G.ents[1]&&G.ents[1].rig?1:0')); i++) { await p.waitForTimeout(500); await E('tick(1/30);0').catch(() => 0) }
if (q) await E(`setQuality('${q}');0`);
const r = JSON.parse(await E(`(()=>{
  const out={body:[],hair:[],items:{}},t=()=>performance.now();
  const items=[['scarf','sf:1'],['scarfup','sf:2'],['hood','hat:3'],['hooddown','top:5'],['hockey:2','f:2'],['bandana','f:1'],['glasses','f:5'],['poncho','ov:2'],['ghillie','ov:1'],
    ['balac','f:4'],['sack','f:9'],['gasmask:2','f:3'],['goggles:2','f:7'],['hat1:2','hat:1'],['hat2:2','hat:2'],['hat4:2','hat:4'],['hat5:2','hat:5'],['hat6:2','hat:6'],['hat7:2','hat:7'],['hat8:2','hat:8']];
  for(let s=0;s<${N};s++){
    const A=cleanAp({...randAp(rng32(1000+s)),hat:0,f:0,sf:0,ov:0,hair:2});
    let t0=t();const B=bodyOf(A,1);out.body.push(t()-t0);
    for(const hs of [2,3,4,5,9]){const A2={...A,hair:hs,beard:s%3?0:2};BODY.hq=0;HAIRCACHE.clear();t0=t();hairFor(A2,B);out.hair.push(t()-t0)}
    if(s<3)for(const [it,f] of items){const A2=cleanAp({...A,...Object.fromEntries(f.split(',').map(x=>{const [k,v]=x.split(':');return[k,+v]}))});const B2=bodyOf(A2,1);WEAR.cache.clear();t0=t();wearOf(B2,A2,it,1);(out.items[it]=out.items[it]||[]).push(t()-t0)}
  }
  return JSON.stringify(out)})()`));
const st = a => { const s = [...a].sort((x, y) => x - y); return `median ${s[s.length >> 1].toFixed(1)} ms, max ${s[s.length - 1].toFixed(1)} ms` };
console.log('body', st(r.body)); console.log('hair', st(r.hair));
for (const k in r.items) console.log(('item ' + k).padEnd(16), st(r.items[k]));
/* a match's first frame builds everyone's things at once; the frames after it build nothing */
const w = JSON.parse(await E(`(()=>{const t=()=>performance.now();for(const e of G.ents)if(!e.mon&&e.ap)e.ap={...e.ap,sf:2,f:0,hat:5};WEAR.cache.clear();G.warm=1;let t0=t();tick(1/30);const tw=t()-t0;const n0=WEAR.cache.size;for(let i=0;i<5;i++)tick(1/30);return JSON.stringify({tw,n0,n1:WEAR.cache.size})})()`));
console.log('warm frame', w.tw.toFixed(0) + ' ms', 'items built then', w.n0, 'after 5 more frames', w.n1, w.n0 == w.n1 ? '(nothing left to build)' : '(STILL BUILDING)');
/* a crowd: eight people, everything cached, frames timed (swiftshader: relative numbers only) */
const fr = JSON.parse(await E(`(()=>{const t=()=>performance.now();for(let i=0;i<30;i++)tick(1/30);const a=[];for(let i=0;i<30;i++){const t0=t();tick(1/30);a.push(t()-t0)}a.sort((x,y)=>x-y);return JSON.stringify(a)})()`));
console.log('menu frame (software GL)', `median ${fr[15].toFixed(1)} ms, max ${fr[29].toFixed(1)} ms`);
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exitCode = 1 }
console.log('perf done');
