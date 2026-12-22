// People in the clothes they can wear, in the game's own renderer, moving: for looking at (docs/work/gear.md, owner
// message 104: skin never comes through clothes, plain underclothes under everything).
// Each look goes through standing, running, crouching, crawling, swimming and lying dead, seen from two sides.
// Usage: node scripts/shots-garments.mjs [outDir] [only=look,...] [poses=stand,run,...] [w=..] [h=..] [fov=.2 (closer)]
import {writeFileSync} from 'node:fs';
import {boot} from './lib-gp.mjs';
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const only = arg('only').split(',').filter(Boolean), poseOnly = arg('poses').split(',').filter(Boolean);
const out = process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-garments';
const g = await boot({out, role: 'h', w: +(arg('w') || 420), h: +(arg('h') || 420), day: true, quality: 'low', seed: 7});
const {E} = g;
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud,#gear').forEach(x=>x.style.visibility='hidden');window.__KITLAZY=0;0`);
const looks = {
  under: 'sx:1,b:0,ol:0,sc:0,hat:0,f:0', underman: 'sx:0,b:0,ol:0,sc:0,hat:0,f:0',
  poncho: 'sx:0,b:0,ol:1,sc:1,hat:1,f:0', ghillie: 'sx:0,b:0,ol:2,sc:1,hat:0,f:0', hunting: 'sx:1,b:0,ol:3,sc:1,hat:2,f:0',
  shell: 'sx:0,b:1,ol:4,sc:0,hat:3,f:2', coat: 'sx:1,b:1,ol:5,sc:1,hat:5,f:0', cloak: 'sx:0,b:-1,ol:6,sc:0,hat:4,f:3', vest: 'sx:1,b:-1,ol:7,sc:0,hat:6,f:9',
};
/* everyone else out of the way; the person put back on their feet at the same place before each pose */
await E(`window.__home=[...G.me.pos];for(const e of G.ents)if(e!==G.me){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
window.__fresh=()=>{const h=G.me;Object.assign(h,{state:'ok',frozen:0,deadT:0,st:0,life:maxLife(h),vel:[0,0,0],ground:true,crouch:0,prone:false,wsw:0,aim:false,kst:0,by:null,use:null,act:null,seat:null,limb:[1,1,1,1],cut:[0,0,0,0],wound:[0,0,0,0],torn:null});h.lt=null;h.tool=null;h.pos=[...__home];h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.rig=new Rig(false);h.rig.first=1;h.anim=null;WB.fake=null;IN.yaw=0;IN.pitch=-.1;IN.st=0;INM.prone=0;INM.taps=[];IN.d={};refreshHold(h)};
window.__go=(d,n)=>{for(let i=0;i<n;i++){IN.d=d;__aim();T0+=1/30;logic(1/30)}};0`);
const poses = {
  stand: `__go({},40)`, run: `__go({},10);__go({fwd:1,run:1},26)`, crouch: `__go({},10);__go({crouch:1},30);__go({crouch:1,fwd:1},10)`,
  crawl: `IN.st=2;__go({},60);__go({fwd:1},22)`, swim: `WB.fake=(x,z)=>{const b=terrainH(x,z);return{L:b+1.6,b,d:1.6,vx:0,vz:0,spd:0,turb:0,kind:'pool'}};__go({},50);__go({fwd:1},20)`,
  dead: `__go({fwd:1,run:1},20);G.me.state='dead';G.me.deadAt=G.t;G.me.life=0;__go({},60)`,
};
for (const [ln, ap] of Object.entries(looks)) {
  if (only.length && !only.includes(ln)) continue;
  for (const [pn, js] of Object.entries(poses)) {
    if (poseOnly.length && !poseOnly.includes(pn)) continue;
    await E(`G.me.ap=cleanAp({...G.me.ap,${ap}});G.me.ap.sx=${/sx:1/.test(ap) ? 1 : 0};__fresh();${js};0`);
    for (const [vn, yaw, pitch] of [['a', .5, -.12], ['b', 3.7, -.3]]) {
      await E(`(()=>{const h=G.me,B=h.rig.W&&h.rig.W.pel,t=B?add(B,[0,${pn == 'stand' || pn == 'run' ? .02 : .05},0]):add(h.pos,[0,.9,0]),D=norm([-Math.sin(${yaw}),${pitch},-Math.cos(${yaw})]);CAMV.force=[madd(t,D,-3.1),D,${+(arg('fov') || .4)}];FP=0;return 0})()`).catch(async () => {});
      /* read straight from the game's canvas, in the same breath as it is drawn: a page screenshot can stall for minutes */
      const u = await E(`(()=>{window.__NOPOST=1;paused=true;tick(1/1000);tick(1/1000);const u=$('c').toDataURL('image/png');paused=false;return u})()`);
      writeFileSync(`${g.out}/${ln}-${pn}-${vn}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log('shot', ln, pn, vn);
    }
  }
}
await g.close();
