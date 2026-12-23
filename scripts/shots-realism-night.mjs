// Hands and faces in a real night (docs/work/realism.md): your own hands with what they hold, by torchlight, then other
// people from 1.2 and 3 m. Usage: node scripts/shots-realism-night.mjs [out=dir] [q=high|med|low] [w=] [h=]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const g = await boot({out: arg('out', '.shots-realism/night-' + arg('q', 'high')), role: 'h', w: +arg('w', 720), h: +arg('h', 420), day: false, quality: arg('q', 'high')});
await g.E(`window.__NOPOST=0;S.fp=true;CAMV.force=null;(()=>{const h=G.me;h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};refreshHold(h);G.t=G.len*.3})();0`);
for (const [n, tool, pitch, walk] of [['stick', 'stick', -.15, 0], ['axe', 'axe', -.35, 0], ['revolver', 'revolver', -.1, 0], ['shotgun', 'shotgun', -.1, 0], ['down', 'stick', -.8, 1]]) {
  await g.E(`G.me.tool={id:778,k:'${tool}',ammo:6};refreshHold(G.me);IN.pitch=${pitch};IN.d.fwd=${walk};0`);
  await g.tick(14); await g.shot('own-' + n);
}
/* the others, brought in front of the torch */
await g.E(`IN.d={};IN.pitch=.0;G.me.tool=null;refreshHold(G.me);window.__o=G.ents.filter(e=>!e.mon&&e!==G.me).slice(0,3);0`);
for (const [i, d] of [[0, 1.2], [1, 1.2], [2, 1.2], [0, 3]]) {
  await g.E(`window.__put=()=>{const m=G.me;__o.forEach((e,k)=>{if(k!=${i})return;const y=m.look;e.pos=[m.pos[0]+sin(y)*${d},m.pos[1],m.pos[2]+cos(y)*${d}];e.vel=[0,0,0];e.yaw=e.look=y+PI;e.state='ok'})};0`);
  for (let k = 0; k < 10; k++) { await g.E('__put();0'); await g.tick(1) }
  await g.E('__put();0'); await g.shot(`other-${i}-${d}m`); console.log(await g.E(`__o[${i}]&&__o[${i}].name`));
}
await g.close();
