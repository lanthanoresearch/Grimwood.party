// Pictures of the creature against walls, and of its feet on people (monster-combat.md, owner messages 84-85), in
// daylight, frames driven by hand (window.__T). Scenes (only=a,b,...):
//   wall     pushing into a cabin wall and swiping at someone just inside: the claws stop at the boards
//   inside   the same, seen from inside the cabin: nothing of it shows through the wall
//   carry    carrying someone along the wall: the body stays outside
//   trample  walking over someone lying on the ground: the feet that land on them
//   pounce   a leap onto someone lying on the ground
//   tree     thrown into a tree
// Usage: node scripts/shots-monster-walls.mjs [only=wall,trample] [out=.shots-gp/mwalls] [every=2]
// (Its own boot, as shots-world.mjs: the frames are drawn with draw() from a fixed camera (camFor); the lib-gp boot
// crashes the headless renderer on this machine at its first screenshot.)
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const EV = +arg('every', 1);/* every=2: half the pictures (a busy machine) */
const ONLY = arg('only', 'wall,inside,carry,trample,pounce,tree').split(',');
const out = resolve(arg('out', '.shots-gp/mwalls')); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: +arg('w', 720), height: +arg('h', 420)}});
const errs = [];
p.on('pageerror', e => { errs.push(e.message); console.error('pageerror: ' + e.message) });
await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"') } catch (e) {} let a = 5; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
await E(`Q=QUAL['low'];0`);
await E(`SET.role='m';SET.soloWho='me';hostGame(1)`); await E(`$('bGo').click()`);
for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
await E(`window.DAY=1;window.__aim=()=>{const h=G.me,Y=IN.yaw,P=IN.pitch,D=[Math.sin(Y)*Math.cos(P),Math.sin(P),Math.cos(Y)*Math.cos(P)];CAMV.D=D;CAMV.pos=madd(add(h.pos,[0,1.6,0]),D,-3)};
 window.__vc=null;const cf0=camFor;camFor=(e,dt)=>window.__vc||cf0(e,dt);document.querySelectorAll('#hud,#warn,.scr').forEach(x=>x.style.visibility='hidden');0`);
