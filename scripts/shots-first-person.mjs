// First person, every body state, to look at: is the view where a head can look, and is it never blocked by your own
// body, arms, held thing, hair, hood (or the creature's own snout and arms)? Looking down shows the torso and legs.
// Prints the view direction against the head's facing for the "try to look behind" shots (must stay within the limit).
// Usage: node scripts/shots-first-person.mjs [role=h|m] [out=dir] [only=name,name] [w=640] [h=400] [resume=1]
import {boot} from './lib-gp.mjs';
import {existsSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const R = arg('role', 'h'), ONLY = arg('only', '').split(',').filter(Boolean);
const g = await boot({out: arg('out', '.shots-gp/first-person-' + R), role: R, w: +arg('w', 640), h: +arg('h', 400), day: true});
await g.E(`window.__NOPOST=1;S.fp=true;CAMV.force=null;0`);
/* an open spot, the others out of the way (a hunter or the creature is brought back for the scenes that need one) */
await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<300;i++){const x=m.pos[0]+(i%15-7)*7,z=m.pos[2]+(floor(i/15)-10)*7;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<5)c++});const sl=abs(terrainH(x+4,z)-terrainH(x-4,z))+abs(terrainH(x,z+4)-terrainH(x,z-4));const s=c*4+sl*3+(structAt(x,z)?50:0)+(propHit([x,terrainH(x,z)+1,z],4)?20:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+70+o.id*3,0,best[1]+70];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}return best})()`);
const reset = (k = null, sl = 'tool') => g.E(`(()=>{const m=G.me;setState(m,'ok');m.rig.rag=null;m.anim=null;m.cd=0;m.use=null;m.act=null;m.vel=[0,0,0];m.life=maxLife(m);m.dz=0;m.daze=0;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;IN.yaw=0;IN.pitch=-.05;IN.d={};IN.e={};IN.st=0;IN.rmb=0;INM.prone=0;INM.st=0;INM.taps=[];m.prone=m.crouch=false;m.pr0=false;m.gdn=0;m.getup=0;FPV.lk=0;
 ${R == 'h' ? `m.lt=null;m.tool=null;${k ? (sl == 'lt' ? `m.lt={id:G.nid++,k:'${k}',fuel:300,lit:1}` : `m.tool={id:G.nid++,k:'${k}'${k == 'shotgun' ? ',ammo:2' : ''}}`) : ''};refreshHold(m);` : ''}m.rig.first=1;CAMV.y=null;CAMV.bp=null;return 0})()`);
/* how far the view is turned from where the head faces (deg) */
const off = () => g.E(`(()=>{const P=G.me.rig.w,f=norm(m3v(P.Rh,[0,0,1])),D=CAMV.D;return [acos(clamp(dot(f,D),-1,1))*57.3, IN.yaw*57.3, G.me.yaw*57.3]})()`);
/* resume=1: skip the shots already taken (a run cut short by the machine running out of memory picks up from there) */
const RES = arg('resume', '') == '1';
const want = n => (!ONLY.length || ONLY.includes(n)) && !(RES && existsSync(`${g.out}/${n}.png`));
const S = async (name, setup, frames = 10, after = '') => {
  if (!want(name)) return;
  await g.E(`(()=>{${setup};return 0})()`); await g.tick(frames);
  if (after) { await g.E(`(()=>{${after};return 0})()`); await g.tick(4) }
  const o = await off(); console.log(name, 'view vs head', o[0].toFixed(0), 'deg; view yaw', o[1].toFixed(0), 'body yaw', o[2].toFixed(0));
  await g.shot(name);
};
if (R == 'h') {
  for (const [k, sl] of [[null], ['shotgun'], ['axe'], ['fork'], ['torch', 'lt'], ['flash', 'lt']]) {
    const n = k || 'hands';
    await reset(k, sl); await S(`${n}-ahead`, ``, 12);
    await reset(k, sl); await S(`${n}-down`, `IN.pitch=-1.25`, 10);
    await reset(k, sl); await S(`${n}-run-down`, `IN.pitch=-1.0;IN.d.fwd=1;IN.d.run=1`, 24);
    await reset(k, sl); await S(`${n}-run-ahead`, `IN.pitch=-.1;IN.d.fwd=1;IN.d.run=1`, 24);
  }
  await reset('shotgun'); await S('shotgun-aim', `IN.rmb=1`, 14);
  await reset('axe'); await S('axe-swing', `IN.e.atk=1`, 7);
  await reset(); await S('crouch-down', `IN.st=1;IN.pitch=-1.2`, 16);
  await reset(); await S('prone-ahead', `IN.st=2;IN.pitch=0`, 30);
  await reset(); await S('prone-try-up', `IN.st=2;IN.pitch=0`, 30, `look(0,-900,.0021)`);
  await reset(); await S('prone-try-behind', `IN.st=2`, 30, `look(-1300,0,.0021)`);
  await reset(); await S('prone-down', `IN.st=2;IN.pitch=-1.2`, 30);
  await reset(); await S('crawl-ahead', `setState(G.me,'crawl');IN.pitch=-.1`, 20);
  await reset(); await S('crawl-try-behind', `setState(G.me,'crawl')`, 20, `look(-1400,0,.0021)`);
  await reset(); await S('down-0.4s', `fall(G.me,'trip')`, 12);
  await reset(); await S('down-1.5s', `fall(G.me,'trip')`, 45);
  await reset(); await S('down-try-behind', `fall(G.me,'trip')`, 45, `look(-1400,300,.0021)`);
  await reset(); await S('down-knocked-back', `G.me.fallK=[0,.4,-2.2];setState(G.me,'down');G.me.deadDir=-1`, 45);
  /* in the creature's fist */
  await reset(); await S('held', `const m=G.me,M=monsters()[0];M.ai=null;M.pos=[m.pos[0],m.pos[1],m.pos[2]+1.4];M.yaw=PI;M.state='ok';M.vic=m.id;m.by=M.id;M.kv=1;M.fatal=false;setState(M,'kill');M.anim={n:'kill',t:0,len:3.7,sp:1};M.vel=[0,0,0];setState(m,'held');m.deadDir=-1;M.kp=[...m.pos]`, 28);
  await reset(); await S('held-try-behind', `const m=G.me,M=monsters()[0];M.ai=null;M.pos=[m.pos[0],m.pos[1],m.pos[2]+1.4];M.yaw=PI;M.state='ok';M.vic=m.id;m.by=M.id;M.kv=1;M.fatal=false;setState(M,'kill');M.anim={n:'kill',t:0,len:3.7,sp:1};M.vel=[0,0,0];setState(m,'held');m.deadDir=-1;M.kp=[...m.pos]`, 22, `look(-1400,0,.0021)`);
} else {
  await reset(); await S('mon-ahead', `IN.pitch=-.05`, 12);
  await reset(); await S('mon-down', `IN.pitch=-1.2`, 12);
  await reset(); await S('mon-run-ahead', `IN.pitch=-.1;IN.d.fwd=1;IN.d.run=1`, 30);
  await reset(); await S('mon-run-down', `IN.pitch=-1.0;IN.d.fwd=1;IN.d.run=1`, 30);
  await reset(); await S('mon-walk-back', `IN.pitch=-.3;IN.d.back=1`, 30);
  await reset(); await S('mon-turn-behind', `IN.pitch=-.1`, 10, `look(-1400,0,.0021)`);
  await reset(); await S('mon-claw', `IN.pitch=-.2;IN.e.atk=1`, 6);
  await reset(); await S('mon-crouch-down', `IN.pitch=-1.1;IN.cr=1`, 20);
}
await g.close();
