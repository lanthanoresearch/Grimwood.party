// Screenshots of how a person holds a lit torch at night: each torch height (low, side, raised) standing,
// walking and running, from a third-person close-up and from your own first-person view (glare check).
// Usage: node scripts/shots-torch.mjs [out=.shots-gp/torch] [only=fp,tp]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'tp,fp').split(',');
let g;
for (let i = 0; ; i++) { try { g = await boot({out: arg('out', '.shots-gp/torch'), role: 'h', w: 640, h: 400, day: false}); break } catch (e) { if (i > 40) throw e; console.log('boot retry'); await new Promise(r => setTimeout(r, 20000)) } }
await g.E(`window.__NOPOST=1;(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
  h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};h.tool=null;refreshHold(h);h.yaw=0;IN.yaw=0;IN.pitch=-.05;G.t=G.len*.3;return 0})()`);
const L = ['low', 'side', 'raised'];
for (const view of ['tp', 'fp']) {
  if (!ONLY.includes(view)) continue;
  await g.E(`S.fp=${view == 'fp'};0`);
  for (let lv = 0; lv < 3; lv++) {
    for (const [mv, keys] of [['stand', '{}'], ['walk', '{fwd:1}'], ['run', '{fwd:1,run:1}']]) {
      await g.E(`TQ.lv=${lv};IN.d=${keys};for(let i=0;i<60;i++){T0+=1/30;logic(1/30)}0`);
      if (view == 'tp') { await g.camAt(`add(G.me.pos,[0,1.25,0])`, `G.me.yaw+2.3`, 3, .5, -.08); await g.tick(1, .0001) }
      else { await g.camFree(); await g.tick(2, 1 / 30) }
      await g.shot(`${view}-${lv}${L[lv]}-${mv}`);
    }
  }
}
await g.E(`IN.d={};0`);
await g.close();
