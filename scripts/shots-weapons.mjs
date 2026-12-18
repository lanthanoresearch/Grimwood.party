// Frame sequences of every weapon and tool in a hunter's hands, to look at: the grip (axe edge leading, pitchfork tines
// forward, shotgun to the shoulder, torch upright), the swing in the aimed direction, and the first-person view.
// Usage: node scripts/shots-weapons.mjs [out=dir] [only=axe,fork] [fp=0|1] [tp=0|1] [w=800] [h=500]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', '').split(',').filter(Boolean), FP = arg('fp', '1') != '0', TP = arg('tp', '1') != '0';
const g = await boot({out: arg('out', '.shots-gp/weapons'), role: 'h', w: +arg('w', 800), h: +arg('h', 500), quality: arg('q', 'low')});
await g.E(`window.__NOPOST=1;0`);
/* the camera is placed by hand here, so the aim comes from IN.yaw/IN.pitch instead of the camera's ray */
await g.E(`window.__ri=window.__ri||readInput;readInput=e=>{const I=__ri(e);if(CAMV.force){I.yaw=IN.yaw;I.pitch=IN.pitch}return I};0`);
/* a flat open spot near the start, everybody else far away */
await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(i%20-10)*6,z=m.pos[2]+(floor(i/20)-10)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<9)c++});const sl=abs(terrainH(x+5,z)-terrainH(x-5,z))+abs(terrainH(x,z+5)-terrainH(x,z-5));const s=c*3+sl*3+(propHit([x,terrainH(x,z)+1,z],6)?20:0)+(structAt(x,z)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
 for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+70+o.id*3,0,best[1]+70];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}return best})()`);
const ITEMS = {axe: 'tool', fork: 'tool', stick: 'tool', bar: 'tool', shotgun: 'tool', revolver: 'tool', rock: 'tool', torch: 'lt', flash: 'lt'};
const place = (k, sl) => g.E(`(()=>{const m=G.me;setState(m,'ok');m.anim=null;m.cd=0;m.use=null;m.act=null;m.vel=[0,0,0];m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;m.pitch=0;IN.yaw=0;IN.pitch=0;IN.d={};IN.e={};IN.rmb=0;IN.thw=0;
 m.lt=null;m.tool=null;${sl == 'lt' ? `m.lt={id:G.nid++,k:'${k}',fuel:300,lit:1}` : `m.tool={id:G.nid++,k:'${k}'${k == 'shotgun' ? ',ammo:2' : k == 'revolver' ? ',ammo:6' : ''}}`};refreshHold(m);m.rig.first=1;return 0})()`);
/* the camera at a point on the body (pelvis/chest...) from a side angle relative to the body's facing */
const cam = (yawOff, d, h = 1.25, fov = .42, pitch = -.08) => g.E(`(()=>{const m=G.me,y=m.yaw+${yawOff},t=add(m.pos,[0,${h},0]),D=norm([-sin(y),${pitch},-cos(y)]);CAMV.force=[madd(t,D,-${d}),D,${fov}];return 0})()`);
const tick = (n, dt = 1 / 30) => g.tick(n, dt);
for (const k of Object.keys(ITEMS)) {
  if (ONLY.length && !ONLY.includes(k)) continue;
  const sl = ITEMS[k], gun = k == 'shotgun' || k == 'revolver';
  if (TP) {
    await g.E('S.fp=0;0'); await place(k, sl); await cam(-1.35, 2.6); await tick(20);
    await g.shot(`${k}-tp-rest-side`);
    await cam(-.5, 2.6); await tick(2); await g.shot(`${k}-tp-rest-front`);
    /* the use: a gun aims and fires, the rest swing (pitched down a little, then up) */
    for (const [tag, pitch] of [['lvl', 0], ['down', -.45], ['up', .5]]) {
      await place(k, sl); await g.E(`IN.pitch=${pitch};0`); await cam(-1.45, 2.8); await tick(12);
      if (gun) { await g.E(`IN.rmb=1;0`); await tick(10); await g.shot(`${k}-tp-${tag}-aim`); await g.E(`IN.e.atk=1;0`); await tick(1); await g.shot(`${k}-tp-${tag}-fire`); await g.E(`IN.rmb=0;0`); continue }
      await g.E(`IN.e.atk=1;0`);
      for (let i = 0; i < 6; i++) { await tick(i ? 3 : 2); await g.shot(`${k}-tp-${tag}-swing${i}`) }
    }
  }
  if (FP) {
    await g.E('S.fp=1;CAMV.force=null;0'); await place(k, sl); await tick(20);
    await g.shot(`${k}-fp-rest`);
    await g.E(`IN.pitch=-1.1;0`); await tick(8); await g.shot(`${k}-fp-lookdown`);
    await g.E(`IN.pitch=0;0`); await tick(6);
    if (gun) { await g.E(`IN.rmb=1;0`); await tick(10); await g.shot(`${k}-fp-aim`); await g.E(`IN.e.atk=1;0`); await tick(1); await g.shot(`${k}-fp-fire`); await g.E(`IN.rmb=0;0`) }
    else { await g.E(`IN.e.atk=1;0`); for (let i = 0; i < 4; i++) { await tick(3); await g.shot(`${k}-fp-swing${i}`) } }
    await g.E('S.fp=0;0');
  }
}
await g.close();
