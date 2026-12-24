/* How often does somebody walking the woods at night really see an animal? (owner message 184: now and then, never
   all the time.) Whole nights in Node: one hunter walks from place to place, looking where they go; an animal counts as
   met when it is in front of them (within 40 degrees), near enough to make out at night and nothing solid stands between,
   for half a second; the same group counts again only after 30 s out of sight.
     node scripts/measure-animals.mjs [nights] [seconds] [metres] [first night] */
import { nodeSim } from './lib-node-sim.mjs';
const N = +(process.argv[2] || 6), SECS = +(process.argv[3] || 420), FAR = +(process.argv[4] || 26), FROM = +(process.argv[5] || 0); const all = {}; let total = 0; const gaps = [], per = [];
for (let n = 0; n < N; n++) {
  const S = nodeSim({ seed: 'MEET' + (n + FROM), rand: 100 + n + FROM });
  S.ev(`window.__go=()=>{const m=G.me;m.hp=m.hpM||m.hp;m.st=1;const a=window.__a;if(!a||hypot(a.x-m.pos[0],a.z-m.pos[2])<5||G.t>a.t){let x,z;for(let i=0;i<30;i++){const y=random()*TAU,r=50+random()*70;x=m.pos[0]+sin(y)*r;z=m.pos[2]+cos(y)*r;if(rimDist(x,z)<-30&&wilOk(x,z,.6))break}window.__a={x,z,t:G.t+45,run:random()<.3}}
   const y=atan2(__a.x-m.pos[0],__a.z-m.pos[2])+sin(G.t*.7)*.35;return{mx:sin(y),mz:cos(y),yaw:y+sin(G.t*.5)*.5,pitch:0,run:__a.run?1:0}};
   window.__see=(R)=>{const m=G.me,o=[m.pos[0],m.pos[1]+1.6,m.pos[2]],f=[sin(m.look??m.yaw),cos(m.look??m.yaw)],out=[];for(const g of WIL.g){if(!g||!g.awake)continue;for(const q of g.an){if(!q.ok)continue;const dx=q.o.x-o[0],dz=q.o.z-o[2],d=hypot(dx,dz);if(d>R||(dx*f[0]+dz*f[1])/d<.77)continue;if(los(o,[q.o.x,terrainH(q.o.x,q.o.z)+.5,q.o.z])){out.push([g.i,WILS[g.i].k,round(d)]);break}}}return JSON.stringify(out)};0`);
  const last = {}, streak = {}; let c = 0, prev = 0;
  for (let k = 0; k < SECS * 5; k++) {
    S.ev(`{for(let i=0;i<4;i++){__frame(1/20,__go());G.ev.length=0}CAMV.pos=[...G.me.pos];wilTick(.2);if(G.me.state=='dead')G.me.state='stand';for(const e of G.ents)if(e.mon){e.ai=null;e.pos=[900,0,900]}}0`);
    const t = k / 5, now = new Set();
    for (const [i, kd, d] of JSON.parse(S.ev(`__see(${FAR})`))) { now.add(i); streak[i] = (streak[i] || 0) + 1; if (streak[i] == 3 && !(t - (last[i] ?? -99) < 30)) { c++; all[kd] = (all[kd] || 0) + 1; gaps.push(t - prev); prev = t } if (streak[i] >= 3) last[i] = t }
    for (const i in streak) if (!now.has(+i)) streak[i] = 0;
  }
  per.push(c); total += c; console.log(`night ${n}: ${c} met`);
}
gaps.sort((a, b) => a - b);
const big = (all.deer || 0) + (all.fox || 0) + (all.coon || 0);
console.log(`deer, foxes and raccoons: ${(big / (N * SECS) * 600).toFixed(1)} in ten minutes`);
console.log(`within ${FAR} m: ${(total / (N * SECS) * 600).toFixed(1)} meetings in ten minutes; nights without any: ${per.filter(v => !v).length} of ${N}; middle gap ${Math.round(gaps[gaps.length >> 1] || 0)} s;`, JSON.stringify(all));
