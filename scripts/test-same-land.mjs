// The amount of places changes what people made or left and never the land (owner message 383; src/js/20g-same-land.js). Counted in Node on
// all five lands, side by side, about a minute: the same hills, water, road, trails; the same trees, rocks, logs and undergrowth but where
// something stands or a way to its door runs; more buildings and things at every step; and every land as full as it says.
//   node scripts/test-same-land.mjs [land=0..4] [dens=1: how it was before]
import {spawn} from 'node:child_process';
import {nodeSim} from './lib-node-sim.mjs';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? +a.slice(k.length + 1) : d }, land = arg('land', -1), dens = arg('dens', 2), t0 = Date.now();
if (land < 0) {
  const run = m => new Promise(res => { let o = ''; const c = spawn(process.execPath, [process.argv[1], 'land=' + m, 'dens=' + dens]); c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', x => { console.log(o.trimEnd()); res(x) }) });
  const L = [0, 1, 2, 3, 4], out = [], one = async () => { while (L.length) out.push(await run(L.shift())) }; await Promise.all([one(), one(), one(), one()]);
  console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s; ' + (out.some(Boolean) ? 'FAILED' : 'same land ok')); process.exit(out.some(Boolean) ? 1 : 0);
}
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const S = nodeSim({seed: 'SAME', rand: 5}), E = S.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`)), NM = J('MAP_TYPES.map(m=>m[0])')[land], LV = ['None', 'Few', 'Normal', 'Many', 'A lot'];
E(`globalThis.__W=[];globalThis.__make=(lv,seed)=>{const o={map:${land},nb:lv,nw:lv,na:lv,nm:lv,ng:lv,nl:lv,loot:1,fg:true,dens:${dens}};chunks.clear();tiles.clear();GONE.clear();reseed(codeSeed(seed));buildRegions(landOf(o),mapOf(o),objOf(o),amtLv(o,'nb'),densOn(o));itemsFor(o);G.items=ITEMS;
  const W={T:new Set(),R:new Set(),L:new Set(),U:new Set(),h:0,built:(x,z,m)=>0},n=ceil((WR-20)/TS),S_=REGL.filter(r=>r.S);
  /* every tree of the whole wood */
  for(let j=-n;j<n;j++)for(let i=-n;i<n;i++){const t=treeAt(i,j);if(t)W.T.add(i+','+j+','+t.sp+','+round(t.s*100))}
  /* the ground cover of forty pieces of 64 m, all over */
  for(let k=0;k<40;k++){const a=k*2.399963,d=sqrt((k+.5)/40)*(WR-120),cx=floor(cos(a)*d/CH),cz=floor(sin(a)*d/CH),c=chunk(cx,cz);for(const r of c.rocks)W.R.add(round(r.x*20)+','+round(r.z*20)+','+round(r.k[1]*50));for(const l of c.logs)W.L.add(round(l.x*20)+','+round(l.z*20));
    for(let u=0;u<4;u+=3){const tx=floor(cx*CH/TL)+u,tz=floor(cz*CH/TL)+u;for(const o of tile(tx,tz).o)W.U.add(o[0]+','+round(o[1]*50)+','+round(o[3]*50))}}
  W.land=JSON.stringify([CLIFFS.map(C=>[C.x,C.z,C.R]),PONDS.map(P=>[P.x,P.z,P.R,P.L]),RIVERS.map(R=>[R.n,R.X[9],R.Z[99]]),CREEKS.map(C=>C.pts),ROAD.pts.slice(0,40),TRAILS.filter(T=>!T.xs).map(T=>T.pts),SPANS.map(S=>[S.k,round(S.x*100),round(S.z*100)]),ROCKC.map(C=>[C.x,C.z,C.n]),FLD.on?FLD.F.map(f=>[f.k,f.x0,f.z0]):0,GULLIES.map(g=>g.pts)]);
  W.kind=REGL.filter(r=>!r.xs).map(r=>r.t.startsWith('glade')||r.S?'x':r.t).join();W.H=[];for(let k=0;k<900;k++){const a=k*2.399963,d=sqrt((k+.5)/900)*(WR-40);W.H.push(hFeat(cos(a)*d,sin(a)*d))}
  /* what people made: places, things that stand about, new ways */
  W.places=S_.length;W.houses=S_.filter(r=>HOUSE[r.t]).length;W.props=PROPS.length;W.things=ITEMS.filter(i=>i.k!='stick').length;W.at=S_.map(r=>[r.x,r.z,(r.R||8)+18]).concat(XS.green.map(g=>[g.x,g.z,(g.clr||8)+6]));W.pr=PROPS.map(p=>[p.x,p.z,(PT[p.k].clear||PT[p.k].r)+3.5]);W.way=TRAILS.filter(T=>T.xs).flatMap(T=>T.pts);W.it=ITEMS.map(i=>[i.p[0],i.p[2],7]);
  __W[lv]=W;return 0};
 /* what is in one wood and not in the other: how many, and how many of those have nothing of people's anywhere near */
 globalThis.__cmp=(a,b,k,pos)=>{const A=__W[a],B=__W[b],G_=new Map(),put=(x,z,r)=>{for(let i=floor((x-r)/32);i<=floor((x+r)/32);i++)for(let j=floor((z-r)/32);j<=floor((z+r)/32);j++){const q=i*4096+j;let l=G_.get(q);if(!l)G_.set(q,l=[]);l.push([x,z,r])}};
  for(const W of[A,B]){for(const p of W.at)put(...p);for(const p of W.pr)put(...p);for(const p of W.way)put(p[0],p[1],11);if(k!='T')for(const p of W.it)put(...p)}
  let n=0,odd=0;for(const[X,Y]of[[A,B],[B,A]])for(const s of X[k])if(!Y[k].has(s)){n++;const[x,z]=pos(s.split(',').map(Number));if(!(G_.get(floor(x/32)*4096+floor(z/32))||[]).some(q=>hypot(q[0]-x,q[1]-z)<q[2]))odd++}return[n,odd]};0`);
for (const seed of ['SAMEA']) {
  for (let lv = 0; lv < 5; lv++) E(`__make(${lv},'${seed}')`);
  const n = k => J(`__W.map(W=>W.${k}.size)`), T = n('T'), R = n('R'), L = n('L'), U = n('U'), P = J('__W.map(W=>[W.places,W.houses,W.props,W.things])');
  console.log(`     ${NM}: trees ${T.join(' / ')}, rocks ${R.join(' / ')}, logs ${L.join(' / ')}, undergrowth ${U.join(' / ')} (at ${LV.join(' / ')})`);
  ok(J(`__W.every(W=>W.land==__W[2].land)`), `${NM}: cliffs, water, road, trails, bridges, boulders, fields are the same at every amount`);
  ok(J(`__W.every(W=>W.kind==__W[2].kind)`), `  and which kind of wood stands where`); ok(J(`__W.every(W=>W.H.every((h,i)=>abs(h-__W[2].H[i])<1e-6))`), '  and the lie of the land');
  const pos = {T: 's=>[(s[0]+.5)*TS,(s[1]+.5)*TS]', R: 's=>[s[0]/20,s[1]/20]', L: 's=>[s[0]/20,s[1]/20]', U: 's=>[s[1]/50,s[2]/50]'}, C = {}; for (const k in pos) C[k] = [0, 1, 3, 4].map(v => J(`__cmp(2,${v},'${k}',${pos[k]})`));
  /* (one or two of a whole wood stand at the very edge of a clearing, just past the metres counted as near) */
  ok(C.T.every(c => c[1] <= 2), `  every tree the same, but where something stands (against Normal ${C.T.map(c => c[0]).join(' / ')} of ${T[2]} others; of those with nothing of people's near: ${C.T.map(c => c[1]).join(' / ')})`);
  ok(C.T.every((c, i) => c[0] < T[2] * [.03, .035, .07, .14][i]), `  that is ${C.T.map(c => (c[0] / T[2] * 100).toFixed(1)).join(' / ')}% of them`);
  ok(C.R.every(c => c[1] <= R[2] * .01) && C.L.every(c => c[1] <= 3), `  the rocks and logs too (${C.R.map(c => c.join(' '))} | ${C.L.map(c => c.join(' '))})`);
  ok(C.U.every(c => c[1] <= U[2] * .012), `  and the bushes and grass (${C.U.map(c => c.join(' '))})`);
  ok([1, 2, 3, 4].every(v => P[v][0] > P[v - 1][0] * 1.3 && P[v][3] > P[v - 1][3] * 1.3) && P[0][1] == 0 && [2, 3, 4].every(v => P[v][1] > P[v - 1][1] * 1.3), `  what people made grows: places ${P.map(p => p[0]).join(' / ')}, buildings ${P.map(p => p[1]).join(' / ')}, things standing about ${P.map(p => p[2]).join(' / ')}, things to find ${P.map(p => p[3]).join(' / ')}`);
  const min = [21000, 17000, 4500, 11000, 4000][land]; ok(T.every(t => t > min), `  full, as this land is: ${(Math.min(...T) / 415).toFixed(1)} to ${(Math.max(...T) / 415).toFixed(1)} trees on every 100 m square`);
}
console.log(`     (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad ? 1 : 0);
