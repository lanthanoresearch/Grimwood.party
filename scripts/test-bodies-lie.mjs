// How everybody who dies comes to rest, in numbers, on the host's page and on a guest's (owner message 215: a torso torn off
// at the waist stood upright on its cut end, the legs lay curled up in a ball): hundreds of deaths of every kind, in the
// open, on slopes, on rocks, over logs, against trunks and walls and at the water's edge. The real game runs (the creature
// tears them with its own kill), only without a browser. At the end of each:
//   the trunk lies along the ground (within 35 degrees; more only where it really leans on something solid),
//   the legs are neither folded into a ball nor bent the wrong way, the two of a torn-off lower half lie apart,
//   nothing is under the ground, in the air or sticking up out of the heap, and it is still within a few seconds.
// Usage: node scripts/test-bodies-lie.mjs [n=rounds] [seed=N] [only=half,claw] [on=flat,log] [v=1: every bad one] [guest=0]
import {nodeSim} from './lib-node-sim.mjs';
import {PAIRS, HOW, ON, COMMON, PLACES} from './lib-lie.mjs';   // (so many deaths run at once, each with a creature of its own, far apart)
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const N = +arg('n', 3), SEED = +arg('seed', 5), V = +arg('v', 0), GUEST = arg('guest', '1') != '0', SECS = 7;
const how = arg('only', '') ? arg('only').split(',') : Object.keys(HOW), on = arg('on', '') ? arg('on').split(',') : ON;
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t) };
const o = {seed: 'LIE' + SEED, land: 1, ai: 0, monsters: PAIRS, hunters: PAIRS + 1, rand: SEED}, H = nodeSim(o), C = GUEST ? nodeSim({...o, rand: SEED + 50}) : null;
H.ev(COMMON); if (C) C.ev(COMMON);
H.ev(PLACES);
if (C) {
  H.ev(`G.setup.solo=false;globalThis.__sent=[];Net.send=(t,d)=>{if(t=='s')__sent.push(JSON.stringify(d))};0`);
  C.ev(`G.setup.solo=false;LB.host=false;G.host=0;Net.id='r2';Net.send=()=>{};globalThis.__now=0;performance.now=()=>__now*1000;0`);
}
const DT = 1 / 60;
/* a frame on both pages */
let now = 0, Q = [];
function frame(n, watch) {
  for (let i = 0; i < n; i++) {
    now += DT;
    H.ev(`{const k=__run;for(const id in k){const e=G.ents.find(x=>x.id==id);if(e.state=='ok'){e.vel=[...k[id]];e.pos[0]+=k[id][0]*${DT};e.pos[2]+=k[id][2]*${DT};e.pos[1]=surf(e.pos[0],e.pos[2],e.pos[1]+.6)}}G.winner=null;__frame(${DT},{});${C ? `nsSend(${DT});` : 'G.ev.length=0;'}${watch ? '__watch();' : ''}}0`);
    if (!C) continue;
    for (const s of H.json('__sent.splice(0)')) Q.push([now + .06, s]);
    C.ev(`__now=${now};0`); while (Q.length && Q[0][0] <= now) C.ev(`nsRecv(${Q.shift()[1]});0`);
    C.ev(`T0+=${DT};{nsFrame(${DT},null);grips();for(const e of G.ents){if(e.state=='dead'&&e.frozen)continue;if(e.ap)e.fat=e.ap.b;e.rig.update(e,${DT},surf);if(e.state=='dead'&&((e.rig.rag&&e.rig.rag.still>.8&&(e.deadT||0)>2.5)||(e.deadT||0)>14)&&!wDrift(e))e.frozen=1}G.ev.length=0;${watch ? '__watch();' : ''}}0`);
  }
}
/* how long each body goes on moving, and whether it moves again after it lay still */
const WATCH = `globalThis.__W={};globalThis.__watch=()=>{for(const e of G.ents){if(e.state!='dead'||!e.rig.w.pel)continue;const w=e.rig.w,q=['hea','che','pel','anL','anR','wrL','wrR','knL','knR'].map(k=>[...w[k]]),s=__W[e.id]||(__W[e.id]={t:0,still:0,late:0,fast:0});
  s.t+=${DT};if(s.q){const v=max(...q.map((p,k)=>dist(p,s.q[k])/${DT}));if(v>.12)s.still=s.t;if(s.t>5)s.late=max(s.late,v);s.fast=max(s.fast,v)}s.q=q;if(!e.mon&&s.t>.6)s.into=max(s.into||0,__into(e));if(${V}>1&&(s.n=(s.n||0)+1)%20==0){const r=e.rig.rag||{},n=v=>+(v||0).toFixed(2);(s.tr=s.tr||[]).push([s.t.toFixed(1),...['L','R'].map(S=>n(dist(w['hi'+S],w['an'+S])/.88)+'/'+n(dot(norm(cross(sub(w['kn'+S],w['hi'+S]),sub(w['an'+S],w['kn'+S]))),norm(sub(w.hiL,w.hiR))))),'lain',n(r.lain),'hit',n(r.hit),'prop',n(r.up&&r.up.pel),'steep',r.steep||0,'lean',r.lean>r.t-.3?1:0,'wat',waterAt(w.pel[0],w.pel[2])==null?0:1,'bend',(r.bend||[]).map(n).join(),...['hea','che','spi','pel','knL','anL','knR','anR','haL','haR'].map(q=>q+n(w[q][1]-surf(w[q][0],w[q][2],w[q][1]+.35))+'^'+n(w[q][1]-terrainH(w[q][0],w[q][2])))].join(' '))}}};0`;
