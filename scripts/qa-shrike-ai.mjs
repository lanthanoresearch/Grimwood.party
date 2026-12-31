// The AI Shrike among AI people (53h-shrike-ai, docs/work/shrike.md): whole nights in Node, everybody an AI. For each night: how long it
// was in the air, sitting, on foot; its falls and how many landed on somebody; snatches; how often it was shot down; how long it ever stayed
// in one place in the air; how the dead died. With mk= another monster on the same nights, for how strong each is against the others.
// Usage: node scripts/qa-shrike-ai.mjs [secs=300] [seeds=1,2,3] [ppl=6] [hard=1] [mk=f] [say=0] [guns=1 everybody starts with a revolver]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const secs = +arg('secs', 300), seeds = arg('seeds', '1,2,3').split(',').map(Number), ppl = +arg('ppl', 6), say = +arg('say', 0), mk = arg('mk', 'f'), S = [];
for (const seed of seeds) {
  const N = nodeNight({role: 'h', seed, pre: `SET.mk='${mk}';SET.max=${ppl + 1};SET.mon=1;SET.len=20;SET.wake=0;SET.mode='night';SET.opt.hard=${+arg('hard', 1)}`});
  const r = JSON.parse(N.E(`(()=>{paused=false;G.howNext=0;G.me.ai=mkHumAI(G.me.id);const m=monsters()[0],H=hunters(),L=[],R={air:0,sit:0,foot:0,dive:0,land:0,snatch:0,shot:0,stay:0,cover:0};let tot=0,was={},c=null,cT=0;${+arg('guns',0)?`for(const h of H){h.tool={id:G.nid++,k:'revolver',ammo:6};refreshHold(h)}`:''}const t0=G.t,al=new Set(H.filter(alive).map(h=>h.id));
    while(G.t-t0<${secs}&&!G.winner&&alive(m)){T0+=1/20;logic(1/20);tot++;const w=wingOf(m),T=round(G.t-t0);if(w.air)R.air++;else if(w.perch)R.sit++;else R.foot++;
      if(w.dive&&!was.dive){R.dive++;L.push(T+' falls from '+w.from+' on '+w.at)}if(was.dive&&!w.dive){if(!w.stun&&!w.air)R.land++;L.push(T+(w.stun?' missed':w.air?' caught in a tree':' hit'))}if(m.state=='hold'&&was.st!='hold'){R.snatch++;L.push(T+' takes hold'+(w.air?' in the air':''))}if(w.hit&&!was.hit){R.shot++;L.push(T+' shot down')}
      const wk=m.ai.sk&&m.ai.sk.k;if(${say}>1&&wk!=was.k)L.push(T+' '+wk);was={dive:w.dive,st:m.state,hit:w.hit,k:wk};
      if(!c||!w.air||dist(c,m.pos)>3){c=[...m.pos];cT=G.t}else R.stay=Math.max(R.stay,G.t-cT);R.cover+=H.filter(h=>alive(h)&&h.ai&&h.ai.why=='cover').length/20;
      for(const h of H)if(al.has(h.id)&&!alive(h)){al.delete(h.id);L.push(T+' dead '+h.id+' '+(h.how||h.lastHow));if(!R.first)R.first=T}}
    for(const k of['air','sit','foot'])R[k]=round(100*R[k]/tot);R.stay=round(R.stay);R.cover=round(R.cover);return JSON.stringify({L,R:{...R,t:round(G.t-t0),dead:H.filter(h=>!alive(h)).length,sd:round(m.sd||0),life:round(100*m.life/m.maxLife),how:H.filter(h=>!alive(h)).map(h=>h.how).join(' ')}})})()`));
  if (say) for (const l of r.L) console.log('  ', l); console.log(mk, 'seed', seed, JSON.stringify(r.R)); S.push(r.R);
}
const av = k => (S.reduce((a, r) => a + (+r[k] || 0), 0) / S.length).toFixed(1);
console.log(`${mk}: dead ${av('dead')} of ${ppl}, its life ${av('life')} %, damage ${av('sd')}; in the air ${av('air')} %, sitting ${av('sit')} %, on foot ${av('foot')} %; falls ${av('dive')} (landed ${av('land')}), snatches ${av('snatch')}, shot down ${av('shot')}; longest in one place in the air ${Math.max(...S.map(r => r.stay))} s`);
process.exit(0);
