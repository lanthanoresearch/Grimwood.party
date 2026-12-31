// Hunt the monster, whole nights with everybody played by the AI: who wins and when, how long between the creature's attacks, how
// long it stays away at most, how many die, how many shots land.
//   node scripts/measure-hunt.mjs [n=4,8] [hard=0,1,2,3] [wary=1: 0 it goes for them as in any other game] [seeds=1,2] [len=10] [lives=1] [near=0] [mk=b: p the Pale One]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d }, L = (k, d) => arg(k, d).split(',');
const LEN = +arg('len', 10), LIVES = +arg('lives', 1), NAME = ['Easy', 'Normal', 'Hard', 'Brutal'], NEAR = +arg('near', 0), WARY = +arg('wary', 1);
for (const n of L('n', '4,8')) for (const hard of L('hard', '0,1,2,3')) {
  const T = [];
  for (const seed of L('seeds', '1,2')) {
    const S = nodeNight({role: 'h', seed: 'HUNT' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed})};SET.max=${+n + 1};SET.mon=1;SET.mode='hunt';SET.mk='${arg('mk', 'b')}';SET.len=${LEN};Object.assign(SET.opt,{hard:${hard},lives:${LIVES},gunfull:true,gunfullSet:true})`});
    const r = JSON.parse(S.E(`(()=>{let s=${seed}*7919+${hard};Math.random=()=>(s=(s*16807)%2147483647)/2147483647;for(const h of hunters())if(!h.ai)h.ai=mkHumAI(h.id);const m=monsters()[0];${WARY ? '' : 'huntWary=()=>false;leftVal=(m,o)=>isLeft(o)?-5:0;'}if(!m.ai)m.ai=mkMonAI(0);
      if(${NEAR}){const b=hunters()[0];G.t=60;m.pos=[b.pos[0]+${NEAR},0,b.pos[2]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ai.rest=5}
      const A=[],M={};let was='',idle=0,shots=0,ammo=0,met=null,still=0,n=0;
      while(!G.winner&&G.t<G.len+2){T0+=.05;logic(.05);const g=hunters().filter(alive).reduce((a,h)=>a+(h.tool&&h.tool.ammo||0),0);if(g<ammo)shots+=ammo-g;ammo=g;const k=(m.ai&&m.ai.mode||'')+(m.ai&&m.ai.why=='wary'?'/wary':'');M[k]=(M[k]||0)+.05;
        const d=Math.min(...hunters().filter(alive).map(h=>dist(h.pos,m.pos)));if(met==null&&d<40)met=G.t;const at=m.ate&&G.t-m.ate<.1&&!(was>G.t-6);if(at){A.push(Math.round(G.t));was=G.t}
        for(const h of hunters())if(alive(h)&&h.state=='ok'&&!h.away){n++;if(hypot(h.vel[0],h.vel[2])<.2)still++}}
      return JSON.stringify({w:G.winner,t:Math.round(G.t),met:met&&Math.round(met),A,dead:hunters().filter(h=>!alive(h)).length,ml:Math.round(m.life/m.maxLife*100),shots,still:Math.round(still/n*100),M:Object.fromEntries(Object.entries(M).filter(([,v])=>v>3).map(([k,v])=>[k,Math.round(v)]))})})()`));
    T.push(r); console.log(' ', NAME[hard], n, 'people, woods', seed, JSON.stringify(r));
  }
  const gaps = T.flatMap(r => r.A.map((t, i) => i ? t - r.A[i - 1] : null).filter(v => v != null));
  console.log(`${NAME[hard].padEnd(7)}${n} people >>> hunters won ${T.filter(r => r.w == 'people').length}, the monster ${T.filter(r => r.w == 'monster').length}, dawn ${T.filter(r => r.w == 'time').length}; ${T.map(r => r.dead).join(' ')} dead; over after ${T.map(r => r.t).join(' ')} s; attacks ${T.map(r => r.A.length).join(' ')}, between them ${gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) + ' s, longest ' + Math.max(...gaps) : '-'}`);
}
