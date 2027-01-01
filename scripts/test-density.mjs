// How far it is to the next place (src/js/20c-dense.js, owner message 263: "make sure the density of objects scales way
// higher ... I'm barely finding anything in the game"), counted in Node on all five lands:
//  - the way from anywhere to the nearest house, hut, barn or silo is about 230 / 150 / 100 / 64 m at Few / Normal / Many /
//    A lot, and to the nearest place of any kind clearly less; every step up is plainly more than the last; None stays none;
//  - nothing stands in anything else, in water, over a cliff or in the way; no tree, rock or thing in a wall; the ground is
//    level; every door can be walked to from outside, by people and by the monster; a trail leads to most doors;
//  - the same woods twice; a night without the mark (an older page's, or a saved one) is the wood it always was: its sums
//    are those of the commit before; the host marks a night, but not while somebody is there on a page that cannot make it;
//  - thousands of things cost next to nothing in a step, a look round and what is sent.
// Usage: node scripts/test-density.mjs [seeds=1, of each land]      (sums: node scripts/test-density.mjs sums, prints them)
import {nodeSim} from './lib-node-sim.mjs';
import {nodeWorld} from './lib-node-world.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const S = nodeSim({seed: 'DENS', rand: 5}), E = S.ev, J = s => JSON.parse(E(`JSON.stringify(${s})`)), NS = +process.argv[2] || 1, t0 = Date.now();
const LAND = (S.W.ctx.__cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000 }, J('MAP_TYPES.map(m=>m[0])')), LV = ['None', 'Few', 'Normal', 'Many', 'A lot'], BLD = ['house', 'cabin', 'barn'], f0 = v => v.toFixed(0), avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const N = (lv, o = {}) => ({nb: lv, nw: lv, na: lv, nm: lv, ng: lv, nl: lv, loot: 1, fg: true, dens: 3, ...o});
E(`globalThis.__land=(code,o,all)=>{chunks.clear();tiles.clear();GONE.clear();reseed(codeSeed(code));buildRegions(landOf(o),mapOf(o),objOf(o),amtLv(o,'nb'),typeof densOn=='function'&&densOn(o),o.dens|0);if(all){itemsFor(o);G.items=ITEMS}return 0};
 globalThis.__sum=()=>{let h=7;const a=v=>{h=(Math.imul(h,31)+round(v*100))|0},t=s=>{for(const c of s)h=(Math.imul(h,31)+c.charCodeAt(0))|0};
  for(const r of REGL){t(r.t);a(r.i);a(r.j);a(r.x);a(r.z);a(r.yaw);if(r.S){a(r.h);a(r.R)}}for(const i of ITEMS){t(i.k);a(i.id);for(const v of i.p)a(v);a(i.ammo||0)}for(const p of PROPS){t(p.k);a(p.x);a(p.y);a(p.z);a(p.yaw)}for(const q of TRAILS)for(const p of q.pts){a(p[0]);a(p[1])}
  for(let i=0;i<700;i++){const x=cos(i*2.4)*i*1.5,z=sin(i*2.4)*i*1.5;a(terrainH(x,z));const c=treeAt(floor(x/TS),floor(z/TS));if(c){a(c.x);a(c.H)}}return[REGL.length,ITEMS.length,PROPS.length,h]};0`);

/* ---- a night without the mark ---- */
const OLD = [['OLD1', {map: 0, nb: 4, nw: 4, na: 4, nm: 4, ng: 4, nl: 4, loot: 1, fg: true}], ['OLD2', {map: 1, nb: 2, nw: 2, na: 2, nm: 2, ng: 2, nl: 2, loot: 1, fg: true}], ['OLD3', {map: 2, nb: 3, nw: 1, na: 2, nm: 3, ng: 4, nl: 2}], ['OLD4', {map: 4, nb: 4, nw: 3, na: 3, nm: 3, ng: 3, nl: 3, loot: 1}], ['OLD5', {map: 3, nb: 0, nw: 2, na: 2, nm: 2, ng: 2, nl: 2, loot: 1}], ['OLD6', {map: 2, obj: 3, amt: 3, ammo: 3}], ['DUSK7', {}]];
const sums = OLD.map(([c, o]) => { E(`__land('${c}',${JSON.stringify(o)},1)`); return J('__sum()').join(' ') });
if (process.argv[2] == 'sums') { console.log(JSON.stringify(sums)); process.exit(0) }
/* (new sums on Jan 1: the marksman rifle lies among the loot, 39c, and the Gatling gun is there in one night of three, 40b; the land itself is the same) */ const WAS = ['441 1685 379 -1377043974', '441 897 271 923646910', '441 935 436 -42524816', '441 1140 1457 -1696338911', '441 865 125 485361040', '441 985 299 2094359131', '441 919 253 1052771940'];
OLD.forEach(([c, o], i) => ok(sums[i] == WAS[i], `without the mark, ${c} on ${LAND[o.map ?? 1]}: the wood it always was (${sums[i]})`));

