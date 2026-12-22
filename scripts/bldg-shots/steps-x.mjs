// building exteriors and interiors at dusk (T .08) seen through the player's own first-person eyes (tick-driven, like play)
const setup = `(()=>{G.ents.forEach(e=>{if(e!==G.me){e.ai=null;e.pos=[e.pos[0]+60,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}});
 G.warm=1;S.fp=true;$('hud').hidden=true;
 window.QP=(x,z,yaw,pitch)=>{const me=G.me;const y=surf(x,z,terrainH(x,z)+2);me.pos=[x,y,z];me.vel=[0,0,0];me.look=yaw;me.yaw=yaw;IN.yaw=yaw;IN.pitch=pitch||0;CAMV.bp=null;CAMV.y=null;return 1};
 window.__bv=(k,n,from,to,T)=>{const B=BLD.list.filter(b=>b.k==k)[n||0];if(!B)return false;const f=bW(B,from[0],from[1]),t=bW(B,to[0],to[1]);G.t=G.len*T;
   const y=B.y+to[2]-(terrainH(f[0],f[1])+1.6);QP(f[0],f[1],Math.atan2(t[0]-f[0],t[1]-f[1]),Math.atan2(y,Math.hypot(t[0]-f[0],t[1]-f[1])));return k};
 return BLD.list.length})()`;
const V = [];
const kinds = {cabin: [2.9, 3.4, 2.7], shed: [1.75, 2.25, 2.6], barn: [4.8, 7, 3.7], church: [3.7, 7.4, 4.3], ranger: [3.1, 3.9, 2.85], trailer: [1.45, 4.6, 2.72], ruin: [3.4, 4.4, 2.6]};
for (const [k, [w, l, h]] of Object.entries(kinds)) {
  const D = Math.max(w, l) * 1.6 + 3;
  V.push({n: 'x-' + k + '-dusk', js: `__bv('${k}',0,[${w * .9},${l + D * .85}],[0,0,${h * .6}],.08)`, tick: .033, frames: 4});
}
for (const [k, [w, l, h]] of Object.entries(kinds)) V.push({n: 'x-' + k + '-in', js: `__bv('${k}',0,[${w * .5},${l * .7}],[${-w * .3},${-l * .7},1.0],.08)`, tick: .033, frames: 4});
V.push({n: 'x-cabin-broken', js: `(()=>{const B=BLD.list.find(b=>b.k=='cabin');for(const o of B.P.br)bldBreak(B,o.id,null,0);B.P.rf.forEach((q,i)=>bldRoofBreak(B,i,0));for(const f of B.fur)if(f.hp)furBreak(f,null,0);return __bv('cabin',0,[-6,7],[0,0,1.2],.08)})()`, tick: .033, frames: 60});
V.push({n: 'x-cabin-broken-in', js: `__bv('cabin',0,[1.5,2.4],[-1,-2,.9],.08)`, tick: .033, frames: 4});
V.push({n: 'x-cabin2-night', js: `__bv('cabin',1,[2.6,13],[0,0,1.6],.5)`, tick: .033, frames: 4});
export default [{n: null, js: setup, frames: 0, noshot: 1}, ...V];
