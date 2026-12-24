/* Running into trees and low branches (owner message 189), in Node: what puts you down, what only shakes you, what is safe. */
import {bootNode} from './lib-node-game.mjs';
const g = await bootNode({role: 'h', seed: 5}); let bad = 0;
g.ev('RISK.k=0;0');   /* (what a slope does to a runner has its own test) */
const need = (ok, s) => { console.log((ok ? 'ok   ' : 'FAIL ') + s); if (!ok) bad++ };
const J = c => JSON.parse(g.ev(`JSON.stringify(${c})`));
g.ev(`{const f=fxHook;window.__E_=[];fxHook=e=>{if(e.type=='bonk')__E_.push(e);return f(e)}}
window.__go=(x,z,yaw,o)=>{const e=G.me;for(const q of G.ents)if(q!==e){q.ai=null;q.pos=[x+130,300,z+130];q.vel=[0,0,0];q.state=q.mon?q.state:'ok'}
 Object.assign(e,{state:'ok',st:0,life:100,vel:[0,0,0],wv:[0,0],stum:0,bal:0,dz:o.dz||0,daze:0,stun:0,bkN:0,lmb:0,crT:0,bmp:0,prone:false,use:null,act:null,anim:null,en:100,tired:false,getup:0,dis:0,seat:null,cd:0});e.tool=null;refreshHold(e);if(e.rig.rag)e.rig.rag=null;
 e.pos=[x,terrainH(x,z),z];e.ground=true;IN.yaw=yaw;IN.pitch=0;e.yaw=yaw;e.look=yaw;IN.st=o.st||0;G.over=0;__E_.length=0;return 0}`);
/* one run at a place: {bonk, l, state seen, most daze, least speed, worst bal} */
const run = (from, to, o = {}, secs = 2.2) => {
  const yaw = J(`__yawTo(${to[0] - from[0]},${to[1] - from[1]})`); g.ev(`__go(${from[0]},${from[1]},${yaw},${JSON.stringify(o)})`);
  if (o.st) { g.ev(`G.me.pos[1]+=0`); }
  let r = {n: 0, l: 0, down: 0, dz: 0, bal: 0, t: null, d: 9};
  for (let i = 0; i < secs * 30; i++) {
    g.ev(`${o.dz ? `IN.yaw=__yawTo(${to[0]}-G.me.pos[0],${to[1]}-G.me.pos[2]);` : ''}IN.d=${r.n || r.down ? '{}' : o.walk || o.st ? '{fwd:1}' : '{fwd:1,run:1}'};for(let i=0;i<2;i++){T0+=1/60;logic(1/60)}0`);
    const q = J(`[__E_.length,(__E_[0]||{}).l||0,G.me.state,G.me.dz||0,G.me.bal||0,hypot(G.me.pos[0]-(${to[0]}),G.me.pos[2]-(${to[1]})),G.me.life]`);
    if (q[0] && !r.n) { r.n = 1; r.l = q[1]; r.t = i } if (q[2] != 'ok') r.down = 1; r.dz = Math.max(r.dz, q[3]); r.bal = Math.max(r.bal, q[4]); r.d = Math.min(r.d, q[5]); r.life = q[6];
  }
  return r;
};
g.ev(`window.__yawTo=(x,z)=>{let b=0,bd=9;for(let a=0;a<6.3;a+=.01){const D=[sin(a),cos(a)],d=hypot(D[0]-x/hypot(x,z),D[1]-z/hypot(x,z));if(d<bd){bd=d;b=a}}return b};0`);
const {trees, brs, count} = J(`(()=>{const c=[G.me.pos[0],G.me.pos[2]],T=[],B=[];let tr=0,low=0;
 const flat=(x,z,X,Z)=>{const h=terrainH(X,Z);for(let q=0;q<=1;q+=.05){const u=x+(X-x)*q,w=z+(Z-z)*q;if(abs(terrainH(u,w)-h)>1.1)return 0;const p=collide([u,terrainH(u,w),w],.32);if(q<.8&&hypot(p[0]-u,p[2]-w)>.01)return 0;if(surf(u,w,terrainH(u,w)+.5)>terrainH(u,w)+.12)return 0;if(q<.9&&(limbHit(u,terrainH(u,w)+1.1,terrainH(u,w)+1.9,w)||brHit(u,w,terrainH(u,w)+.9,terrainH(u,w)+1.9)))return 0}return 1};
 treesNear(0,0,()=>0);for(let i=-20;i<20;i++)for(let j=-20;j<20;j++){const x=c[0]+i*TS,z=c[1]+j*TS,cx=floor(x/TS/TC),cz=floor(z/TS/TC);const t=chunk(cx,cz).tc[(floor(z/TS)-cz*TC)*TC+floor(x/TS)-cx*TC];if(!t)continue;tr++;
  if(t.r>.18&&T.length<8)for(let a=0;a<6;a+=.7){const X=t.x+sin(a)*8,Z=t.z+cos(a)*8;if(flat(X,Z,t.x+sin(a)*(t.r+.6),t.z+cos(a)*(t.r+.6))){T.push([[X,Z],[t.x,t.z],t.r]);break}}
  for(const b of chunk(cx,cz).br)if(b.tree===t){const u=.4,p=[b.base[0]+b.dir[0]*b.len*u,b.base[1]+b.dir[1]*b.len*u,b.base[2]+b.dir[2]*b.len*u],h=p[1]-terrainH(p[0],p[2]);if(h>1.32&&h<1.72){low++;if(B.length<40){const s=norm([b.dir[2],0,-b.dir[0]]);for(const k of[1,-1]){const X=p[0]+s[0]*k*8,Z=p[2]+s[2]*k*8;if(flat(X,Z,p[0],p[2])){B.push([[X,Z],[p[0],p[2]],b.th,h]);break}}}}}}
 return{trees:T,brs:B,count:[tr,low]}})()`);