/* ---- with it ---- */
E(`globalThis.__fp={barn:[4.95,7.15,0],cabin:[3.2,4.0,0],house:[4.25,6.2,0]};
 /* do two buildings touch? (turned boxes) */
 globalThis.__hit=(a,b,m)=>{const A=__fp[a.t],B=__fp[b.t],ax=q=>{const o=toW(q,0,0),u=toW(q,1,0),w=toW(q,0,1);return[[u[0]-o[0],u[1]-o[1]],[w[0]-o[0],w[1]-o[1]]]},P=ax(a),Q=ax(b),D=[b.x-a.x,b.z-a.z],d=(p,q)=>p[0]*q[0]+p[1]*q[1];
  for(const n of[...P,...Q])if(abs(d(D,n))>A[0]*abs(d(P[0],n))+A[1]*abs(d(P[1],n))+B[0]*abs(d(Q[0],n))+B[1]*abs(d(Q[1],n))+m)return false;return true};
 globalThis.__way=()=>{const L=REGL.filter(r=>r.S),B=[...L.filter(r=>HOUSE[r.t]),...PROPS.filter(p=>p.k=='silo')];let a=0,b=0,mx=0;const n=1200;for(let i=0;i<n;i++){const g=i*2.399963,q=sqrt((i+.5)/n)*(WR-60),x=cos(g)*q,z=sin(g)*q;let u=1e9;for(const r of B)u=min(u,hypot(r.x-x,r.z-z));let v=u;for(const r of L)v=min(v,hypot(r.x-x,r.z-z));a+=u;b+=v;mx=max(mx,u)}
  return{b:a/n,p:b/n,mx,nb:B.length,np:L.length,near:min(...L.map(r=>hypot(r.x,r.z))),nearB:min(1e9,...B.map(r=>hypot(r.x,r.z))),k:Object.fromEntries(['house','cabin','barn'].map(t=>[t,L.filter(r=>r.t==t).length]))}};
 globalThis.__bad=()=>{const O=[],L=REGL.filter(r=>r.S),say=(r,w)=>O.push(w+' ('+r.t+(r.xs?' +':'')+' '+round(r.x)+','+round(r.z)+')');
  for(const r of L){const h=__fp[r.t];for(const s of L)if(s!==r&&hypot(s.x-r.x,s.z-r.z)<24&&(h&&__fp[s.t]?L.indexOf(s)>L.indexOf(r)&&__hit(r,s,.8):hypot(s.x-r.x,s.z-r.z)<(h?h[1]:3)+(__fp[s.t]?__fp[s.t][1]:3)))say(r,'into a '+s.t);
   if(!r.xs)continue;if(rimDist(r.x,r.z)>-40)say(r,'at the edge of the world');if(hypot(r.x,r.z)<60)say(r,'on the start');
   const[a,b]=h||[2,2];for(const[u,w]of[[0,0],[a,b],[-a,b],[a,-b],[-a,-b],[a,0],[-a,0],[0,b],[0,-b],...(h?[[0,b+2],[0,b+4]]:[])]){const[x,z]=toW(r,u,w);if(waterAt(x,z)!=null)say(r,'in water');if(abs(terrainH(x,z)-r.h)>.25)say(r,'not on level ground, '+(terrainH(x,z)-r.h).toFixed(2));if(maskAt(x,z,0)>.6&&w<=b&&ROAD&&__roadD(x,z)<3)say(r,'on the road')}
   if(CLIFFS.some(C=>abs(hypot(r.x-C.x,r.z-C.z)-C.R)<r.R+4))say(r,'over a cliff');
   treesNear(r.x,r.z,t=>{const[u,w]=toLoc(r,t.x,t.z);if(abs(u)<a+t.r+.1&&w<b+t.r+(h?2:.1)&&w>-b-t.r-.1)say(r,'a tree in it')});
   for(const B of SPANS){const u=(r.x-B.x)*B.c-(r.z-B.z)*B.s,w=(r.x-B.x)*B.s+(r.z-B.z)*B.c;if(hypot(max(0,abs(u)-B.hw),max(0,abs(w)-B.hl-2.5))<DENS_T[r.t].f)say(r,'on a bridge or its end')}
   for(const p of PROPS)if(hypot(p.x-r.x,p.z-r.z)<16&&!p.ri&&p.k!='lantern'&&p.k!='shelf'){const[u,w]=toLoc(r,p.x,p.z),q=/fence|sign|lamp/.test(p.k)?.05:(PT[p.k].r||.5)*.55;if(h?abs(u)<a+q&&abs(w)<b+q:hypot(u,w)<1+q)say(r,'a '+p.k+' in it')}}
  return O};
 globalThis.__roadD=(x,z)=>min(...ROAD.pts.map(p=>hypot(p[0]-x,p[1]-z)));
 /* rocks and logs in it (needs the ground cover made: some of them) */
 globalThis.__rocks=n=>{const O=[],L=REGL.filter(r=>r.xs&&HOUSE[r.t]);for(let i=0;i<n;i++){const r=L[floor(hsh(i,3,77)*L.length)],h=__fp[r.t];if(!r)break;solids(r.x,r.z,9,c=>{for(const q of c.rocks){if(q.st)continue;const[u,w]=toLoc(r,q.x,q.z),m=max(q.k[0],q.k[2])*.6;if(q.k[1]>.15&&abs(u)<h[0]+m&&abs(w)<h[1]+m)O.push('a rock in a '+r.t)}for(const l of c.logs){const[u,w]=toLoc(r,l.x,l.z);if(abs(u)<h[0]&&abs(w)<h[1])O.push('a log in a '+r.t)}})}return O};
 /* from twelve metres out to the middle of the house, on foot, half a step at a time; as broad as people, or as the monster */
 globalThis.__in=(r,wide)=>{const q=.3,n=ceil(12/q),seen=new Set(),Q=[];for(let i=-n;i<=n;i+=3)for(const j of[-n,n])Q.push([i,j,terrainH(r.x+i*q,r.z+j*q)],[j,i,terrainH(r.x+j*q,r.z+i*q)]);for(const c of Q)seen.add(c[0]*999+c[1]);
  const at=(i,j,y)=>{const x=r.x+i*q,z=r.z+j*q,p=collide([x,y,z],wide);if(hypot(p[0]-x,p[2]-z)>.2)return null;const h=surf(p[0],p[2],y+.45);return abs(h-y)<.55?h:null};
  for(let c=0;c<Q.length;c++){const[i,j,y]=Q[c],h=at(i,j,y);if(h==null)continue;const[u,w]=toLoc(r,r.x+i*q,r.z+j*q);if(abs(u)<__fp[r.t][0]-.6&&abs(w)<__fp[r.t][1]-1)return true;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,K=j+b;if(abs(I)>n||abs(K)>n||seen.has(I*999+K))continue;seen.add(I*999+K);Q.push([I,K,h])}}return false};
 globalThis.__doors=n=>{const O=[],L=REGL.filter(r=>r.xs&&HOUSE[r.t]);let k=0;for(let i=0;i<n&&L.length;i++){const r=L[floor(hsh(i,5,78)*L.length)];k++;if(!__in(r,.3))O.push(r.t+' '+round(r.x)+','+round(r.z)+(r.yd?' (yard)':''))}return[k,O]};
 globalThis.__led=()=>{const L=REGL.filter(r=>r.xs&&HOUSE[r.t]),P=TRAILS.flatMap(t=>t.pts);return L.filter(r=>{const d=toW(r,...DENS_T[r.t].door);return P.some(p=>hypot(p[0]-d[0],p[1]-d[1])<9)}).length/(L.length||1)};
 globalThis.__things=()=>{const T=ITEMS.filter(i=>i.k!='stick'),L=REGL.filter(r=>HOUSE[r.t]);const n=L.map(r=>T.filter(i=>hypot(i.p[0]-r.x,i.p[2]-r.z)<8).length);return{all:T.length,sticks:ITEMS.length-T.length,home:n.reduce((a,b)=>a+b,0)/(n.length||1),empty:n.filter(v=>!v).length/(n.length||1)}};0`);
