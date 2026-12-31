// How an AI monster of each kind kills (owner messages 164, 165, 365; docs/work/kills-helpers.md). Logic only, in Node, everybody an AI.
// To see many deaths in little time it is always hungry and always whole, and for everybody who dies somebody new comes to the others;
// twice a minute the group is somewhere else in the woods. So this says HOW people die, not how often (that: measure-fights, test-difficulty).
// Prints the share of every way of dying and how often each move was used.
// Usage: node scripts/measure-ways.mjs [kinds=b,p,s] [hard=2] [seeds=1-4] [secs=240] [n=5] [json=out.json] [v=1]
import {nodeNight} from './lib-node-sim.mjs';
import {writeFileSync} from 'fs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const range = s => s.split(',').flatMap(x => { const [a, b] = x.split('-').map(Number); return b ? Array.from({length: b - a + 1}, (_, i) => a + i) : [a] });
const SECS = +arg('secs', 240), N = +arg('n', 5), out = {};
for (const k of arg('kinds', 'b,p,s').split(',')) for (const hard of range(arg('hard', '2'))) {
  const L = [];
  for (const seed of range(arg('seeds', '1-4'))) {
    const S = nodeNight({role: 'h', seed: seed * 1009 + hard, pre: `SET.max=${N};SET.mon=1;SET.mk='${k}';SET.opt.hard=${hard}`});
    const r = JSON.parse(S.E(`(()=>{const M=monsters()[0],D=[],seen=new Set(),K={},W=[];let nid=Math.max(...G.ents.map(e=>e.id))+1,c=[...hunters()[0].pos],w=null,ws='',mv=0;
      const spot=()=>{for(let i=0;i<200;i++){const a=random()*TAU,r=30+random()*150,x=sin(a)*r,z=cos(a)*r;if(waterAt(x,z)==null&&!worldAvoid(x,z))return[x,terrainH(x,z),z]}return c};
      const put=(e,p,d)=>{const a=random()*TAU;e.pos=[p[0]+sin(a)*d,0,p[2]+cos(a)*d];e.pos[1]=terrainH(e.pos[0],e.pos[2])};
      const join=()=>{const id=nid++,e=mkLate({id,name:'P'+id,ap:randAp()},[...c],0);put(e,c,2+random()*7);e.ai=mkHumAI(id);G.ents.push(e)};
      for(const h of hunters())if(!h.ai)h.ai=mkHumAI(h.id);while(hunters().length<${N})join();G.t=200;const t0=G.t,e0=G.t+${SECS};
      while(G.t<e0){
        if(G.t>=mv){mv=G.t+30;c=spot();for(const h of hunters())if(alive(h)&&h.state=='ok')put(h,c,2+random()*8);if(M.state=='ok')put(M,c,24)}
        if(M.ai){M.ai.rest=min(M.ai.rest,0)}M.life=M.maxLife;T0+=.05;G.winner=null;logic(.05);G.winner=null;G.ev=[];
        for(const h of hunters())if(!alive(h)&&!seen.has(h.id)){seen.add(h.id);D.push([h.how,Math.round(G.t-t0),h.lastMon===M.id?1:0,h.lastHow]);W.push(G.t+5)}
        while(W.length&&W[0]<G.t){W.shift();join()}
        /* (the woods do not fill up with the dead) */const dd=hunters().filter(h=>!alive(h)&&h.deadT>25);if(dd.length>4){const x=dd[0];if(M.vic!==x.id&&x!==G.me)G.ents.splice(G.ents.indexOf(x),1)}
        const a=M.anim,q=a&&a.n+(a.way||'');if(a&&a!==w)K[q]=(K[q]||0)+1;w=a;if(M.state!=ws){ws=M.state;K['='+ws]=(K['='+ws]||0)+1}}
      return JSON.stringify({d:D,K,t:G.t-t0})})()`));
    L.push(r); if (arg('v', '')) console.log(k, hard, seed, JSON.stringify(r));
  }
  const H = {}, K = {}; let n = 0; for (const r of L) { for (const d of r.d) { const q = /^bled/.test(d[0]) ? 'bled' : d[0]; H[q] = (H[q] || 0) + 1; n++ } for (const q in r.K) K[q] = (K[q] || 0) + r.K[q] }
  const P = Object.entries(H).sort((a, b) => b[1] - a[1]), T = L.reduce((a, r) => a + r.t, 0) / 60;
  console.log(`${k} hard ${hard}: ${n} died (${(n / T).toFixed(2)} a minute), ${P.length} ways`);
  console.log('   ' + P.map(([q, c]) => `${q} ${(c / n * 100).toFixed(0)}% (${c})`).join(', '));
  console.log('   moves: ' + Object.entries(K).sort((a, b) => b[1] - a[1]).map(([a, b]) => a + ' ' + b).join(', '));
  out[k + hard] = {n, H, K, T};
}
if (arg('json', '')) writeFileSync(arg('json'), JSON.stringify(out));
