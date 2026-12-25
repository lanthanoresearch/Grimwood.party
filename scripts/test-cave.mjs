/* Caves (22g-cave.js): solid where they look solid, a way right through for people and the creature, up its gentle side, dark and dry inside,
   and the computer's creature and people find their way in, out, up and round.
     node scripts/test-cave.mjs [seed=3] */
import {nodeSim} from './lib-node-sim.mjs';
const seed = +(process.argv.find(a => a.startsWith('seed=')) || 'seed=3').slice(5); let bad = 0;
const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++ };
const S = await nodeSim({seed}), E = S.ev, J = S.json;
E(`window.__P=CAVES[0];window.__h=G.me;window.__m=G.ents.find(e=>e.mon);for(const e of G.ents)e.ai=null;window.__at=(u,w,y)=>{const[x,z]=pW(__P,u,w);return[x,y==null?terrainH(x,z):__P.y+y,z]};
  window.__loc=e=>{const[u,w]=pL(__P,e.pos[0],e.pos[2]);return[u,w,e.pos[1]-__P.y,caveD(u,e.pos[1]-__P.y+(e.mon?1.6:1),w)]};
  window.__put=(e,u,w,y)=>{e.pos=__at(u,w,y);e.vel=[0,0,0];e.state='ok';e.ground=true;e.anim=null;e.held=null;e.act=null;if(!e.mon){e.life=100;e.bal=e.stum=0;e.gdn=0;e.limb&&0}return 0};
  window.__to=(e,u,w,run)=>{const p=__at(u,w),x=p[0]-e.pos[0],z=p[2]-e.pos[2],l=hypot(x,z)||1;return{mx:x/l,mz:z/l,fw:1,yaw:atan2(x,z),pitch:0,run:run?1:0}};0`);
/* one step for whoever it is: the other stands still */
E(`window.__go=(e,I,n)=>{for(let k=0;k<n;k++){T0+=1/30;const i={};for(const o of G.ents)i[o.id]=o===e?{...IDLE,...I}:{...IDLE,yaw:o.look||0};simStep(1/30,i)}};0`);
const away = () => E('__put(__m,0,60);__put(__h,30,60);0');

/* 1. against it from every side */
{ let top = 0, inn = 0, up = [];
  for (let a = 0; a < 20; a++) { away(); const A = a / 20 * Math.PI * 2; E(`__put(__h,${Math.sin(A) * 17},${Math.cos(A) * 17})`); let hi = 0;
    for (let i = 0; i < 100; i++) { E('__h.en=100;__go(__h,__to(__h,0,0),3);0'); const q = J('__loc(__h)'); hi = Math.max(hi, q[2]); if (q[3] < .12) inn++ }
    if (hi > 3.2) { top++; up.push(a * 18) } }
  away(); E(`__put(__h,16.4,-4)`); let pk = 0; for (let i = 0; i < 80; i++) { E('__h.en=100;__go(__h,__to(__h,4,-4),3);0'); pk = Math.max(pk, J('__loc(__h)')[2]) }
  ok(!inn, `nobody gets into the rock, walking at it from 20 sides (${inn})`); ok(pk > 4.5 && top < 14, `up the slab on its gentle side (${pk.toFixed(1)} m), not up most of the rest (${up.join(', ')} degrees)`) }
/* 2. right through, both ways, and never against a wall for long */
for (const who of ['__h', '__m']) for (const dir of [1, -1]) {
  away(); E(`{const[a,b]=caveAt(${dir > 0 ? 0 : 1});__put(${who},a,b);0}`); let t = dir > 0 ? 0 : 1, n = 0, d = 9;
  for (; n < 900 && (dir > 0 ? t < .985 : t > .015); n++) { E(`{const e=${who};e.en=100;const[a,b]=caveAt(${t}+${dir * .07});__go(e,__to(e,a,b),1);0}`); const q = J(`(()=>{const[u,w,y,d]=__loc(${who});return[caveAlong(u,w)[0],d]})()`); t = q[0]; d = Math.min(d, q[1]) }
  ok(n < 900 && d > .1, `${who == '__h' ? 'a person' : 'the creature'} walks right through ${dir > 0 ? 'one way' : 'the other way'} (${(n / 30).toFixed(1)} s, got to ${t.toFixed(2)}, at least ${d.toFixed(2)} m from the rock)`);
}
/* 3. sight, rain, light */
{ const r = J(`(()=>{const a=__at(1.1,0),b=__at(-14,-2),c=__at(2.3,-4.2),up=(p,h)=>[p[0],p[1]+h,p[2]];return{wall:!!rayTree(up(a,1.6),up(b,1.6)),open:!!rayTree(up(a,1.6),up(c,1.6)),dry:wxUnder(up(a,1)),wet:wxUnder(up(b,1)),hole:wxUnder(up(__at(CAVE.hole[0],CAVE.hole[1]),1)),hit:propHit(up(__at(-1.4,-15),1.6),.3),n:caveDark(up(a,0))[3]>1}})()`);
  ok(r.wall && !r.open, 'nobody is seen through the rock; inside it is open'); ok(r.dry && !r.wet && !r.hole, 'dry inside, wet outside and under the hole'); ok(!r.hit && r.n, 'the mouth is open, and it is dark in there') }