const GOAL = [0, 230, 150, 100, 64], R = [], bad = [], shut = []; let doors = 0;
for (let m = 0; m < 5; m++) {
  const W = LV.map(() => []), Z = [], T = LV.map(() => 0); const led = [];
  for (let s = 0; s < NS; s++) for (let lv = 0; lv < 5; lv++) {
    const one = !s && (lv == 2 || lv == 4) || !m && !s; E(`__land('DN${m}${s}',${JSON.stringify(N(lv, {map: m}))},${one ? 1 : 0})`);
    const w = J('__way()'); W[lv].push(w); if (!lv) { if (w.k.house + w.k.cabin + w.k.barn) bad.push(LAND[m] + ' none: buildings'); continue }
    bad.push(...J('__bad()').map(x => `${LAND[m]} ${s} ${LV[lv]}: ${x}`));
    if (one) { T[lv] = J('__things()'); if (lv > 1) { led.push(E('__led()')); bad.push(...J(`__rocks(${lv == 4 ? 10 : 6})`).map(x => `${LAND[m]} ${LV[lv]}: ${x}`)); const d = J(`__doors(${lv == 4 ? 8 : 5})`); doors += d[0]; shut.push(...d[1].map(x => `${LAND[m]} ${LV[lv]}: ${x}`)) } }
  }
  R.push(W);
  const g = (lv, k) => avg(W[lv].map(w => w[k]));
  ok([1, 2, 3, 4].every(lv => W[lv].every(w => w.b < GOAL[lv] * 1.08 && w.b > GOAL[lv] * .7 && w.p < w.b * .82)), `${LAND[m]}: to the nearest building ${[1, 2, 3, 4].map(v => f0(g(v, 'b'))).join(' / ')} m, to any place ${[1, 2, 3, 4].map(v => f0(g(v, 'p'))).join(' / ')} m, at worst ${[1, 2, 3, 4].map(v => f0(g(v, 'mx'))).join(' / ')} m; buildings ${[1, 2, 3, 4].map(v => f0(g(v, 'nb'))).join(' / ')}`);
  ok(W[0].every((_, s) => [2, 3, 4].every(lv => W[lv][s].nb > W[lv - 1][s].nb * 1.6 && W[lv][s].b < W[lv - 1][s].b * .76 && W[lv][s].np > W[lv - 1][s].np * 1.5)), `${LAND[m]}: every step up is plainly more, from every seed (places ${LV.map((_, v) => W[v].map(w => w.np).join('-')).join(', ')})`);
  ok(W[4].every(w => BLD.every(t => w.k[t] > 12)), `${LAND[m]}: houses, huts and barns (${JSON.stringify(W[4][0].k)})`);
  /* (over the open fields of Farmland a house is seen from far off: fewer of them have a trail since the land is the same at every amount) */
  ok(Math.min(...led) > (m == 4 ? .6 : .72) && W[4].every(w => w.nearB < 90) && W[2].every(w => w.nearB < 140), `${LAND[m]}: a trail leads to ${led.map(v => f0(v * 100)).join(' / ')}% of the new doors (${m ? 'Normal / A lot' : 'Normal / Many / A lot'}); the nearest building ${W[2].map(w => f0(w.nearB)).join(', ')} m from the start at Normal, ${W[4].map(w => f0(w.nearB)).join(', ')} at A lot`);
  if (!m) ok(T[1].home >= .8 && T[2].home >= 2.6 && T[2].empty < .08 && T[3].home > T[2].home * 1.4 && T[4].home > T[3].home * 1.3 && T[4].all < 5200, `things within 8 m of a building: ${[1, 2, 3, 4].map(v => T[v].home.toFixed(1)).join(' / ')}, in all ${[1, 2, 3, 4].map(v => T[v].all).join(' / ')} and ${[1, 2, 3, 4].map(v => T[v].sticks).join(' / ')} sticks`);
}
ok(!bad.length, 'nothing stands in anything else, in water, over a cliff, on the road, on a bridge, or on a slope' + (bad.length ? `: ${bad.length} do: ` + bad.slice(0, 25).join(' | ') : ''));
ok(!shut.length, `${doors} doors tried: all can be walked in at${shut.length ? '; not ' + shut.join(' | ') : ''}`);

