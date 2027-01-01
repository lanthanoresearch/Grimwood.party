// The share of hunts the AI hunters win with full guns, and why: whole nights of Hunt with everybody played by the AI. Every shot is
// told: how far, how long after the last one and whether it hit; who died of what; what the guns were loaded with again.
//   node scripts/measure-hunt-fair.mjs [n=4] [hard=1] [seeds=1-12] [len=10] [mk=b] [gun=0 their own, 1 revolvers for all] [secs=100: stop after so many seconds of real time] [out=file]
import {appendFileSync} from 'node:fs';
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const range = s => s.split(',').flatMap(q => { const [a, b] = q.split('-').map(Number); return b ? Array.from({length: b - a + 1}, (_, i) => a + i) : [a] });
const OUT = arg('out', ''), t0 = Date.now(), say = s => { console.log(s); if (OUT) appendFileSync(OUT, s + '\n') };
for (const n of range(arg('n', '4'))) for (const hard of range(arg('hard', '1'))) {
  const T = [];
  for (const seed of range(arg('seeds', '1-12'))) {
    if (Date.now() - t0 > +arg('secs', 1e6) * 1e3) { say('(out of time before woods ' + seed + ')'); break }
    const S = nodeNight({role: 'h', seed: 'HUNT' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed})};SET.max=${+n + 1};SET.mon=1;SET.mode='hunt';SET.mk='${arg('mk', 'b')}';SET.len=${arg('len', 10)};Object.assign(SET.opt,{hard:${hard},lives:1,gunfull:true,gunfullSet:true})`});
    const r = JSON.parse(S.E(`(()=>{let s=${seed}*7919+${hard};Math.random=()=>(s=(s*16807)%2147483647)/2147483647;const m=monsters()[0];
      for(const h of hunters()){if(!h.ai)h.ai=mkHumAI(h.id);if(${+arg('gun', 0)}&&!(h.tool&&h.tool.k=='revolver')){h.tool={id:61000+h.id,k:'revolver',ammo:6};h.back=null;refreshHold(h)}}if(!m.ai)m.ai=mkMonAI(0);
      const X={shots:0,hit:0,D:[],gap:[],first:[],load:0,cause:[],guns:hunters().map(h=>(h.tool?h.tool.k+(h.tool.ammo??''):'-'))},last={},seen={};let hm=0;
      const f0=fire,h0=hurtMon,k0=killH,b0=beltTake;const W={};let held=0;const s0=struggle;struggle=(...a)=>{held=1;const r=s0(...a);held=0;return r};hurtMon=(q,d,src,kind,...a)=>{hm=1;const l=q.life,r=h0(q,d,src,kind,...a),k=(held?'held ':'')+(kind||'?')+(src?'':' by nobody');(W[k]||(W[k]=[0,0]))[0]++;W[k][1]+=Math.round(l-q.life);return r};
      fire=e=>{hm=0;const d=dist(e.pos,m.pos),r=f0(e);X.shots++;X.hit+=hm;X.D.push([Math.round(d),hm]);if(last[e.id]!=null&&G.t-last[e.id]<4)X.gap.push(G.t-last[e.id]);last[e.id]=G.t;return r};
      beltTake=(e,i)=>{const g=e.tool&&e.tool.ammo||0,r=b0(e,i);if(AMMO_FOR[i.k])X.load+=(e.tool&&e.tool.ammo||0)-g;return r};
      killH=(h,how,...a)=>{if(h.state!='dead')X.cause.push(how+'@'+Math.round(G.t));return k0(h,how,...a)};
      const A=[];let was=-9,met=null,n=0,ap=0,an=0;
      while(!G.winner&&G.t<G.len+2){T0+=.05;logic(.05);const L=hunters().filter(alive),d=Math.min(99,...L.map(h=>dist(h.pos,m.pos)));if(met==null&&d<40)met=G.t;if(m.ate&&G.t-m.ate<.1&&was<G.t-6){A.push(Math.round(G.t));was=G.t}
        if((n++)%20==0&&L.length>1){for(const h of L){ap+=Math.min(...L.filter(o=>o!==h).map(o=>dist(o.pos,h.pos)));an++}}}
      return JSON.stringify({w:G.winner,t:Math.round(G.t),met:met&&Math.round(met),A,dead:hunters().filter(h=>!alive(h)).length,ml:Math.round(m.life/m.maxLife*100),apart:Math.round(ap/Math.max(1,an)),shots:X.shots,hit:X.hit,dist:X.D.length?Math.round(X.D.reduce((a,b)=>a+b[0],0)/X.D.length):0,gap:X.gap.length?+(X.gap.reduce((a,b)=>a+b,0)/X.gap.length).toFixed(2):0,load:X.load,cause:X.cause,W,guns:X.guns.join(' '),near:X.D.filter(q=>q[0]<12).length+'/'+X.D.filter(q=>q[0]<12&&q[1]).length,far:X.D.filter(q=>q[0]>=12).length+'/'+X.D.filter(q=>q[0]>=12&&q[1]).length})})()`));
    T.push(r); say('  ' + [n, hard, seed].join('/') + ' ' + JSON.stringify(r));
  }
  const q = k => T.filter(r => r.w == k).length, sum = k => T.reduce((a, r) => a + r[k], 0);
  if (T.length) say(`>>> ${n} people, difficulty ${hard}: hunters ${q('people')}, monster ${q('monster')}, neither ${q('time')} of ${T.length}; shots ${sum('shots')}, hit ${Math.round(100 * sum('hit') / Math.max(1, sum('shots')))} %; dead ${T.map(r => r.dead).join(' ')}; over after ${T.map(r => r.t).join(' ')} s; attacks ${T.map(r => r.A.length).join(' ')}`);
}
