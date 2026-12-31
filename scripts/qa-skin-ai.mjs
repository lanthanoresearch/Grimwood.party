// The AI Skinwalker among AI people (53f-skin-ai, docs/work/skinwalker.md): whole nights in Node, everybody an AI. Prints a line each time
// it changes shape (how far the nearest person was, and whether anybody had it in sight), each time somebody comes to know what it is
// (from how far, after how long in sight), those who went to meet it, and who was killed in which shape.
// Usage: node scripts/qa-skin-ai.mjs [secs=300] [seeds=1,2,3] [ppl=7] [hard=1] [say=1] [mk=s] (b, p: the same nights with another monster)
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const secs = +arg('secs', 300), seeds = arg('seeds', '1,2,3').split(',').map(Number), ppl = +arg('ppl', 7), say = +arg('say', 1), S = {turn: 0, unseen: 0, know: [], openD: [], meet: 0, doubt: 0, dead: 0, first: [], asP: 0, n: 0};
for (const seed of seeds) {
  const N = nodeNight({role: 'h', seed, pre: `SET.mk='${arg('mk', 's')}';SET.max=${ppl + 1};SET.mon=1;SET.len=20;SET.wake=0;SET.mode='night';SET.opt.hard=${+arg('hard', 1)}`});
  const r = JSON.parse(N.E(`(()=>{paused=false;G.howNext=0;G.me.ai=mkHumAI(G.me.id);const m=monsters()[0],H=hunters(),L=[];let form=0,asP=0,tot=0,first=0,meet=0,doubt=0;const t0=G.t,st=new Map(),nr=()=>H.filter(alive).map(h=>[dist(h.pos,m.pos),h]).sort((a,b)=>a[0]-b[0])[0]||[99];
    while(G.t-t0<${secs}&&!G.winner&&alive(m)){T0+=1/20;logic(1/20);tot++;if(skinIs(m))asP++;const T=round(G.t-t0);
      if((m.form||0)!=form){form=m.form||0;L.push({t:T,k:form?'to person':'to beast',d:+nr()[0].toFixed(1),seen:H.filter(h=>alive(h)&&senseSee(h,m)>.04).length,mode:m.ai.mode,hit:G.t-(m.hitT??-99)<1?1:0})}
      for(const h of H){const s=st.get(h.id)||{al:1,kn:0,sn:0};st.set(h.id,s);const B=h.ai&&h.ai.sws&&h.ai.sws.get(m.id);if(B&&!B.know&&skinIs(m)&&B.see>G.t-.3)s.sn+=1/20;if(B&&!!B.know!=!!s.kn){s.kn=B.know;if(s.kn&&skinIs(m))L.push({t:T,k:'known',by:h.id,d:+dist(h.pos,m.pos).toFixed(1),after:+s.sn.toFixed(1)});s.sn=0}
        const w=h.ai&&h.ai.why;if(w!=s.w){s.w=w;if(w=='meet'){meet++;L.push({t:T,k:'meets',by:h.id,how:h.ai.meet&&h.ai.meet.k,d:+dist(h.pos,m.pos).toFixed(1)})}if(w=='doubt'){doubt++;L.push({t:T,k:'doubts',by:h.id,d:+dist(h.pos,m.pos).toFixed(1)})}}
        if(s.al&&!alive(h)){s.al=0;first=first||T;L.push({t:T,k:'dead',by:h.id,as:skinIs(m)?'person':'beast',how:h.lastHow})}}}
    return JSON.stringify({L,asP:round(100*asP/tot),t:round(G.t-t0),n:H.length,dead:H.filter(h=>!alive(h)).length,first,meet,doubt,life:round(100*m.life/m.maxLife)})})()`));
  if (say) for (const l of r.L) console.log('  ', JSON.stringify(l)); delete r.L.x;
  S.n++; S.turn += r.L.filter(l => l.k == 'to person').length; S.unseen += r.L.filter(l => l.k == 'to person' && !l.seen).length; S.know.push(...r.L.filter(l => l.k == 'known').map(l => l.d)); S.openD.push(...r.L.filter(l => l.k == 'to beast').map(l => l.d)); S.meet += r.meet; S.doubt += r.doubt; S.dead += r.dead; S.first.push(r.first || secs); S.asP += r.asP;
  console.log('seed', seed, JSON.stringify({...r, L: undefined}));
}
const av = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-';
console.log(`took a person's shape ${S.turn} times (${S.unseen} with nobody watching), dropped it at ${av(S.openD)} m on average; known for what it is from ${av(S.know)} m (${S.know.length} times), met ${S.meet}, doubted ${S.doubt}; a person ${(S.asP / S.n).toFixed(0)} % of the time; dead ${(S.dead / S.n).toFixed(1)}, first after ${av(S.first)} s`);
process.exit(S.turn ? 0 : 1);
