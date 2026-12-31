// How every place and every thing in the woods stands on its ground (owner: "a whole camp and stuff is into the ground because the ground
// is a hill"): for each foot of each thing how deep it is in the ground and how high over it, the slope under it, and for whole
// places how much the ground differs across them. All five lands at every amount of places, two woods at a time.
// node scripts/qa-places-ground.mjs [seeds=2, of each land and amount] [dens: the mark of the night, 1 the woods from before] [json=file for shots]
// As a library (scripts/test-places-ground.mjs): groundRun(jobs, dens) gives the rows.
import {fork} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {nodeWorld} from './lib-node-world.mjs';
const ME = fileURLToPath(import.meta.url);
/* in the page: [kind, is it a whole place, x, z, into, over, slope, how much the ground differs across it] for all of them.
   F: feet [u, w, how far the thing reaches below its ground line there] */
const PAGE = `globalThis.__ground=()=>{const O=[],T=terrainH,box=(x,z,a,b,d=0)=>[[x-a,z-b,d],[x+a,z-b,d],[x-a,z+b,d],[x+a,z+b,d],[x,z,d]],ring=(x,z,r,d=0)=>[0,1,2,3,4,5,6,7].map(i=>[x+sin(i/8*TAU)*r,z+cos(i/8*TAU)*r,d]);
 const SF={camp:[...box(0,0,1.05,1.15),...ring(2.9,.2,.6,.05),...box(1.5,1.7,.35,.25),[3.2,1.5,0],[4.6,1.1,0],[3.9,1.3,0]],lamp:[[0,0,.4],[1.6,-.45,0],[1.6,.85,0]],wreck:[...box(0,0,CAR.w*.85,CAR.l*.65)],
  barn:[...box(0,0,BARN.w,BARN.l,.1),...box(0,0,BARN.w,0,.1),[0,BARN.l+1.5,.1]],cabin:[...box(0,0,CABIN.w,CABIN.l,.1),[0,CABIN.l+1,.1]],house:[...box(0,0,FARMH.w,FARMH.l,.1),[-3.7,7,.1],[3.7,7,.1],[0,7.6,.1]]};
 const slope=(x,z)=>hypot(T(x+1,z)-T(x-1,z),T(x,z+1)-T(x,z-1))/2,say=(k,pl,x,z,F,W,Y,h)=>{let a=-9,b=-9,lo=1e9,hi=-1e9;for(const[u,w,d]of F){const[X,Z]=W(u,w),g=T(X,Z),y=Y(u,w);a=max(a,g-y);b=max(b,y-d-g);lo=min(lo,g);hi=max(hi,g)}O.push([k,pl,round(x*10)/10,round(z*10)/10,round(a*1e3)/1e3,round(b*1e3)/1e3,round(slope(x,z)*100)/100,round((hi-lo)*100)/100,h||''])};
 for(const r of REGL)if(r.S&&SF[r.t]&&rimDist(r.x,r.z)<-20)say(r.t,1,r.x,r.z,SF[r.t],(u,w)=>toW(r,u,w),()=>r.h,r.xs?'+':'');
 /* (fast in water or down a drop: not drawn or not theirs) */
 for(const p of PROPS){if(p.off||p.ri||p.k=='lantern')continue;const t=PT[p.k],F=[],up=p.k=='carFlip'?1.42:0,fe=/^fence/.test(p.k),D=fe?.6:p.dp??(DEEP[p.k]||{lamppost:.5,lampdead:.5,sign:.3,scare:.3,woodpile:.0,gcrate:.3,silo:.5}[p.k]||0);
  if(fe)F.push([-1.5,0,D],[0,0,9],[1.5,0,D]);else{for(const[u,w]of t.foot||[])F.push([u,w,D]);for(const q of t.col){if(Array.isArray(q)){if(q[7]&&q[7]>.6||q[4]-0>9)continue;F.push(...box(q[0],q[1],q[2],q[3],D));F[F.length-1][2]=9/* (a hollow under its middle is no fault, a hump is) */}else F.push(p.k=='well'?[.9,0,D]:[...q.c,D]);if(p.k=='well')F.push([-.9,0,D],[0,.9,D],[0,-.9,D])}if(/^fire/.test(p.k))F.push(...ring(0,0,.6,.05))}
  say(p.k,0,p.x,p.z,F,(u,w)=>pW(p,u,w),(u,w)=>propY(p,u,w)-up)}
 /* what lies there to be found and is on nothing: over or under the ground */
 for(const i of ITEMS){const[x,y,z]=i.p,g=T(x,z);if(y>g+.35)continue;O.push(['item:'+i.k,0,round(x*10)/10,round(z*10)/10,round((g-y)*1e3)/1e3,round((y-g-.12)*1e3)/1e3,round(slope(x,z)*100)/100,0,''])}
 return JSON.stringify(O)};0`;
