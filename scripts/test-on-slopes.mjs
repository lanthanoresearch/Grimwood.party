// Things out in the woods conform to the land (owner message 222): fences, cars, benches, graves and the rest lie as the ground lies, towers and
// stands reach down to it; nothing deep in the ground or hanging in the air. node scripts/test-on-slopes.mjs
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const all = {};
for (const [seed, land] of [['A1', 4], ['B2', 1], ['C3', 0]]) {
  const S = nodeSim({seed, land, ai: 0, monsters: 1});
  const r = S.json(`(()=>{const o={};for(const p of PROPS){if(p.off||structAt(p.x,p.z)||waterAt(p.x,p.z)!=null)continue;const T=PT[p.k],D=DEEP[p.k]||(p.k[0]=='f'&&p.k!='fire'&&p.k!='fireCold'?.6:0),up=p.k=='carFlip'?1.42:0;if(!LAID.has(p.k)&&!DEEP[p.k]&&!/^fence/.test(p.k))continue;
   const F=/^fence/.test(p.k)?[[-1.5,0],[0,0],[1.5,0]]:[];if(!F.length)for(const q of T.col)F.push(...(Array.isArray(q)?[[q[0]-q[2],q[1]-q[3]],[q[0]+q[2],q[1]-q[3]],[q[0]-q[2],q[1]+q[3]],[q[0]+q[2],q[1]+q[3]]]:[q.c]));
   let into=-9,over=-9;for(const [u,w] of F){const [x,z]=pW(p,u,w),d=terrainH(x,z)-(propY(p,u,w)-up);into=max(into,d);over=max(over,-d-D)}(o[p.k]||(o[p.k]=[])).push([r2(into),r2(over)])}return o})()`);
  for (const k in r) (all[k] || (all[k] = [])).push(...r[k]);
}
const at = (L, q) => L[Math.min(L.length - 1, Math.floor(L.length * q))];
for (const k in all) { const I = all[k].map(a => a[0]).sort((a, b) => a - b), O = all[k].map(a => a[1]).sort((a, b) => a - b);
  const big = /tower|stand/.test(k);
  ok(at(I, .5) < .16 && at(I, .9) < (big ? .6 : .36) && at(O, .9) < .2, `${k} (${I.length}): in the ground at its worst foot ${at(I, .5)} m, one in ten more than ${at(I, .9)}, worst ${at(I, 1)}; over it one in ten ${at(O, .9)}, worst ${at(O, 1)}`) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
