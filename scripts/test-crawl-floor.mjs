// Crawling people stay on top of the floor (owner message 247: "my knees disappear into the ground"), outside and in houses. node scripts/test-crawl-floor.mjs [v]
import {nodeSim} from './lib-node-sim.mjs';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++ };
const S = nodeSim({seed: 12, land: 4, ai: 0, monsters: 1, hunters: 1});
S.ev(`{Mesh.prototype.build=()=>({n:1,va:0});RISK.k=0;globalThis.__h=G.ents.find(e=>!e.mon);globalThis.__m=G.ents.find(e=>e.mon);__h.ai=__m.ai=null;
 globalThis.__flat=(()=>{for(let r=4;r<200;r+=3)for(let a=0;a<6.2;a+=.4){const x=sin(a)*r,z=cos(a)*r;let q=1;for(let k=0;k<6.3&&q;k+=.8)for(const R of [1.2,2.4]){const X=x+sin(k)*R,Z=z+cos(k)*R;if(abs(terrainH(X,Z)-terrainH(x,z))>.12||propHit([X,surf(X,Z,9)+.4,Z],.4)||waterAt(X,Z)!=null||structAt(X,Z))q=0;treesNear(X,Z,()=>{q=0})}if(q)return[x,terrainH(x,z),z]}})();
 globalThis.__go=(I,yaw,dt)=>{G.winner=null;G.t=min(G.t,30);__h.life=max(__h.life,60);simStep(dt,{[__h.id]:{...IDLE,yaw,pitch:0,mx:0,mz:0,...I}});__h.rig.update(__h,dt,surf)};
 globalThis.__set=(st,p,yaw)=>{const e=__h;Object.assign(e,{pos:[...p],vel:[0,0,0],wv:[0,0],state:st==3?'crawl':'ok',life:100,en:100,yaw,look:yaw,tv:0,turn:false,anim:null,act:null,use:null,tool:null,lt:null,belt:0,sleeve:0,prone:st==2,pr0:st==2,crouch:st==1,gdn:0,getup:0,rgS:st});refreshHold(e);__m.pos=[p[0]+300,0,p[2]];for(let i=0;i<50;i++)__go({stance:st==3?0:st},yaw,1/30)};0}`);
const place = t => S.json(t == 'open' ? '[__flat,0]' : `(()=>{const r=REGL.find(r=>r.t=='${t}');if(!r)return null;const [x,z]=toW(r,...${{cabin: '[-.1,-1.2]', house: '[-1.4,.9]', barn: '[2.6,1]'}[t]});return[[x,surf(x,z,r.h+.6),z],r.yaw]})()`);
/* how deep each joint is: how far its bone's flesh reaches under it when lying flat (the knee's front, the hip, the elbow) */
for (const t of ['open', 'cabin', 'house', 'barn']) {
  const P = place(t); if (!P) { console.log('     no ' + t); continue }
  for (const [n, st] of [['lying', 2], ['hurt', 3]]) {
    const o = S.json(`(()=>{__set(${st},${JSON.stringify(P[0])},${P[1]});const e=__h,R=e.rig,L={};for(let i=0;i<${process.argv[2] ? 90 : 60};i++){__go({stance:${st == 3 ? 0 : 2},mx:i>20?sin(${P[1]}):0,mz:i>20?cos(${P[1]}):0},${P[1]},1/30);for(const k of ['pel','hiL','hiR','knL','knR','anL','anR','baL','baR','elL','elR','haL','haR']){const p=R.W[k];if(!p)continue;const d=p[1]-surf(p[0],p[2],e.pos[1]+.3);if(!(k in L)||d<L[k])L[k]=r2(d*100)/100}}return{L,st:e.state,pr:e.prone,g:r2(e.pos[1]-surf(e.pos[0],e.pos[2],e.pos[1]+.3)),mv:r2(hypot(e.pos[0]-(${P[0][0]}),e.pos[2]-(${P[0][2]})))}})()`);
    console.log('     ' + t + ' ' + n + ' ' + JSON.stringify(o));
    ok(Math.min(o.L.haL, o.L.haR) > .012, `${t}, ${n}: and the hands (${Math.min(o.L.haL, o.L.haR)} m)`);
    ok(Math.min(o.L.knL, o.L.knR) > .055, `${t}, ${n}: the knees stay on top of the floor (${Math.min(o.L.knL, o.L.knR)} m)`);
  }
}
/* out of the front door and out of the back: over the edge of the floor without standing up on the way */
for (const [n, a, b] of [['front', [0, 5.8], [0, 9]], ['back', [2.2, -3.4], [2.2, -7]]]) {
  const o = S.json(`(()=>{const r=REGL.find(r=>r.t=='house'),e=__h,[x,z]=toW(r,...${JSON.stringify(a)}),[X,Z]=toW(r,...${JSON.stringify(b)}),yaw=atan2(X-x,Z-z);__set(2,[x,surf(x,z,r.h+.6),z],yaw);let up=0,sl=0;for(let i=0;i<90;i++){__go({stance:2,mx:sin(yaw),mz:cos(yaw)},yaw,1/20);if(!e.prone)up++;if(i>25&&hypot(e.vel[0],e.vel[2])<.45)sl++}return{up,sl,d:r2(hypot(e.pos[0]-x,e.pos[2]-z)),y:r2(e.pos[1]-r.h)}})()`);
  ok(!o.up && o.sl < 3 && o.d > 2.4, `crawling out of the ${n} door: straight on, never up on the feet (${JSON.stringify(o)})`);
}
/* the loose boards in the barn lie on the floor inside the walls, none through a post or a wall */
{ const o = S.json(`(()=>{const L=[],b0=box;box=(m,c,h,R,...a)=>{if(c[1]<.1&&h[0]==.11)L.push([c[0],c[2],h[2],atan2(R[6],R[8]),c[1]-h[1],c[1]+h[1]]);return b0(m,c,h,R,...a)};barnMesh();box=b0;
   return{n:L.length,out:L.filter(q=>[-1,1].some(k=>abs(q[0]+sin(q[3])*q[2]*k)>BARN.w-.2||abs(q[1]+cos(q[3])*q[2]*k)>BARN.l-.2)).length,lo:max(...L.map(q=>q[4])),hi:max(...L.map(q=>q[5]))}})()`);
  ok(o.n >= 7 && !o.out && o.lo <= 0 && o.hi < .04, `the barn's ${o.n} loose boards lie flat on the floor, inside the walls (${JSON.stringify(o)})`) }
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
