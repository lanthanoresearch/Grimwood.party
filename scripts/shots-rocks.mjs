// Pictures of the rock formations and caves (22i). Usage: node scripts/shots-rocks.mjs [out=dir] [q=high] [k=den,crack,arch,pillar,cleft,slabs] [view=front,side,in] [day=1] [seed=5] [n=0: which one of its kind]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d, W = {front: [.25, 1.9, 1.7, 2.6], far: [.5, 5, 3, 3], left: [-1.3, 1.9, 1.7, 2.6], side: [1.6, 2.0, 1.7, 2.6], back: [3.0, 2.0, 2, 2.6], near: [.1, 1.1, 1.6, 1.6], out: null, top: [.8, 2.0, 11, 1]};
const day = arg('day', '1') == '1', g = await boot({out: arg('out', '.shots-rocks'), role: 'h', w: +arg('w', 900), h: +arg('h', 506), day, quality: arg('q', 'high'), seed: +arg('seed', 5), pre: 'SET.max=4;SET.mon=1;SET.wake=0;SET.opt={...SET.opt,dark:0};'}), E = g.E || (s => g.p.evaluate(s));
await E(`for(const e of G.ents)e.ai=null;coach.on=0;$('tip').hidden=true;window.__T=1;WX.settle=1;if(${!day})WX.force=1;monsters()[0].pos=[9,0,9];0`);
console.log(await E(`JSON.stringify(CRAGS.map(c=>[c.k,c.x|0,c.z|0]))`));
let i = 0;
for (const k of arg('k', 'den,crack,arch,pillar,cleft,slabs').split(',')) for (const v of arg('view', 'front').split(',')) {
  const r = await E(`(()=>{if('${k}'=='cliff'){const C=CLIFFS[${arg('n', 0)}],F={front:[16,0,1.7,4],near:[7,.12,1.7,3],far:[40,.1,5,5],side:[6,.35,1.7,3],top:[-5,.15,1.7,-1]}['${v}'],a=C.a,at=(d,o)=>{const A=a+o,r=C.R+C.up*d;return[C.x+cos(A)*r,C.z+sin(A)*r]},[x,z]=at(F[0],F[1]*40/C.R),[X,Z]=at(0,0),q=[x,terrainH(x,z)+F[2],z],t=[X,terrainH(...at(4,0))+F[3],Z],e=G.me,[bx,bz]=at(F[0]+9,F[1]*40/C.R);document.getElementById('hud')&&(document.getElementById('hud').style.visibility='hidden');e.pos=[bx,terrainH(bx,bz),bz];e.vel=[0,0,0];e.rig.first=1;window.DAY=${day ? 1 : 0};CAMV.hide=e;CAMV.force=[q,sub(t,q),${arg('fov', '.95')}];return 1}const P=CRAGS.filter(c=>c.k=='${k}')[${arg('n', 0)}];if(!P)return 0;const S=CRAG[P.k],V=${JSON.stringify(W[v] || null)};let q,t;
    if(V){const[x,z]=pW(P,sin(V[0])*S.rc*V[1],cos(V[0])*S.rc*V[1]);q=[x,max(terrainH(x,z),P.y-1)+V[2],z];t=[P.x,P.y+V[3],P.z]}else{const w=S.way,m=w[w.length-1],[x,z]=pW(P,m[0],S.ends[1]?0:m[1]+.9);q=[x,terrainH(x,z)+(S.low?.5:1.6),z];const[a,b]=pW(P,w[0][0],w[0][1]+4);t=[a,terrainH(a,b)+1.4,b]}
    const e=G.me,bk=norm(sub(q,t)),bx=q[0]+bk[0]*9,bz=q[2]+bk[2]*9;document.getElementById('hud')&&(document.getElementById('hud').style.visibility='hidden');e.pos=[bx,terrainH(bx,bz),bz];e.vel=[0,0,0];e.rig.first=1;window.DAY=${day ? 1 : 0};CAMV.hide=e;CAMV.force=[q,sub(t,q),${arg('fov', '.95')}];return 1})()`);
  if (!r) { console.log('none of', k); continue } await g.tick(14); await g.shot(`${++i}-${k}-${v}`);
}
console.log('errors', g.errs.length, g.errs.slice(0, 3)); await g.close?.(); process.exit(0);
