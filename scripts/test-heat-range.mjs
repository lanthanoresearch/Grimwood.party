// Heat sight at range: hunters standing in the open 8-40 m ahead of the creature, first and third person.
// Reads the heat buffer back (RTs.mk) and measures, per hunter, how tall a warm shape it leaves on screen against how
// tall the person is on screen: a body reads as a figure (head to knees warm), a halo alone is a round blob.
// Also takes the pictures (heat-range-1p.png, heat-range-3p.png, and a 3x zoom of the far ones).
// Usage: node scripts/test-heat-range.mjs [w=1280 h=720] [out=.shots-gp/heat-range] [grass=0 to switch ground cover off]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const W = +arg('w', 1280), H = +arg('h', 720);
const g = await boot({out: arg('out', '.shots-gp/heat-range'), role: 'm', w: W, h: H, day: false});
await g.E(`window.__NOPOST=0;for(const h of hunters())h.ai=null;0`);
if (arg('grass', '1') == '0') await g.E(`Q.ug=0;0`);
/* a long, flat, open lane heading +z: few trees, little rise, no water */
console.log(await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<2500;i++){const x=m.pos[0]+(i%50-25)*7,z=m.pos[2]+(floor(i/50)-25)*7;let c=0;for(let s=-4;s<44;s+=4)treesNear(x,z+s,t=>{if(hypot(t.x-x,t.z-(z+s))<4)c++});let rise=0;const h0=terrainH(x,z);for(let s=4;s<44;s+=4)rise=max(rise,abs(terrainH(x,z+s)-h0-s*(terrainH(x,z+44)-h0)/44));const wet=typeof waterAt=='function'&&waterAt(x,z+20)?30:0;const s=c*3+rise*4+wet+(structAt(x,z)?50:0)+(propHit([x,terrainH(x,z)+1,z+20],20)?6:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;return 'lane score '+bs.toFixed(1)})()`));
const R = arg('r', '8,16,24,32,40').split(',').map(Number);
await g.E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.tool=null;m.vel=[0,0,0];m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ground=true;m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.03;IN.d={};IN.e={};m.pow=1;m.eye=1;
 const H=hunters(),R=${JSON.stringify(R)};H.forEach((h,i)=>{h.ai=null;setState(h,'ok');h.life=maxLife(h);if(i<R.length){h.pos=[m.pos[0]+(i%2?1.6:-1.6),0,m.pos[2]+R[i]]}else h.pos=[m.pos[0]+90,0,m.pos[2]-90];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.yaw=h.look=PI*.6+i});return H.length})()`);
/* per hunter: projected head/feet rows in the half-resolution heat buffer, and the warm rows found between */
const measure = () => g.E(`(()=>{const R=RTs,w=R.w>>1,h=R.h>>1,px=new Uint8Array(w*h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,R.mkf);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const prj=p=>{const v=sub(p,CAMV.pos),z=dot(v,CAMV.D);return [(dot(v,CAMV.rt)/(z*CAMV.hx)*.5+.5)*w,(dot(v,CAMV.up)/(z*CAMV.hy)*.5+.5)*h,z]};
 return hunters().filter(e=>dist(e.pos,G.me.pos)<60).map(e=>{const top=prj(add(e.pos,[0,1.8,0])),bot=prj(e.pos),cx=round(top[0]),tall=top[1]-bot[1];
  let rows=0,mx=0,lo=1e9,hi=-1;for(let y=max(0,floor(bot[1]-tall*.6));y<min(h,ceil(top[1]+tall*.6));y++){let r=0;for(let x=max(0,cx-ceil(tall*.5));x<min(w,cx+ceil(tall*.5)+1);x++){const v=px[(y*w+x)*4]/255;mx=max(mx,v);if(v>.3)r=1}if(r){rows++;lo=min(lo,y);hi=max(hi,y)}}
  return {r:+dist(e.pos,G.me.pos).toFixed(0),personPx:+tall.toFixed(1),warmRowsPx:rows,warmFrom:+((lo-bot[1])/max(tall,1)).toFixed(2),warmTo:+((hi-bot[1])/max(tall,1)).toFixed(2),max:+mx.toFixed(2)}})})()`);
for (const [n, fp] of [['heat-range-1p', 1], ['heat-range-3p', 0]]) {
  await g.E(`S.fp=${fp};0`); await g.tick(6, 1 / 30);
  const m = await measure();
  for (const x of m) console.log(n, JSON.stringify(x), x.warmRowsPx >= x.personPx * .55 ? 'figure' : x.warmRowsPx > 0 ? 'BLOB' : 'NOTHING');
  const f = await g.shot(n);
}
await g.close();
