// Close-ups of the hand that holds a torch (does the fist close round the shaft, does the shaft run through it),
// at each torch height, standing and running, from the front, the side and behind. Also prints the angle between
// the forearm and the shaft and whether the finger rig is on (CHNB).
// Usage: node scripts/shots-torch-hand.mjs [out=.shots-gp/torch-hand] [lv=0,1,2] [mv=stand,run]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const OUT = arg('out', '.shots-gp/torch-hand'), LV = arg('lv', '0,1,2').split(',').map(Number), MV = arg('mv', 'stand,run').split(',');
let g = null;
const fresh = async () => { for (let i = 0; ; i++) { if (g) try { await g.close() } catch {} ; g = null; try { g = await boot({out: OUT, role: 'h', w: 480, h: 360, day: false, quality: 'med'}); await g.E(`window.__NOPOST=1;(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
 h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};h.tool=null;refreshHold(h);h.yaw=0;IN.yaw=0;IN.pitch=-.05;G.t=G.len*.3;return 0})()`); return } catch (err) { if (i > 40) throw err; console.log('boot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 20000)) } } };
await fresh();
console.log('finger bones on:', await g.E(`CHNB+' of '+BN`));
for (const mv of MV) for (const lv of LV) for (let t = 0; t < 6; t++) try {
  const keys = mv == 'run' ? '{fwd:1,run:1}' : '{}';
  await g.E(`S.fp=false;carryNight();CQ.lv.torch=${lv};IN.pitch=-.05;IN.d=${keys};CAMV.force=null;for(let i=0;i<70;i++){T0+=1/30;__aim();logic(1/30)}0`);
  const info = await g.E(`(()=>{const W=G.me.rig.w,s=G.me.hold[0]&&G.me.hold[0].r=='light'?'L':'R',fa=norm(sub(W['wr'+s],W['el'+s])),gr=norm(W['gr'+s]);return JSON.stringify({side:s,forearmToShaft_deg:+(Math.acos(Math.max(-1,Math.min(1,dot(fa,gr))))*180/Math.PI).toFixed(0),fist:+G.me.rig.fc[s=='L'?0:1].toFixed(2)})})()`);
  console.log(mv, lv, info);
  for (const [nm, a] of [['front', 'G.me.yaw+.5'], ['side', 'G.me.yaw+1.5'], ['back', 'G.me.yaw+PI-.4']]) {
    await g.camAt(`(()=>{const W=G.me.rig.w,s=G.me.hold[0]&&G.me.hold[0].r=='light'?'L':'R';return madd(W['ha'+s],W['gr'+s],.08)})()`, a, .75, .5, -.1);
    await g.tick(1, .0001);
    await g.shot(`${mv}-${lv}-${nm}`);
  }
  break;
} catch (err) { console.log('retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 15000)); await fresh() }
await g.E(`IN.d={};0`);
await g.close();
