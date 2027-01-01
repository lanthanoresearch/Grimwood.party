// Who does the goals of a night, how soon, and who wins: with a player who does nothing, one who plays well, or none at all
// (owner messages 164 and 289; docs/work/kills-helpers.md part 2, docs/work/balance.md). Whole nights in Node.
//   node scripts/measure-goals.mjs [modes=obj,reach,hunt,roam] [who=idle,good,none] [seeds=1,2,3] [hard=1] [comp=1: 0 clueless, 1 decent, 2 capable] [n=5] [secs=900] [mon=1] [root=<another tree of the game>] [js=<changed for a comparison>] [v=1]
//   who: idle stands where the night began; good knows every place, goes straight there and does the work, wastes no time on finds once armed, fights and runs as the AI does but dodges half of what would hit;
//        none: everybody is played by the AI (as with a person as the monster, who here is the AI too)
import {join} from 'node:path';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d }, L = (k, d) => arg(k, d).split(',');
const root = arg('root', join(import.meta.dirname, '..'));
const {nodeNight} = await import(join(root, 'scripts/lib-node-sim.mjs'));
export const PLAYER = `globalThis.__P={who:'idle',B:null,log:[],
  /* the one who plays well: the AI's own head for staying alive and fighting, but it knows every place and does all the work itself */
  task(e,A,I,face,scan){const S=curStage();if(!S||!S.T||S.k=='wait')return false;const T=S.T.map((x,i)=>[x,i,dist2(x.p,e.pos)]).filter(q=>!G.md.d[q[1]]).sort((a,b)=>a[2]-b[2])[0];if(!T)return false;const [x,i,d]=T;A.why='task';
    if(S.k=='fire'&&!(e.lt&&e.lt.k=='torch'&&e.lt.lit)){if(e.lt&&e.lt.k=='torch'){const r=FIRES().sort((a,b)=>hypot(a.x-e.pos[0],a.z-e.pos[2])-hypot(b.x-e.pos[0],b.z-e.pos[2]))[0];if(!r||hypot(r.x-e.pos[0],r.z-e.pos[2])<100)return false;go(e,I,[r.x,terrainH(r.x,r.z),r.z],e.en>25?1:0,3);scan();return true}const t=G.items.filter(i=>i.k=='torch'&&!i.fly&&i.fuel>30&&i.lit).sort((a,b)=>dist2(a.p,e.pos)-dist2(b.p,e.pos))[0];if(!t||e.lt&&e.lt.k=='torch')return false;if(dist2(t.p,e.pos)>1.2)go(e,I,t.p,0,.9);else{face(t.p,0);I.use=1}return true}
    if(d>(S.k=='fire'?1.9:/reach|board/.test(S.k)?3:1.3)){go(e,I,x.p,d>25&&e.en>25?1:0,S.k=='fire'?1.4:1);scan();return true}
    if(/reach|board/.test(S.k)){scan();return true}face(x.p,.3);const q=interact(e);if(S.k=='fire'||q&&q.a=='mode')I.use=e.usedE&&!e.use?0:1;return true},
  input(e){if(this.who!='good'||!alive(e))return {...IDLE,yaw:e.look,pitch:0};const B=this.B||(this.B=Object.assign(mkHumAI(e.id),{brave:.8,loyal:.6,care:.4}));if(e.life<this.lf)e.life+=(this.lf-e.life)/2;this.lf=e.life;if(e.tool&&e.lt&&!(e.lt.k=='torch'&&(!e.lt.lit||e.lt.fuel<40))){B.gt=G.t+9;if(B.goal&&B.goal.k=='item')B.goal=null}const nx=CREW.nx;if(CREW.night===G.setup)CREW.nx=1e9;e.ai=B;let I;try{I=aiThink(e,.05)}finally{e.ai=null;CREW.nx=nx}return {...I}},
  /* a step of the night without the figures of those nobody is near, for speed (they are only asked where a claw lands or a body lies) */
  step(dt){T0+=dt;const M=monsters(),me=G.me,H=hunters();simStep(dt,me&&!me.ai?{[me.id]:readInput(me)}:{});G.ev.length=0;
    for(const e of G.ents)if(!(e.state=='dead'&&e.frozen)&&!e.out&&(e.state!='ok'||e.anim||M.some(m=>m!==e&&alive(m)&&dist2(m.pos,e.pos)<20)||e.mon&&H.some(h=>alive(h)&&dist2(h.pos,e.pos)<20))){e.rig.update(e,dt,surf);if(e.state=='dead'&&(e.deadT||0)>8)e.frozen=1}},
  arm(who){this.who=who;const mo=modeAI,ms=modeSend,P=this;if(who=='good'&&typeof lookoutAI!='undefined'){const lo=lookoutAI;lookoutAI=(e,...r)=>e===G.me?false:lo(e,...r)}modeAI=(e,...r)=>e===G.me&&!G.me.ai0&&P.who=='good'&&modeId()!='hunt'?P.task(e,...r):mo(e,...r);readInput=e=>P.input(e);
    modeSend=o=>{if(/found|empty|done|esc/.test(o.e)){const S=curStage()||{},x=(G.mp.S[G.md.st]||S).T,p=x&&o.i!=null&&x[o.i]?x[o.i].p:null;let by=o.by??o.id;if(by==null&&p)by=hunters().filter(alive).sort((a,b)=>dist2(a.pos,p)-dist2(b.pos,p))[0]?.id;P.log.push([round(G.t),o.e,S.k,by===G.me?.id?1:0])}return ms(o)};
    paused=false;G.howNext=0;if(who=='none'&&G.me&&!G.me.mon)G.me.ai=mkHumAI(G.me.id);if(who=='none'&&typeof HELP!='undefined')HELP.any=0}};0`;
