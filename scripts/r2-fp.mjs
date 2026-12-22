// review probe: first-person torch cases, reboot per crash. node scripts/r2-fp.mjs out=DIR cases=a,b w=640 h=400 touch=0
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const OUT = arg('out', '.shots-r2/fp'), CASES = arg('cases', 'run1,run2,stand1,walk1,stand2,walk0,lookup,run0').split(','), W = +arg('w', 640), H = +arg('h', 400), FP = arg('fp', '1') == '1';
const C = {lookdown: [1, '{}', -.75], run1: [1, '{fwd:1,run:1}', -.05], run2: [2, '{fwd:1,run:1}', -.05], stand1: [1, '{}', -.05], walk1: [1, '{fwd:1}', -.05], stand2: [2, '{}', -.05], walk0: [0, '{fwd:1}', -.05], lookup: [1, '{}', .6], run0: [0, '{fwd:1,run:1}', -.05], stand0: [0, '{}', -.05], lookdown0: [0, '{}', -.75], strafe1: [1, '{left:1}', -.05], back1: [1, '{back:1}', -.05], crouch1: [1, '{fwd:1,crouch:1}', -.05]};
let g = null;
const fresh = async () => { for (let i = 0; ; i++) { if (g) try { await g.close() } catch {} ; g = null; try { g = await boot({out: OUT, role: 'h', w: W, h: H, day: false}); await g.E(`window.__NOPOST=1;(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
 h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};h.tool=null;refreshHold(h);h.yaw=0;IN.yaw=0;IN.pitch=-.05;G.t=G.len*.3;return 0})()`); return } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)) } } };
await fresh();
for (const nm of CASES) for (let t = 0; t < 8; t++) try {
  const [lv, keys, pitch] = C[nm];
  await g.E(`S.fp=${FP};carryNight();CQ.lv.torch=${lv};IN.pitch=${pitch};IN.d=${keys};CAMV.force=null;0`);
  await g.E(`for(let i=0;i<60;i++){T0+=1/30;if(!S.fp)__aim();logic(1/30)}0`);
  for (const k of [0, 1, 2, 3]) { await g.tick(1, 1 / 30); await g.shot(`${FP ? 'fp' : 'tpc'}-${nm}-${k}`) }
  break;
} catch (err) { console.log('retry', nm, String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 15000)); await fresh() }
await g.close();
