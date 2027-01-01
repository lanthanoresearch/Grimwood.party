// What lies where (src/js/39c-loot.js, owner message 225), counted in Node. Few: hardly anything, most buildings empty.
// Normal: a couple of things in every building, something at most lamp posts, camps and wrecks, very little in the
// forest. Many: more. A lot: tons in the houses, and one keeps coming upon things in the forest. None: nothing. Each group its own
// amount; more buildings, more things. Every thing lies on something, never in a wall, in furniture, in water, in the air, on top
// of another; it can be walked up to and taken, with a prompt. The same on every page; a page of before is told; nothing
// of it is sent; the AI does not spend the night collecting.
// Usage: node scripts/test-loot.mjs [seeds=2]
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails++ };
const S = nodeSim({seed: 'LOOTT', rand: 5}), E = S.ev, NS = +(process.argv[2] || 2), J = s => JSON.parse(E(`JSON.stringify(${s})`)), f = (v, n = 1) => v.toFixed(n), avg = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const LAND = J('MAP_TYPES.map(m=>m[0])'), N = (lv, o = {}) => ({nb: 2, nw: lv, na: lv, nm: lv, ng: lv, nl: lv, loot: 1, fg: true, ...o});
E(`globalThis.__land=(code,o)=>{chunks.clear();tiles.clear();GONE.clear();reseed(codeSeed(code));buildRegions(landOf(o),mapOf(o),objOf(o),amtLv(o,'nb'));__base=ITEMS};
 globalThis.__fill=o=>{chunks.clear();tiles.clear();ITEMS=__base.map(i=>({...i}));itemsFor(o);G.items=ITEMS;return 0};
 globalThis.__mine=()=>ITEMS.filter(i=>i.id>LOOT_ID);
 /* how many at every place, by kind of place; what lies at none is out in the forest */
 globalThis.__count=()=>{const T=ITEMS.filter(i=>i.k!='stick'),own=new Set(),P={},HB={barn:[4.9,7.2],cabin:[3.2,4.9],house:[4.2,7.3]};
  for(const r of REGL)if(r.S&&rimDist(r.x,r.z)<-40){let n=0;for(const i of T){if(own.has(i))continue;const [u,w]=toLoc(r,i.p[0],i.p[2]),h=HB[r.t];if(h?abs(u)<h[0]&&abs(w)<h[1]:hypot(u,w)<5.2){own.add(i);n++}}(P[r.t]=P[r.t]||[]).push(n)}
  for(const p of PROPS){const k=PLIGHTS.includes(p)&&p.k=='lamppost'?'road':'spot';let n=0;for(const i of T)if(!own.has(i)&&hypot(p.x-i.p[0],p.z-i.p[2])<PT[p.k].r+(k=='road'?.9:2)&&!/fence|cross/.test(p.k)){own.add(i);n++}(P[k]=P[k]||[]).push(n)}
  const g={};for(const q of LGK)g[q]=T.filter(i=>LOOT_K[q][i.k]).length;
  return{P,wild:T.length-own.size,g,guns:T.filter(i=>GUNS[i.k]).length,all:T.length}};
 /* where each thing lies, checked against the walls, the solid boxes, the furniture and the ground */
 globalThis.__bad=()=>{const B=[],T=__mine(),say=(i,w)=>{const r=structAt(i.p[0],i.p[2]);B.push(w+': '+i.k+' '+(r?r.t+' '+toLoc(r,i.p[0],i.p[2]).map(v=>v.toFixed(2)):'')+' y '+(i.p[1]-(r?r.h:terrainH(i.p[0],i.p[2]))).toFixed(2))};
  const grid=new Map(),K=p=>floor(p[0])*8192+floor(p[2]);for(const i of T){const k=K(i.p);(grid.get(k)||grid.set(k,[]).get(k)).push(i)}
  for(const i of T){const [x,y,z]=i.p,s=structAt(x,z),h=LOOT_H[i.k]||0,low=i.lean?y-.96*h:y-LOOT_UP[i.k];
   if(!isFinite(x+y+z))say(i,'nowhere');if(waterAt(x,z)!=null)say(i,'in water');
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const j of grid.get(K([x+a,0,z+b]))||[])if(j.id>i.id&&hypot(j.p[0]-x,j.p[2]-z)<.28&&abs(j.p[1]-y)<.28&&!(i.lean&&j.lean&&hypot(j.p[0]-x,j.p[2]-z)>.12))say(i,'two in one spot ('+j.k+')');
   treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<t.r)say(i,'in a tree')});
   const up=[];if(h&&!i.lean){const a=itAxis(i);for(const q of[-h*.9,0,h*.9])up.push([x+a[0]*q,y+a[1]*q,z+a[2]*q])}else if(i.lean){const a=itAxis(i);up.push([x+a[0]*h*.9,y+a[1]*h*.9,z+a[2]*h*.9],[x-a[0]*h*.9,y-a[1]*h*.9,z-a[2]*h*.9])}else up.push([x,y,z]);
   for(const q of up){if(s){const[u,w]=toLoc(s,q[0],q[2]),Y=q[1]-s.h;if(SEG[s.t]&&Y<HOUSE[s.t].h)for(const[a,b,c,d]of segR(s)){const X=c-a,Z=d-b,t=clamp(((u-a)*X+(w-b)*Z)/(X*X+Z*Z));if(hypot(u-a-X*t,w-b-Z*t)<(s.t=='cabin'?.12:.03)){say(i,'in a wall');break}}
     for(const[t,a,b,X,Z,top,un]of boxR(s))if(t==s.t&&t!='wreck'&&t!='lamp'/* (its bench is one box with its back) */&&!(t=='cabin'&&top==.42/* (the stool is drawn lower) */)&&abs(u-a)<X&&abs(w-b)<Z&&Y<top-.05&&!(un&&Y<un)&&!(t=='house'&&top==2.7&&Y>1.45)){say(i,'in a box');break}
     if(s.t=='wreck'&&carIn(u,Y,w,0))say(i,'in the car body')}
    for(const p of propsAt(q[0],q[2])){if(p.k=='shelf')continue;const[u,w]=pL(p,q[0],q[2]),Y=q[1]-propY(p,u,w);if(p.k=='car'){if(carIn(u,Y,w,0))say(i,'in a car body');continue}for(const c of carCol(p))if(Array.isArray(c)?abs(u-c[0])<c[2]&&abs(w-c[1])<c[3]&&Y<c[4]-.05&&!(c[7]&&Y<c[7]-.02)&&!(c[5]==2):hypot(u-c.c[0],w-c.c[1])<c.r&&Y<c.top-.05){say(i,'in a '+p.k);break}}}
   /* what it lies on: the highest thing under it that holds */
   let g=surf(x,z,low+.12);const shelf=propsAt(x,z).find(p=>p.k=='shelf'&&abs(pL(p,x,z)[0])<.7&&abs(pL(p,x,z)[1])<.3),car=s&&s.t=='wreck'?s:propsAt(x,z).find(p=>p.k=='car'&&hypot(p.x-x,p.z-z)<2.5);
   if(shelf)g=[.69,1.30].map(v=>shelf.y+v).sort((a,b)=>abs(a-low)-abs(b-low))[0];if(s&&s.t=='house'&&toLoc(s,x,z)[0]>3.06&&low-s.h>1.4)g=s.h+1.49;
   /* the log and the crate at a camp, a lamp's bench, the stool: drawn, and nothing to stand on */
   if(s&&(s.t=='camp'&&toLoc(s,x,z)[0]>1||s.t=='lamp')&&low-s.h>.3||s&&s.t=='cabin'&&abs(low-s.h-.28)<.01)g=s.h+[.27,.395,.45].sort((a,b)=>abs(a-low+s.h)-abs(b-low+s.h))[0];
   if(car){const[u,w]=s===car?toLoc(s,x,z):pL(car,x,z),c=carStand(u,w,1);if(c!=null)g=(s===car?s.h:propY(car,u,w))+c}
   if(low<g-.09)say(i,'under what is there by '+(g-low).toFixed(2));if(low>g+(h&&!s?.16:.09))say(i,'in the air by '+(low-g).toFixed(2));
   if(!s){const c=cAt(x,z);for(const r of c.rocks)if(!r.st&&hypot(r.x-x,r.z-z)<min(r.k[0],r.k[2])*.9&&y<r.y+r.k[1])say(i,'in a rock');for(const l of c.logs){const X=l.b[0]-l.a[0],Z=l.b[2]-l.a[2],t=clamp(((x-l.a[0])*X+(z-l.a[2])*Z)/(X*X+Z*Z));if(hypot(x-l.a[0]-X*t,z-l.a[2]-Z*t)<l.r*(1-.25*t))say(i,'in a log')}}}
  return B};
 /* somebody walks in from outside, a quarter of a metre at a time: can everything be got at, and does the game offer it? */
 globalThis.__reach=(r,B)=>{const e=G.me,q=.25,n=ceil((r.R+4)/q),seen=new Set(),Q=[],out=[],T=__mine().filter(i=>hypot(i.p[0]-r.x,i.p[2]-r.z)<r.R+1.5);if(!T.length)return 0;
  const at=(i,j,y)=>{const x=r.x+i*q,z=r.z+j*q,p=collide([x,y,z],.3);if(hypot(p[0]-x,p[2]-z)>.14)return null;const h=surf(p[0],p[2],y+.45);return abs(h-y)<.5?[p[0],h,p[2]]:null};
  for(let i=-n;i<=n;i+=4)for(const j of[-n,n])Q.push([i,j,terrainH(r.x+i*q,r.z+j*q)]);for(const c of Q)seen.add(c[0]*999+c[1]);const left=new Set(T);const all=G.items;e.tool=e.lt=e.back=null;e.pk={med:0,rv:0,sg:0,tq:0};e.state='ok';e.act=e.use=null;e.seat=null;
  for(let c=0;c<Q.length&&left.size;c++){const[i,j,y]=Q[c],p=at(i,j,y);if(!p)continue;e.pos=p;for(const t of left)if(hypot(t.p[0]-p[0],t.p[2]-p[2])<1.95){e.look=atan2(t.p[0]-p[0],t.p[2]-p[2]);G.items=[t];/* what loads a gun is offered to who has the gun */e.tool=AMMO_FOR[t.k]?{id:1,k:AMMO_FOR[t.k],ammo:0}:null;if(e.pk)e.pk.fg=0;const x=interact(e);if(x&&x.it===t&&x.s)left.delete(t)}
   for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,K=j+b;if(abs(I)>n||abs(K)>n||seen.has(I*999+K))continue;seen.add(I*999+K);Q.push([I,K,p[1]])}}
  G.items=all;for(const t of left){const u=toLoc(r,t.p[0],t.p[2]);B.push(t.k+' in the '+r.t+' at '+u.map(v=>v.toFixed(2))+' y '+(t.p[1]-r.h).toFixed(2))}return T.length};0`);