const NM = ['Easy', 'Normal', 'Hard', 'Brutal'], SECS = +arg('secs', 900), med = a => { a = a.filter(v => v != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : '-' };
for (const mode of L('modes', 'obj,reach,hunt')) for (const hard of L('hard', '1')) for (const who of L('who', 'idle,good,none')) {
  const R = [];
  for (const seed of L('seeds', '1,2,3')) {
    const t0 = Date.now(), S = nodeNight({role: 'h', seed: 'GOAL' + seed, pre: `globalThis.crypto={getRandomValues:a=>a.fill(${+seed * 77})};SET.opt.comp=${arg('comp', 1)};SET.fill=true;SET.max=${+arg('n', 5) + +arg('mon', 1)};SET.mon=${arg('mon', 1)};SET.mode='${mode}';SET.len=20;SET.wake=0;SET.goals=${arg('goals', 4)};SET.flares=2;SET.mk='b';Object.assign(SET.opt,{hard:${hard}})`});
    S.E(PLAYER); if (arg('js', '')) S.E(arg('js', '') + ';0');
    const r = JSON.parse(S.E(`(()=>{let s=${seed}*7919+${hard};Math.random=()=>(s=(s*16807)%2147483647)/2147483647;__P.arm('${who}');const m=monsters()[0],N=hunters().length;let mine=0,ld=null,me0=null;
      const g0=G.mp.S.filter(isGoal).length;let ml=m?m.life:0,low=1;
      while(!G.winner&&G.t<${SECS}){__P.step(.05);if(m)low=min(low,m.life/m.maxLife);if(me0==null&&G.me&&!alive(G.me)&&!G.me.out)me0=round(G.t)}
      const D=__P.log.filter(q=>q[1]!='empty'&&q[1]!='esc');return JSON.stringify({w:G.winner||'-',t:round(G.t),g:goalsDone(),of:g0,first:D[0]?D[0][0]:null,me:D.filter(q=>q[3]).length,ai:D.filter(q=>!q[3]).length,emp:__P.log.filter(q=>q[1]=='empty'&&!q[3]).length,out:hunters().filter(h=>h.out).length,outMe:G.me&&G.me.out?1:0,firstOut:__P.log.find(q=>q[1]=='esc')?.[0],dead:hunters().filter(h=>!alive(h)&&!h.out).length,meDead:me0,low:round(low*100),mon:m?round(m.life/m.maxLife*100):0,oops:typeof OOPS=='undefined'?[]:[...OOPS.keys()]})})()`));
    r.s = Math.round((Date.now() - t0) / 1000); R.push(r); if (arg('v', '')) console.log('  ', mode, who, seed, JSON.stringify(r));
  }
  const sum = f => R.reduce((a, r) => a + (+f(r) || 0), 0), W = {}; for (const r of R) W[r.w] = (W[r.w] || 0) + 1;
  console.log(`${mode.padEnd(6)}${NM[hard].padEnd(7)}${who.padEnd(5)} ${R.length} nights: goals ${sum(r => r.g)} of ${sum(r => r.of)}; parts by the player ${sum(r => r.me)}, by AI ${sum(r => r.ai)}; first after ${med(R.map(r => r.first))} s; out ${sum(r => r.out)} (player ${sum(r => r.outMe)}), first out ${med(R.map(r => r.firstOut))} s; dead ${sum(r => r.dead)}; monster at lowest ${R.map(r => r.low).join('/')}%; ended ${JSON.stringify(W)} after ${R.map(r => r.t).join('/')} s${R.some(r => r.oops.length) ? ' FAULTS ' + [...new Set(R.flatMap(r => r.oops))] : ''}`);
}
