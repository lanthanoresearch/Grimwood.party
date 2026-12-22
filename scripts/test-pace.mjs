// How fast you go, and how aiming slows you (43b-pace), in Node without a browser:
// - the player's own prediction (72-netsync nsHunMove, nsMonMove) goes exactly as fast as the host's simulation
//   (40-sim hunterStep, monsterStep; 46c monHoldStep) in every stance, aiming or not, step by step;
// - aiming a gun or a throw is clearly slower than the same without it, standing, crouched, flat, crawling, and for the
//   creature; nobody runs while aiming, with run held or tapped on; a heavier thing slows a little more;
// - the change of speed is eased, never a snap; lowering the aim with run still held runs again.
// Usage: node scripts/test-pace.mjs [verbose=1]
import {bootNode} from './lib-node-game.mjs';
const V = process.argv.includes('verbose=1');
let oks = 0, fails = 0; const check = (ok, m) => { if (!ok || V) console.log((ok ? 'ok   ' : 'FAIL ') + m); ok ? oks++ : fails++ };
const SETUP = `(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<900;i++){const x=m.pos[0]+(i%30-15)*7,z=m.pos[2]+(floor(i/30)-15)*7;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<16)c++});let s=c*3;for(let a=0;a<8;a++)for(const r of [6,14])s+=abs(terrainH(x+sin(a)*r,z+cos(a)*r)-terrainH(x,z))*2;if(propHit&&0)s+=9;if(s<bs){bs=s;best=[x,terrainH(x,z),z]}}
 window.__spot=best;for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+90+o.id*4,0,best[2]+90];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}
 /* host and prediction side by side for sec seconds: J(t) gives the input */
 window.__go=(sec,set,J)=>{const m=G.me,dt=1/30;m.pos=[...__spot];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];m.wv=[0,0];m.ground=true;m.anim=null;m.act=m.use=null;m.cd=0;m.aq=0;m.en=100;m.tired=false;m.life=maxLife(m);m.dis=m.stum=m.bal=m.land=m.getup=m.gdn=m.jp=0;m.pr0=false;m.prone=m.crouch=false;m.tripT=99;m.tool=m.lt=null;m.limb=[1,1,1,1];m.yaw=m.look=0;m.lmb=1e9;m.stag=m.slow=0;m.seat=null;m.brb=null;setState(m,'ok');set(m);if(!m.mon)refreshHold(m);
  const p=Object.create(m);Object.assign(p,{pos:[...m.pos],vel:[0,0,0],wv:[0,0],ground:true,yaw:0,jp:0,getup:0,gdn:0,aq:0,pr0:m.pr0,charge:0,leapT:0,noLatch:0,turn:0,landed:0});
  const h=[],c=[];let sep=0;for(let i=0;i<sec/dt;i++){T0+=dt;const I={mx:0,mz:1,yaw:0,pitch:0,...J(i*dt)};NSY.mute=1;try{m.mon?nsMonMove(p,I,dt):nsHunMove(p,I,dt)}finally{NSY.mute=0}
   m.mon?monsterStep(m,I,dt):hunterStep(m,I,dt);m.en=max(m.en,60);h.push(hypot(m.vel[0],m.vel[2]));c.push(hypot(p.vel[0],p.vel[2]));sep=max(sep,hypot(m.pos[0]-p.pos[0],m.pos[2]-p.pos[2]))}
  return JSON.stringify({h,c,sep,run:h.length})};return 0})()`;
