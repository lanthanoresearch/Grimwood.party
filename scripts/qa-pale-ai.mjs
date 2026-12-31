// How well the AI plays each kind of monster (docs/work/monsters.md): whole nights in Node, everybody an AI, the same seeds
// for both. Prints, for each night: caught by the end, when the first one was, how far it went, how much of the time its special sight
// was on, the longest it stood still while hunting, and how it knew where people were. Compares; judges only that both can hunt.
// Usage: node scripts/qa-pale-ai.mjs [secs=360] [seeds=1,2,3] [ppl=7] [kinds=b,p]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const secs = +arg('secs', 360), seeds = arg('seeds', '1,2,3').split(',').map(Number), ppl = +arg('ppl', 7), T = {};
for (const seed of seeds) for (const k of arg('kinds', 'b,p').split(',')) {
  const N = nodeNight({role: 'h', seed, pre: `SET.mk='${k}';SET.max=${ppl + 1};SET.mon=1;SET.len=20;SET.wake=0;SET.mode='night'`}), E = N.E;
  const r = JSON.parse(E(`(()=>{paused=false;G.howNext=0;G.me.ai=mkHumAI(G.me.id);const m=monsters()[0],H=hunters(),n=H.length;let on=0,tot=0,far=0,still=0,best=0,first=0,lp=[...m.pos],cl=0;const t0=G.t;const f=emit;
    let clicks=0;const h0=fxHook;fxHook=e=>{if(e.n=='pclick')clicks++;h0(e)};
    while(G.t-t0<${secs}&&!G.winner&&alive(m)){T0+=1/20;logic(1/20);tot++;if(m.pow>0)on++;const d=dist2(m.pos,lp);far+=d;lp=[...m.pos];if(d<.02&&m.state=='ok'&&!m.anim&&m.ai&&m.ai.mode!='rest'){still+=1/20;best=max(best,still)}else still=0;if(!first&&H.some(h=>!alive(h)||h.kst))first=G.t-t0}
    return JSON.stringify({pale:isPale(m),n,dead:H.filter(h=>!alive(h)).length,hurt:H.filter(h=>alive(h)&&h.life<maxLife(h)*.9).length,first:round(first),t:round(G.t-t0),far:round(far),on:round(100*on/tot),still:round(best),clicks,life:round(100*m.life/m.maxLife),how:m.state})})()`));
  console.log(seed, k, JSON.stringify(r)); (T[k] = T[k] || []).push(r);
}
const m = (k, f) => T[k].reduce((a, r) => a + f(r), 0) / T[k].length; let bad = 0;
for (const k in T) { console.log(k == 'p' ? 'the Pale One' : 'the Beast   ', `caught ${m(k, r => r.dead).toFixed(1)} of ${m(k, r => r.n).toFixed(0)}, first after ${m(k, r => r.first || secs).toFixed(0)} s, ${(m(k, r => r.far / r.t)).toFixed(1)} m/s over the night, special sight ${m(k, r => r.on).toFixed(0)} % of the time`); if (secs >= 300 && !T[k].some(r => r.dead)) bad = 1 }
process.exit(bad);
