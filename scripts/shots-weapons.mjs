// Frame sequences of every weapon and tool in a hunter's hands, to look at: the grip (axe edge leading, pitchfork tines
// forward, shotgun to the shoulder, torch upright), the swing in the aimed direction (level, down, up), the first-person
// view (at rest, looking down, using it), bare-handed punches, and fighting from the ground (a jab while crawling, a gun
// held up and fired lying knocked down).
// Resumable: shots already on disk are skipped, and if the page is killed (a loaded machine) it boots again and goes on.
// Frames between pictures run the simulation only; the last two before each picture are drawn (keeps it fast).
// Usage: QA_CANVAS=1 node scripts/shots-weapons.mjs [out=dir] [only=axe,fork,hands,ground] [tags=lvl,down,up] [fp=0|1] [tp=0|1] [w=640] [h=400] [fresh=1]
import {boot} from './lib-gp.mjs';
import {existsSync, rmSync} from 'node:fs';
import {resolve} from 'node:path';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', '').split(',').filter(Boolean), FP = arg('fp', '1') != '0', TP = arg('tp', '1') != '0';
const OUT = resolve(arg('out', '.shots-gp/weapons'));
if (arg('fresh', '') == '1') rmSync(OUT, {recursive: true, force: true});
const ITEMS = {axe: 'tool', fork: 'tool', stick: 'tool', bar: 'tool', shotgun: 'tool', revolver: 'tool', rifle: 'tool', rock: 'tool', knife: 'tool', hatchet: 'tool', machete: 'tool', spear: 'tool', bat: 'tool', shovel: 'tool', sledge: 'tool', pan: 'tool', torch: 'lt', flash: 'lt', hands: null, ground: null};
const want = k => !ONLY.length || ONLY.includes(k);
const have = n => existsSync(`${OUT}/${n}.png`);

let g;
async function start() {
  g = await boot({out: OUT, role: 'h', w: +arg('w', 640), h: +arg('h', 400), quality: arg('q', 'low')});
  /* a page killed for memory can leave a call hanging for ever: give up on any call after 4 minutes (and boot again) */
  for (const f of ['E', 'shot', 'logic', 'tick']) { const f0 = g[f].bind(g); g[f] = (...a) => Promise.race([f0(...a), new Promise((_, no) => setTimeout(() => no(Error('Target closed (no answer in 4 min)')), 240000))]) }
  await g.E(`window.__NOPOST=1;0`);
  /* the camera is placed by hand here, so the aim comes from IN.yaw/IN.pitch instead of the camera's ray */
  await g.E(`window.__ri=window.__ri||readInput;readInput=e=>{const I=__ri(e);if(CAMV.force){I.yaw=IN.yaw;I.pitch=IN.pitch;I.at=null}return I};0`);
  /* a flat open spot near the start, everybody else far away */
  await g.E(`(()=>{const m=G.me;let best=null,bs=1e9;for(let i=0;i<400;i++){const x=m.pos[0]+(i%20-10)*6,z=m.pos[2]+(floor(i/20)-10)*6;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<9)c++});const sl=abs(terrainH(x+5,z)-terrainH(x-5,z))+abs(terrainH(x,z+5)-terrainH(x,z-5));const s=c*3+sl*3+(propHit([x,terrainH(x,z)+1,z],6)?20:0)+(structAt(x,z)?50:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;
   for(const o of G.ents)if(o!==m){o.ai=null;o.pos=[best[0]+70+o.id*3,0,best[1]+70];o.pos[1]=terrainH(o.pos[0],o.pos[2]);o.vel=[0,0,0]}return best})()`);
}
const place = (k, sl, extra = '') => g.E(`(()=>{const m=G.me;setState(m,'ok');m.rig.rag=null;m.anim=null;m.cd=0;m.use=null;m.act=null;m.vel=[0,0,0];m.life=maxLife(m);m.dz=0;m.en=100;m.pos=[__O[0],0,__O[1]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=m.look=0;m.pitch=0;IN.yaw=0;IN.pitch=0;IN.d={};IN.e={};IN.rmb=0;IN.thw=0;IN.st=0;INM.prone=0;INM.st=0;INM.taps=[];m.prone=m.crouch=false;m.pr0=false;m.gdn=0;m.getup=0;FPV.lk=0;
 m.lt=null;m.tool=null;${sl == 'lt' ? `m.lt={id:G.nid++,k:'${k}',fuel:300,lit:1}` : sl == 'tool' ? `m.tool={id:G.nid++,k:'${k}'${k == 'shotgun' ? ',ammo:2' : k == 'revolver' ? ',ammo:6' : k == 'rifle' ? ',ammo:5' : ''}}` : ''};refreshHold(m);m.rig.first=1;CAMV.y=null;CAMV.bp=null;${extra};return 0})()`);
/* the camera at a point on the body from a side angle relative to the body's facing */
const cam = (yawOff, d, h = 1.25, fov = .42, pitch = -.08) => g.E(`(()=>{const m=G.me,y=m.yaw+${yawOff},t=add(m.pos,[0,${h},0]),D=norm([-sin(y),${pitch},-cos(y)]);CAMV.force=[madd(t,D,-${d}),D,${fov}];return 0})()`);
/* n frames: the simulation for all but the last two, which are drawn too (the camera's own smoothing settles) */
const adv = async n => { if (n > 2) await g.logic(n - 2); await g.tick(Math.min(n, 2)) };
const shot = async n => { if (!have(n)) await g.shot(n) };

