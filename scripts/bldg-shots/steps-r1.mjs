// fix round 1 checks: board and stone walls, the paper map held up, and the view from each kind of hiding place (page
// shots, so the 2D overlays show). usage: node scripts/bldg-shots/run.mjs outDir scripts/bldg-shots/steps-r1.mjs
const setup = `(()=>{G.ents.forEach(e=>{if(e!==G.me){e.ai=null;e.pos=[e.pos[0]+60,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}});
 G.warm=1;S.fp=true;
 window.QP=(x,z,yaw,pitch)=>{const me=G.me;const y=surf(x,z,terrainH(x,z)+2);me.pos=[x,y,z];me.vel=[0,0,0];me.look=yaw;me.yaw=yaw;IN.yaw=yaw;IN.pitch=pitch||0;CAMV.bp=null;CAMV.y=null;return 1};
 window.__bv=(k,n,from,to,T)=>{const B=BLD.list.filter(b=>b.k==k)[n||0];if(!B)return false;const f=bW(B,from[0],from[1]),t=bW(B,to[0],to[1]);G.t=G.len*T;
   const y=B.y+to[2]-(terrainH(f[0],f[1])+1.6);QP(f[0],f[1],Math.atan2(t[0]-f[0],t[1]-f[1]),Math.atan2(y,Math.hypot(t[0]-f[0],t[1]-f[1])));return k};
 /* hide in the first spot of kind k anywhere: buildings first, then the outdoor ones */
 window.__hd=(k,T,dy)=>{const me=G.me;if(me.hide)bldUnhide(me);G.t=G.len*T;let h=null;
   for(const B of BLD.list){h=bldHideSpots(B.x,B.z,B.R+3).find(q=>q.k==k);if(h)break}
   if(!h&&typeof PROPS!='undefined')for(const p of PROPS){const q=propHides(p.x,p.z,6).find(q=>q.k==k);if(q){h=q;break}}
   if(!h)return false;bldHide(me,h);const y=h.yaw+(dy||0);IN.yaw=me.look=y;IN.pitch=0;return k+' '+h.s};
 return BLD.list.length})()`;
const V = [];
V.push({n: 'r-shed-dusk', js: `__bv('shed',0,[2.5,7],[0,0,1.5],.08)`, tick: .033, frames: 4});
V.push({n: 'r-ruin-dusk', js: `__bv('ruin',0,[5,9],[0,0,1.3],.08)`, tick: .033, frames: 4});
V.push({n: 'r-barn-dusk', js: `__bv('barn',0,[6,14],[0,0,2],.08)`, tick: .033, frames: 4});
V.push({n: 'r-cabin-in', js: `__bv('cabin',0,[1.4,2.3],[-1,-2.2,.9],.08)`, tick: .033, frames: 4});
/* the paper map, held up and read by flashlight, then by nothing */
V.push({n: 'r-map-flash', js: `(()=>{const me=G.me;if(me.hide)bldUnhide(me);G.t=G.len*.3;const it=G.items.find(i=>i.k=='pmap');if(!it)return false;takeItem(me,it);refreshHold(me);me.rdm=1;return 'ok'})()`, tick: .033, frames: 6});
V.push({n: 'r-map-3p', js: `(()=>{S.fp=false;return 1})()`, tick: .033, frames: 6, after: `S.fp=true;G.me.rdm=0;0`});
for (const k of ['wardrobe', 'bed', 'table', 'trailer', 'hlog', 'shelter', 'thicket', 'tent', 'locker', 'pew'])
  V.push({n: 'r-hide-' + k, js: `__hd('${k}',.12,.3)`, tick: .033, frames: 5});
export default [{n: null, js: setup, frames: 0, noshot: 1}, ...V];
