// Probe: where the first-person torch, hand and flame land on screen, and screenshots of each case.
// Usage: node scripts/probe-fp-torch.mjs [out=DIR] [cases=lookdown,run1,run2,stand1,walk1]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const OUT = arg('out', '.shots-gp/probe'), CASES = arg('cases', 'lookdown,run1,run2,stand1,walk1,stand2,walk0').split(',');
const g = await boot({out: OUT, role: 'h', w: 640, h: 400, day: false});
await g.E(`window.__NOPOST=1;(()=>{const h=G.me;for(const e of G.ents)if(e!==h){e.pos=[e.pos[0]+90,0,e.pos[2]+90];e.pos[1]=terrainH(e.pos[0],e.pos[2]);e.ai&&(e.ai.gone=1e9)}
 h.lt={id:777,k:'torch',fuel:TORCH_T,lit:1};h.tool=null;refreshHold(h);h.yaw=0;IN.yaw=0;IN.pitch=-.05;G.t=G.len*.3;
 window.__RS=renderScene;renderScene=S=>{window.__fl=S.parts.filter(p=>p.t==1).map(p=>[...p.p,p.s]);return __RS(S)};return 0})()`);
const proj = `(p)=>{const c=CAMV.pos,D=CAMV.D,u=CAMV.up,r=CAMV.rt;const v=sub(p,c),z=dot(v,D);return [Math.round((dot(v,r)/z/CAMV.hx*.5+.5)*640),Math.round((.5-dot(v,u)/z/CAMV.hy*.5)*400),+z.toFixed(2)]}`;
const C = {lookdown: [1, '{}', -.75], run1: [1, '{fwd:1,run:1}', -.05], run2: [2, '{fwd:1,run:1}', -.05], stand1: [1, '{}', -.05], walk1: [1, '{fwd:1}', -.05], stand2: [2, '{}', -.05], walk0: [0, '{fwd:1}', -.05], lookup: [1, '{}', .6], run0: [0, '{fwd:1,run:1}', -.05]};
for (const nm of CASES) {
  const [lv, keys, pitch] = C[nm];
  await g.E(`S.fp=true;carryNight();CQ.lv.torch=${lv};IN.pitch=${pitch};IN.d=${keys};CAMV.force=null;0`);
  await g.tick(1, 1 / 30);
  await g.E(`for(let i=0;i<60;i++){T0+=1/30;logic(1/30)}0`);
  await g.tick(2, 1 / 30);
  console.log(nm, await g.E(`(()=>{const P=G.me.rig.w,pr=${proj},s=G.me.hold.findIndex(x=>x&&x.r=='light')?'R':'L';return JSON.stringify({pitch:+G.me.pitch.toFixed(2),sh:pr(P['sh'+s]),el:pr(P['el'+s]),wr:pr(P['wr'+s]),hand:pr(P['ha'+s]),lp:pr(G.me.lp),flames:__fl.map(f=>pr(f).concat([+f[3].toFixed(2)]))})})()`));
  for (let i = 0; i < 4; i++) { try { await g.shot('fp-' + nm); break } catch (err) { console.log('shot retry', String(err).split('\n')[0]); await new Promise(r => setTimeout(r, 5000)) } }
}
await g.close();
