// What you see of yourself and your things in first person: looking down at your own belt and tags, kneeling over a body
// or a wounded friend, putting the gun on your back and taking it off again, both hands.
// node scripts/shots-own-gear.mjs [only=down,loot,treat,stow,read] [out=.shots-own-gear] [w=640] [h=360] [lh=0] [day=1]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'down,loot,treat,stow,read').split(','), lh = +arg('lh', '0');
const g = await boot({out: arg('out', '.shots-own-gear'), role: 'h', w: +arg('w', 640), h: +arg('h', 360), day: !!+arg('day', '1'), quality: arg('q', 'med'), seed: 31}), {E, logic, shot} = g, tick = async n => { for (let i = 0; i < n; i += 3) { if (n - i > 1) await logic(min(2, n - i - 1)); await g.tick(1) } }, min = Math.min, bad = [], need = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad.push(t) };
await E(`CAMV.force=null;S.tut=1;S.fp=true;S.ctxHints=false;G.t=G.len*.3;window.__o=G.ents.find(e=>!e.mon&&e!==G.me);for(const e of G.ents)if(e!==G.me){e.ai=null;if(e!==__o){e.pos=[e.pos[0]+140,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2])}}
 G.me.ap=cleanAp({...G.me.ap,lh:${lh},ol:0,hat:0,f:0,sc:0});G.me.name='LanTHANZero';__o.ap=cleanAp({...__o.ap,ol:3,sc:0,hat:0,f:0,lh:0});__o.name='Bartholomew J';
 window.__kit=(h,o)=>{Object.assign(h,{pk:{med:2,tq:2,rv:20,sg:7},back:{id:G.nid++,k:'shotgun',ammo:2},helm:null,nvg:null,tool:null,lt:null,gt:0,use:null,act:null},o||{});refreshHold(h)};
 window.__open=(()=>{let b=0,bs=1e9;for(let i=0;i<500;i++){const a=i*2.4,d=4+i*.1,x=G.me.pos[0]+sin(a)*d,z=G.me.pos[2]+cos(a)*d;let n=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<5)n++});if(wAt&&0)n++;const s=n+hypot(terrainH(x+2,z)-terrainH(x-2,z),terrainH(x,z+2)-terrainH(x,z-2))*2;if(s<bs){bs=s;b=[x,terrainH(x,z),z]}}return b})();
 window.__at=(e,p)=>{e.pos=[p[0],terrainH(p[0],p[2]),p[2]];e.vel=[0,0,0];CAMV.bp=null;CAMV.y=null};
 window.__light=()=>({id:777,k:'torch',fuel:TORCH_T,lit:1});IN.yaw=PI/2;0`.replace('if(wAt&&0)n++;', ''));
/* the nearest your own trunk (chest and collar bones, not the arms) comes to the eye, and whether the eye is ahead of it */
const eye = () => E(`(()=>{const e=G.me,W=e.rig.w,v=sub(CAMV.pos,W.che),n=norm(sub(boneTo(e.rig.B,2,[0,1.3,1]),boneTo(e.rig.B,2,[0,1.3,0])));return [dot(v,n),len(v),e.rig.kn||0].map(x=>+x.toFixed(2)).join()})()`);
if (only.includes('down')) { await E(`__at(G.me,__open);__at(__o,[__open[0]+60,0,__open[2]]);__kit(G.me,{lt:__light()});0`); for (const p of [-.6, -1.15, -1.5]) { await E(`IN.pitch=${p};0`); await tick(22); await shot('down' + p) } }
if (only.includes('stow')) {
  await E(`__at(G.me,__open);__at(__o,[__open[0]+60,0,__open[2]]);__kit(G.me);G.me.tool=G.me.back;G.me.back=null;refreshHold(G.me);IN.pitch=-.1;0`); await tick(20);
  const near = []; const seq = async (n, k) => { for (let i = 1; i <= k; i++) { await tick(3); near.push(await E(`(()=>{const P=[];heldProps(G.me,P);const q=P.find(p=>p.m=='shotgun');if(!q)return 9;let m=9;for(let z=-.36;z<.75;z+=.05){const p=add(q.p,qRot(q.q,[0,0,z])),v=sub(p,CAMV.pos);if(dot(v,CAMV.D)>0)m=min(m,len(v))}return m})()`)); await shot(n + i) } };
  await seq('stow-0-', 1); await E(`G.me.back=G.me.tool;G.me.tool=null;refreshHold(G.me);0`); await seq('stow-', 8); await E(`G.me.tool=G.me.back;G.me.back=null;refreshHold(G.me);0`); await seq('draw-', 8);
  console.log('  the gun, how near the eye:', near.map(x => x.toFixed(2)).join(' ')); need(Math.min(...near) > near[0] - .03, 'on its way to your back the gun never comes across your eyes');
}
if (only.includes('treat')) {
  await E(`__kit(G.me,{lt:__light()});__kit(__o);__at(G.me,__open);__at(__o,[__open[0]+1.1,0,__open[2]]);__o.yaw=__o.look=-PI/2;__o.wound=[0,0,.8,0];__o.bleed=[0,0,1,0];IN.yaw=PI/2;IN.pitch=-.7;0`); await tick(12); console.log('  prompt', await E(`(()=>{const x=interact(G.me);return x&&x.s})()`));
  await E('IN.d={act:1};0'); for (let i = 1; i <= 5; i++) { await tick(6); await shot('treat-' + i); console.log('  ', await eye()) } await E('IN.d={};__o.wound=[0,0,0,0];0'); await tick(20);
}
if (only.includes('loot') || only.includes('read')) {
  await E(`__kit(__o);__o.back=null;__kit(G.me,{pk:{med:0,tq:0,rv:0,sg:0},back:null,lt:__light()});__at(G.me,[__open[0]-3,0,__open[2]]);__at(__o,__open);__o.yaw=__o.look=-PI/2;__o.wound=[0,0,0,0];__o.state='dead';__o.life=0;__o.deadT=0;__o.deadAt=G.t;__o.fallK=[0,.3,-1.4];0`); await tick(90);
  await E(`{const c=__o._nk?__o._nk.p:__o.rig.w.che;__at(G.me,[c[0]-.95,0,c[2]])};IN.yaw=PI/2;IN.pitch=-.95;0`); await tick(50);
  for (const fp of only.includes('read') ? [1, 0] : []) { await E(`S.fp=${!!fp};{const c=__o._nk.p,e=add(G.me.pos,[0,${fp ? 1.6 : 1.9},0]);IN.pitch=${fp ? 'atan2(c[1]-e[1],hypot(c[0]-e[0],c[2]-e[2]))' : '-.42'}};0`); await tick(45); await shot('read-' + (fp ? '1p' : '3p')); need(await E('__o._nk.see>.9'), 'looked at from close by, the tag of the dead comes up') }
  await E('S.fp=true;IN.pitch=-.95;0'); await tick(14);
  await E('IN.d={act:1};0'); for (let i = 1; i <= 6; i++) { await tick(4); await shot('loot-' + i); console.log('  ', await eye(), await E('__o._nk.see')) } await E('IN.d={};0');
}
await g.close(); if (bad.length) { console.error('FAILED: ' + bad.join('; ')); process.exit(1) } console.log('own gear ok');
