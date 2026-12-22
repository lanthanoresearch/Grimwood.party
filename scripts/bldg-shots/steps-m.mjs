const NIGHT = process.env.TT || '.5';
const setup = `(()=>{G.ents.forEach(e=>{if(e!==G.me){e.ai=null;e.pos=[e.pos[0]+60,0,e.pos[2]];e.pos[1]=terrainH(e.pos[0],e.pos[2])}});
 G.t=G.len*${NIGHT};G.warm=1;
 window.QP=(x,z,yaw,pitch)=>{const me=G.me;const y=surf(x,z,terrainH(x,z)+2);me.pos=[x,y,z];me.vel=[0,0,0];me.look=yaw;me.yaw=yaw;IN.yaw=yaw;IN.pitch=pitch||0;CAMV.bp=null;CAMV.y=null;return [x,y,z].map(v=>+v.toFixed(1))};
 window.QB=k=>BLD.list.find(b=>b.k==k);
 window.QH=()=>G.ents.find(e=>!e.mon);
 window.QHIDEH=(B,pred)=>{const H=QH();const h=bldHideSpots(B.x,B.z,B.R+2).find(pred);if(!h)return false;bldHide(H,h);return h.k};
 S.fp=false;return BLD.list.length+' bldgs; me mon '+!!G.me.mon})()`;
export default [
  {n: null, js: setup, frames: 0, noshot: 1},
  /* a person standing inside the cabin, the creature outside the back wall, heat sight on: must not show through */
  {n: 'm01-cabin-wall-heat-3p', js: `(()=>{const B=QB('cabin');if(!B)return false;const H=QH();const c=bW(B,0,0);H.pos=[c[0],surf(c[0],c[1],B.y+1),c[1]];H.vel=[0,0,0];const o=bW(B,0,-B.P.l-5);QP(o[0],o[1],Math.atan2(B.x-o[0],B.z-o[1]),-.05);G.me.pow=1;G.me.eye=1;return 1})()`, tick: .033, frames: 10},
  {n: 'm02-cabin-wall-heat-fp', js: `S.fp=true;1`, tick: .033, frames: 8},
  {n: 'm03-cabin-wall-noheat-fp', js: `G.me.pow=0;G.me.eye=0;1`, tick: .033, frames: 8},
  /* the creature at the cabin's front door, seeing in */
  {n: 'm04-cabin-door-fp', js: `(()=>{const B=QB('cabin');const o=B.P.doors.find(o=>B.P.walls[o.wi].ext)||B.P.doors[0];const c=bW(B,o.p[0],o.p[1]);const v=[c[0]-B.x,c[1]-B.z],l=Math.hypot(...v);QP(c[0]+v[0]/l*3,c[1]+v[1]/l*3,Math.atan2(-v[0],-v[1]),-.1);return 1})()`, tick: .033, frames: 8},
  /* the creature smashes the cabin: every breakable part, the roof patches */
  {n: 'm05-cabin-broken-3p', js: `(()=>{S.fp=false;const B=QB('cabin');for(const o of B.P.br)bldBreak(B,o.id,null,0);B.P.rf.forEach((q,i)=>bldRoofBreak(B,i,0));const o=bW(B,-B.P.w-6,3);QP(o[0],o[1],Math.atan2(B.x-o[0],B.z-o[1]),.05);return B.P.br.length+' parts '+B.P.rf.length+' roof'})()`, tick: .033, frames: 12},
  {n: 'm06-cabin-broken-3p-b', tick: .033, frames: 30},
  /* inside the cabin as the creature: does it fit, does its head go through the ceiling */
  {n: 'm07-creature-in-cabin-3p', js: `(()=>{const B=QB('cabin');QP(B.x,B.z,B.yaw,0);IN.pitch=-.2;return 1})()`, tick: .033, frames: 20},
  {n: 'm08-creature-in-cabin-fp', js: `S.fp=true;1`, tick: .033, frames: 8},
  {n: 'm09-creature-in-trailer-3p', js: `(()=>{S.fp=false;const B=QB('trailer');if(!B)return false;QP(B.x,B.z,B.yaw,0);return 1})()`, tick: .033, frames: 20},
  {n: 'm10-creature-in-shed-3p', js: `(()=>{const B=QB('shed');if(!B)return false;QP(B.x,B.z,B.yaw+1,0);return 1})()`, tick: .033, frames: 20},
  /* a person hidden under the bed, the creature in the room with heat on */
  {n: 'm11-hidden-bed-heat-fp', js: `(()=>{S.fp=true;const B=BLD.list.find(b=>b.k=='cabin'&&bldHideSpots(b.x,b.z,b.R+2).some(h=>h.k=='bed'));if(!B)return false;const k=QHIDEH(B,h=>h.k=='bed');const h=QH().hide;const f=dirOf(h.yaw);QP(h.p[0]+f[0]*2.5,h.p[2]+f[2]*2.5,h.yaw+Math.PI,-.45);G.me.pow=1;G.me.eye=1;return k})()`, tick: .033, frames: 10},
  {n: 'm12-hidden-bed-3p', js: `S.fp=false;G.me.pow=0;G.me.eye=0;1`, tick: .033, frames: 10},
  /* a hollow log with someone in it, heat on */
  {n: 'm13-hidden-hlog-heat', js: `(()=>{const H=QH();if(H.hide)bldUnhide(H);const P=PROPS.find(P=>P.k=='hlog');const h=propHides(P.x,P.z,2).find(h=>h.k=='hlog');bldHide(H,h);const f=[Math.sin(P.yaw),Math.cos(P.yaw)];QP(P.x+f[1]*5,P.z-f[0]*5,Math.atan2(-f[1],f[0]),-.25);G.me.pow=1;G.me.eye=1;return 1})()`, tick: .033, frames: 10},
  /* cloth: the creature walking through a camp's washing / tent */
  {n: 'm14-camp-tent', js: `(()=>{const H=QH();if(H.hide)bldUnhide(H);G.me.pow=0;G.me.eye=0;const r=REGL.find(r=>r.t=='camp'&&r.h!=null);if(!r)return false;const p=toW(r,4,5);QP(p[0],p[1],Math.atan2(r.x-p[0],r.z-p[1]),-.1);return 1})()`, tick: .033, frames: 10},
  /* a person on a hunting stand: the creature reaches up and drags them down (43b monUp) */
  {n: 'm15-stand-before', js: `(()=>{G.me.pow=0;G.me.eye=0;S.fp=false;const P=PROPS.find(P=>P.k=='stand');if(!P)return false;const H=QH();if(H.hide)bldUnhide(H);H.pos=[P.x,P.y+3.42,P.z];H.vel=[0,0,0];H.ground=true;const f=[Math.sin(P.yaw),Math.cos(P.yaw)];QP(P.x+f[0]*1.6,P.z+f[1]*1.6,P.yaw+Math.PI,.35);window.__H=H;return 'stand y '+P.y.toFixed(1)+' up '+monUp(H)})()`, tick: .033, frames: 6},
  {n: 'm16-stand-strike0', js: `(()=>{const r=strike(G.me);return 'strike '+r+' H state '+__H.state})()`, tick: .033, frames: 3},
  {n: 'm17-stand-strike1', tick: .033, frames: 8, after: `__H.state+' y '+__H.pos[1].toFixed(2)`},
  {n: 'm18-stand-strike2', tick: .033, frames: 15, after: `__H.state+' y '+__H.pos[1].toFixed(2)`},
];