export const wood = ([code, map, lv], dens) => ({map, nb: lv, nw: lv, na: lv, nm: lv, ng: lv, nl: lv, loot: 2, fg: true, dens});
export function groundOf(W, job, dens) {
  const o = JSON.stringify(wood(job, dens));
  W.ev(`chunks.clear();tiles.clear();GONE.clear();reseed(codeSeed('${job[0]}'));{const o=${o};buildRegions(landOf(o),mapOf(o),objOf(o),amtLv(o,'nb'),densOn(o),o.dens|0);itemsFor(o)}0`);
  return JSON.parse(W.ev('__ground()')).map(r => [...r, job]);
}
/* two at a time */
export async function groundRun(jobs, dens, n = 2) {
  const all = await Promise.all(Array.from({length: n}, (_, k) => new Promise((yes, no) => { const c = fork(ME, ['--part'], {stdio: 'inherit'}); let R = []; c.on('message', m => { R = m; c.kill() }); c.on('exit', () => R ? yes(R) : no(Error('part failed'))); c.send([jobs.filter((_, i) => i % n == k), dens]) })));
  return all.flat();
}
export const jobsOf = (seeds, lvs = [0, 1, 2, 3, 4], tag = 'GR') => { const J = []; for (let s = 0; s < seeds; s++) for (const lv of lvs) for (let m = 0; m < 5; m++) J.push([`${tag}${s}${lv}${m}`, m, lv]); return J };
if (process.argv[2] == '--part') process.on('message', ([jobs, dens]) => { const W = nodeWorld({seed: 5}); W.ev(PAGE); let ms = 0; const R = []; for (const j of jobs) R.push(...groundOf(W, j, dens)); process.send(R) });
else if (process.argv[1] == ME) {
  const dens = +(process.argv[3] || 0) || 99, t0 = Date.now(), J = jobsOf(+process.argv[2] || 2), R = await groundRun(J, dens), pc = (a, n) => (100 * a / (n || 1)).toFixed(1) + '%', K = {};
  for (const r of R) (K[r[0].replace(/^item:.*/, 'items')] ||= []).push(r);
  console.log(`${J.length} woods, ${R.length} things, ${((Date.now() - t0) / 1000).toFixed(0)} s\nkind: how many; more than 15 cm in the ground; more than 10 cm over it; worst in, worst over; ground across it, on average and at most`);
  for (const [k, L] of Object.entries(K).sort((a, b) => b[1][0][1] - a[1][0][1] || a[0].localeCompare(b[0]))) console.log(`${k.padEnd(10)} ${String(L.length).padStart(6)}  in ${pc(L.filter(r => r[4] > .15).length, L.length).padStart(6)}  over ${pc(L.filter(r => r[5] > .1).length, L.length).padStart(6)}  worst ${Math.max(...L.map(r => r[4])).toFixed(2)} / ${Math.max(...L.map(r => r[5])).toFixed(2)}  across ${(L.reduce((a, r) => a + r[7], 0) / L.length).toFixed(2)} / ${Math.max(...L.map(r => r[7])).toFixed(2)}`);
  const bad = R.map(r => [Math.max(r[4], r[5] + .05), r]).sort((a, b) => b[0] - a[0]); const say = L => L.forEach(([, r]) => console.log(`  ${r[0]}${r[8]} at ${r[2]},${r[3]}: in ${r[4]}, over ${r[5]}, slope ${r[6]}, across ${r[7]}  (seed ${r[9][0]}, land ${r[9][1]}, amount ${r[9][2]})`));
  console.log('worst places:'); say(bad.filter(b => b[1][1]).slice(0, 12)); console.log('worst things:'); say(bad.filter(b => !b[1][1] && !/^item/.test(b[1][0])).slice(0, 14)); console.log('worst items:'); say(bad.filter(b => /^item/.test(b[1][0])).slice(0, 6));
  if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(bad.slice(0, 400).map(b => b[1])));
}
