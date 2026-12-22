// Close-up of the creature's face, its sight off and on, as a person sees it at night (eye glow check, owner message 67).
// Usage: node scripts/shots-mon-face.mjs [outDir]
import {boot} from './lib-gp.mjs';
const g = await boot({out: process.argv[2] || '.shots-mon-face', role: 'h', w: 800, h: 450, day: false, quality: process.env.Q || 'low', seed: 7});
await g.E(`window.__NOPOST=1;WX.force=0;WX.settle=1;0`);
for (const [eye, d] of [[0, 1.6], [1, 1.6], [1, 4]]) {
  await g.E(`(()=>{const me=G.me,m=monsters()[0];m.ai=null;me.ai=null;if(me.lt)me.lt.lit=1;const dir=norm([1,0,.3]);const o=[me.pos[0],0,me.pos[2]];m.pos=madd(o,dir,${d}+1.2);m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=atan2(-dir[0],-dir[2]);m.pow=1;m.eye=${eye};m.vel=[0,0,0];return 0})()`);
  await g.tick(3, 1 / 30);
  await g.E(`(()=>{const m=monsters()[0];m.eye=${eye};const W=m.rig.w,h=W.hea,f=m3v(W.Rh,[0,0,1]);const c=madd(add(h,[0,.05,0]),f,${d});CAMV.force=[c,norm(sub(h,c)),.32];return 0})()`);
  await g.tick(2, 1 / 30); await g.E(`monsters()[0].eye=${eye};0`); await g.tick(1, 1 / 30);
  await g.shot(`face-eye${eye}-${d}m`);
}
await g.close();