/* ---- the same twice; the mark ---- */
{ const o = JSON.stringify(N(4, {map: 3})), a = (E(`__land('TWICE',${o},1)`), J('__sum()').join(' ')); E(`__land('OTHER',${JSON.stringify(N(2, {map: 1}))},1);for(let i=0;i<4;i++)chunk(i,2)`); E(`__land('TWICE',${o},1)`); const b = J('__sum()').join(' '); ok(a == b, `the same seed and amounts: the same woods (${a})`);
  ok(E(`new Set(REGL.map(r=>r.i+','+r.j)).size==REGL.length&&REGL.every(r=>reg(r.i,r.j)===r)&&new Set(ITEMS.map(i=>i.id)).size==ITEMS.length`), 'every place and every thing has a number of its own');
  const r = J(`(()=>{const P0=LB.players,o=SET.opt,s0=LB.solo;LB.solo=false;const c=P=>{LB.players=[{id:Net.id,pid:'me',name:'Me',ap:{},role:'h',dn:DENS_V},...P];return castNight().setup.opt.dens||0},p=(id,dn)=>({id,pid:id,name:id,ap:{},role:'h',dn});const r=[c([]),c([p('a',DENS_V)]),c([p('a',DENS_V),p('b')])];LB.players=P0;LB.solo=s0;return r})()`);
  ok(r.join() == '4,4,0', `the host marks the night, unless somebody is on a page from before (${r})`) }