const R = [0, 1, 2, 3, 4].map(() => []), before = []; let bad = [], things = 0, noReach = [], tried = 0;
for (let m = 0; m < 5; m++) for (let s = 0; s < NS; s++) {
  E(`__land('LT${m}${s}',${JSON.stringify({map: m, nb: 2})});0`);
  for (let lv = 0; lv < 5; lv++) { E(`__fill(${JSON.stringify(N(lv, {map: m}))})`); R[lv].push({m, ...J('__count()')}); if (lv > 1) { const b = J('__bad()'); bad.push(...b.map(x => `${LAND[m]} ${s} ${lv}: ${x}`)); things += J('__mine().length') } }
  if (!s) { const q = JSON.parse(E(`(()=>{const B=[];let n=0;const k={};for(const r of REGL)if(r.S&&rimDist(r.x,r.z)<-40&&(k[r.t]=(k[r.t]||0)+1)<3)n+=__reach(r,B);return JSON.stringify([n,B])})()`)); tried += q[0]; noReach.push(...q[1]) }
  E(`__fill(${JSON.stringify({...N(2, {map: m}), loot: undefined})})`); before.push(J('__count()'));
}
const Q = (lv, k) => R[lv].flatMap(r => k == 'b' ? ['house', 'cabin', 'barn'].flatMap(t => r.P[t] || []) : r.P[k] || []), none = a => a.filter(v => !v).length / a.length, G_ = lv => J('LGK').map(g => avg(R[lv].map(r => r.g[g])));
for (let lv = 0; lv < 5; lv++) console.log(`     ${['None', 'Few', 'Normal', 'Many', 'A lot'][lv].padEnd(7)}${f(avg(Q(lv, 'b')))} in a building (house ${f(avg(Q(lv, 'house')))}, cabin ${f(avg(Q(lv, 'cabin')))}, barn ${f(avg(Q(lv, 'barn')))}; ${f(none(Q(lv, 'b')) * 100, 0)}% empty), lamp ${f(avg(Q(lv, 'lamp')))}, road lamp ${f(avg(Q(lv, 'road')))}, camp ${f(avg(Q(lv, 'camp')))}, wreck ${f(avg(Q(lv, 'wreck')))}, forest ${f(avg(R[lv].map(r => r.wild)), 0)}, all ${f(avg(R[lv].map(r => r.all)), 0)}: weapons, ammunition, medical, gear, lights ${G_(lv).map(v => f(v, 0)).join(' ')}, guns ${f(avg(R[lv].map(r => r.guns)))}`);
ok(R[0].every(r => r.all == 0), 'None: nothing at all');
ok(none(Q(1, 'b')) > .5 && avg(R[1].map(r => r.wild)) < 3 && R[1].every(r => r.all < 25), 'Few: most buildings empty, next to nothing in the forest');
ok(Q(2, 'b').every(v => v >= 1 && v <= 5) && avg(Q(2, 'b')) > 1.7 && avg(Q(2, 'b')) < 2.7, 'Normal: one to five things in every building, about two');
ok(none([...Q(2, 'lamp'), ...Q(2, 'road')]) < .45 && none([...Q(2, 'camp'), ...Q(2, 'wreck')]) < .3 && avg(R[2].map(r => r.wild)) < 12, 'Normal: something at most lamp posts, camps and wrecks, very little in the forest');
ok(Q(3, 'b').every(v => v > 1) && avg(Q(3, 'b')) > avg(Q(2, 'b')) * 1.7 && avg(R[3].map(r => r.wild)) > 30, 'Many: more in every building, some in the forest');
ok(Q(4, 'house').every(v => v >= 8 && v <= 16) && Q(4, 'b').every(v => v >= 6) && avg(R[4].map(r => r.wild)) > 220, 'A lot: 8 to 16 things in a farmhouse, no building with fewer than 6, and the forest is full of finds');
for (let m = 0; m < 5; m++) { const v = R[2].filter(r => r.m == m).flatMap(r => ['house', 'cabin', 'barn'].flatMap(t => r.P[t] || [])); ok(v.length && v.every(x => x > 0), `Normal, ${LAND[m]}: no building is empty (${v.join(' ')})`) }
{ const w = avg(before.map(r => r.g.nw)), g = avg(before.map(r => r.guns)), a = avg(before.map(r => r.g.na)), n = G_(2), G2 = avg(R[2].map(r => r.guns)); ok(n[0] < w * 1.2 && G2 < g * 1.25 && n[1] < a * 1.2, `Normal: weapons ${f(n[0])} (before ${f(w)}), guns ${f(G2)} (${f(g)}), ammunition ${f(n[1])} (${f(a)})`) }
ok(!bad.length, `${things} things all lie on something, in the clear${bad.length ? ': ' + bad.length + ' do not: ' + bad.sort((a, b) => a.slice(-30) < b.slice(-30) ? -1 : 1).slice(0, 60).join(' | ') : ''}`);
ok(!noReach.length, `${tried} things at buildings, camps, wrecks and lamps: each can be walked up to and is offered${noReach.length ? '; not ' + noReach.length + ': ' + noReach.slice(0, 25).join(' | ') : ''}`);

