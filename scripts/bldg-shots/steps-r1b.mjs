// fix round 1, part 2: a camp's tent from outside (dusk and night), a ditch, a hollow log and a rock shelter from outside,
// a broken window. usage: node scripts/bldg-shots/run.mjs outDir scripts/bldg-shots/steps-r1b.mjs
const setup = `(()=>{G.ents.forEach(e=>{if(e!==G.me){e.ai=null;e.pos=[e.pos[0]+60,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}});
 G.warm=1;S.fp=true;
 window.QP=(x,z,yaw,pitch)=>{const me=G.me;if(me.hide)bldUnhide(me);const y=surf(x,z,terrainH(x,z)+2);me.pos=[x,y,z];me.vel=[0,0,0];me.look=yaw;me.yaw=yaw;IN.yaw=yaw;IN.pitch=pitch||0;CAMV.bp=null;CAMV.y=null;return 1};
 /* look at world point t from d metres off, at angle a round it */
 window.__at=(t,d,a,T,dy)=>{G.t=G.len*T;const x=t[0]+Math.sin(a)*d,z=t[2]+Math.cos(a)*d;QP(x,z,a+Math.PI,Math.atan2((t[1]+(dy||0))-(terrainH(x,z)+1.6),d));return 1};
 return 1})()`;
const camp = `REGL.find(r=>r.t=='camp'&&r.h!=null)`;
const prop = k => `PROPS.find(p=>p.k=='${k}')`;
export default [{n: null, js: setup, frames: 0, noshot: 1},
  {n: 's-tent-front', js: `(()=>{const r=${camp};if(!r)return false;const [x,z]=toW(r,0,0);return __at([x,r.h+.7,z],5.5,r.yaw+.35,.08)})()`, tick: .033, frames: 8},
  {n: 's-tent-back', js: `(()=>{const r=${camp};const [x,z]=toW(r,0,0);return __at([x,r.h+.7,z],5,r.yaw+PI-.6,.08)})()`, tick: .033, frames: 4},
  {n: 's-tent-night', js: `(()=>{const r=${camp};const [x,z]=toW(r,0,0);return __at([x,r.h+.7,z],6,r.yaw+.9,.5)})()`, tick: .033, frames: 4},
  {n: 's-ditch', js: `(()=>{const p=${prop('ditch')};if(!p)return false;return __at([p.x,p.y+.3,p.z],5,p.yaw+1.1,.08)})()`, frames: 3},
  {n: 's-hlog', js: `(()=>{const p=${prop('hlog')};if(!p)return false;return __at([p.x,p.y+.4,p.z],4.5,p.yaw+.5,.08)})()`, frames: 3},
  {n: 's-shelter', js: `(()=>{const p=${prop('shelter')};if(!p)return false;return __at([p.x,p.y+.7,p.z],5,p.yaw+.25,.08)})()`, frames: 3},
  {n: 's-cabin-window', js: `(()=>{const B=BLD.list.find(b=>b.k=='cabin');const i=B.P.ops.findIndex(o=>o.t=='win');bldBreak(B,i,null,0);const o=B.P.ops[i],c=bldOpP(B,o,1.2);const W=B.P.walls[o.wi],n=bDir(B,W.n);return __at(c,3.2,Math.atan2(n[0],n[1])+.3,.08)})()`, frames: 40},
];