/* ---- another browser works out sin, cos and the like with another last digit now and then: still the same woods ---- */
{ const cm = `JSON.stringify([REGL.map(r=>[r.t,r.x,r.z,r.lamp||0,r.smk||0]),PROPS.map(p=>[p.k,p.x,p.z]),ITEMS.map(i=>[i.id,i.k,i.p[0],i.p[2]])])`, W = [['LIBM1', 1, 4], ['LIBM2', 3, 2], ['LIBM3', 0, 3]];
  const all = w => W.map(([c, m, v]) => { w.ev(`{const o=${JSON.stringify(N(v, {map: m}))};reseed(codeSeed('${c}'));buildRegions(landOf(o),mapOf(o),objOf(o),amtLv(o,'nb'),densOn(o),o.dens|0);itemsFor(o)}`); return JSON.parse(w.ev(cm)) }), A = all(nodeWorld({seed: 7}));
  const b = new Float64Array(1), u = new BigInt64Array(b.buffer), keep = {}; let q = 1;
  for (const k of ['sin', 'cos', 'atan2', 'exp', 'pow', 'hypot']) { const f = keep[k] = Math[k]; Math[k] = (...a) => { const v = f(...a); if (!isFinite(v) || Number.isInteger(v)) return v; q = Math.imul(q, 1103515245) + 12345 >>> 0; const r = (q >>> 16) % 3; if (!r) return v; b[0] = v; u[0] += r == 1 ? 1n : -1n; return b[0] } }
  const B = all(nodeWorld({seed: 7})); Object.assign(Math, keep);
  const off = A.map((w, i) => w.reduce((n, L, j) => n + Math.abs(L.length - B[i][j].length) + L.filter((x, k) => !B[i][j][k] || x.some((v, m) => typeof v == 'number' ? !(Math.abs(v - B[i][j][k][m]) < .01) : v !== B[i][j][k][m])).length, 0));
  ok(off.every(n => !n) && JSON.stringify(A) != JSON.stringify(B), `a browser with another last digit in its sums makes the same woods (${A.map(w => w.map(L => L.length).join('/')).join(', ')}; off: ${off})`) }

/* ---- what it costs: a step over all things, a look round, the whole night as it is sent ---- */
{ const r = J(`(()=>{__land('TWICE',${JSON.stringify(N(4, {map: 3}))},1);const e=G.me,h=REGL.find(r=>r.xs&&r.t=='house'),[x,z]=toW(h,-1.6,2.6);e.pos=[x,surf(x,z,h.h+.5),z];/* (the page's own processor time, the quickest of twenty goes: the machine may be busy) */const best=(n,f)=>{let b=1e9;for(let k=0;k<20;k++){const t=__cpu();for(let i=0;i<n;i++)f(i);b=min(b,(__cpu()-t)/n)}return b};
  const it=best(50,i=>{e.look=i;interact(e)}),st=best(12,()=>itemsStep(1/30)),fi=best(50,()=>FIRES().length+LAMPS().length);G.dirty.clear();G.chg=new Map();return{it,st,fi,n:ITEMS.length,full:JSON.stringify(fullState()).length}})()`);
  ok(r.it < 2 && r.st < 2 && r.fi < .2 && r.full < 60000, `A lot, ${r.n} things: a look round ${r.it.toFixed(3)} ms, a step ${r.st.toFixed(3)} ms, the fires ${r.fi.toFixed(4)} ms, the whole night ${(r.full / 1024).toFixed(1)} KB`) }
console.log((fails ? fails + ' failed' : 'density ok') + ` (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(fails ? 1 : 0);