/* each group its own amount; more buildings, more things; one kind off stays off */
E(`__land('OWN',{map:1,nb:2});__fill(${JSON.stringify(N(1, {map: 1, nm: 4}))})`);
{ const c = J('__count()'), h = J(`REGL.filter(r=>r.t=='house'&&rimDist(r.x,r.z)<-40).map(r=>ITEMS.filter(i=>LOOT_K.nm[i.k]&&hypot(i.p[0]-r.x,i.p[2]-r.z)<8).length)`); ok(h.every(v => v >= 2) && c.g.nm > 90 && c.g.nw < 6 && c.g.ng < 6, `weapons few and medical a lot: ${h.join(', ')} medical things in the farmhouses, ${c.g.nm} in all, ${c.g.nw} weapons`) }
E(`__fill(${JSON.stringify(N(4, {map: 1, items: {helm: false, shotgun: false}}))})`); ok(E(`!ITEMS.some(i=>i.k=='helm'||i.k=='shotgun')&&ITEMS.some(i=>i.k=='revolver'&&i.ammo==6)`), 'kinds switched off stay off');
E(`__fill(${JSON.stringify(N(4, {map: 1, na: 0}))})`); ok(E(`!ITEMS.some(i=>AMMO_FOR[i.k]||i.k=='fshell'||i.ammo)&&ITEMS.some(i=>i.k=='flare')`), 'no ammunition: none lies about, none in the guns');
{ const n = [1, 4].map(nb => { E(`__land('NB',{map:1,nb:${nb}});__fill(${JSON.stringify(N(3, {map: 1}))})`); return J('__count().all-__count().wild') }); ok(n[1] > n[0] * 2, `more buildings, more things: ${n.join(' and ')} at places`) }