const end = a => a.slice(-15).reduce((x, y) => x + y, 0) / 15;
let g = await bootNode({role: 'h'}); await g.E(SETUP);
const go = async (sec, set, J) => JSON.parse(await g.E(`__go(${sec},m=>{${set}},t=>(${J}))`));
const tool = (k, am = 9) => `m.tool={id:G.nid++,k:'${k}',ammo:${am}};`;
const same = (r, n) => check(r.sep < .05 && r.h.every((v, i) => Math.abs(v - r.c[i]) < .06), `${n}: prediction goes as the host does (apart ${(r.sep * 100).toFixed(1)} cm)`);
const pairs = async (n, set, base, aimed, lo = .4, hi = .66) => {
  const a = await go(2.5, set, base), b = await go(2.5, set, aimed); same(a, n); same(b, n + ', aiming');
  const q = end(b.h) / end(a.h); check(q > lo && q < hi, `${n}: aiming goes at ${(q * 100).toFixed(0)}% (${end(b.h).toFixed(2)} of ${end(a.h).toFixed(2)} m/s)`); return end(b.h);
};
const sp = {};
for (const k of ['revolver', 'shotgun', 'rifle']) sp[k] = await pairs(k + ' walking', tool(k), '{}', '{aim:1}');
check(sp.revolver > sp.rifle && sp.revolver > sp.shotgun, `the light revolver is quicker on the aim than the long guns (${sp.revolver.toFixed(2)}, ${sp.shotgun.toFixed(2)}, ${sp.rifle.toFixed(2)})`);
await pairs('shotgun crouched', tool('shotgun'), '{stance:1}', '{stance:1,aim:1}');
await pairs('shotgun lying flat', tool('shotgun'), '{stance:2}', '{stance:2,aim:1}', .3, .7);
await pairs('revolver dragging along the ground', tool('revolver') + `setState(m,'crawl');m.limb=[1,1,0,1];`, '{}', '{aim:1}', .3, .75);
for (const k of ['rock', 'axe', 'sledge']) sp[k] = await pairs('aiming a throw: ' + k, tool(k, 0), '{}', '{aw:1}');
check(sp.rock > sp.axe && sp.axe >= sp.sledge, `a heavier throw is slower (${sp.rock.toFixed(2)}, ${sp.axe.toFixed(2)}, ${sp.sledge.toFixed(2)})`);
await pairs('aiming a throw, crouched', tool('rock', 0), '{stance:1}', '{stance:1,aw:1}');
/* running: aiming ends it, with run still held, and it is no quicker than aiming at a walk */
for (const [n, t, a] of [['gun', tool('shotgun'), 'aim'], ['throw', tool('rock', 0), 'aw']]) {
  const r = await go(2.5, t, `{run:1,${a}:1}`), w = await go(2.5, t, `{${a}:1}`); same(r, `${n} aimed with run held`);
  check(Math.abs(end(r.h) - end(w.h)) < .05, `${n} aimed: run held does not run (${end(r.h).toFixed(2)} m/s)`);
  const c = await go(6, t, `{run:1,${a}:t>2&&t<4?1:0}`); same(c, `run, aim a ${n}, lower it`);
  const v = i => c.h[Math.round(i * 30)]; check(v(1.9) > 3.5 && v(3.9) < 1.5 && v(5.9) > 3.5, `run, aim a ${n}, lower it: ${v(1.9).toFixed(1)}, ${v(3.9).toFixed(1)}, ${v(5.9).toFixed(1)} m/s`);
  const half = (v(1.9) + v(3.9)) / 2, t0 = c.h.findIndex((x, i) => i > 60 && x < half) / 30 - 2, dv = c.h.slice(1).map((x, i) => Math.abs(x - c.h[i])), step = Math.max(...dv.slice(58, 119));   // from just before the aim to its end
  check(t0 > .09 && t0 < .8 && step < 1, `slowing for a ${n} is eased (half way after ${t0.toFixed(2)} s, largest step ${step.toFixed(2)} m/s in 1/30 s)`); if (V) console.log(c.h.map(x => x.toFixed(1)).join(' '));
}
same(await go(3, tool('shotgun'), `{stance:t<1?0:t<2?2:0}`), 'lying down and getting up again');
same(await go(2, tool('shotgun', 0), `{aim:1}`), 'an empty gun');
{ const r = await go(2, tool('shotgun', 0), `{aim:1,run:1}`); check(end(r.h) > 3.5, 'an empty gun does not aim, so it does not slow you'); }
await g.close();
/* the creature */
g = await bootNode({role: 'm'}); await g.E(SETUP);
/* now and then chance has a word in a gallop (a clipped trunk, a slip): that is the host's, so it gets three goes */
{ let r; for (let i = 0; i < 3 && !(r && r.sep < .05); i++) r = await go(2.5, '', '{run:1}'); same(r, 'creature galloping') }
await pairs('creature aiming a throw', tool('rock', 0), '{}', '{aw:1}', .5, .7);
{ const r = await go(2.5, tool('rock', 0), '{run:1,aw:1}'), w = await go(2.5, tool('rock', 0), '{aw:1}'); same(r, 'creature aiming with run held'); check(Math.abs(end(r.h) - end(w.h)) < .1, `creature aiming a throw does not gallop (${end(r.h).toFixed(2)})`); }
{ const q = JSON.parse(await g.E(`(()=>{const m=G.me;m.tool=null;m.state='hold';m.stag=0;const r=[holdPace(m,{}),holdPace(m,{aw:1}),holdPace(m,{run:1}),holdPace(m,{run:1,aw:1})];m.state='ok';return JSON.stringify(r)})()`)); check(q[1] < q[0] * .7 && q[3] == q[1] && q[2] > q[0], `creature with someone in its hands, aiming to throw them: ${q.map(x => x.toFixed(2))}`); }
await g.close();
console.log(`${oks} ok, ${fails} failed`); process.exitCode = fails ? 1 : 0;
