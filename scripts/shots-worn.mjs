// Pictures of worn gear in a real night (docs/work/worn-gear.md): your own gear in your own eyes and over the shoulder,
// right and left handed, and frame sequences of the creature tearing it off.
// node scripts/shots-worn.mjs [out=.shots-worn] [only=fp,back,front,smash,grab,hunter] [q=med] [w=640] [h=400]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'fp,back,smash,grab').split(',');
const g = await boot({out: arg('out', '.shots-worn'), role: 'h', w: +arg('w', 640), h: +arg('h', 400), day: true, quality: arg('q', 'med'), seed: 11}), {E, tick, shot} = g;
await E(`window.__m=G.ents.find(e=>e.mon);__m.ai=null;window.__h=G.me;window.__home=[...__h.pos];for(const e of G.ents)if(e!==__h&&e!==__m){e.pos=[e.pos[0]+150,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai=null}G.t=G.len*.3;
 window.__kit=(lh,o='')=>{const h=__h;h.ap=cleanAp({...h.ap,lh,ol:0,hat:0,f:0,sc:0});h.name='Robin';Object.assign(h,{state:'ok',life:maxLife(h),pk:{med:2,tq:2,rv:20,sg:7},back:{id:G.nid++,k:'shotgun',ammo:2},helm:{id:G.nid++,k:'helm'},nvg:null,tool:null,lt:null,gt:0,gl:null,anim:null,vel:[0,0,0],pos:[...__home],yaw:0,look:0,wound:[0,0,0,0],limb:[1,1,1,1],brk:[0,0,0,0],dz:0,bal:0});h.pos[1]=terrainH(h.pos[0],h.pos[2]);h.rig.first=1;h.rig.rag=null;IN.yaw=0;IN.pitch=0;refreshHold(h)};
 window.__far=()=>{__m.pos=[__home[0]+90,0,__home[2]];__m.pos[1]=terrainH(__m.pos[0],__m.pos[2])};
 window.__cam=(y,d,h=1.1,f=.6)=>{const t=add(__home,[0,h,0]),D=norm([-sin(y),-.16,-cos(y)]);CAMV.force=[madd(t,D,-d),D,f]};__far();0`);
if (only.includes('fp')) for (const lh of [0, 1]) for (const [n, set, pitch, fp] of [
  ['down', '', -1.15, true], ['revolver-torch', `__h.lt={id:3,k:'torch',lit:1,fuel:TORCH_T};__h.tool={id:4,k:'revolver',ammo:3}`, -.1, true], ['fork', `__h.tool={id:4,k:'fork'}`, -.1, true], ['shotgun', `__h.back=null;__h.tool={id:4,k:'shotgun',ammo:2}`, -.1, true], ['third', `__h.tool={id:4,k:'axe'}`, -.05, false]]) {
  await E(`CAMV.force=null;S.fp=${fp};__kit(${lh});${set};refreshHold(__h);IN.pitch=${pitch};0`); await tick(14); await shot(`${fp ? 'fp-' : ''}${n}-${lh ? 'left' : 'right'}`);
}
/* the blows: on someone else, by a campsite where the ground is clear, seen from the side */
await E(`S.fp=false;window.__NOPOST=1;document.getElementById('hud').style.opacity=0;window.__v=__h;(()=>{const r=REGL.find(r=>r.t=='camp')||REGL[0];let b=[r.x??r.p[0],r.z??r.p[2]],bs=9;for(let i=0;i<400;i++){const a=i*2.4,d=6+i*.05,x=b[0]+sin(a)*d,z=b[1]+cos(a)*d;let n=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<5)n++});const s=n+hypot(terrainH(x+2,z)-terrainH(x-2,z),terrainH(x,z+2)-terrainH(x,z-2))*2;if(s<bs){bs=s;__home=[x,0,z]}}__home[1]=terrainH(__home[0],__home[2]);const o=G.ents.find(e=>!e.mon&&e!==G.me);G.me.pos=add(__home,[30,0,0]);G.me.pos[1]=terrainH(G.me.pos[0],G.me.pos[2]);__h=o})();0`);
/* a blow: the creature stands where it would and strikes; a picture every few frames */
const seq = async (name, set, frames, step) => { await E(set); let i = 0; for (const f of frames) { await E(`for(let i=${i};i<${f};i++){T0+=1/60;__aim();logic(1/60);${step || ''}}0`); i = f; await tick(1, 1 / 600); await shot(`${name}-${String(f).padStart(3, '0')}`) } console.log(name, await E(`JSON.stringify({back:!!__h.back,helm:!!__h.helm,pk:__h.pk,gt:__h.gt,items:G.items.filter(i=>i.rip||dist(i.p,__h.pos)<9).map(i=>i.k+(i.n||'')),st:__h.state})`)) };
const mon = (dx, dz, yaw) => `__m.pos=[__home[0]+${dx},0,__home[2]+${dz}];__m.pos[1]=terrainH(__m.pos[0],__m.pos[2]);__m.yaw=__m.look=${yaw};__m.vel=[0,0,0];__m.state='ok';__m.anim=null;__m.rig.first=1;`;
const hit = (how, dmg, dir, kn, f) => `if(i==${f}){const r=Math.random;monHitH(__m,__h,${dmg},${dir},${kn},'${how}',add(__h.pos,[0,1.3,0]))}`;
if (only.includes('back')) await seq('swipe-back', `__kit(0);__h.gl={back:1,med0:1};${mon(0, -2.1, 0)}__cam(1.75,3.5);__m.anim={n:'claw',t:0,len:.9,v:1,arm:0,dir:1,tg:__h.id,rt:0,hits:[__h.id,__h]};0`, [6, 14, 17, 20, 24, 30, 42, 70, 130], hit('claw', 24, '[.3,0,.95]', .8, 14));
if (only.includes('smash')) await seq('smash-head', `__kit(1);__h.gl={helm:1};${mon(0, 2.2, 'PI')}__cam(1.3,3.5);__m.anim={n:'claw',t:0,len:.9,v:3,arm:1,dir:1,tg:__h.id,rt:0,hits:[__h.id,__h]};0`, [8, 16, 20, 25, 32, 50, 110], hit('smash', 30, '[.25,-.3,-.9]', 1, 14));
if (only.includes('grab')) await seq('grab-pouch', `__kit(0);__h.gl={am:1,med1:1};${mon(0, 1.9, 'PI')}__cam(1.0,3.4);0`, [2, 8, 12, 17, 24, 40, 80], `if(i==4)monSeize(__m,__h);`);
await g.close();