H.ev(WATCH); if (C) C.ev(WATCH);
const T = {}, n0 = {};   // counts of each fault, by page
const all = [];
const judge = (r, k) => {
  const f = [], torn = /^half/.test(k), mon = k == 'creature';
  if (r.st != 'dead') return ['not dead: ' + r.st];
  if (r.tilt > (r.lean ? 72 : 35) && !r.wet) f.push('upright');
  if (r.legs.some(l => l.ext < .62)) f.push('balled');
  if (r.legs.some(l => l.hip < 62)) f.push('folded');
  if (!mon && r.legs.some(l => l.back < -.35 && l.bend > 32)) f.push('knee back');
  if (r.into > .045) f.push('sunk into themselves'); else if (r.inb > .085) f.push('sunk into themselves as they fell');
  if (torn && r.feet != null && r.feet < .11) f.push('legs together');
  if (torn && r.span < .72) f.push('balled');
  if (r.gap > .07 && !r.wet) f.push('floating');
  if (r.up > (r.lean ? .75 : .42) && !r.wet) f.push('sticks up');
  if (r.deep < -.03) f.push('sunk');
  if (r.still > 4.2 && !r.wet) f.push('late');
  if (r.late > .1 && !r.wet) f.push('jitter');
  return f;
};
const t0 = Date.now(); let deaths = 0;
for (let round = 0; round < N; round++) {
  /* a list of [kind, place]; each kind meets each kind of ground */
  const jobs = []; how.forEach((k, i) => { for (let j = 0; j < (HOW[k].w || 1); j++) (HOW[k].on || on).forEach(q => jobs.push([k, q])) });
  for (let b = 0; b < jobs.length; b += PAIRS) {
    const J = jobs.slice(b, b + PAIRS);
    H.ev(`__used=[];__run={};__W={};__fresh();0`);
    const S = J.map(([k, q]) => H.json(`__spots('${q}',1)`)[0]);
    S.forEach((s, i) => { if (s) H.ev(`__place(${i},${JSON.stringify(s)});0`) });
    H.ev(`NSY.full=1;0`);
    if (C) { Q = []; H.ev('nsReset();__sent.length=0;0'); const st = H.ev(`JSON.stringify(fullState())`); C.ev(`__W={};__fresh();applyFull(JSON.parse(${JSON.stringify(st)}));nsReset();G.me=null;for(const e of G.ents){e.ai=null;delete e.nsT;delete e.nsO}0`) }
    frame(24);
    J.forEach(([k], i) => { if (S[i] && HOW[k].pre) H.ev(`__do(${i},${JSON.stringify(HOW[k].pre)});0`) });
    frame(30); if (J.some(([k]) => HOW[k].wait)) frame(60);
    J.forEach(([k], i) => { if (S[i]) H.ev(`__do(${i},${JSON.stringify(HOW[k].js)});0`) });
    frame(Math.round((SECS + (J.some(([k]) => k == 'half' || k == 'headoff') ? 3.2 : 0)) / DT), 1);
    J.forEach(([k, q], i) => {
      if (!S[i]) return; deaths++;
      for (const [P, pg] of C ? [[H, 'host'], [C, 'guest']] : [[H, 'host']]) {
        const r = P.json(`(()=>{const[h,m]=__pair(${i}),e=${HOW[k].mon ? 'm' : 'h'},s=__W[e.id]||{};return{...__lie(e),still:s.still,late:s.late,fast:s.fast,inb:s.into||0,t:s.t,tr:s.tr}})()`), f = judge(r, k);
        all.push({k, q, pg, f, r}); if (V && f.length) console.log('  ', pg, k, q, f.join('+'), JSON.stringify({...r, tr: undefined, legs: r.legs.map(l => [+l.ext.toFixed(2), l.bend, +l.back.toFixed(2), l.hip])}, (a, b) => typeof b == 'number' ? +b.toFixed(2) : b), S[i].map(v => +v.toFixed(1)).join(), f.length && r.tr ? '\n      ' + r.tr.join('\n      ') : '');
      }
    });
  }
}
/* what came off: every arm, leg and head lies down as well, on its side, on the ground */
if (!arg('only', '')) {
  H.ev(`__used=[];__run={};__fresh();0`); const S = ['flat', 'slope', 'rock', 'log'].flatMap(q => H.json(`__spots('${q}',2)`)); S.forEach((s, i) => H.ev(`__place(${i},${JSON.stringify(s)});0`)); frame(12);
  H.ev(`G.gibs=[];${S.map((s, i) => `for(const part of [0,1,2,3,'head'])addGib({id:${2 + i},part});`).join('')}0`);
  H.ev(`for(let i=0;i<${Math.round(6 / DT)};i++)for(const g of G.gibs)gibStep(g,${DT});0`);
  const L = H.json(`G.gibs.map(g=>{const p=g.pos,E=.2,n=norm([surf(p[0]-E,p[2],p[1]+.3)-surf(p[0]+E,p[2],p[1]+.3),2*E,surf(p[0],p[2]-E,p[1]+.3)-surf(p[0],p[2]+E,p[1]+.3)]);return{h:g.gib=='head'?1:0,rest:g.rest?1:0,up:Math.asin(clamp(abs(dot(g.it.d,n))))*57.3,off:p[1]-surf(p[0],p[2],p[1]+.3)}})`);
  const bad = L.filter(g => !g.rest || g.off > .45 || g.off < -.03 || !g.h && g.up > 50); if (V) console.log('  limbs', JSON.stringify(bad));
  ok(bad.length <= L.length * .05, `arms, legs and heads that came off lie on the ground (${bad.length} of ${L.length} do not)`);
}
const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0;
for (const pg of C ? ['host', 'guest'] : ['host']) {
  const A = all.filter(a => a.pg == pg); console.log(`${pg}: ${A.length} deaths, ${A.filter(a => a.f.length).length} lie wrong`);
  for (const k of how) { const K = A.filter(a => a.k == k), F = {}; for (const a of K) for (const f of a.f) F[f] = (F[f] || 0) + 1; const s = K.map(a => a.r.still || 0).sort((x, y) => x - y);
    console.log(`  ${k.padEnd(11)} ${String(K.filter(a => a.f.length).length).padStart(3)} of ${K.length}  tilt ${K.map(a => a.r.tilt).sort((x, y) => x - y)[K.length >> 1]}..${Math.max(...K.map(a => a.r.tilt))}, still by ${s[s.length >> 1]?.toFixed(1)}..${s.at(-1)?.toFixed(1)} s  ${Object.entries(F).map(([a, b]) => a + ' ' + b).join(', ')}`) }
  const share = f => pct(A.filter(a => a.f.includes(f)).length, A.length);
  const tornA = A.filter(a => /^half/.test(a.k));
  if (tornA.length) ok(tornA.filter(a => a.f.length).length <= tornA.length * .03, `${pg}: torn in two, both halves come to rest lying loose (${tornA.filter(a => a.f.length).length} of ${tornA.length} do not)`);
  for (const [f, mx, t] of [['upright', 1, 'no trunk stands or sits up'], ['balled', 2, 'no legs in a ball'], ['folded', 2.5, 'nobody folded over their own legs'], ['knee back', 1.5, 'no knee bent the wrong way'], ['sunk into themselves', 1, 'thighs, trunk and head lie against each other, not in each other'], ['sunk into themselves as they fell', 3, 'nor do they on the way down'], ['floating', 1, 'nothing in the air'], ['sticks up', 2.5, 'no limb sticks up'], ['sunk', 1, 'nothing under the ground'], ['late', 1.5, 'at rest in about four seconds'], ['jitter', 1, 'and then still']]) ok(share(f) <= mx, `${pg}: ${t} (${share(f)}%)`);
}
console.log(`${deaths} deaths, ${((Date.now() - t0) / 1000).toFixed(0)} s`); console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