console.log(`     ${count[0]} trees, ${count[1]} branches at head height, tried: ${trees.length} trunks, ${brs.length} branches`);
{ const R = trees.map(t => run(t[0], t[1])), hit = R.filter(r => r.n && !r.l);
  need(hit.length >= R.length * .75, `running into a trunk bonks your head (${hit.length} of ${R.length})`);
  need(hit.every(r => r.dz > .55 && r.life > 85), `it dazes you (${hit.map(r => r.dz.toFixed(2)).join(' ')}) and costs little life (${Math.min(...hit.map(r => r.life)).toFixed(0)} left)`);
  need(hit.filter(r => r.down).length <= hit.length * .3, `you mostly keep your feet, reeling (${hit.filter(r => r.down).length} went down)`);
  const W = trees.map(t => run(t[0], t[1], {walk: 1}, 4.5)); need(!W.some(r => r.n || r.down), 'walking into one does nothing of the kind');
  const A = trees.map(t => run(t[0], t[1], {dz: .9}, 4)), a = A.filter(r => r.n); need(a.length && a.every(r => r.down), `already dazed, it puts you down (${a.filter(r => r.down).length} of ${a.length})`); }
{ const k = brs.filter(b => b[2] > .045).slice(0, 8), n = brs.filter(b => b[2] < .044).slice(0, 6);
  const R = k.map(b => run(b[0], b[1])); console.log('     thick', JSON.stringify(R.map((r, i) => [k[i][2].toFixed(3), k[i][3].toFixed(2), r.n, r.down, r.d.toFixed(1)])));
  need(R.filter(r => r.down).length >= R.length * .6, `a thick low branch, at a run, knocks you down (${R.filter(r => r.down).length} of ${R.length})`);
  const W = k.map(b => run(b[0], b[1], {walk: 1}, 5)); need(!W.some(r => r.down), 'walking into it does not knock you down');
  if (n.length) { const T = n.map(b => run(b[0], b[1])); need(T.filter(r => r.down).length >= T.length * .8, `and so does nearly every other one (${T.filter(r => r.down).length} of ${T.length})`) }
  const C = k.map(b => run(b[0], b[1], {st: 1}, 4)); need(!C.some(r => r.down), `ducking goes under it (${C.filter(r => r.down).length} of ${C.length} fell)`); }
console.log(bad ? `bonk: ${bad} FAILED` : 'bonk ok'); process.exit(bad ? 1 : 0);
