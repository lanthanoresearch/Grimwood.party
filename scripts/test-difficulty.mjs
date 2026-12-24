// How deadly the creature is on each difficulty (owner message 251: "Brutal should just be insane ... absolute massacre. But
// it has to realistically know where you are"). Whole nights without drawing: a group of AI people with what people start with,
// the creature played by the AI, all four difficulties over the same woods. Counted: who is dead after so many minutes.
//   node scripts/test-difficulty.mjs [n=6] [secs=420] [seeds=1,2,3] [hard=0,1,2,3] [check=1]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const N = +arg('n', 6), SECS = +arg('secs', 420), SEEDS = arg('seeds', '1,2,3').split(','), HARD = arg('hard', '0,1,2,3').split(',').map(Number), NAME = ['Easy', 'Normal', 'Hard', 'Brutal'];
const out = {};
for (const hard of HARD) {
  const T = [];
  for (const seed of SEEDS) {
    const S = nodeNight({role: 'h', seed: 'DIFF' + seed, pre: `SET.max=${N};SET.mon=1;SET.opt.hard=${hard}`});
    /* everybody is played by the AI, and the night goes on however few are left */
    S.E(`{let s=${seed}*7919+${hard};Math.random=()=>(s=(s*16807)%2147483647)/2147483647}while(hunters().length<${N}){const b=hunters()[0],id=Math.max(...G.ents.map(e=>e.id))+1,e=mkLate({id,name:'P'+id,ap:randAp()},add(b.pos,[1.5*Math.sin(id*2.1),0,1.5*Math.cos(id*2.1)]),b.yaw);e.pos[1]=terrainH(e.pos[0],e.pos[2]);G.ents.push(e)}
      for(const h of hunters())if(!h.ai)h.ai=mkHumAI(h.id);window.__D=[];window.__MD=0;0`);
    const r = JSON.parse(S.E(`(()=>{const D=new Map(),M=monsters()[0];let mt=null,hit=0,l0=M.life;const e0=G.t+${SECS};while(G.t<e0){T0+=.05;G.winner=null;logic(.05);G.winner=null;G.ev=[];for(const h of hunters())if(!alive(h)&&!D.has(h.id))D.set(h.id,Math.round(G.t));if(!alive(M)&&mt==null)mt=Math.round(G.t);if(!hunters().some(alive)||mt!=null)break}
      return JSON.stringify({n:hunters().length,d:[...D.values()],mt,life:Math.round(M.life/M.maxLife*100),t:Math.round(G.t)})})()`));
    T.push(r); console.log(NAME[hard].padEnd(7), 'woods', seed, `${r.d.length} of ${r.n} dead`, r.d.join(' ') + ' s', r.mt ? 'the creature died at ' + r.mt : `its life ${r.life} %`, r.d.length == r.n ? 'nobody left after ' + r.t + ' s' : '');
  }
  const n = T.reduce((a, r) => a + r.n, 0), k = T.reduce((a, r) => a + r.d.length, 0), f = T.map(r => r.d[0] ?? SECS).reduce((a, b) => a + b, 0) / T.length;
  out[hard] = {k: k / n, f}; console.log(NAME[hard].padEnd(7), `>>> ${Math.round(k / n * 100)} % dead within ${SECS} s, the first after ${f.toFixed(0)} s, the creature died ${T.filter(r => r.mt).length} of ${T.length}`);
}
if (arg('check', '')) {
  const o = out; let bad = 0; const ok = (n, v) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n) };
  ok('Brutal is a massacre', o[3].k >= .75); ok('Easy leaves most alive', o[0].k <= .45); ok('each one deadlier than the one before', o[0].k <= o[1].k + .05 && o[1].k <= o[2].k + .05 && o[2].k <= o[3].k && o[0].k < o[3].k - .3);
  console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
}
