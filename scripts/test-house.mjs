// The farmhouse (02e-house, 22f-house): one stands in every wood with two places to live; what is drawn as an opening is one, what is
// drawn as a wall or as furniture stops you; the computer's people and the creature get from any room to any other and in and out;
// the creature stoops under its ceilings, and comes for somebody in the bedroom or under the bed. In Node (lib-node-sim).
// Usage: node scripts/test-house.mjs [seeds=9,12]
import {nodeSim} from './lib-node-sim.mjs';
const O = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))), SEEDS = String(O.seeds || '9,12').split(',').map(Number);
let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++ };
{ const L = []; let fine = 1; for (const land of [0, 1, 2]) for (const seed of [3, 9, 12, 21]) { const [h, c] = nodeSim({seed, land, ai: 0}).json("['house','cabin'].map(k=>REGL.filter(r=>r.t==k).length)"); L.push(h + '/' + c); if (h + c > 1 && !(h && c)) fine = 0 } ok(fine, 'farmhouses and cabins in each wood: ' + L.join(' ')) }
{ const S = nodeSim({seed: 9, land: 1, ai: 0}), J = S.json; S.ev(`globalThis.__H=REGL.find(r=>r.t=='house');0`);
  /* drawn against solid: the mesh and the furniture cut at body height; a spot within a hand of something drawn must push you away, one
     well clear of everything must not */
  const r = J(`(()=>{const s=__H,m=farmhouseMesh(),V=m.v,K=m.v.length/m.n,seg=[];for(const y of[.75,1.1,1.5])for(let i=0;i<m.i.length;i+=3){const P=[0,1,2].map(k=>{const q=m.i[i+k]*K;return[V[q],V[q+1],V[q+2]]}),c=[];for(let k=0;k<3;k++){const a=P[k],b=P[(k+1)%3];if((a[1]-y)*(b[1]-y)<0){const f=(y-a[1])/(b[1]-a[1]);c.push([a[0]+(b[0]-a[0])*f,a[2]+(b[2]-a[2])*f])}}if(c.length==2)seg.push(c)}
    const thru=[],air=[];for(let u=-3.61;u<=3.6;u+=.12)for(let w=-4.81;w<=6.9;w+=.12){let d=9;for(const[a,b]of seg){const X=b[0]-a[0],Z=b[1]-a[1],f=clamp(((u-a[0])*X+(w-a[1])*Z)/(X*X+Z*Z||1));d=min(d,hypot(u-a[0]-X*f,w-a[1]-Z*f))}const q=toW(s,u,w),p=collide([q[0],s.h+.16,q[1]],.3),mv=hypot(p[0]-q[0],p[2]-q[1]);if(d<.1&&mv<.03&&!FARMH_HOLE.some(h=>h[4]&&hypot(u-(h[0]+h[2])/2,w-(h[1]+h[3])/2)<1.2))thru.push([+u.toFixed(1),+w.toFixed(1)]);if(d>.62&&mv>.03&&!PROPS.some(P=>P.ri&&hypot(...pL(P,...q))<1.5))air.push([+u.toFixed(1),+w.toFixed(1)])}return[thru,air]})()`);
  ok(!r[0].length, `everything drawn at body height stops you (${r[0].length} open ${JSON.stringify(r[0].slice(0, 9))})`); ok(!r[1].length, `nothing unseen does (${r[1].length} ${JSON.stringify(r[1].slice(0, 9))})`);
  /* in and out of the open windows with a jump; the boarded ones stay shut */
  const win = [['front', [2.25, 6.1], [2.25, 3.4], ['w', 4.9]], ['west', [-5.2, -1.7], [-2.2, -1.7], ['u', -3.7]], ['east', [5.2, -2.85], [2.4, -2.85], ['u', 3.7]]], shut = [['front', [-2.5, 6.1], [-2.5, 4], ['w', 4.9]], ['back', [-1.7, -6.4], [-1.7, -3.2], ['w', -4.9]], ['west', [-5.2, 2.4], [-3, 2.4], ['u', -3.7]]];
  const jump = (a, b, w) => { S.ev(`{const[x,z]=toW(__H,${a}),e=G.me;e.pos=[x,surf(x,z,__H.h+.4),z];e.vel=[0,0,0];e.state='ok';e.yaw=e.look=__H.yaw+${Math.atan2(b[0] - a[0], b[1] - a[1])};PROPS.filter(p=>p.ri&&p.k=='daybed').length}0`); const d = J(`(()=>{const p=toW(__H,${a}),q=toW(__H,${b}),D=hypot(q[0]-p[0],q[1]-p[1]);return[(q[0]-p[0])/D,(q[1]-p[1])/D]})()`); for (let i = 0; i < 120; i++) { const ds = J(`(()=>{const A=toLoc(__H,G.me.pos[0],G.me.pos[2]);return ${w[0]=='u'?`abs(A[0]-(${w[1]}))`:`abs(A[1]-(${w[1]}))`}})()`), near = J(`(()=>{const[u,w]=toLoc(__H,G.me.pos[0],G.me.pos[2]);return hypot(u-(${b[0]}),w-(${b[1]}))})()`); if (near < .9) return true; S.step(1, {mx: d[0], mz: d[1], jump: ds < 1.05 ? 1 : 0}); if (i % 5 == 0) S.ev(`G.t=60;G.me.life=100;G.me.en=100;0`) } return false };
  for (const [n, a, b, w] of win) { const i = jump(a, b, w), o = jump(b, a, w); ok(i && o, `the open window in the ${n}: in ${i ? 'yes' : 'no'}, out ${o ? 'yes' : 'no'}`) } for (const [n, a, b, w] of shut) ok(!jump(a, b, w), `the boarded window in the ${n} stays shut`);
  /* under the bed and the table; nowhere in the cupboard, the stove or the wall */
  /* (the bed stands at the wall, inside at -3.61: the head, .9 in front of the middle, meets it with the middle at -2.7) */
  for (const [n, u, w, want] of [['the bed', -2.75, -3.55, 1], ['the table', -2.95, 2.3, 1], ['the open floor', .6, 2.3, 0]]) {
    S.ev(`{const[x,z]=toW(__H,${u}+1.35,${w}),e=G.me;e.pos=[x,__H.h+.16,z];e.vel=[0,0,0];e.state='ok';e.yaw=e.look=__H.yaw-PI/2;0}`); S.step(45, {stance: 2, yaw: S.ev('__H.yaw-PI/2')}); const d = J(`(()=>{const p=toW(__H,0,0),q=toW(__H,-1,0);return[q[0]-p[0],q[1]-p[1]]})()`);
    for (let i = 0; i < 150 && Math.abs(J('toLoc(__H,G.me.pos[0],G.me.pos[2])')[0] - u) > .2; i++) S.step(1, {stance: 2, mx: d[0], mz: d[1], yaw: S.ev('__H.yaw-PI/2')});
    const at = J('[...toLoc(__H,G.me.pos[0],G.me.pos[2]),G.me.pos[1]-__H.h,G.me.und?1:0]'); ok(at[3] == want && at[2] < .3 && Math.abs(at[0] - u) < .3, `crawling ${want ? 'under ' + n : 'on ' + n}: at ${at.map(x => x.toFixed(2)).join(' ')}`) }
}
const pts = {out: [0, 14], back: [2, -14], west: [-11, -2], east: [11, 3], porch: [-2.4, 5.9], front: [1.2, 2.9], table: [-2.1, .9], daybed: [1.9, 3.6], bedroom: [-1.2, -2.6], bed: [-2.2, -3.6], kitchen: [2.2, -2.6], stove: [2.4, -1.3]};
for (const seed of SEEDS) for (const mon of [0, 1]) {
  const S = nodeSim({seed, land: 1, ai: 1, monsters: 1, hunters: 2, rand: 1}), E = S.ev;
  E(`{const me=G.me;me.pos=[0,-400,0];me.state='dead';me.out=1;G.items.length=0;globalThis.__H=REGL.find(r=>r.t=='house');globalThis.__e=G.ents.find(e=>e.ai&&!!e.mon==${!!mon});for(const e of G.ents)if(e!==__e&&e!==me){e.ai=null;e.pos=[e.pos[0]+300,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}
    globalThis.__T=null;modeAI=(e,A,I)=>{if(e!==__e||!__T)return false;A.why='task';go(e,I,__T,false,.8);return true};const f=monAI;monAI=(m,A,I,dt)=>{if(m!==__e||!__T)return f(m,A,I,dt);go(m,I,__T,false,1)};globalThis.__at=(u,w)=>{const[x,z]=toW(__H,u,w);return[x,surf(x,z,__H.h+.5),z]};0}`);
  let n = 0, good = 0, worst = 0; const head = [], K = Object.keys(pts), miss = [];
  for (const [i, a] of K.entries()) for (const [j, b] of K.entries()) {
    if (a == b || (i * 5 + j) % 3) continue; n++;
    E(`__e.pos=__at(${pts[a]});__e.vel=[0,0,0];__e.wv=[0,0];__e.ai.dto=null;__e.ai.wdg=null;__e.ai.way=null;__e.ai.unst=0;__e.state='ok';__T=__at(${pts[b]});G.phase='play';0`);
    let t = 0; for (; t < 1200; t++) { S.step(1); if (t % 5 == 0) E('G.winner=null;G.phase="play";G.t=60;__e.life=100;0'); if (mon && t > 20 && t % 4 == 0) { const o = S.json(`(()=>{const h=__e.rig.w.hea,q=toLoc(__H,h[0],h[2]);return[abs(q[0])<3.6&&abs(q[1])<4.8?1:0,h[1]-__H.h]})()`); if (o[0]) head.push(o[1]) } if (E('dist2(__e.pos,__T)') < (mon ? 1.5 : 1.2)) break }
    if (t < 1200) { good++; worst = Math.max(worst, t / 30) } else miss.push(a + ' to ' + b);
  }
  ok(good >= n - 1, `seed ${seed}: ${mon ? 'the creature' : 'a hunter'}: ${good} of ${n} ways through the house, the slowest ${worst.toFixed(0)} s ${miss.join(', ')}`);
  if (mon) { head.sort((a, b) => a - b); const q = head[head.length * .9 | 0]; ok(q < 2.55, `  its head indoors: nine times in ten under ${q.toFixed(2)} m (the doors are 2.5 m, the ceiling 2.9)`) }
}
/* the real creature, left to itself: somebody standing in the bedroom, somebody lying under the bed */
let got = 0, nights = 0;
for (const seed of SEEDS) for (const [n, u, w, st] of [['in the bedroom', -1, -3.8, 0], ['under the bed', -3.12, -3.6, 2]]) {
  const S = nodeSim({seed, land: 1, ai: 1, monsters: 1, hunters: 1, rand: 2}), E = S.ev; nights++;
  E(`{globalThis.__H=REGL.find(r=>r.t=='house');const[x,z]=toW(__H,${u},${w}),me=G.me;me.pos=[x,__H.h+.16,z];globalThis.__m=G.ents.find(e=>e.mon);const[a,b]=toW(__H,6,24);__m.pos=[a,terrainH(a,b),b];0}`);
  let t = 0, hit = -1; for (; t < 240 * 30; t++) { S.step(1, {stance: st}); if (t % 10 == 0) { E('G.winner=null;G.phase="play";G.t=max(G.t,120);0'); if (E("G.me.state!='ok'&&G.me.state!='crawl'||G.me.life<100")) { hit = t; break } } }
  console.log(`     seed ${seed}: somebody ${n} ${hit < 0 ? 'is not found in 240 s' : 'is reached after ' + (hit / 30).toFixed(0) + ' s'}`); if (hit >= 0) got++;
}
ok(got >= nights / 2, `the creature comes in after people (${got} of ${nights})`);
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
