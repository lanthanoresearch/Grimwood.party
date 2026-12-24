// What there is to find, measured in Node: things per building by kind of building, how many are empty, what lies at
// lamp posts, camps, wrecks and out in the forest, and what a person finds in ten minutes of walking.
// Usage: node scripts/measure-loot.mjs [seeds=5] [old] [map]    old: the woods as a host's older page makes them
import {nodeWorld} from './lib-node-world.mjs';
const A = process.argv.slice(2), NS = +(A.find(a => /^\d+$/.test(a)) || 5), OLD = A.includes('old');
const W = nodeWorld(), E = W.ev; E('gl=document;0');
const LAND = JSON.parse(E('JSON.stringify(MAP_TYPES.map(m=>m[0]))'));
export const measureJS = `(()=>{
 const T=ITEMS.filter(i=>i.k!='stick'),own=new Map(),S=REGL.filter(r=>r.S&&rimDist(r.x,r.z)<-40),out={g:{},guns:0,sticks:ITEMS.length-T.length,n:T.length,k:{}};
 for(const g in AMT_G)out.g[g]=T.filter(i=>AMT_G[g].k[i.k]).length;for(const i of T){if(GUNS[i.k])out.guns++;out.k[i.k]=(out.k[i.k]||0)+1}
 const HB={barn:[4.9,7.2],cabin:[3.2,3.9],house:[4.2,7.3]},P={};const at=(k,n)=>(P[k]=P[k]||[]).push(n);
 /* (a thing belongs to the first place it lies at) */
 for(const r of S){let n=0;for(const i of T){if(own.has(i))continue;const [u,w]=toLoc(r,i.p[0],i.p[2]);const h=HB[r.t];if(h?abs(u)<h[0]&&abs(w)<h[1]&&w>-h[1]:hypot(u,w)<8){own.set(i,r);n++}}r.nL=n;at(r.t,n)}
 for(const i of T)if(!own.has(i)){const r=S.find(r=>hypot(r.x-i.p[0],r.z-i.p[2])<r.R+7);if(r)own.set(i,r)}
 for(const p of PROPS){const lit=PLIGHTS.includes(p),k=p.k=='lamppost'?'roadlamp':p.k=='fire'||p.k=='fireCold'?'fire':p.k=='car'||p.k=='carFlip'||p.k=='pickup'?'car':/silo|tractor|wagon|tower|stand|well|picnic|bench|outhouse|grave|sign|cross/.test(p.k)?'spot':null;if(!k)continue;let n=0;for(const i of T)if(!own.has(i)&&hypot(p.x-i.p[0],p.z-i.p[2])<PT[p.k].r+2.2){own.set(i,p);n++}at(k,n)}
 const F=T.filter(i=>!own.has(i)),ha=PI*(WR-40)**2/1e4;let F5=0;for(const i of F)if(hypot(i.p[0],i.p[2])<500)F5++;out.P=P;out.wild=F.length;out.ha=F.length/ha;out.ha5=F5/(PI*25);
 /* ten minutes on foot: a kilometre of ground (with stops), from the start to one building after another, two minutes in all inside */
 {let x=0,z=0,left=1000,dir=hsh(1,2,3)*TAU,f=0,b=0,fs=new Set();const seen=new Set(),B=S.filter(r=>r.t!='lamp');while(left>0){const r=B.filter(r=>!seen.has(r)).map(r=>[hypot(r.x-x,r.z-z),r]).sort((a,b)=>a[0]-b[0])[0];if(!r)break;const d=min(r[0],left),dx=(r[1].x-x)/r[0],dz=(r[1].z-z)/r[0];for(let s=0;s<d;s+=2){const X=x+dx*s,Z=z+dz*s;for(const i of T)if(!fs.has(i)&&abs(i.p[0]-X)<9&&hypot(i.p[0]-X,i.p[2]-Z)<8&&(own.get(i)||0)!==r[1]){if(own.has(i))b++;else f++;fs.add(i)}}if(left>=r[0]){b+=T.filter(i=>!fs.has(i)&&own.get(i)===r[1]).length;T.forEach(i=>own.get(i)===r[1]&&fs.add(i))}left-=r[0]+40;seen.add(r[1]);x=r[1].x;z=r[1].z}out.walkF=f;out.walkB=b}
 return JSON.stringify(out)})()`;
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, f = (v, n = 1) => v.toFixed(n);
const ML = A.includes('map') ? [+A[A.indexOf('map') + 1]] : [0, 1, 2, 3, 4], LV = ['None', 'Few', 'Normal', 'Many', 'A lot'];
const all = {}, NB = A.includes('nb') ? +A[A.indexOf('nb') + 1] : 2;
/* the woods are made once for a seed and a land, and filled again for each amount (that part is quick) */
const RES = {};
for (const m of ML) for (let s = 0; s < NS; s++) {
  E(`chunks.clear();tiles.clear();GONE.clear();reseed(codeSeed('LOOT${s}'));{const o=${JSON.stringify({map: m, nb: NB})};buildRegions(landOf(o),${m},objOf(o),${NB})}globalThis.__base=ITEMS;0`);
  for (let lv = 1; lv < 5; lv++) { E(`chunks.clear();ITEMS=__base.map(i=>({...i}));itemsFor(${JSON.stringify({map: m, nb: NB, nw: lv, na: lv, nm: lv, ng: lv, nl: lv, ...(OLD ? {} : {loot: 1})})});0`); ((RES[lv] = RES[lv] || {})[m] = RES[lv][m] || []).push(JSON.parse(E(measureJS))) }
}
for (let lv = 1; lv < 5; lv++) for (const m of ML) {
  const R = RES[lv][m], P = {}; for (const r of R) for (const k in r.P) (P[k] = P[k] || []).push(...r.P[k]);
  const bl = [...(P.barn || []), ...(P.cabin || []), ...(P.house || [])]; (all[lv] = all[lv] || []).push({bl, P, R});
  const c = k => P[k] ? `${k} ${f(avg(P[k]))}(${f(P[k].length / NS, 0)}x,${f(P[k].filter(v => !v).length / P[k].length * 100, 0)}%0,${Math.min(...P[k])}-${Math.max(...P[k])})` : '';
  console.log(`${LV[lv].padEnd(7)}${LAND[m].padEnd(12)} ` + ['house', 'cabin', 'barn', 'lamp', 'camp', 'wreck', 'roadlamp', 'fire', 'car', 'spot'].map(c).join(' ') + ` | things ${f(avg(R.map(r => r.n)), 0)} forest ${f(avg(R.map(r => r.wild)), 0)}, ${f(avg(R.map(r => r.ha)), 2)}/ha (near ${f(avg(R.map(r => r.ha5)), 2)}) | walk ${f(avg(R.map(r => r.walkF)))} forest + ${f(avg(R.map(r => r.walkB)))} places`);
}
console.log('\nall lands: per building, empty, lamp/camp/wreck, forest per ha, ten minutes (forest + places), groups, guns');
for (const lv in all) {
  const L = all[lv], bl = L.flatMap(x => x.bl), Q = k => L.flatMap(x => x.P[k] || []), R = L.flatMap(x => x.R), e = a => f(a.filter(v => !v).length / a.length * 100, 0) + '%';
  console.log(LV[lv].padEnd(7), `${f(avg(bl))} a building (house ${f(avg(Q('house')))} cabin ${f(avg(Q('cabin')))} barn ${f(avg(Q('barn')))}), ${e(bl)} empty; lamp ${f(avg(Q('lamp')))} (${e(Q('lamp'))} empty) camp ${f(avg(Q('camp')))} (${e(Q('camp'))}) wreck ${f(avg(Q('wreck')))} (${e(Q('wreck'))}) road lamp ${f(avg(Q('roadlamp')), 2)}; forest ${f(avg(R.map(r => r.wild)), 0)} = ${f(avg(R.map(r => r.ha)), 2)}/ha; walk ${f(avg(R.map(r => r.walkF)))} + ${f(avg(R.map(r => r.walkB)))}; ${['nw', 'na', 'nm', 'ng', 'nl'].map(g => g + ' ' + f(avg(R.map(r => r.g[g])))).join(' ')}; guns ${f(avg(R.map(r => r.guns)))}, helm ${f(avg(R.map(r => r.k.helm || 0)))} nvg ${f(avg(R.map(r => r.k.nvg || 0)))}, all ${f(avg(R.map(r => r.n)), 0)} + sticks ${f(avg(R.map(r => r.sticks)), 0)}`);
}
process.exit(0);
