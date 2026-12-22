// Screenshots of how a person holds a lit torch at night: each torch height (low, side, raised) standing,
// walking and running, from a third-person close-up and from your own first-person view (glare check).
// Also looking down at your feet (the torch comes down by itself).
// Usage: node scripts/shots-torch.mjs [out=.shots-gp/torch] [only=fp,tp]
// The test machine is shared and Chromium sometimes dies under load: every shot reboots and retries.
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'tp,fp').split(','), OUT = arg('out', '.shots-gp/torch');
let g = null;
async function fresh() {
  for (let i = 0; ; i++) {
    if (g) try { await g.close() } catch {}
    g = null;
    try {
      g = await boot({out: OUT, role: 'h', w: 640, h: 400, day: false});
      await g.E(`window.__NOPOST=1;(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
        h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};h.tool=null;refreshHold(h);h.yaw=0;IN.yaw=0;IN.pitch=-.05;G.t=G.len*.3;return 0})()`);
      return;
    } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 15000)) }
  }
}
const L = ['low', 'side', 'raised'];
const jobs = [];
for (const view of ['tp', 'fp']) {
  if (!ONLY.includes(view)) continue;
  for (let lv = 0; lv < 3; lv++) for (const [mv, keys] of [['stand', '{}'], ['walk', '{fwd:1}'], ['run', '{fwd:1,run:1}']]) jobs.push({view, lv, mv, keys, pitch: -.05, name: `${view}-${lv}${L[lv]}-${mv}`});
  jobs.push({view, lv: 1, mv: 'feet', keys: '{}', pitch: -.75, name: `${view}-1side-lookdown`});
}
await fresh();
for (const j of jobs) {
  for (let tries = 0; ; tries++) {
    try {
      await g.E(`S.fp=${j.view == 'fp'};carryNight();CQ.lv.torch=${j.lv};IN.pitch=${j.pitch};IN.d=${j.keys};CAMV.force=null;for(let i=0;i<60;i++){T0+=1/30;if(!S.fp)__aim();logic(1/30)}0`);
      if (j.view == 'tp') { await g.camAt(`add(G.me.pos,[0,1.25,0])`, `G.me.yaw+2.3`, 3, .5, -.08); await g.tick(1, .0001) }
      else { await g.camFree(); await g.tick(2, 1 / 30) }
      await g.shot(j.name);
      break;
    } catch (err) { if (tries > 5) throw err; console.log('retry', j.name, String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 15000)); await fresh() }
  }
}
await g.E(`IN.d={};0`);
await g.close();