/* the same on every page, and a page of before is told */
const sig = `JSON.stringify(ITEMS)`; E(`__land('SAME',{map:3,nb:2});__fill(${JSON.stringify(N(4, {map: 3}))});globalThis.__a=${sig};__land('SAME',{map:3,nb:2});for(let i=0;i<9;i++)chunk(i,2);__fill(${JSON.stringify(N(4, {map: 3}))})`);
ok(E(`__a==${sig}&&new Set(ITEMS.map(i=>i.id)).size==ITEMS.length`), 'the same seed and amounts: the same things, each with a number of its own');
{ const r = JSON.parse(E(`(()=>{const o=${JSON.stringify(N(3, {map: 3}))};__fill(o);G.setup={...G.setup,opt:o};G.dirty.clear();G.lootT=0;const taken=G.items.find(i=>i.id>LOOT_ID+5);G.items=G.items.filter(i=>i!==taken);const host=G.items,h=JSON.stringify(host.map(i=>[i.id,i.k,itWire(i).p]).sort());
  lootTell();const D=JSON.parse(JSON.stringify([...G.dirty].map(([i,v])=>[i,v&&itWire(v)]))),bytes=JSON.stringify(D).length;G.dirty.clear();lootTell();const again=G.dirty.size;
  __fill({...o,loot:undefined});const was=JSON.stringify(G.items.map(i=>[i.id,i.k,itWire(i).p]).sort());for(const[i,v]of D)putItem(i,v);const now=JSON.stringify(G.items.map(i=>[i.id,i.k,itWire(i).p]).sort());return JSON.stringify({same:now==h,diff:was!=h,bytes,again})})()`));
  ok(r.same && r.diff && !r.again, `a guest on an older page is told once (${(r.bytes / 1024).toFixed(0)} KB) and then has exactly the host's things`) }
