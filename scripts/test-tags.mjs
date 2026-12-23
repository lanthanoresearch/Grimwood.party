// The names people wear, in a real night (docs/work/names.md section 1): the tag on the chest and on the chain by torch
// light, and a dead person's tag that turns to you when you stand close and look at it.
// node scripts/test-tags.mjs [out=.shots-tags] [q=med] [w=960] [h=540] [ol=0] [fp]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await boot({out: arg('out', '.shots-tags'), role: 'h', w: +arg('w', 960), h: +arg('h', 540), day: false, quality: arg('q', 'med'), seed: 11});
const {E, logic, shot} = g, tick = async n => { for (let i = 0; i < n; i += 3) { await logic(2); await g.tick(1) } } /* (two steps in three are not drawn) */, bad = [], need = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad.push(t) };
await E(`window.__NOPOST=0;CAMV.force=null;G.t=G.len*.3;S.fp=false;window.__o=G.ents.find(e=>!e.mon&&e!==G.me);for(const e of G.ents)if(e!==G.me&&e!==__o){e.pos=[e.pos[0]+140,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2])}
  __o.ap=cleanAp({...__o.ap,ol:${arg('ol', '0')},sc:0,hat:0,f:0});__o.name='Bartholomew J';__o.ai=null;G.me.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};G.me.tool=null;refreshHold(G.me);window.__d=2.2;
  window.__put=()=>{const m=G.me,y=IN.yaw;if(__o.state!='dead'){__o.pos=[m.pos[0]+sin(y)*__d,0,m.pos[2]+cos(y)*__d];__o.pos[1]=terrainH(__o.pos[0],__o.pos[2]);__o.vel=[0,0,0];__o.yaw=__o.look=y+PI;__o.state='ok'}};0`);
const run = async n => { for (let i = 0; i < n; i += 3) { await E('__put();0'); await tick(3) } };
await E(`IN.pitch=-.05;IN.d={};0`); await run(12); await shot('alive-3p');
need(await E('tagSlot(__o)>=0&&!!chestTag(__o.ap,1)&&!!__o._nk'), 'a living person wears both tags');
need(await E('G.ents.every(e=>!e.mon||tagSlot(e)==-1&&!e._nk)'), 'the monster wears none');
await E('S.fp=true;__d=1.4;0'); await run(12); await shot('alive-1p');
/* looked at from 2.5 m, standing still: your eyes narrow on the tag until the name is wide enough to read, and open again */
await E('IN.yaw=0;__d=2.5;0'); await run(6);
await E(`window.__p=[...__o.pos];window.__look=()=>{const o=__o,p=boneTo(o.rig.B,2,[mainSide(o)*TAG_AT.x,TAG_AT.y,.11]),v=norm(sub(p,CAMV.pos));o.pos=[...__p];o.vel=[0,0,0];o.yaw=o.look=PI;G.me.vel=[0,0,0];IN.pitch=asin(v[1]);IN.yaw=atan2(v[0],v[2])};0`);
for (let i = 0; i < 26; i++) { await E('__look();0'); await g.tick(1, .08) } await shot('alive-read');
const wide = await E(`(()=>{const o=__o,p=boneTo(o.rig.B,2,[mainSide(o)*TAG_AT.x,TAG_AT.y,.11]);return TAGN.pw*2/dist(p,CAMV.pos)/(2*CAMV.hy)*innerHeight})()`); console.log('  the tag is', wide.toFixed(0), 'px wide of', await E('innerHeight')); need(wide > .085 * await E('innerHeight'), 'its name can be read from 2.5 m');
await E('IN.pitch=.3;0'); await g.tick(8, .08); need(await E('TAGE.k<.05'), 'looking away, the view is as wide as before'); await E('IN.pitch=-.05;__d=1.4;0');
/* they fall dead where they stand; you step up and look down at them */
await E(`__o.state='dead';__o.life=0;__o.deadT=0;__o.deadAt=G.t;S.fp=false;0`); await tick(70);
await E(`(()=>{const c=__o._nk.p,m=G.me;m.pos=[c[0]-1.1,0,c[2]];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.vel=[0,0,0];CAMV.bp=null;CAMV.y=null;IN.yaw=PI/2;IN.pitch=-.35;return 0})()`);
await E('IN.yaw+=1.6;0'); await tick(30); console.log('away', await E('[__o._nk.see,T0-__o._nk.t].join()')); need(await E('__o._nk.see==0||T0-__o._nk.t>.5'), 'looking elsewhere, the tag stays where it lies'); await shot('dead-away');
await E('IN.yaw-=1.6;0'); await g.tick(24, .08); console.log('see', await E('[__o._nk.see,dist(__o._nk.p,G.me.pos),__o.frozen,G.me.state].join()')); await shot('dead-read-3p');
need(await E('__o._nk.see>.9'), 'close by and looked at, it turns to you');
await E('S.fp=true;IN.pitch=-.8;0'); await g.tick(24, .08); await shot('dead-read-1p'); need(await E('__o._nk.see>.9'), 'in first person too');
await E('S.fp=false;IN.d={back:1,run:1};0'); await tick(40); need(await E('__o._nk.see<.1'), 'walk away and it is let go'); await shot('dead-left');
await g.close(); if (bad.length) { console.error('FAILED: ' + bad.join('; ')); process.exit(1) } console.log('tags ok');
