// Your own hands with everything you can hold, looking ahead and down, and other people close by, in a real night by a real torch
// (docs/work/realism.md). Built page, real light.
// node scripts/shots-realism-night.mjs [out=] [q=high|med|low] [w=720] [h=420] [only=own,down,coats,others] [seed=11]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', 'own,down,coats,others').split(','), on = k => only.includes(k);
const g = await boot({out: arg('out', '.shots-realism/night-' + arg('q', 'high')), role: 'h', w: +arg('w', 720), h: +arg('h', 420), day: false, quality: arg('q', 'high'), seed: +arg('seed', 11)});
await g.E(`window.__NOPOST=0;S.fp=true;CAMV.force=null;G.t=G.len*.3;0`);
const have = (tool, lt) => g.E(`G.me.tool=${tool ? `{id:778,k:'${tool}',ammo:2,am:2}` : 'null'};G.me.lt=${lt ? `{id:777,k:'${lt}',fuel:TORCH_T,lit:1}` : 'null'};refreshHold(G.me);0`);
const pic = async (n, tool, lt, pitch, walk = 0) => { await have(tool, lt); await g.E(`IN.pitch=${pitch};IN.d={fwd:${walk}};0`); await g.tick(14); await g.shot(n) };
/* straight ahead: your own hand is in view round whatever it holds, and when it holds nothing */
if (on('own')) for (const [n, tool, lt] of [['stick', 'stick', 'torch'], ['axe', 'axe', 'torch'], ['revolver', 'revolver', 'torch'], ['shotgun', 'shotgun', 'torch'], ['rock', 'rock', 'torch'], ['torch', '', 'torch'],
  ['flash', 'revolver', 'flash'], ['axe-two', 'axe', ''], ['shotgun-two', 'shotgun', ''], ['bar', 'bar', 'torch'], ['decoy', 'decoy', 'torch'], ['empty', '', '']]) await pic('own-' + n, tool, lt, 0);
if (on('down')) { await pic('down-stick', 'stick', 'torch', -.8, 1); await pic('down-empty', '', '', -.6); await pic('down-empty-torch', '', 'torch', -1) }
if (on('coats')) for (let i = 0; i < 9; i++) { await g.E(`G.me.ap=cleanAp({sk:1,ol:${i},oc:5,top:${i % 4}});0`); await pic('coat-' + i, 'stick', 'torch', -1, 1) }
/* the others, brought in front of the torch */
if (on('others')) {
  await have('', 'torch');
  await g.E(`IN.d={};IN.pitch=.0;window.__o=G.ents.filter(e=>!e.mon&&e!==G.me).slice(0,3);[['Ann Reed',{sx:1,sk:0,hair:3,hc:2}],['Tom Birch',{sk:0,hair:2,hc:1,beard:2}],['Sam Oduya',{sk:7,hair:1,hc:0}]].forEach(([n,a],i)=>{const e=__o[i];if(e){e.name=n;e.ap=cleanAp(a)}});0`);
  for (const [i, d] of [[0, 1.2], [1, 1.2], [2, 1.2], [0, 2.4]]) {
    await g.E(`window.__put=()=>{const m=G.me;__o.forEach((e,k)=>{const y=m.look+(k==${i}?0:2.4+k*.4);e.pos=[m.pos[0]+sin(y)*${d},m.pos[1],m.pos[2]+cos(y)*${d}];e.vel=[0,0,0];e.yaw=e.look=m.look+PI;e.state='ok'})};0`);
    for (let k = 0; k < 10; k++) { await g.E('__put();0'); await g.tick(1) }
    await g.E('__put();0'); await g.shot(`other-${i}-${d}m`);
  }
}
await g.close();
