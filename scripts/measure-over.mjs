// What an AI monster does about somebody it has just struck dead, and what that means for everybody else (owner message 360).
// Scenes without drawing: people and a monster near by, all played by the AI. For every death by the monster: how long it stayed
// at the body, what it did there, whether it came back; and at the end how many of the others were alive.
//   node scripts/measure-over.mjs [n=6] [secs=240] [seeds=1-8] [hard=0,1,2,3] [near=30] [mode=classic] [json=file]
import {writeFileSync} from 'node:fs';
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const range = s => s.split(',').flatMap(x => { const [a, b] = x.split('-').map(Number); return b ? Array.from({length: b - a + 1}, (_, i) => a + i) : [a] });
const N = +arg('n', 6), SECS = +arg('secs', 240), NEAR = +arg('near', 30), MODE = arg('mode', 'classic'), HARD = range(arg('hard', '0,1,2,3')), SEEDS = range(arg('seeds', '1-8')), PRE = arg('pre', ''), NAME = ['Easy', 'Normal', 'Hard', 'Brutal'], OUT = [];
const q = (L, p) => { const s = [...L].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0 };
for (const hard of HARD) {
  const D = [], live = [], F = [], G2 = []; let left = 0, dn = 0;
  for (const seed of SEEDS) {
    const S = nodeNight({role: 'h', seed: 'DIFF' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed})};SET.max=${N};SET.mon=1;SET.mode='${MODE}';SET.opt.hard=${hard};${PRE}`});
    S.E(`{let s=${seed}*7919+${hard}*131+1;Math.random=()=>(s=(s*16807)%2147483647)/2147483647}while(hunters().length<${N}){const b=hunters()[0],id=Math.max(...G.ents.map(e=>e.id))+1,e=mkLate({id,name:'P'+id,ap:randAp()},add(b.pos,[1.5*Math.sin(id*2.1),0,1.5*Math.cos(id*2.1)]),b.yaw);e.pos[1]=terrainH(e.pos[0],e.pos[2]);G.ents.push(e)}
      for(const h of hunters())if(!h.ai)h.ai=mkHumAI(h.id);if(${NEAR}){G.t=200;const m=monsters()[0],b=hunters()[0],a=random()*TAU;m.pos=[b.pos[0]+sin(a)*${NEAR},0,b.pos[2]+cos(a)*${NEAR}];m.pos[1]=terrainH(m.pos[0],m.pos[2]);if(!m.ai)m.ai=mkMonAI(0);m.ai.rest=0}0`);
    const r = JSON.parse(S.E(`(()=>{const D=[],seen=new Set(),e0=G.t+${SECS},t0=G.t;let pa=null,ro=0,left=0,dn=0;const low=new Set();
      while(G.t<e0){T0+=.05;G.winner=null;logic(.05);G.winner=null;G.ev=[];const m=monsters()[0];if(!m||!alive(m))break;
        for(const h of hunters()){if(h.lft&&h.lft.go&&!low.has(h)){low.add(h);left++}else if(!h.lft)low.delete(h);if(alive(h)&&h.state=='down'&&!h._dn){h._dn=1;if(h.lastMon==m.id)dn++}else if(h.state=='ok')h._dn=0;
          if(h.state=='dead'&&!seen.has(h)){seen.add(h);if(h.lastMon==m.id&&dist2(h.pos,m.pos)<6)D.push({t:G.t-t0,h,stay:null,far:0,acts:[],back:0,hits:0,m0:h.maul?1:0})}}
        const a=m.anim,an=a&&a!==pa?a.n:'';pa=a;const rn=m.roarT>0&&!ro?'roar':'';ro=m.roarT>0;
        for(const d of D){const c=bodyMid(d.h),x=hypot(c[0]-m.pos[0],c[2]-m.pos[2]);if(d.stay==null){if(x>7){if((d.far+=.05)>2)d.stay=G.t-t0-d.t-2}else d.far=0;if(x<5&&an)d.acts.push(an);if(rn&&x<6)d.acts.push('roar')}
          else if(x>14)d.away=1;else if(x<3.6&&d.away){d.away=0;d.back++}}
        if(!hunters().some(alive)&&!modeOf().re&&setLives(G.setup)==1)break}
      return JSON.stringify({D:D.map(d=>({t:Math.round(d.t*10)/10,stay:d.stay==null?-Math.round((G.t-t0-d.t)*10)/10:Math.round(d.stay*10)/10,acts:d.acts,back:d.back})),live:hunters().filter(alive).length,n:hunters().length,left,dn,t:Math.round(G.t-t0)})})()`));
    D.push(...r.D); live.push(r.live); left += r.left; dn += r.dn; F.push(r.D[0] ? r.D[0].t : SECS); r.D.forEach((d, i) => { if (i) G2.push(d.t - r.D[i - 1].t) });
    OUT.push({hard, seed, ...r});
    if (process.argv.includes('log')) console.log(NAME[hard], seed, 'alive', r.live, 'of', r.n, 'after', r.t, 's;', r.D.map(d => `${d.t}: ${d.stay}s ${d.acts.join('+')}${d.back ? ' back' + d.back : ''}`).join(' | '));
  }
  const st = D.map(d => Math.abs(d.stay)), av = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0;
  console.log(`${NAME[hard].padEnd(7)} ${D.length} deaths: stayed ${[.1, .25, .5, .75, .9, 1].map(p => q(st, p).toFixed(0)).join(' / ')} s (10, 25, 50, 75, 90 %, longest), under 2.5 s ${Math.round(D.filter(d => d.stay >= 0 && d.stay < 2.5).length / (D.length || 1) * 100)} %, came back ${D.filter(d => d.back).length}; struck the body ${Math.round(D.filter(d => d.acts.some(a => /stomp|claw|smash|grab|hang|drag/.test(a))).length / (D.length || 1) * 100)} %; alive at the end ${av(live).toFixed(2)} of ${N}, the first after ${av(F).toFixed(0)} s, then every ${av(G2).toFixed(0)} s; left living ${left}, brought down ${dn}`);
}
const f = arg('json', ''); if (f) writeFileSync(f, JSON.stringify(OUT));
