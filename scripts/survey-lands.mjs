// What each land really is, measured over several seeds in Node: how open it is, how thick the trees stand, how far you
// can walk before you meet a tree, what the regions are, how many places and which. Used to tune 20-world MAP_KIND.
// Usage: node scripts/survey-lands.mjs [seeds=4] [opt as JSON, e.g. '{"nb":2}']
import {nodeWorld} from './lib-node-world.mjs';
const W = nodeWorld(), E = W.ev, NS = +(process.argv[2] || 4), X = JSON.parse(process.argv[3] || '{}');
E(`gl=document;0`);
export const survey = (seed, opt) => JSON.parse(E(`(()=>{const o=${JSON.stringify(opt)};loadWorld('${seed}',o);let open=0,near=0,n=0,tr=0,grass=0;const R=900;
 for(let k=0;k<2600;k++){const a=hsh(k,1,901)*TAU,r=sqrt(hsh(k,2,902))*R,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null)continue;n++;let d=99;const i0=floor(x/TS),j0=floor(z/TS);
  for(let j=j0-4;j<=j0+4;j++)for(let i=i0-4;i<=i0+4;i++){const t=treeAt(i,j);if(t){const q=hypot(t.x-x,t.z-z);d=min(d,q);if(i==i0&&j==j0)tr++}}
  if(d>12)open++;if(d<5)near++}
 const S=REGL.filter(r=>r.S&&hypot(r.x,r.z)<R),c={},f={};for(const r of S)c[r.t]=(c[r.t]||0)+1;for(const r of REGL)if(!r.S&&hypot(r.x,r.z)<R)f[r.t]=(f[r.t]||0)+1;
 return JSON.stringify({open:open/n,near:near/n,ha:tr/n/(TS*TS)*1e4,places:S.length,c,f})})()`));
if (process.argv[1].endsWith('survey-lands.mjs')) for (let m = 0; m < 5; m++) {
  const L = []; for (let s = 0; s < NS; s++) L.push(survey('LAND' + s, {...X, map: m}));
  const av = k => L.reduce((a, x) => a + x[k], 0) / NS, sum = k => { const o = {}; for (const x of L) for (const t in x[k]) o[t] = (o[t] || 0) + x[k][t]; return Object.entries(o).map(([t, v]) => [t, v / NS]).sort((a, b) => b[1] - a[1]).map(([t, v]) => t + ' ' + v.toFixed(0)).join(', ') };
  console.log(`${E(`MAP_TYPES[${m}][0]`)}: open ${(av('open') * 100).toFixed(0)}% (min ${(Math.min(...L.map(x => x.open)) * 100).toFixed(0)}, max ${(Math.max(...L.map(x => x.open)) * 100).toFixed(0)}), among trees ${(av('near') * 100).toFixed(0)}%, ${av('ha').toFixed(0)} trees/ha, ${av('places').toFixed(0)} places (${sum('c')}); ${sum('f')}`);
}
