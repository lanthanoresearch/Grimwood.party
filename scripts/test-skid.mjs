// How far a thrown rock (15 m/s, a hunter's throw) and a creature's boulder (20 m/s) go on after they first touch the
// forest floor, over open ground in several directions and throw angles. Logic only.
// Expected: rocks thud and skid a few metres (under 6 m), boulders roll on further but not like on ice (under 14 m).
// Usage: node scripts/test-skid.mjs
import {boot} from './lib-gp.mjs';
const g = await boot({out: '.shots-gp/skid', role: 'h', w: 320, h: 200});
await g.E(`window.__NOPOST=1;for(const h of G.ents)h.ai=null;0`);
await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*6,z=m.pos[2]+(floor(i/30)-15)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<14)c++});const sl=abs(terrainH(x+8,z)-terrainH(x-8,z))+abs(terrainH(x,z+8)-terrainH(x,z-8));const s=c*3+sl*3+(propHit([x,terrainH(x,z)+1,z],14)?20:0)+(structAt(x,z)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;return best})()`);
const res = await g.E(`(()=>{const out={rock:[],boulder:[]};
 for(const k of ['rock','boulder'])for(let a=0;a<6;a++)for(const pitch of [.05,.15,.3]){
  const yaw=a*1.05,d=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)],o=[__O[0]-sin(yaw)*6,0,__O[1]-cos(yaw)*6];o[1]=terrainH(o[0],o[2])+(k=='rock'?1.6:3.1);
  const it={id:G.nid++,k,p:[...o],v:add(mul(d,k=='rock'?15:20),[0,k=='rock'?2.2:3.5,0]),fly:1,w:0,by:-1,...(k=='boulder'?{s:.7}:{})};G.items.push(it);let first=null,n=0;
  for(;n<600&&it.fly;n++){T0+=1/60;logic(1/60);if(!first&&it.q&&(it.p[1]-surf(it.p[0],it.p[2],it.p[1]+.25))<(k=='rock'?.12:.5))first=[...it.p]}
  out[k].push(first?hypot(it.p[0]-first[0],it.p[2]-first[2]):-1);G.items.splice(G.items.indexOf(it),1)}
 return out})()`);
for (const k of ['rock', 'boulder']) {
  const v = res[k].filter(x => x >= 0).sort((a, b) => a - b), med = v[v.length >> 1], mx = v[v.length - 1];
  console.log(k, 'went on after landing (m): median', med.toFixed(1), 'max', mx.toFixed(1), 'all', v.map(x => x.toFixed(1)).join(' '));
}
const ok = Math.max(...res.rock) < 6 && Math.max(...res.boulder) < 14;
console.log(ok ? 'skid ok' : 'SKID FAIL');
await g.close();