async function weapon(k) {
  const sl = ITEMS[k], gun = k == 'shotgun' || k == 'revolver' || k == 'rifle';
  if (TP) {
    await g.E('S.fp=0;0');
    if (!have(`${k}-tp-rest-side`) || !have(`${k}-tp-rest-front`)) {
      await place(k, sl); await cam(-1.35, 2.6); await adv(20); await shot(`${k}-tp-rest-side`);
      await cam(-.5, 2.6); await adv(2); await shot(`${k}-tp-rest-front`);
    }
    /* the use: a gun aims and fires, the rest swing (level, pitched down, pitched up) */
    for (const [tag, pitch] of [['lvl', 0], ['down', -.45], ['up', .5]].filter(([t]) => !arg('tags', '') || arg('tags', '').split(',').includes(t))) {
      const names = gun ? [`${k}-tp-${tag}-aim`, `${k}-tp-${tag}-fire`] : [0, 1, 2, 3, 4, 5].map(i => `${k}-tp-${tag}-swing${i}`);
      if (names.every(have)) continue;
      await place(k, sl); await g.E(`IN.pitch=${pitch};0`); await cam(-1.45, 2.8); await adv(12);
      if (gun) { await g.E(`IN.rmb=1;0`); await adv(12); await shot(names[0]); await g.E(`IN.e.atk=1;0`); await adv(2); await shot(names[1]); await g.E(`IN.rmb=0;0`); continue }
      await g.E(`IN.e.atk=1;0`);
      for (let i = 0; i < 6; i++) { await adv(i ? 3 : 2); await shot(names[i]) }
    }
  }
  if (FP) {
    const names = [`${k}-fp-rest`, `${k}-fp-lookdown`, ...(gun ? [`${k}-fp-aim`, `${k}-fp-fire`] : [0, 1, 2, 3].map(i => `${k}-fp-swing${i}`))];
    if (names.every(have)) return;
    await g.E('S.fp=1;CAMV.force=null;0'); await place(k, sl); await adv(20);
    await shot(names[0]);
    await g.E(`IN.pitch=-1.1;0`); await adv(8); await shot(names[1]);
    await g.E(`IN.pitch=0;0`); await adv(6);
    if (gun) { await g.E(`IN.rmb=1;0`); await adv(12); await shot(names[2]); await g.E(`IN.e.atk=1;0`); await adv(2); await shot(names[3]); await g.E(`IN.rmb=0;0`) }
    else { await g.E(`IN.e.atk=1;0`); for (let i = 0; i < 4; i++) { await adv(3); await shot(names[2 + i]) } }
    await g.E('S.fp=0;0');
  }
}
/* bare hands: a combo of three punches, side view */
async function hands() {
  const names = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `hands-tp-punch${i}`);
  if (!names.every(have)) {
    await g.E('S.fp=0;0'); await place(null, null); await cam(-1.4, 2.6); await adv(12);
    for (let i = 0; i < 8; i++) { if (i % 3 == 0) await g.E(`IN.e.atk=1;0`); await adv(i % 3 == 0 ? 3 : 4); await shot(names[i]) }
  }
  const fp = [0, 1, 2, 3].map(i => `hands-fp-punch${i}`);
  if (!fp.every(have)) {
    await g.E('S.fp=1;CAMV.force=null;0'); await place(null, null); await adv(16);
    for (let i = 0; i < 4; i++) { if (i % 2 == 0) await g.E(`IN.e.atk=1;0`); await adv(3); await shot(fp[i]) }
    await g.E('S.fp=0;0');
  }
}
/* on the ground: a fork jabbed while crawling; the revolver and the shotgun held up and fired, knocked down */
async function ground() {
  await g.E('S.fp=0;0');
  for (const k of ['fork', 'axe']) {
    const names = [0, 1, 2, 3].map(i => `ground-${k}-crawl-jab${i}`);
    if (names.every(have)) continue;
    await place(k, 'tool', `setState(m,'crawl')`); await cam(-1.45, 2.6, .4, .42, -.12); await adv(20);
    await g.E(`IN.e.atk=1;0`);
    for (let i = 0; i < 4; i++) { await adv(i ? 3 : 2); await shot(names[i]) }
  }
  for (const k of ['revolver', 'shotgun']) {
    const names = [`ground-${k}-down-lying`, `ground-${k}-down-aim`, `ground-${k}-down-fire`];
    if (names.every(have)) continue;
    await place(k, 'tool', `fall(m,'trip')`); await adv(80);
    await cam(-1.5, 2.8, .4, .42, -.2); await adv(2); await shot(names[0]);
    await g.E(`(()=>{const m=G.me;IN.yaw=m.yaw;IN.pitch=.05;IN.rmb=1;return 0})()`); await adv(14); await shot(names[1]);
    await g.E(`IN.e.atk=1;0`); await adv(2); await shot(names[2]); await g.E(`IN.rmb=0;0`);
  }
}
for (let attempt = 0; attempt < 6; attempt++) {
  try {
    await start();
    for (const k of Object.keys(ITEMS)) {
      if (!want(k)) continue;
      if (k == 'hands') await hands(); else if (k == 'ground') await ground(); else await weapon(k);
    }
    break;
  } catch (e) {
    if (!/crashed|closed|Target/.test(e.message)) throw e;
    console.log('(the page was killed; booting again and going on)');
    try { await g.close() } catch (e2) {}
    await new Promise(r => setTimeout(r, 15000));
  }
}
await g.close();
