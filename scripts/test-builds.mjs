// No best build (docs/work/body-build.md item 6): six different bodies (lib-bodies.mjs) go into the same nights
// together, everyone played by the AI, logic only, no browser. Places at the start, characters and weapons are dealt
// round so each build gets each of them, and each night has its own seed. Two kinds of night in turn: they start with
// what most people start with (a torch), or each with the same weapon.
// The creature starts some 40 m off, so a night is decided in a couple of minutes. To keep a night cheap, things lying far away
// are left out and people far from the creature are posed every third step only (nothing touches them there).
// Per build:
//   lived   how much of the night it got through alive and unhurt (time alive, less up to half for the life it had lost by
//           the end), against the average of its own nights (1 = average)
//   useful  the average of: harm done to the creature, ground covered at its own pace in two minutes, careful work
//           done in a minute, how far it sees and hears (each against the average of the six)
//   worth   the two together (their geometric mean)
// Fails if any build's worth is outside the band (default .8 to 1.2 of the average) or if the best of them is best at both.
// Usage: node scripts/test-builds.mjs [nights=12] [secs=150] [seed=1] [out=file.json] [band=.2] [sum=a.json,b.json: only add up]
//        set=outfits (one body in six outfits) or set=women (men against women) or set=alone (each by themselves) with heat=1 / heat=0 (the creature's heat sight)
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {bootNode} from './lib-node-game.mjs';
import {BODIES_SRC} from './lib-bodies.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const NIGHTS = +arg('nights', 12), SECS = +arg('secs', 150), SEED = +arg('seed', 1), OUT = arg('out', ''), BAND = +arg('band', .2), SUM = arg('sum', '');
/* who goes in: the six bodies (default), one body in six outfits (set=outfits: no outfit may be simply the best),
   or three men and the same three as women (set=women: only told, never failed; heat=1 a creature that keeps its heat
   sight on, heat=0 one that has none), or one person alone in the dark without a light, the same night once as a man and
   once as a woman (set=alone: heat and speed are all that differ there) */
const SET = arg('set', 'builds'), HEAT = arg('heat', '');
const PLAIN = `t:0,b:0,wi:0,f:{sp:2,str:2,ey:2,tg:2,sta:2,ft:2}`;
const WEARS = {'Bare': 'sh:3,gl:0', 'Shirt': 'sh:0,gl:0', 'Runner': 'sh:1,gl:3', 'Hunter': 'sh:2,gl:1,ol:3,hat:1', 'Coat': 'sh:0,gl:2,ol:5,hat:5,sc:1', 'Ghillie': 'sh:2,gl:0,ol:2', };
const LIST = SET == 'outfits' ? '[' + Object.entries(WEARS).map(([n, w]) => `{n:'${n}',${PLAIN},x:{${w},sx:0}}`).join() + ']'
  : SET == 'women' ? '[' + ['A', 'B', 'C'].flatMap(k => [0, 1].map(sx => `{n:'${sx ? 'woman' : 'man'} ${k}',${PLAIN},x:{sx:${sx}}}`)).join() + ']' : SET == 'alone' ? '[' + [0, 1].map(sx => `{n:'${sx ? 'woman' : 'man'}',${PLAIN},x:{sx:${sx}}}`).join() + ']' : 'BODIES';
