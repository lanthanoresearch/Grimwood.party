// AI people who carry a fire kit: do they light a fire when they should? Whole nights, everybody has a kit. "Should": safe for the last
// quarter of a minute, outside, no hard rain, no fire within 30 m, and either cold, or in the dark with no light of their own or beside them, or their
// torch is out. Told: how many such stretches there were, how many ended with a fire of their own, how long it took, and why not.
//   node scripts/measure-ai-fires.mjs [seeds=1-3] [sea=0,1: summer, winter] [mode=classic] [secs=300] [n=6 people] [kits=1]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const range = s => s.split(',').flatMap(q => { const [a, b] = q.split('-').map(Number); return b ? Array.from({length: b - a + 1}, (_, i) => a + i) : [a] });
for (const mode of arg('mode', 'classic').split(',')) for (const sea of range(arg('sea', '0,1'))) {
  const T = {made: 0, camps: 0, should: 0, lit: 0, ends: {}, why: {}, wait: [], secs: 0, tries: 0};
  for (const seed of range(arg('seeds', '1-3'))) {
    const S = nodeNight({role: 'h', seed: 'FIRE' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed})};SET.max=${+arg('n', 6) + 1};SET.mon=1;SET.mode='${mode}';SET.len=60;Object.assign(SET.opt,{hard:0,lives:1,sea:${sea}})`});
    const r = JSON.parse(S.E(`(()=>{let s=${seed}*7919+11;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;paused=false;G.howNext=0;if(season()!=${sea})throw 'season '+season();
      const R={made:0,camps:0,should:0,lit:0,why:{},ends:{},wait:[],secs:0,tries:0};for(const h of hunters())if(h!==G.me&&${+arg('kits', 1)})h.pk.fkit=3;const mk=mfMake;mfMake=(e,x)=>{const n=mfAll().length,c=x.camp&&campCold(x.camp);mk(e,x);if(c&&!campCold(x.camp))R.camps++;else R.made++;if(e.__s!=null&&e.__s>=0){R.lit++;R.wait.push(Math.round(G.t-e.__s));e.__s=-1}};
      let nx=0;while(G.t<${arg('secs', 300)}&&!G.winner){T0+=.05;logic(.05);if(G.t<nx)continue;nx=G.t+1;
        for(const e of hunters()){if(!e.ai||!alive(e))continue;const A=e.ai,lit=e.lt&&e.lt.lit,by=hunters().some(o=>o!==e&&alive(o)&&o.lt&&o.lt.lit&&dist2(o.pos,e.pos)<12);if(!A.threat||G.t-A.threat.t>15)e.__q=(e.__q||0)+1;else e.__q=0;
          const c=(e.cold||0)>.35,d=!lit&&!by&&senseMoon(e.pos)<.5,t=e.lt&&e.lt.k=='torch'&&!e.lt.lit&&!fireNear(e,30);
          const want=kitN(e)>0&&e.state=='ok'&&e.__q>15&&e.wL==null&&!wxUnder(e.pos)&&mfRain(e.pos)<.5&&!fireNear(e,30,1)&&(c||d||t);if(!want){if(e.__s>=0){if(G.t-e.__s>20)R.ends['stopped being true after '+(G.t-e.__s>60?'a minute and more':'20 to 60 s')]=(R.ends['stopped being true after '+(G.t-e.__s>60?'a minute and more':'20 to 60 s')]||0)+1;else R.should--}e.__s=null;continue}
          R.secs++;if(e.__s==null){e.__s=G.t;R.should++}const w=A.mfg?'making':e.tool&&e.tool.k!='stick'?'something else in the hands':G.t<(A.mfn||0)?'its own wait':G.t<(G.mfAI||0)?'somebody else made one':A.goal&&A.goal.k!='item'?'another errand':!c&&hunters().some(h=>h!==e&&alive(h)&&dist2(h.pos,e.pos)<18)?'not alone':!hasStick(e)&&!looseFor(e,9,3)?'no stick near':'nothing';R.why[w]=(R.why[w]||0)+1}}
      return JSON.stringify(R)})()`));
    for (const k of ['made', 'camps', 'should', 'lit', 'secs']) T[k] += r[k]; T.wait.push(...r.wait); for (const k of ['why', 'ends']) for (const q in r[k]) T[k][q] = (T[k][q] || 0) + r[k][q];
  }
  console.log(`${mode}, ${sea ? 'winter' : 'summer'}: times a fire was wanted for 20 s and more ${T.should}, lit ${T.lit} (after ${T.wait.join(' ') || '-'} s); fires made in all ${T.made}, camp fires lit with the kit ${T.camps}; seconds wanted ${T.secs}, in the way: ${JSON.stringify(T.why)}; ${JSON.stringify(T.ends)}`);
}
