// Shots, the aim dot and thrown things against trunks as they really are (leaning, curving, tapering).
// 1. For up to 400 trees near the start, a ray from 8/15/25/40/60 m at 4 angles aimed at the trunk's centre at chest
//    height must stop at the bark (solidRay), never pass through. Thin trunks are counted separately.
// 2. A ray aimed just past the bark (radius + 6 cm, sideways) must not stop there.
// 3. The lean bound trunkSlice / rayTrunks use to skip trees must hold for every tree checked.
// 4. A rock thrown into a strongly leaning tree on the side it leans toward bounces off the real trunk.
// 5. Cost: microseconds per 70 m aim ray.
// Usage: node scripts/test-shot-trunks.mjs
import {boot} from './lib-gp.mjs';
const g = await boot({out: '.shots-gp/trunks', role: 'h', w: 320, h: 200});
await g.E(`window.__NOPOST=1;for(const h of G.ents)h.ai=null;0`);
const r = await g.E(`(()=>{const m=G.me,trees=[];
 for(let gx=-70;gx<=70;gx+=TS)for(let gz=-70;gz<=70;gz+=TS)treesNear(m.pos[0]+gx,m.pos[2]+gz,q=>{if(q.sp!=null&&trees.length<400&&!trees.includes(q))trees.push(q)});
 const out={trees:trees.length,byDist:{},edge:{n:0,stopped:0},bound:{n:0,bad:0,worst:0}};
 for(const D of [8,15,25,40,60]){let n=0,thru=0,thin=0,thinThru=0;
  for(const q of trees){const T=trunkOf(q),k=trunkAt(T,trunkAtY(T,q.y+1.45));
   for(let s=0;s<4;s++){const ang=s*1.57+.3,o=[k.c[0]+sin(ang)*D,k.c[1],k.c[2]+cos(ang)*D],d=norm(sub(k.c,o));
    const t=solidRay(o,d,D+5);if(t!=null&&t<D-k.r-.6)continue;/* something else in between */
    n++;const miss=t==null||t>D-k.r*.3;if(miss)thru++;if(k.r<.2){thin++;if(miss)thinThru++}}}
  out.byDist[D]={n,thru,thin,thinThru}}
 /* just past the bark: the ray must go by */
 for(const q of trees.slice(0,150)){const T=trunkOf(q),k=trunkAt(T,trunkAtY(T,q.y+1.45));const ang=.7,o=[k.c[0]+sin(ang)*12,k.c[1],k.c[2]+cos(ang)*12],d0=norm(sub(k.c,o)),sd=norm([d0[2],0,-d0[0]]);
  const tg=madd(k.c,sd,k.r+.06),d=norm(sub(tg,o));const t=solidRay(o,d,12);if(t!=null&&t<12.3&&t>11-k.r){out.edge.n++;out.edge.stopped++}else out.edge.n++}
 /* the lean bound: every spine point within r*2.2 + h*.5 + .6 of the foot (trunkSlice), and within T.reach */
 for(const q of trees){const T=trunkOf(q);for(let i=0;i<T.p.length;i++){const p=T.p[i],h=max(0,p[1]-q.y),off=hypot(p[0]-q.x,p[2]-q.z)+T.r[i],lim=q.r*2.2+h*.5+.6;out.bound.n++;out.bound.worst=max(out.bound.worst,off/lim);if(off>lim||off>T.reach+1e-6)out.bound.bad++}}
 /* cost */
 const t0=performance.now();let k=0;for(let i=0;i<300;i++){const a=i*.37;const o=add(m.pos,[0,1.45,0]);solidRay(o,norm([sin(a),-.02,cos(a)]),70);k++}
 out.usPerRay=((performance.now()-t0)/k*1000).toFixed(0);
 const t1=performance.now();for(let i=0;i<300;i++){const a=i*.37;rayTrunks(add(m.pos,[0,1.45,0]),norm([sin(a),-.02,cos(a)]),70)}out.usTrunksOnly=((performance.now()-t1)/300*1000).toFixed(0);
 return out})()`);
console.log(JSON.stringify(r));
/* a rock thrown at the side a strongly leaning tree leans toward, at body height: it must bounce off the real trunk */
const lean = await g.E(`(()=>{const m=G.me,res=[];const trees=[];for(let gx=-90;gx<=90;gx+=TS)for(let gz=-90;gz<=90;gz+=TS)treesNear(m.pos[0]+gx,m.pos[2]+gz,q=>{if(q.sp!=null&&!trees.includes(q))trees.push(q)});
 const lean=q=>{const T=trunkOf(q),k=trunkAt(T,trunkAtY(T,q.y+2.2));return hypot(k.c[0]-q.x,k.c[2]-q.z)};
 trees.sort((a,b)=>lean(b)-lean(a));
 for(const q of trees.slice(0,10)){const T=trunkOf(q),k=trunkAt(T,trunkAtY(T,q.y+2.2)),off=lean(q);
  /* from the side, 4 m out, thrown flat at the real trunk's centre 2.2 m up (where a straight post would be off by 'off') */
  const dir=norm([k.c[0]-q.x,0,k.c[2]-q.z]);let o=null,d=null;for(const sg of[1,-1]){const sd=[dir[2]*sg,0,-dir[0]*sg],c=madd(k.c,sd,4),dd=norm(sub(k.c,c));const t=solidRay(c,dd,5),lo=solidRay(add(c,[0,-.9,0]),dd,5);if(t!=null&&t>3.4&&t<4&&lo!=null&&lo>3.3){o=c;d=dd;break}}if(!o)continue;/* 4 m out with a clear line (the ground and props too, at the height of the arc and below it) */
  const v0=add(mul(d,12),[0,10.5*(4/12)/2,0])/* arrives at the trunk about 2.2 m up */,it={id:G.nid++,k:'rock',p:[...o],v:[...v0],fly:1,w:0,by:-1};G.items.push(it);let md=9,my=0,back=0,pp=[...it.p];
  for(let i=0;i<90&&it.fly;i++){T0+=1/60;logic(1/60);const c=trunkAt(T,trunkAtY(T,it.p[1])).c,e=hypot(it.p[0]-c[0],it.p[2]-c[2]);if(e<md){md=e;my=it.p[1]-q.y}if(e<.9&&dot(sub(it.p,pp),d)<-.01)back=1;pp=[...it.p]}
  /* bounced: it ended up back on the thrower's side of the trunk */
  const hit=back?md.toFixed(2):null;/* it came back off the bark */
  const pr=aimArc(o,v0,(ROD.rock||[0,.1])[1],-1,true);
  res.push({lean:off.toFixed(2),r:k.r.toFixed(2),bouncedAt:hit,atHeight:my.toFixed(2),end:dist(it.p,k.c).toFixed(1),arcStopsAt:dist([pr.p[0],0,pr.p[2]],[k.c[0],0,k.c[2]]).toFixed(2)});
  G.items.splice(G.items.indexOf(it),1)}
 return res})()`);
console.log('rocks thrown at leaning trunks (distance from the real trunk centre where it bounced / where the arc stops):');
for (const x of lean) console.log(' ', JSON.stringify(x));
const bad = Object.values(r.byDist).reduce((s, v) => s + v.thru, 0);
const thrownOk = lean.every(x => x.bouncedAt != null && +x.arcStopsAt < 1);
console.log(bad == 0 && r.bound.bad == 0 && r.edge.stopped <= r.edge.n * .05 && thrownOk ? 'trunks ok' : 'TRUNKS FAIL');
await g.close();
