// How dangerous an AI monster of each kind is once it is near people: many short hunts in Node, everybody an AI.
// For each kind and difficulty: life taken a minute, people down or dead after the time, how often it was hurt, and which blows it used.
// Usage: node scripts/measure-fights.mjs [kinds=b,p] [hard=1,2] [seeds=1-8] [secs=60] [n=4] [near=22]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const range = s => s.split(',').flatMap(x => { const [a, b] = x.split('-').map(Number); return b ? Array.from({length: b - a + 1}, (_, i) => a + i) : [a] });
const SECS = +arg('secs', 60), N = +arg('n', 4), NEAR = +arg('near', 22);
for (const hard of range(arg('hard', '1,2'))) for (const k of arg('kinds', 'b,p').split(',')) {
  const L = [];
  for (const seed of range(arg('seeds', '1-8'))) {
    const S = nodeNight({role: 'h', seed: 'FIGHT' + seed, pre: `SET.max=${N + 1};SET.mon=1;SET.mk='${k}';SET.wake=0;SET.mode='night';SET.opt.hard=${hard}`});
    L.push(JSON.parse(S.E(`(()=>{let s=${seed}*7919+${hard};Math.random=()=>(s=(s*16807)%2147483647)/2147483647;paused=false;G.howNext=0;for(const h of hunters())if(!h.ai)h.ai=mkHumAI(h.id);const m=monsters()[0],H=hunters(),b=H[0];if(!m.ai)m.ai=mkMonAI(0);
      G.t=240;const a=random()*TAU;m.pos=[b.pos[0]+sin(a)*${NEAR},0,b.pos[2]+cos(a)*${NEAR}];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ai.rest=0;const K={};let w=null,D=0;const f=monHitH;monHitH=(M,h,...r)=>{const l=h.life;f(M,h,...r);D+=max(0,min(l,l-h.life))};
      const t0=G.t,l0=m.life;while(G.t-t0<${SECS}&&!G.winner&&alive(m)){T0+=1/20;logic(1/20);const q=m.anim&&m.anim.n+(m.anim.v||'');if(q&&q!==w)K[q]=(K[q]||0)+1;w=q}
      return JSON.stringify({D,out:H.filter(h=>!alive(h)||h.state=='down'||h.state=='crawl').length,dead:H.filter(h=>!alive(h)).length,hurt:l0-m.life,t:G.t-t0,K})})()`)));
  }
  const A = f => L.reduce((a, r) => a + f(r), 0) / L.length, K = {}; for (const r of L) for (const q in r.K) K[q] = (K[q] || 0) + r.K[q];
  const m = A(r => r.D * 60 / r.t), sd = Math.sqrt(A(r => (r.D * 60 / r.t - m) ** 2) / L.length);
  console.log(`${k} hard ${hard}: ${m.toFixed(0)} +- ${sd.toFixed(0)} life a minute, ${A(r => r.dead).toFixed(2)} dead and ${A(r => r.out).toFixed(2)} down of ${N}, it lost ${A(r => r.hurt).toFixed(0)} | ${Object.entries(K).map(([a, b]) => a + ' ' + b).join(', ')}`);
}
