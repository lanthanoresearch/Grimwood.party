// Do the five levels (src/js/55f-levels.js) differ in play? Whole nights in Node with AI people only, at each level of
// each mode, and how they went: how many lived or got out, whether the night was won, how long a person lasted.
// The results go into docs/work/hard-find.md. Slow (one to two minutes of one core a night; a file of its own for each process); it goes on where it stopped.
// Usage: node scripts/measure-levels.mjs out.json [nights=8] [modes=classic,night,hunt,reach,obj] [levels=0,1,2,3,4] [people=6]
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {night} from './lib-ai-sample.mjs';
const OUT = process.argv[2], arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const N = +arg('nights', 8), modes = arg('modes', 'classic,night,hunt,reach,obj').split(','), levels = arg('levels', '0,1,2,3,4').split(',').map(Number), P = +arg('people', 6);
const LIM = {classic: 900, night: 500, hunt: 900, reach: 900, obj: 900};   // seconds: what they lived through by then is what is compared
const read = () => existsSync(OUT) ? JSON.parse(readFileSync(OUT)) : {}, key = (m, l, i) => `${m} ${l} ${i}`;
for (let i = 0; i < N; i++) for (const m of modes) for (const l of levels) {
  const k = key(m, l, i); if (read()[k]) continue;
  const g = night({role: 'h', me: 'ai', seed: 700 + i * 13, pre: `SET.mode='${m}';SET.max=${P};SET.mon=1;SET.len=${m == 'night' ? 420 : 0};SET.opt.map=${1 + i % 4};SET.wx=0;lvPut(SET,lvNums('${m}',${l}))`});
  const lv = g.E('levelOf(SET)'); if (lv != l) { console.log('not that level', k, lv); process.exit(1) }
  g.E(`store.set=()=>{};waterFx=()=>{};0`); g.E(`(()=>{while(G.t<${LIM[m]}&&!G.winner){T0+=1/15;logic(1/15)}return 0})()`);   // (big steps, nothing kept or splashed: twice as fast)
  const r = JSON.parse(g.E(`JSON.stringify((()=>{const H=hunters();return{t:G.t|0,w:G.winner||'',end:(G.md||{}).end||'',n:H.length,out:H.filter(h=>h.out).length,live:H.filter(h=>alive(h)&&!h.kst).length,
    last:H.reduce((s,h)=>s+(h.state=='dead'?h.deadAt||G.t:G.t),0)/H.length|0,mon:G.ents.filter(e=>e.mon&&e.state=='dead').length,st:(G.md||{}).st,dn:Object.values((G.md||{}).dn||{}).reduce((a,b)=>a+(+b||0),0),ml:G.ents.filter(e=>e.mon).reduce((s,m)=>s+max(0,m.life)/maxLife(m),0),d:H.map(h=>h.out?'+'+(h.out>1?h.out|0:''):h.state=='dead'?h.deadAt|0:'')}})())`));
  const all = read(); all[k] = r; writeFileSync(OUT, JSON.stringify(all)); console.log(k, JSON.stringify(r));
}
const all = read();
for (const m of modes) { console.log(m); for (const l of levels) {
  const R = Object.entries(all).filter(([k]) => k.startsWith(`${m} ${l} `)).map(([, r]) => r); if (!R.length) continue;
  const av = f => R.reduce((s, r) => s + f(r), 0) / R.length;
  console.log(`  ${['Easy', 'Normal', 'Difficult', 'Gut-wrenching', 'Insane'][l].padEnd(14)} ${R.length} nights: ${Math.round(100 * av(r => (r.out + r.live) / r.n))}% of the people lived or got out, ${Math.round(100 * av(r => r.w && r.w != 'monster' ? 1 : 0))}% of the nights won, the monster dead in ${Math.round(100 * av(r => r.mon ? 1 : 0))}%, a person lasted ${Math.round(av(r => r.last))} s of ${Math.round(av(r => r.t))} s${m == 'hunt' ? `, ${av(r => r.dn || 0).toFixed(1)} deaths, the monster has ${Math.round(100 * av(r => r.ml || 0))}% of its life left` : ''}`);
} }