const g = {E, tick: () => E(`(()=>{__cam();T0+=1/30;logic(1/30);G.warm=1;draw(1/30);return 0})()`), shot: async n => { /* read straight from the game's canvas (preserveDrawingBuffer under __T): page screenshots time out on a busy machine */ const d = await E(`canvas.toDataURL('image/jpeg',.92)`); writeFileSync(`${out}/${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); console.log('shot', n) }, close: async () => { await b.close(); if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 10).join('\n')); process.exitCode = 1 } }};
await g.E(`window.__NOPOST=1;for(const h of G.ents)if(h!==G.me)h.ai=null;
 window.__S=REGL.filter(r=>r.t=='cabin').sort((a,b)=>hypot(a.x,a.z)-hypot(b.x,b.z))[0];
 window.__at=(u,w)=>{const s=__S,q=toW(s,u,w);return [q[0],surf(q[0],q[1],s.h+.5),q[1]]};
 window.__reset=()=>{const m=G.me;setState(m,'ok');Object.assign(m,{anim:null,cd:0,vic:null,tool:null,stag:0,vel:[0,0,0],ground:true,life:m.maxLife,combo:0});IN.d={};IN.e={};S.fp=0;
  for(const o of hunters()){o.ai=null;setState(o,'ok');Object.assign(o,{life:maxLife(o),limb:[1,1,1,1],brk:[0,0,0,0],wound:[0,0,0,0],cut:[0,0,0,0],by:null,grabT:0,vel:[0,0,0],headless:0,torn:0,kst:0,gore:0,dz:0,bal:0,stun:0,how:null});o.rig.rag=null;o.rig.first=1;o.pos=[m.pos[0]+80+o.id*3,0,m.pos[2]];o.pos[1]=terrainH(o.pos[0],o.pos[2])}};
 window.__place=(e,p,face)=>{e.pos=[...p];e.vel=[0,0,0];e.ground=true;if(face){e.yaw=e.look=atan2(face[0]-p[0],face[2]-p[2])}if(e===G.me){IN.yaw=e.yaw;IN.pitch=-.15}e.rig.first=1};
 window.__cam=()=>{const m=G.me,y=IN.yaw,p=IN.pitch,f=[sin(y),0,cos(y)],lf=[cos(y),0,-sin(y)];CAMV.pos=add(m.pos,add(add(mul(f,-5.8),mul(lf,-2.1)),[0,3.5,0]));CAMV.D=[sin(y)*cos(p),sin(p),cos(y)*cos(p)]};
 window.__step=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);__cam();T0+=1/30;logic(1/30)}};0`);
/* the camera at a world point (from), looking at another (to) */
const look = (from, to) => g.E(`(()=>{const a=${from},b=${to};window.__vc=[a,norm(sub(b,a))];return 0})()`);
const frames = async (name, n, every, each, from, to) => {
  for (let i = 0; i < n; i++) {
    await g.E(`(()=>{${each || ''};return 0})()`.replace('__I__', i));
    if (i % (every * EV) == 0) { await look(from, to); await g.tick(); await g.shot(`${name}-${String(i).padStart(3, '0')}`) }
    else await g.E(`__step(1);0`);
  }
};
if (ONLY.includes('wall') || ONLY.includes('inside')) {
  await g.E(`__reset();const B=HOUSE.cabin,m=G.me,h=hunters()[0];__place(m,__at(B.w+1.6,-.3),__at(0,-.3));__place(h,__at(B.w-.7,-.2),__at(B.w+3,-.2));__step(10);0`);
  const each = `IN.d.fwd=1;if(__I__%14==0)IN.e.atk=1`;
  if (ONLY.includes('wall')) await frames('wall', 42, 6, each, `add(__at(HOUSE.cabin.w+3.2,-5.5),[0,2.2,0])`, `add(__at(HOUSE.cabin.w+.3,-.3),[0,1.3,0])`);
  if (ONLY.includes('inside')) {
    await g.E(`__reset();const B=HOUSE.cabin,m=G.me,h=hunters()[0];__place(m,__at(B.w+1.6,-.3),__at(0,-.3));__place(h,__at(B.w-.7,-.2),__at(B.w+3,-.2));__step(10);0`);
    await frames('inside', 42, 6, each, `add(__at(-HOUSE.cabin.w+.4,-2.9),[0,1.6,0])`, `add(__at(HOUSE.cabin.w,0),[0,1.3,0])`);
  }
  console.log('hunter inside after the swipes:', await g.E(`(()=>{const h=hunters()[0];return h.state+' '+h.life.toFixed(0)})()`));
}
if (ONLY.includes('carry')) {
  await g.E(`__reset();const B=HOUSE.cabin,m=G.me,h=hunters()[0];__place(m,__at(B.w+3.4,-1.5),__at(0,-1.5));__place(h,add(m.pos,mul(dirOf(m.yaw),1.8)),m.pos);__step(8);IN.e.grab=1;__step(36);0`);
  await frames('carry', 60, 8, `IN.d.fwd=1;if(__I__>30)IN.yaw+=.03`, `add(__at(HOUSE.cabin.w+4.5,-7),[0,2.4,0])`, `add(__at(HOUSE.cabin.w+.8,-1),[0,1.2,0])`);
}
/* the open scenes: a flat spot away from buildings */
await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*7,z=m.pos[2]+(floor(i/30)-15)*7;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<7)c++});const sl=abs(terrainH(x+4,z)-terrainH(x-4,z))+abs(terrainH(x,z+4)-terrainH(x,z-4));const s=c*3+sl*2+(structAt(x,z)?50:0)+(waterAt(x,z)!=null?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;return 0})()`);
const open = (js) => g.E(`(()=>{__reset();const m=G.me;__place(m,[__O[0],terrainH(__O[0],__O[1]),__O[1]],[__O[0],0,__O[1]+5]);${js};return 0})()`);
if (ONLY.includes('trample')) {
  await open(`const h=hunters()[0];__place(h,[__O[0]+.15,terrainH(__O[0],__O[1]+3),__O[1]+3],m.pos);setState(h,'down');h.downT=60;h.stun=60;__step(30)`);
  await frames('trample', 66, 4, `IN.d.fwd=1;if(__I__==0)window.__l0=hunters()[0].life`, `[__O[0]+4.2,terrainH(__O[0],__O[1])+1.6,__O[1]+3.2]`, `[__O[0],terrainH(__O[0],__O[1])+.6,__O[1]+3]`);
  console.log('trampled: lost', await g.E(`(__l0-hunters()[0].life).toFixed(1)+' '+hunters()[0].lastHow`));
}
if (ONLY.includes('pounce')) {
  await open(`const h=hunters()[0];__place(h,[__O[0],terrainH(__O[0],__O[1]+6.5),__O[1]+6.5],m.pos);setState(h,'down');h.downT=60;h.stun=60;__step(30);window.__l0=h.life;m.vel=[0,9.5,6.2];m.ground=false;m.leapT=2`);
  await frames('pounce', 44, 3, ``, `[__O[0]+5.5,terrainH(__O[0],__O[1])+2.2,__O[1]+4]`, `[__O[0],terrainH(__O[0],__O[1])+1.2,__O[1]+4.5]`);
  console.log('pounced: lost', await g.E(`(__l0-hunters()[0].life).toFixed(1)+' '+hunters()[0].lastHow+' '+hunters()[0].state`));
}
if (ONLY.includes('tree')) {
  const ok = await g.E(`(()=>{__reset();const m=G.me;let T=null;treesNear(__O[0]+12,__O[1]+12,t=>{if(!T&&t.r>.2&&t.r<.6)T=t});if(!T)return 0;window.__T0=T;const p=[T.x-5.5,0,T.z];p[1]=terrainH(p[0],p[2]);__place(m,p,[T.x,0,T.z]);const h=hunters()[0];__place(h,add(m.pos,mul(dirOf(m.yaw),1.8)),m.pos);h.life=30;__step(8);IN.e.grab=1;__step(36);IN.pitch=.05;IN.e.thr=1;return 1})()`);
  if (ok) await frames('tree', 40, 3, ``, `[__T0.x-2,terrainH(__T0.x,__T0.z)+1.8,__T0.z+6.5]`, `[__T0.x-2.2,terrainH(__T0.x,__T0.z)+1.1,__T0.z]`);
  console.log('thrown at a tree:', await g.E(`hunters()[0].state+' '+(hunters()[0].how||hunters()[0].lastHow)`));
}
await g.close();