/* 4. what lies in it lies on its floor */
{ const L_ = J(`G.items.filter(i=>caveNear(i.p[0],i.p[2])).map(i=>{const[u,w]=pL(__P,i.p[0],i.p[2]);return[i.k,caveD(u,i.p[1]-__P.y+.1,w),i.p[1]-terrainH(i.p[0],i.p[2])]})`); ok(L_.length > 1 && L_.every(q => q[1] > .1 && Math.abs(q[2]) < .4), `things to find on its floor (${L_.map(q => q[0]).join(', ')})`) }
/* 5. the computer's: from one place to another by its own steering */
for (const mon of [1, 0]) {
  const S = await nodeSim({seed, ai: 1, monsters: 1, hunters: 2, rand: 1}), E = S.ev, J = S.json, out = [];
  E(`{const me=G.me;me.pos=[0,-400,0];me.state='dead';me.out=1;G.items.length=0;window.__P=CAVES[0];window.__e=G.ents.find(e=>e.ai&&!!e.mon==${!!mon});for(const e of G.ents)if(e!==__e&&e!==me){e.ai=null;e.pos=[e.pos[0]+300,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}
    window.__T=null;window.__at=(u,w,y)=>{const[x,z]=pW(__P,u,w);return[x,y==null?terrainH(x,z):__P.y+y,z]};modeAI=(e,A,I)=>{if(e!==__e||!__T)return false;A.why='task';go(e,I,__T,${!mon ? 'false' : 'true'},1);return true};${mon ? "{const f=monAI;monAI=(m,A,I,dt)=>{if(m!==__e||!__T)return f(m,A,I,dt);go(m,I,__T,false,1.2)}}" : ''}0}`);
  for (const [n, a, b] of [['in from beside it', '-22,2', '1.1,0'], ['in from the other end', '3,26', '1.1,-2'], ['out again', '1.1,0', '24,-6'], ['through and out', '-2.2,7', '-4,-26'], ['round it', '-24,1', '24,0'], ['round it the long way', '-3,-24', '2,25'], ['up on it', '-20,6', '3.4,-4.2,5.7'], ['down again', '3.4,-4.2,5.7', '22,4']]) {
    E(`__e.pos=__at(${a});__e.vel=[0,0,0];__e.wv=[0,0];__e.ai.dto=null;__e.ai.wdg=null;__e.ai.way=null;__e.ai.cvT=0;__e.state='ok';__e.stance=0;if(!__e.mon){__e.life=100;__e.bal=__e.stum=0}window.__T=__at(${b});0`);
    let i = 0, d = 99, inn = 0, tr = []; const lim = mon ? 300 : 420; for (; i < lim; i++) { S.step(5); const q = J("(()=>{const[u,w]=pL(__P,__e.pos[0],__e.pos[2]),y=__e.pos[1]-__P.y;return[hypot(__e.pos[0]-__T[0],__e.pos[2]-__T[2])+max(0,abs(__e.pos[1]-__T[1])-1.2),caveD(u,y+(__e.mon?1.6:1),w),u,w,y]})()"); d = q[0]; if (q[1] < .05) inn++; if (i % 12 == 0) tr.push(q.slice(2).map(v => v.toFixed(0)).join('/')); if (d < 2) break }
    out.push([n, d < 2, (i / 6).toFixed(1), d.toFixed(1), inn, tr.join(' ')]) }
  ok(out.every(r => r[1] && r[4] < 2), `${mon ? 'the creature' : 'a person'} finds its way: ` + out.map(r => `${r[0]} ${r[1] ? r[2] + ' s' : 'NOT (' + r[3] + ' m off)'}${r[4] ? ' IN THE ROCK ' + r[4] : ''}`).join(', ')); for (const r of out) if (!r[1]) console.log('     ' + r[0] + ': ' + r[5]) }
console.log(bad ? bad + ' FAILED' : 'cave ok'); process.exit(bad ? 1 : 0);