/* mark 3 has more ammunition; a page that knows mark 2 fills it its own way (here: as a night marked 2) and is told just as well */
{ const r = JSON.parse(E(`(()=>{const o=${JSON.stringify(N(2, {map: 3, dens: 4, loot: 3}))},n=k=>ITEMS.filter(i=>i.k==k).length,sig=()=>JSON.stringify(G.items.map(i=>[i.id,i.k,itWire(i).p]).sort());__fill({...o,loot:2});const a=[n('rounds'),n('shells'),n('rrounds')];__fill(o);const b=[n('rounds'),n('shells'),n('rrounds')];
  G.setup={...G.setup,opt:o};G.dirty.clear();G.lootT=0;const h=sig();lootTell(2);const D=JSON.parse(JSON.stringify([...G.dirty].map(([i,v])=>[i,v&&itWire(v)])));G.dirty.clear();__fill({...o,loot:2});const was=sig();for(const[i,v]of D)putItem(i,v);return JSON.stringify({a,b,same:sig()==h,diff:was!=h})})()`));
  ok(r.b.every((v, i) => v > r.a[i]) && r.b[2] > r.a[2] * 1.4, `more ammunition, most of all for the rifle (${r.a.join('/')} -> ${r.b.join('/')})`); ok(r.same && r.diff, 'and a guest whose page knows only the mark before has exactly the host\'s things') }