let R = [], work = null;
if (SUM) for (const f of SUM.split(',')) { const d = JSON.parse(readFileSync(f, 'utf8')); R.push(...d.R); work = d.work }
else {
  if (OUT && existsSync(OUT)) ({R, work} = JSON.parse(readFileSync(OUT, 'utf8')));
  const g = await bootNode({role: 'h', seed: SEED, day: false}); g.ev(BODIES_SRC + `window.__L=${LIST};0`);
  g.ev(`(()=>{const N=__L.length;for(let i=hunters().length;i<N;i++){const b=hunters()[0],id=G.ents.reduce((a,e)=>Math.max(a,e.id),0)+1;
    const e=mkLate({id,name:'H'+id,ap:cleanAp({})},add(b.pos,[1.6*Math.sin(i*2.1),0,1.6*Math.cos(i*2.1)]),b.yaw);e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai=mkHumAI(id);G.ents.push(e)}
    window.__S0=G.ents.map(e=>({id:e.id,pos:[...e.pos],yaw:e.yaw}));{const p=G.ents.find(e=>!e.mon).pos;G.items=G.items.filter(i=>i.p&&dist(i.p,p)<70)}window.__IT0=JSON.stringify(G.items);
    const U=Rig.prototype.update;Rig.prototype.update=function(e,dt,W){if(!e.mon&&e.state=='ok'&&!e.anim&&!monsters().some(m=>dist(m.pos,e.pos)<16)){this.__a=(this.__a||0)+dt;if((this.__n=(this.__n||0)+1)%3)return;dt=this.__a}this.__a=0;return U.call(this,e,dt,W)};return 0})()`);
  /* what a person can do by themselves, measured in the same simulation: running and resting over flat ground for two
     minutes, and a minute of bandaging and lighting */
  work = JSON.parse(g.ev(`JSON.stringify(__L.map(B=>{const e=mkHunter({id:900,name:'t',ap:wornAp(cleanAp({...apOfBody(B),...B.x})),pos:[0,0,0],yaw:0});let x=0,en=enMax(e),t=0,tired=0;
    const v=heroStatsOf({ap:e.ap,lt:{k:'torch'}}).speed.total,w=2*paceOf(e);for(let i=0;i<1200;i++){const run=!tired;if(run){en-=.1*9;if(en<=0){en=0;tired=1}}else{en=Math.min(enMax(e),en+.1*6*restOf(e));if(en>28)tired=0}x+=.1*(run?v:tired?1.5*paceOf(e):w)}
    return{n:B.n,ground:x,hands:handsOf(e),sense:(statOf(e,'sight')+statOf(e,'hearing'))/2}}))`));
  /* the creature's own senses on a man and on a woman standing in the open dark without a light: from how far it notices
     them at all, and how fast at 20 m, with its heat sight and without */
  if (SET == 'women' || SET == 'alone') for (const pow of [1, 0]) {
    const q = JSON.parse(g.ev(`JSON.stringify([0,1].map(sx=>{const m=monsters()[0],e=mkHunter({id:901,name:'t',ap:wornAp(cleanAp({sx})),pos:[0,0,0],yaw:0});m.pow=${pow};let far=0,v20=0,n=0;
      for(let i=0;i<60;i++){const a=i*2.4,r=60+i*7;e.pos=[Math.sin(a)*r,0,Math.cos(a)*r];if(waterAt(e.pos[0],e.pos[2])!=null)continue;e.pos[1]=terrainH(e.pos[0],e.pos[2]);let f=0,v=0;
        for(let k=0;k<8;k++){const b=k*.785;let g=0;for(let d=2;d<70;d+=1){m.pos=[e.pos[0]+Math.sin(b)*d,0,e.pos[2]+Math.cos(b)*d];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.look=b+Math.PI;const s=senseSee(m,e);if(s>0)g=d;if(d==20)v+=s/8}f+=g/8}
        far+=f;v20+=v;n++}return[far/n,v20/n]}))`));
    console.log(`${pow ? 'with its heat sight' : 'without it'}: notices a man from ${q[0][0].toFixed(1)} m, a woman from ${q[1][0].toFixed(1)} m; at 20 m ${q[0][1].toFixed(3)} and ${q[1][1].toFixed(3)} a second`);
  }
  for (let i = R.length; i < NIGHTS; i++) {
    const r = JSON.parse(g.ev(`(()=>{__seed(${SEED * 1000 + (SET == 'alone' ? i >> 1 : i)});const N=${SET == 'alone' ? 1 : '__L.length'},i=${SET == 'alone' ? (i >> 1) * 2 : i + SEED * 5};let s0;
      G.items=JSON.parse(__IT0);G.winner=null;G.t=0;G.phase='play';G.ev=[];G.blood=[];G.over=null;
      const H=[],kind=i%2?['axe','fork','revolver','bar'][(i>>1)%4]:'torch';
      G.ents=G.ents.filter(e=>e.mon);const m=G.ents[0];const sm=__S0.find(x=>x.id==m.id);
      {const c=__S0.find(x=>x.id!=m.id).pos;let q=null;for(let t=0;t<200&&!q;t++){const a=Math.random()*6.28,x=c[0]+Math.sin(a)*42,z=c[2]+Math.cos(a)*42;if(spotOK(x,z,0,2))q=[x,surf(x,z,500),z]}m.pos=q||[...sm.pos]}m.vel=[0,0,0];m.anim=null;m.cd=0;m.rig=new Rig(true);setState(m,'ok');m.life=m.maxLife=Math.round(monLife()*(1+monBonus(N)));m.vic=null;m.tool=null;m.stag=m.slow=0;m.hitT=-99;m.gang={};m.sd=0;m.ai=mkMonAI(0);
      const S=__S0.filter(x=>x.id!=m.id);
      for(let q=0;q<N;q++){const B=${SET == 'alone' ? `__L[${i % 2}]` : '__L[(q+i)%N]'},s=S[q%S.length],e=mkHunter({id:s.id,name:B.n,ap:B.x?cleanAp({...apOfBody(B,{...AP0,...B.x}),...B.x}):apOfBody(B,{...AP0,sx:(q+i)%3==0?1:0}),pos:[...s.pos],yaw:s.yaw,look:s.yaw});
        e.pos[1]=surf(e.pos[0],e.pos[2],500);giveStartKit(e,{});e.ai=mkHumAI(q);${SET == 'alone' ? 'e.lt=null;refreshHold(e);' : ''}
        /* the same character for all: only the body differs */
        Object.assign(e.ai,{brave:.55,loyal:.6,care:.55});
        if(kind!='torch'){e.tool={id:G.nid++,k:kind,...(kind=='revolver'?{ammo:4}:{})};if(TWO[kind])e.lt=null;refreshHold(e)}
        e.B=B.n;H.push(e);G.ents.push(e)}
      G.me=H[0];const t0=performance.now(),dead={};
      while(!G.winner&&G.t<${SECS}&&hunters().some(h=>alive(h)&&!h.kst)&&alive(m)){T0+=.05;${HEAT === '' ? '' : `m.pow=${HEAT};`}logic(.05);for(const h of H)if((!alive(h)||h.kst)&&dead[h.B]==null)dead[h.B]=G.t}
      const end=G.t;return JSON.stringify({kind,end:+end.toFixed(0),mon:alive(m)?Math.round(m.life/m.maxLife*100):0,by:H.map(h=>({n:h.B,t:+(dead[h.B]??end).toFixed(1),hp:dead[h.B]!=null?0:+Math.max(0,h.life/maxLife(h)).toFixed(2),live:dead[h.B]==null?1:0,dmg:Math.round(h.sd||0)})),ms:Math.round(performance.now()-t0)})})()`));
    R.push(r); if (OUT) writeFileSync(OUT, JSON.stringify({R, work}));
    console.log(`night ${i} ${r.kind.padEnd(8)} ended ${r.end} s, creature ${r.mon}% | ` + r.by.map(b => `${b.n} ${b.live ? 'lived ' + Math.round(b.hp * 100) + '%' : b.t.toFixed(0) + ' s'} (${b.dmg})`).join(', ') + ` | ${(r.ms / 1000).toFixed(0)} s real`);
  }
  await g.close();
}
if (SET == 'alone') {
  const T = k => R.filter((_, i) => i % 2 == k).map(r => r.by[0]), M = T(0), W = T(1), n = Math.min(M.length, W.length), av = a => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
  for (const [k, L] of [['man', M], ['woman', W]]) console.log(`${k.padEnd(6)} alive for ${av(L.map(b => b.t)).toFixed(0)} s of ${SECS}, ${(100 * av(L.map(b => b.live))).toFixed(0)}% to the end`);
  const d = Array.from({length: n}, (_, i) => W[i].t - M[i].t), m = av(d); console.log(`the woman ${m.toFixed(0)} s longer (luck ±${Math.sqrt(av(d.map(v => (v - m) ** 2)) / n).toFixed(0)}), better in ${d.filter(v => v > 1).length}, worse in ${d.filter(v => v < -1).length} of ${n}`); process.exit(0);
}
/* add up */
const score = b => b.t * (.5 + .5 * b.hp);
const names = work.map(w => w.n), mean = a => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length), rel = a => { const m = mean(a) || 1; return a.map(v => v / m) };
/* one night's times against that night's own average, then the average over the nights; se: how far that can be off by luck */
const L = names.map(n => R.map(r => score(r.by.find(b => b.n == n)) / mean(r.by.map(score))));
const lived = L.map(mean), se = L.map(a => Math.sqrt(mean(a.map(v => (v - mean(a)) ** 2)) / a.length));
const dmg = rel(names.map(n => R.reduce((s, r) => s + r.by.find(b => b.n == n).dmg, 0))), ground = rel(work.map(w => w.ground)), hands = rel(work.map(w => w.hands)), sense = rel(work.map(w => w.sense));
const useful = names.map((_, i) => (dmg[i] + ground[i] + hands[i] + sense[i]) / 4), worth = rel(names.map((_, i) => Math.sqrt(lived[i] * useful[i])));
const surv = names.map(n => mean(R.map(r => r.by.find(b => b.n == n).live)));
console.log(`\n${R.length} nights\nbuild         lived (±luck)  to the end   harm  ground  hands  senses  useful   worth`);
names.forEach((n, i) => console.log(n.padEnd(13), lived[i].toFixed(2), `±${se[i].toFixed(2)}`, `${(surv[i] * 100).toFixed(0)}%`.padStart(9), dmg[i].toFixed(2).padStart(9), ground[i].toFixed(2).padStart(6), hands[i].toFixed(2).padStart(6), sense[i].toFixed(2).padStart(6), useful[i].toFixed(2).padStart(7), worth[i].toFixed(2).padStart(8)));
let bad = 0;
/* women and men: what each kind did, added up; nothing here is a failure */
if (SET == 'women') { for (const k of ['man', 'woman']) { const I = names.map((n, i) => n.startsWith(k + ' ') ? i : -1).filter(i => i >= 0), a = v => mean(I.map(i => v[i])); console.log(`${k.padEnd(6)} lived ${a(lived).toFixed(2)}, ${(100 * a(surv)).toFixed(0)}% to the end, harm ${a(dmg).toFixed(2)}, ground ${a(ground).toFixed(2)}, useful ${a(useful).toFixed(2)}`) } process.exit(0) }
names.forEach((n, i) => { if (Math.abs(worth[i] - 1) > BAND) { bad++; console.log(`FAIL ${n} is worth ${worth[i].toFixed(2)}, outside ${1 - BAND} to ${1 + BAND}`) } });
{ const top = a => a.indexOf(Math.max(...a)); if (top(lived) == top(useful) && worth[top(worth)] > 1.12) { bad++; console.log(`FAIL ${names[top(worth)]} lives longest and is the most useful`) } }
console.log(bad ? 'BUILDS FAIL' : 'builds ok');
if (bad) process.exitCode = 1;
