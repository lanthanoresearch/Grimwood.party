// What becomes of the people the AI creature strikes down (owner message 264: "it's like it 100% of the time finishes you off").
// Whole nights without drawing, everybody played by the AI. Somebody is "brought down" when a blow of the creature puts them on
// the ground, takes a limb or leaves them under a third of their life. Counted for each time: did a creature kill them within
// 30 s, did it go on hitting them, were they still alive a minute and two minutes later, on their feet again, helped by somebody.
// near=30: a scene rather than a night: the creature starts that many metres from them and hungry (for a busy machine).
//   node scripts/measure-left.mjs [near=0] [n=6] [secs=300] [seeds=1,2,3] [hard=0,1,2,3] [mode=classic] [pre=extra setup]
import {nodeNight} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const N = +arg('n', 6), SECS = +arg('secs', 300), SEEDS = arg('seeds', '1,2,3').split(','), HARD = arg('hard', '0,1,2,3').split(',').map(Number), MODE = arg('mode', 'classic'), PRE = arg('pre', ''), NEAR = +arg('near', 0), NAME = ['Easy', 'Normal', 'Hard', 'Brutal'];
for (const hard of HARD) {
  const A = [];let dead = 0, all = 0, first = [];
  for (const seed of SEEDS) {
    const S = nodeNight({role: 'h', seed: 'DIFF' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${seed})};SET.max=${N};SET.mon=1;SET.mode='${MODE}';SET.opt.hard=${hard};${PRE}`});
    S.E(`{let s=${seed}*7919+${hard};Math.random=()=>(s=(s*16807)%2147483647)/2147483647}while(hunters().length<${N}){const b=hunters()[0],id=Math.max(...G.ents.map(e=>e.id))+1,e=mkLate({id,name:'P'+id,ap:randAp()},add(b.pos,[1.5*Math.sin(id*2.1),0,1.5*Math.cos(id*2.1)]),b.yaw);e.pos[1]=terrainH(e.pos[0],e.pos[2]);G.ents.push(e)}
      for(const h of hunters())if(!h.ai)h.ai=mkHumAI(h.id);if(${NEAR}){G.t=200;const m=monsters()[0],b=hunters()[0],a=random()*TAU;m.pos=[b.pos[0]+sin(a)*${NEAR},0,b.pos[2]+cos(a)*${NEAR}];m.pos[1]=terrainH(m.pos[0],m.pos[2]);if(!m.ai)m.ai=mkMonAI(0);m.ai.rest=0}0`);
    const r = JSON.parse(S.E(`(()=>{const EP=[],W=new Map(),D=[],e0=G.t+${SECS};
      while(G.t<e0){T0+=.05;G.winner=null;const b4=new Map(hunters().map(h=>[h.id,[h.state,h.limb.filter(Boolean).length,h.life]]));logic(.05);G.winner=null;G.ev=[];
        for(const h of hunters()){const p=b4.get(h.id);if(!p)continue;const c=W.get(h.id);if(!alive(h)&&p[0]!='dead')D.push(Math.round(G.t));
          if(c){const a=G.t-c.t;if(!alive(h)&&c.end==null){c.end=Math.round(a);c.how=h.how;if(a<30&&!/bled/.test(h.how))c.fin=1}if(h.life<p[2]-6&&a>.6&&a<30&&alive(h))c.again=(c.again||0)+1;if(a>60&&c.a60==null)c.a60=alive(h)?1:0;if(alive(h)&&a>3&&h.state=='ok'&&c.up==null)c.up=Math.round(a);if(alive(h)&&h.wound.every(w=>w<.2)&&c.bnd==null&&c.wnd)c.bnd=Math.round(a);if(alive(h)&&bleeding(h))c.wnd=1;if(h.helpBy)c.help=1;for(const o of hunters())if(o!==h&&o.use&&o.use.k=='treat'&&o.use.h==h.id)c.treat=1;if(a>120&&!c.done){c.a120=alive(h)?1:0;c.done=1;W.delete(h.id)}else if(c.end!=null){W.delete(h.id)}continue}
          if(p[0]=='dead')continue;const L=h.limb.filter(Boolean).length,hit=h.hurtT>=G.t-.06&&h.lastMon!=null&&monsters().some(m=>m.id==h.lastMon&&m.ate>=G.t-.1);
          if(hit&&p[0]=='ok'&&(!alive(h)||h.state=='down'||h.state=='crawl'||L<p[1]||h.life<30)){const ep={t:G.t,id:h.id,s:h.state,life:Math.round(h.life),lm:p[1]-L,al:hunters().filter(o=>alive(o)&&o!==h).length};EP.push(ep);if(!alive(h)){ep.end=0;ep.fin=1;ep.at=1}else W.set(h.id,ep)}}
        if(!hunters().some(alive)&&!modeOf().re||!monsters().some(alive))break}
      return JSON.stringify({EP,D,n:hunters().length,t:Math.round(G.t),ml:Math.round(monsters()[0].life/monsters()[0].maxLife*100)})})()`));
    A.push(...r.EP); dead += r.D.length; all += r.n; first.push(r.D[0] ?? SECS);
    console.log(NAME[hard], 'woods', seed, 'brought down', r.EP.length, 'dead', r.D.join(' '), 'of', r.n, 'till', r.t, 'its life', r.ml + ' %');
  }
  const E = A.filter(e => !e.at), n = E.length || 1, pc = f => Math.round(E.filter(f).length / n * 100) + ' %';
  console.log(`${NAME[hard].padEnd(7)} >>> killed outright ${A.length - E.length}, brought down alive ${E.length}: killed by it within 30 s ${pc(e => e.fin)}, hit again ${pc(e => e.again || e.fin)}, bled out ${pc(e => /bled/.test(e.how || ''))}, alive after a minute ${pc(e => e.end == null || e.end > 60)}, up again ${pc(e => e.up != null)}, helped ${pc(e => e.help || e.treat)}; ${dead} deaths of ${all}, the first after ${Math.round(first.reduce((a, b) => a + b, 0) / first.length)} s`);
}