/* a table full of things: the one you look at is offered, and a torch on the floor to the side does not come before it */
{ const r = JSON.parse(E(`(()=>{const e=G.me,q=e.pos,I0=G.items,y=e.pos[1];e.look=0;e.tool=null;e.lt={id:9,k:'torch',lit:1,fuel:200};const at=(id,k,a,d,o)=>({id:LOOT_ID+id,k,p:[q[0]+sin(a)*d,y+.7,q[2]+cos(a)*d],yaw:0,...o});
  const got=its=>{G.items=its;const x=interact(e);return x&&x.a+' '+(x.it?x.it.k:'')};const tq=at(1,'tq',0,1.4),nv=at(2,'nvg',.9,1.1),t=at(3,'torch',1.1,1,{fuel:200,lit:0}),t0=at(3,'torch',0,1,{fuel:200,lit:0});
  const o=[got([tq,nv]),got([tq,t]),got([t0,nv]),got([t])];G.items=I0;e.lt=null;return JSON.stringify(o)})()`));
  ok(r[0] == 'take tq' && r[1] == 'take tq' && r[2] == 'lightit torch' && r[3] == 'lightit torch', `what you look at is offered, not what is a little nearer beside it (${r.join(', ')})`) }

/* what it costs, at A lot with eight people */
{ const r = JSON.parse(E(`(()=>{__land('COST',{map:4,nb:2});__fill(${JSON.stringify(N(4, {map: 4}))});G.dirty.clear();G.chg=new Map();const E0=G.ents;G.ents=[...E0.filter(e=>!e.mon)];while(G.ents.length<8)G.ents.push({...G.me,id:100+G.ents.length});const full=JSON.stringify(fullState()).length;G.ents=E0;
  const e=G.me,h=REGL.find(r=>r.t=='house');const[x,z]=toW(h,-1.6,2.6);e.pos=[x,surf(x,z,h.h+.5),z];e.tool=e.lt=null;/* (the quickest of twenty goes: on a busy machine the others say how busy it is) */const best=(n,f)=>{let b=1e9;for(let k=0;k<20;k++){const t0=performance.now();for(let i=0;i<n;i++)f(i);b=min(b,(performance.now()-t0)/n)}return b};const it=best(50,i=>{e.look=i;interact(e)}),p0=ITEMS.length;
  /* (a twelfth of them each step, as 40-sim does) */const st=best(24,i=>{for(const q of G.items)if((q.id+i)%12==0)waterItem(q,1/30)});
  let near=0;for(const r of REGL)if(r.S&&r.t!='lamp')near=max(near,ITEMS.filter(i=>hypot(i.p[0]-r.x,i.p[2]-r.z)<60).length);return JSON.stringify({full,it,st,n:p0,near})})()`));
  ok(r.full < 60000 && r.it < 3 && r.st < 3 && r.near < 160, `A lot: ${r.n} things (sticks too); the whole night for 8 people ${(r.full / 1024).toFixed(1)} KB; looking for the nearest ${r.it.toFixed(3)} ms, a step over all of them ${r.st.toFixed(3)} ms; at most ${r.near} within sight of one place`) }
console.log(fails ? fails + ' failed' : 'loot ok'); process.exit(fails ? 1 : 0);
