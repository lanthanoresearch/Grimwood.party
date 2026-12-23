// Can you see who the creature goes for? Default third-person camera, frames driven by hand.
// - claw: a hunter 4 m dead ahead (and one 1.5 m to the side), the swing from ready to the blow: the hunter must stay
//   in view (the creature turns see-through where it hides them) and the ember dot sits on them, not on its fur.
// - heat: hunters in a flat lane at 6..30 m, plain and heat sight, third and first person.
// - climb: on a trunk (no dot: nothing can be struck from there).
// Prints, per frame, how much of the target hunter's chest region is covered by the creature (from the depth of the
// scene: a probe ray), and the dot's screen position vs the hunter's projected chest.
// Usage: node scripts/shots-monster-view.mjs [w=844 h=390 touch=1] [out=.shots-gp/mview] [only=claw,heat,climb]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const W = +arg('w', 844), H = +arg('h', 390), touch = arg('touch', '1') == '1', ONLY = arg('only', 'claw,heat,climb').split(',');
const g = await boot({out: arg('out', '.shots-gp/mview'), role: 'm', w: W, h: H, day: arg('day', '0') == '1'});
await g.E(`window.__NOPOST=0;for(const h of hunters())h.ai=null;0`);
if (touch) await g.E(`S.input='auto';setDev('touch',true);buildTouch();$('touch').hidden=false;0`);
/* a long flat open lane heading +z */
await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<1600;i++){const x=m.pos[0]+(i%40-20)*8,z=m.pos[2]+(floor(i/40)-20)*8;let c=0;for(let s=-8;s<36;s+=4)treesNear(x,z+s,t=>{if(hypot(t.x-x,t.z-(z+s))<3.5)c++});const sl=abs(terrainH(x,z+30)-terrainH(x,z))*.5;const s=c*3+sl+(structAt(x,z)?50:0)+(propHit([x,terrainH(x,z)+1,z],6)?10:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+80+o.id*3,0,best[1]-80];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}return best})()`);
const info = () => g.E(`(()=>{const m=G.me,h=hunters()[0],d=document.getElementById('aimdot'),tr=d.style.transform.match(/-?[\\d.]+/g)||[0,0];
 const c=add(h.pos,[0,.95,0]),v=sub(c,CAMV.pos),z=dot(v,CAMV.D),sx=(dot(v,CAMV.rt)/(z*CAMV.hx)*.5+.5)*canvas.clientWidth,sy=(.5-dot(v,CAMV.up)/(z*CAMV.hy)*.5)*canvas.clientHeight;
 return {anim:m.anim&&m.anim.n,t:m.anim?+m.anim.t.toFixed(2):null,hunter:h.state+' '+h.life.toFixed(0),r:+hypot(h.pos[0]-m.pos[0],h.pos[2]-m.pos[2]).toFixed(2),dot:[+(+tr[0]).toFixed(0),+(+tr[1]).toFixed(0)],dotCol:d.style.backgroundColor,dotOp:d.style.opacity,chestOnScreen:[+sx.toFixed(0),+sy.toFixed(0)],holes:SEE.h.map(o=>o.id+':'+o.k.toFixed(2)).join(' ')}})()`);
/* heat=1: the creature's sight on (how it finds people in the dark); torch=1: the hunter carries a burning torch */
const HEAT = arg('heat', '0') == '1', TORCH = arg('torch', '0') == '1';
const place = (side, pitch = -.08) => g.E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.tool=null;m.vel=[0,0,0];m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ground=true;m.yaw=m.look=0;IN.yaw=0;IN.pitch=${pitch};IN.d={};IN.e={};S.fp=0;m.pow=${HEAT ? 1 : 0};m.eye=${HEAT ? 1 : 0};
 const h=hunters()[0];setState(h,'ok');h.life=maxLife(h);h.pos=[m.pos[0]+${side},0,m.pos[2]+4];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.yaw=h.look=PI;h.vel=[0,0,0];${TORCH ? "h.lt={id:G.nid++,k:'torch',lit:1,fuel:200};refreshHold(h);" : ''}return 0})()`);
if (ONLY.includes('claw')) for (const side of [0, 1.5]) {
  await place(side);
  /* hunters do not run in this test: they stand where they are put */
  await g.tick(10, 1 / 30);
  console.log('side', side, 'ready', JSON.stringify(await info())); await g.shot(`claw${HEAT ? '-heat' : ''}${TORCH ? '-torch' : ''}-s${side}-0-ready`);
  if (arg('side', '0') == '1') {/* the same moment seen from the side: both are there */
    await g.E(`(()=>{const m=G.me,h=hunters()[0],c=mix3(m.pos,h.pos,.5);CAMV.force=[add(c,[9,2.5,0]),norm(sub(add(c,[0,1.2,0]),add(c,[9,2.5,0]))),.5];return 0})()`);
    await g.tick(1, 1 / 30); await g.shot(`claw-s${side}-side`); await g.E(`CAMV.force=null;0`); await g.tick(2, 1 / 30);
  }
  await g.E(`IN.e.atk=1;0`);
  for (let i = 1; i <= 4; i++) { await g.tick(3, 1 / 30); console.log(' f', i, JSON.stringify(await info())); await g.shot(`claw${HEAT ? '-heat' : ''}${TORCH ? '-torch' : ''}-s${side}-${i}`) }
}
if (ONLY.includes('heat')) {
  await g.E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.tool=null;m.vel=[0,0,0];m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.ground=true;m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.04;IN.d={};IN.e={};
   const H=hunters(),R=[6,12,20,30];H.forEach((h,i)=>{const r=R[i%R.length],x=(i%2?1.2:-.6)*(1+i*.3);h.ai=null;setState(h,'ok');h.life=maxLife(h);h.pos=[m.pos[0]+x,0,m.pos[2]+r];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.vel=[0,0,0];h.yaw=h.look=PI*.7+i});return H.length})()`);
  for (const [n, js, f] of [['heat-3p-plain', `S.fp=0;G.me.pow=0;G.me.eye=0;0`, 8], ['heat-3p', `S.fp=0;G.me.pow=1;G.me.eye=1;0`, 6], ['heat-1p', `S.fp=1;G.me.pow=1;G.me.eye=1;0`, 8]]) {
    await g.E(js); await g.tick(f, 1 / 30); console.log(n, await g.E(`SEE.h.map(o=>o.id+':'+o.k.toFixed(2)).join(' ')`)); await g.shot(n);
  }
  await g.E(`S.fp=0;G.me.pow=0;G.me.eye=0;0`);
}
if (ONLY.includes('climb')) {
  const ok = await g.E(`(()=>{const m=G.me;let b=null,bd=1e9;treesNear(__O[0],__O[1],t=>{if(t.sp==null)return;const d=hypot(t.x-__O[0],t.z-__O[1]);if(d<bd&&t.r>.18){bd=d;b=t}});if(!b){for(let r=10;r<60&&!b;r+=10)treesNear(__O[0]+r,__O[1],t=>{if(!b&&t.sp!=null&&t.r>.18)b=t})}if(!b)return 'no tree';
    setState(m,'ok');m.anim=null;m.pos=[b.x-1.3,0,b.z];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];latch(m,b);m.tax=min(4,trunkOf(b).top-1);IN.yaw=atan2(b.x-m.pos[0],b.z-m.pos[2])+.5;IN.pitch=-.1;return 'on '+m.state})()`);
  console.log('climb', ok);
  await g.tick(8, 1 / 30); console.log('climb', await g.E(`document.getElementById('aimdot').style.opacity`)); await g.shot('climb');
}
await g.close();
