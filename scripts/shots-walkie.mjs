// Pictures of the walkie-talkie in the woods (src/js/39o-walkie.js): on two people, from your own eyes, and on the ground.
// Usage: node scripts/shots-walkie.mjs [out] [low|med|high]
import {boot} from './lib-gp.mjs';
const [, , out = '.shots-walkie', quality = 'med'] = process.argv;
const T = await boot({out, quality, w: 800, h: 500, day: false, seed: 11, pre: 'SET.max=4;SET.mon=1'}), {E, tick, camAt, shot} = T;
await E('WXN.force={r:0,w:.2,f:0,s:0,calm:0,shut:0,wet:0,hush:0,fl:0};0'); await T.logic(10);
await E(`document.head.append(Object.assign(document.createElement('style'),{textContent:'body>*:not(canvas){visibility:hidden!important}'}));0`);
await E(`{let B=null;for(let i=0;i<4000&&!B;i++){const a=i*2.4,r=40+i*.1,x=cos(a)*r,z=sin(a)*r;if(waterAt(x,z)!=null||structNear(x,z,16)||lootSlope(x,z)>.12)continue;const c=[x,0,z],d=[x,0,z];c[1]=d[1]=terrainH(x,z);collide(c,1.6);if(hypot(c[0]-d[0],c[2]-d[2])<.01)B=d}window.B0=B;
 for(const e of G.ents)if(e!==G.me){e.ai=null;e.pos=[180,terrainH(180,-160),-160]}const o=G.me;o.pos=[...B];o.vel=[0,0,0];o.look=o.yaw=IN.yaw=0;o.lt=null}window.DAY=1;0`);
/* (somebody else, standing still: your own body turns with the camera) */
await E(`{const e=window.P0=G.ents.find(e=>e!==G.me&&e.role!='m');e.ai=null;G.me.pos=[B0[0]+2.5,B0[1],B0[2]+3];G.me.pk.walkie=1}0`);
const hold = `{const e=P0;e.pos=[...B0];e.vel=[0,0,0];e.yaw=e.look=-.4;e.pitch=0;e.lt=null}0`;
for (const [n, ap] of [['man-shirt', {ol: 0, c1: 3}], ['woman-coat', {sx: 1, hair: 3, ol: 5, oc: 2, b: .4}], ['scarf-vest', {ol: 7, sc: 1, c1: 1}]]) {
  await E(`{const e=P0;e.ap=cleanAp({...AP0,...${JSON.stringify(ap)}});e.pk={walkie:1};refreshHold(e)}0`); for (let i = 0; i < 12; i++) { await E(hold); await T.logic(1) }
  await camAt('add(P0.pos,[0,1.3,0])', 0, 1.25, .5, -.05); for (let i = 0; i < 8; i++) { await E(hold); await tick(1) } await shot(n);
}
/* what you see of your own, looking level and down */
await E('CAMV.force=null;S.fp=true;IN.pitch=0'); await tick(5); await shot('own-level'); await E('IN.pitch=-.9'); await tick(5); await shot('own-down'); await E('S.fp=false;IN.pitch=0');
await E(`window.K0=[B0[0]-1.3,B0[1],B0[2]];K0[1]=terrainH(K0[0],K0[2])+.03;G.items.push({id:G.nid++,k:'walkie',p:[...K0],yaw:.7});0`);
await camAt('K0', .9, .6, .5, -.8); await tick(5); await shot('ground'); await camAt('K0', .9, 2.2, .6, -.6); await tick(3); await shot('ground-far');
if (T.errs && T.errs.length) console.log(T.errs.slice(0, 5)); await T.close?.(); process.exit(0);
