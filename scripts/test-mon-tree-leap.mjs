// The monster leaps off a trunk it hangs on, any way it looks: its body twists round in the air within a third of a second and never turns at once
// (owner message 158: "the monster seems to have glitched out"). Node only. Usage: node scripts/test-mon-tree-leap.mjs
import {nodeSim} from './lib-node-sim.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const S = nodeSim({seed: 'GEAR', land: 1, ai: 0, ents: [{id: 'me', role: 'm'}, {id: 'b', role: 'h'}]}), E = S.ev, J = S.json;
console.log('  the monster:', E(`(G.ents.find(e=>e.mon)||{}).id+' '+(G.me&&G.me.mon)`));
for (const back of [0, 1.6, 2.9]) {
  const r = J(`(()=>{const m=G.ents.find(e=>e.mon);let T=null,bd=99;treesNear(m.pos[0],m.pos[2],t=>{const d=hypot(t.x-m.pos[0],t.z-m.pos[2]);if(t.r>.2&&d<bd){bd=d;T=t}});
    if(!T){for(let k=0;k<4000&&!T;k++){const x=(random()-.5)*300,z=(random()-.5)*300;treesNear(x,z,t=>{if(t.r>.25)T=t})}}
    m.pos=[T.x+T.r+.6,terrainH(T.x+1,T.z)+2.2,T.z];m.vel=[0,0,0];m.ground=false;m.yaw=m.look=-PI/2;m.noLatch=0;m.stag=0;m.anim=null;latch(m,T);for(let i=0;i<12;i++)simStep(1/30,{[m.id]:{...IDLE,yaw:m.yaw,pitch:0}});
    const st=m.state,y0=m.yaw,look=wrapA(m.yaw+${back});let big=0,L=m.yaw,n=0,left=9;
    for(let i=0;i<12;i++){simStep(1/30,{[m.id]:{...IDLE,yaw:look,pitch:.15,jump:i==0?1:0}});big=max(big,abs(wrapA(m.yaw-L)));L=m.yaw;if(i==8)left=abs(wrapA(m.yaw-look))}
    return {st,big,left,after:m.state}})()`);
  ok(r.st == 'tree', `turned ${back}: it hangs on the trunk first`); ok(r.big < .75, `turned ${back}: at most ${r.big.toFixed(2)} rad in a frame`); ok(r.left < .35 || r.after == 'tree', `turned ${back}: round after .3 s (${r.left.toFixed(2)} rad left, ${r.after})`);
}
process.exit(fails ? 1 : 0);
