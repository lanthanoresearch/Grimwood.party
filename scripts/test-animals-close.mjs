/* How close animals let you come (owner message 269): somebody walks, creeps or runs straight at a grazing animal, over and over,
   and what counts is how far off it was when it ran. Walking about 8 m from a deer, creeping 5 to 6, running from much further.
     node scripts/build.mjs && node scripts/test-animals-close.mjs [tries of each] */
import {nodeSim} from './lib-node-sim.mjs';
const N = +(process.argv[2] || 14); let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
let E, J;
const mid = a => a.sort((p, q) => p - q)[a.length >> 1];
/* a new night for each kind and pace (towards the morning it is lighter, and they see further). __pickA: a free line of sight to the
   animal over 24 m of open ground */
const fresh = () => { const S = nodeSim({seed: 'NEAR', rand: 5}); E = S.ev; J = S.json; E(`globalThis.__pickA=(k)=>{const L=[];for(const g of WIL.g)if(g&&g.awake&&WILS[g.i].k==k&&g.m!=1&&!g.an.some(q=>q.ok&&q.o.act=='flee'))for(const q of g.an)if(q.ok)L.push([g,q]);if(!L.length)return null;const[g,q]=L[floor(random()*L.length)];
   for(let i=0;i<40;i++){const a=random()*TAU,x=q.o.x+sin(a)*24,z=q.o.z+cos(a)*24;if(rimDist(x,z)>-20||!wilOk(x,z,.6)||!g.an.every(o=>!o.ok||hypot(o.o.x-x,o.o.z-z)>19))continue;const y=surf(x,z,500);if(los([x,y+1.5,z],[q.o.x,terrainH(q.o.x,q.o.z)+.8,q.o.z]))return{i:g.i,x,y,z}}return null};0`) };
function trial(kind, I) {
  let P = null; for (let i = 0; i < 40 && !P; i++) { E(`{CAMV.pos=[...G.me.pos];for(let i=0;i<20;i++){G.t+=.15;wilTick(.15)}}0`); P = J(`(()=>{const w=WIL.g.find(g=>g&&WILS[g.i].k=='${kind}'&&g.an&&g.an[0]);if(w){G.me.pos=[w.an[0].o.x+40,0,w.an[0].o.z+40];G.me.pos[1]=surf(G.me.pos[0],G.me.pos[2],500)}return __pickA('${kind}')})()`) }
  if (!P) return null;
  return J(`(()=>{const m=G.me,g=WIL.g[${P.i}];Object.assign(m,{pos:[${P.x},${P.y},${P.z}],vel:[0,0,0],life:100,st:1,en:100,lt:null,tool:null,state:'ok',crouch:false,prone:false});refreshHold(m);g.al=0;const n0=g.n;let last=99;
    const near=()=>{let b=null,d=99;for(const q of WIL.g[${P.i}].an)if(q.ok){const u=hypot(q.o.x-m.pos[0],q.o.z-m.pos[2]);if(u<d){d=u;b=q}}return[d,b]};
    for(let k=0;k<1500;k++){const g=WIL.g[${P.i}];if(g.m==1)return last;const[d,q]=near();if(!q||d>40)return null;last=d;if(d<1.2)return d;const y=atan2(q.o.x-m.pos[0],q.o.z-m.pos[2]);m.look=m.yaw=y;for(let i=0;i<2;i++)__frame(1/30,{mx:sin(y),mz:cos(y),yaw:y,...${JSON.stringify(I)}});G.ev.length=0;CAMV.pos=[...m.pos];wilTick(1/15);G.me.state='ok'}return null})()`);
}
const HOW = {walk: {}, creep: {crouch: 1, stance: 1}, run: {run: 1}}, WANT = {deer: {walk: [7, 9.5], creep: [4.6, 6.5], run: [12, 40]}, rabbit: {walk: [2.5, 6], creep: [1.8, 5], run: [3, 40]}};
for (const k in WANT) for (const h in HOW) {
  fresh(); const d = []; for (let i = 0; i < N * 2 && d.length < N; i++) { const v = trial(k, HOW[h]); if (v != null) d.push(v) }
  if (d.length < 4) { ok(false, `${k}, ${h}: only ${d.length} tries came about`); continue }
  const m = mid(d), [a, b] = WANT[k][h]; ok(m >= a && m <= b, `${k}, ${h}: runs at ${m.toFixed(1)} m (${d[0].toFixed(1)} to ${d[d.length - 1].toFixed(1)}, ${d.length} tries)`);
}
process.exit(bad ? 1 : 0);
