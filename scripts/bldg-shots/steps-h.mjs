const NIGHT = process.env.TT || '.5';
const setup = `(()=>{G.ents.forEach(e=>{if(e!==G.me){e.ai=null;e.pos=[e.pos[0]+60,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}});
 G.t=G.len*${NIGHT};G.warm=1;$('hwS')&&($('hwS').hidden=true);
 window.QP=(x,z,yaw,pitch)=>{const me=G.me;const y=surf?surf(x,z,terrainH(x,z)+2):terrainH(x,z);me.pos=[x,y,z];me.vel=[0,0,0];me.look=yaw;me.yaw=yaw;IN.yaw=yaw;IN.pitch=pitch||0;CAMV.bp=null;CAMV.y=null;return [x,y,z].map(v=>+v.toFixed(1))};
 window.QB=k=>BLD.list.find(b=>b.k==k);
 window.QDOOR=(k,d)=>{const B=QB(k);if(!B)return false;const o=B.P.doors.find(o=>B.P.walls[o.wi].ext)||B.P.doors[0];const c=bW(B,o.p[0],o.p[1]);const v=[c[0]-B.x,c[1]-B.z],l=Math.hypot(...v);const x=c[0]+v[0]/l*d,z=c[1]+v[1]/l*d;return QP(x,z,Math.atan2(-v[0],-v[1]),-.05)};
 window.QHIDE=(pred)=>{let h=null;for(const B of BLD.list){h=bldHideSpots(B.x,B.z,B.R+2).find(pred);if(h)break}if(!h){for(const P of PROPS){if(!PT[P.k].hides)continue;h=propHides(P.x,P.z,2).find(pred);if(h)break}}
   if(!h){for(const r of REGL){if(r.t!='camp'||r.h==null)continue;h=propHides(r.x,r.z,3).find(pred);if(h)break}}
   if(!h){const me=G.me;for(let i=0;i<40&&!h;i++){h=propHides(me.pos[0]+i*30,me.pos[2],30).find(pred)}}
   if(!h)return false;QP(h.p[0],h.p[2],h.yaw);bldHide(G.me,h);IN.yaw=h.yaw;IN.pitch=-.05;return h.k+' '+h.s};
 S.fp=false;return BLD.list.length+' bldgs; me '+G.me.id})()`;
export default [
  {n: null, js: setup, frames: 0, noshot: 1},
  {n: 'h01-cabin-door-3p', js: `QDOOR('cabin',3.2)`, tick: .033, frames: 8},
  {n: 'h02-cabin-door-fp', js: `S.fp=true;QDOOR('cabin',2.2)`, tick: .033, frames: 8, after: `JSON.stringify(interact(G.me)&&interact(G.me).s)`},
  {n: 'h03-cabin-inside-fp', js: `(()=>{const B=QB('cabin');QP(B.x,B.z,B.yaw+Math.PI*.8,-.1);return 1})()`, tick: .033, frames: 8},
  {n: 'h04-cabin-inside-fp2', js: `IN.yaw+=2.3;1`, tick: .033, frames: 6},
  {n: 'h05-barn-inside-fp', js: `(()=>{const B=QB('barn');if(!B)return false;QP(B.x,B.z,B.yaw,-.05);return 1})()`, tick: .033, frames: 8},
  {n: 'h06-church-inside-fp', js: `(()=>{const B=QB('church');if(!B)return false;QP(B.x,B.z,B.yaw+Math.PI,0);return 1})()`, tick: .033, frames: 8},
  {n: 'h07-hide-bed', js: `S.fp=false;QHIDE(h=>h.k=='bed')`, tick: .033, frames: 6},
  {n: 'h08-hide-wardrobe', js: `bldUnhide(G.me);QHIDE(h=>h.k=='wardrobe'||h.k=='closet'||h.k=='locker')`, tick: .033, frames: 6},
  {n: 'h09-hide-hlog', js: `bldUnhide(G.me);QHIDE(h=>h.k=='hlog')`, tick: .033, frames: 6},
  {n: 'h10-hide-hlog-look', js: `IN.yaw+=Math.PI;1`, tick: .033, frames: 4},
  {n: 'h11-hide-shelter', js: `bldUnhide(G.me);QHIDE(h=>h.k=='shelter')`, tick: .033, frames: 6},
  {n: 'h12-hide-tent', js: `bldUnhide(G.me);QHIDE(h=>h.k=='tent')`, tick: .033, frames: 6},
  {n: 'h13-hide-thicket', js: `bldUnhide(G.me);QHIDE(h=>h.k=='thicket')`, tick: .033, frames: 6},
  {n: 'h14-hlog-outside-3p', js: `(()=>{const h=G.me.hide;bldUnhide(G.me);let P=PROPS.find(P=>P.k=='hlog');if(!P)return false;const f=[Math.sin(P.yaw),Math.cos(P.yaw)];QP(P.x+f[1]*3.5,P.z-f[0]*3.5,Math.atan2(-f[1],f[0]),-.15);return 1})()`, tick: .033, frames: 8},
  {n: 'h15-shelter-outside-3p', js: `(()=>{let P=PROPS.find(P=>P.k=='shelter');if(!P)return false;const f=[Math.sin(P.yaw),Math.cos(P.yaw)];QP(P.x+f[0]*4,P.z+f[1]*4,P.yaw+Math.PI,-.15);return 1})()`, tick: .033, frames: 8},
  {n: 'h16-camp-tent-3p', js: `(()=>{const r=REGL.find(r=>r.t=='camp'&&r.h!=null);if(!r)return false;const p=toW(r,3,4);QP(p[0],p[1],Math.atan2(r.x-p[0],r.z-p[1]),-.1);return 1})()`, tick: .033, frames: 10},
  {n: 'h17-camp-tent-3p-b', tick: .1, frames: 8},
  {n: 'h18-ranger-3p', js: `(()=>{const B=QB('ranger');if(!B)return false;const c=bW(B,0,B.P.l+9);QP(c[0],c[1],Math.atan2(B.x-c[0],B.z-c[1]),.1);return 1})()`, tick: .033, frames: 8},
  {n: 'h19-trailer-3p', js: `(()=>{const B=QB('trailer');if(!B)return false;const c=bW(B,B.P.w+7,2);QP(c[0],c[1],Math.atan2(B.x-c[0],B.z-c[1]),.05);return 1})()`, tick: .033, frames: 8},
  {n: 'h20-ruin-3p', js: `(()=>{const B=QB('ruin');if(!B)return false;const c=bW(B,2,B.P.l+8);QP(c[0],c[1],Math.atan2(B.x-c[0],B.z-c[1]),.05);return 1})()`, tick: .033, frames: 8},
  {n: 'h21-shed-3p', js: `(()=>{const B=QB('shed');if(!B)return false;const c=bW(B,-3,B.P.l+7);QP(c[0],c[1],Math.atan2(B.x-c[0],B.z-c[1]),.05);return 1})()`, tick: .033, frames: 8},
];
