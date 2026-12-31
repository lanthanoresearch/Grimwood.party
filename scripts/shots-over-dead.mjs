// What an AI monster does over somebody on the ground (50d-over-the-dead.js), in pictures: does the body hang from its hands, do
// they fit together, does it look like something alive that is not sure.
//   only=shake,hold,drop,drag,paw   one act each, seen from the side
//   only=stay                       a whole stay as the game plays it (hard=, seed=), a picture every step= s for len= s;
//                                   from=side, or from=eyes: through the eyes of somebody lying in the undergrowth 14 m off, at night
// Usage: node scripts/shots-over-dead.mjs [only=..] [out=.shots-gp/over] [w=480] [h=320]
import {boot} from './lib-gp.mjs';
import {writeFileSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const ONLY = arg('only', 'shake,drop,drag,paw').split(','), OUT = arg('out', '.shots-gp/over'), EYES = arg('from', 'side') == 'eyes';
const g = await boot({out: OUT, role: 'h', w: +arg('w', 480), h: +arg('h', 320), day: !EYES && arg('day', '1') == '1', quality: arg('q', 'low'), seed: +arg('seed', 3), pre: `SET.opt.hard=${arg('hard', 1)};SET.fill=true;SET.max=4`});
const shot = async n => { const u = await g.E(`$('c').toDataURL('image/png')`); writeFileSync(`${g.out}/${n}.png`, Buffer.from(u.split(',')[1], 'base64')) };
await g.E(`window.__NOPOST=${EYES ? 0 : 1};window.__SD=1;window.__M=monsters()[0];window.__V=hunters().find(h=>h!==G.me);{const f=monAI;monAI=(m,A,I,dt)=>{if(!window.__OWN)return f(m,A,I,dt);A.wy=__OWN.y;A.wp=__OWN.p||0;I.mz=__OWN.z||0}}0`);
await g.E(`(()=>{let best=null,bs=1e9;const o=G.me.pos;for(let i=0;i<900;i++){const x=o[0]+(i%30-15)*7,z=o[2]+(floor(i/30)-15)*7;let c=0;treesNear(x,z,t=>{if(hypot(t.x-x,t.z-z)<6)c++});const s=c*3+2*(abs(terrainH(x+4,z)-terrainH(x-4,z))+abs(terrainH(x,z+4)-terrainH(x,z-4)))+(propHit([x,terrainH(x,z)+1,z],3)?20:0)+(structAt(x,z)?20:0)+(worldAvoid(x,z)?20:0);if(s<bs){bs=s;best=[x,z]}}window.__O=best;return 0})()`);
const stage = () => g.E(`(()=>{const m=__M,v=__V,O=__O,y=(x,z)=>[x,terrainH(x,z),z];for(const e of G.ents)if(e!==m&&e!==v){e.ai=null;e.vel=[0,0,0];e.pos=y(O[0]+(e===G.me?${EYES ? 17 : 90}:120+e.id*3),O[1]+${EYES ? 2 : 60});if(e===G.me){e.prone=true;e.yaw=e.look=-Math.PI/2;IN.yaw=-Math.PI/2;IN.pitch=0}}
  Object.assign(v,{ai:null,state:'ok',life:9,limb:[1,1,1,1],kst:0,vel:[0,0,0],yaw:0,look:0,pos:y(...O)});v.rig.rag=null;v.rig.first=1;Object.assign(m,{state:'ok',anim:null,vel:[0,0,0],life:m.maxLife,pos:y(O[0],O[1]+1.7)});m.yaw=m.look=Math.PI;window.__OWN=null;m.ai=mkMonAI(0);m.ai.mode='strike';
  for(let i=0;i<10;i++){m.pos=y(O[0],O[1]+1.7);m.vel=[0,0,0];T0+=1/60;logic(1/60)}monHitH(m,v,70,[.3,0,-1],1,'claw',add(v.pos,[0,1,0]));if(v.state!='dead')killH(v,'claw');return 0})()`);
const cam = () => EYES ? g.E(`CAMV.force=(()=>{const p=[__O[0]+13,terrainH(__O[0]+13,__O[1]+2)+.6,__O[1]+2],c=mix3(bodyMid(__V),__M.pos,.5);return [p,norm(sub(add(c,[0,1.1,0]),p)),.5]})();0`)
  : g.E(`(()=>{const c=mix3(bodyMid(__V),__M.pos,.5);c[1]=terrainH(c[0],c[2])+1.2;const p=add(c,[__SD*5.6,.9,-1.4]);CAMV.force=[p,norm(sub(c,p)),.6];return 0})()`);
const ACT = {shake: `{n:'hang',t:0,len:4,k:1}`, hold: `{n:'hang',t:0,len:3.2,k:0}`, drop: `{n:'hang',t:0,len:4.2,k:2}`, drag: `{n:'drag',t:0,len:4,pt:'anR'}`, paw: `{n:'paw',t:0,len:1.2,arm:1,k:1}`};
for (const n of ONLY) {
  await stage(); await g.E(`__SD=${n == 'drag' ? -1 : 1};0`);
  if (n == 'stay') {
    const st = +arg('step', 1), len = +arg('len', 30); if (arg('long', '')) await g.E(`mullBegin(__M,__M.ai);if(__M.ai.mu)__M.ai.mu.end=G.t+${+arg('long', 60)};0`);
    for (let i = 0; i * st < len; i++) { await g.E(`for(let i=0;i<${Math.round(st * 30)};i++){T0+=1/30;logic(1/30)}0`); await cam(); await g.tick(1, .0001); await shot(`stay-${String(i).padStart(3, '0')}`); console.log(i * st, await g.E(`const V=__M.ai.mu;(V?V.act:'- '+__M.ai.mode)+' '+(__M.anim?__M.anim.n:'')`)) }
    continue;
  }
  /* once they lie: it walks up and does this one thing; its hands and what they hold must keep together */
  await g.E(`(()=>{const m=__M,v=__V,y=(x,z)=>[x,terrainH(x,z),z];window.__OWN={y:Math.PI};for(let i=0;i<150;i++){T0+=1/30;logic(1/30)}const c=bodyMid(v);m.pos=y(c[0]+.3,c[2]+1.35);m.vel=[0,0,0];for(let i=0;i<25;i++){__OWN.y=m.look=m.yaw=Math.atan2(c[0]-m.pos[0],c[2]-m.pos[2]);T0+=1/30;logic(1/30)}m.anim={vid:v.id,...${ACT[n]}};if(m.anim.pt){let bd=9;for(const j of ['anL','anR','wrL','wrR']){const e=dist2(v.rig.w[j],add(m.pos,dirOf(m.yaw)));if(e<bd){bd=e;m.anim.pt=j}}}return 0})()`);
  const L = +(ACT[n].match(/len:([\d.]+)/)[1]), D = +arg('step', L / 11); let gap = 0, jump = 0, low = 9;
  for (let t = 0, i = 0; t < L + 1.6; t += D, i++) {
    const r = await g.E(`(()=>{const m=__M,v=__V,o={g:0,j:0,l:9};for(let i=0;i<${Math.round(D * 30)};i++){const w0=v.rig.w,q=w0.pel?[...w0.pel]:null;${n == 'drag' ? `__OWN=m.anim&&m.anim.t>1.1?{y:.3,z:1,p:-.1}:{y:__OWN.y,z:0};` : ''}T0+=1/30;logic(1/30);const W=v.rig.w,H=m.rig.w,a=m.anim;if(q)o.j=max(o.j,dist(q,W.pel));for(const k of ['pel','che','hea','knL','knR','anL','anR','haL','haR']){const p=W[k];if(p)o.l=min(o.l,p[1]-terrainH(p[0],p[2]))}
      if(v.anH&&a&&a.t>1){const p=a.n=='drag'?H.haR:mix3(H.haL,H.haR,.5);o.g=max(o.g,dist(p,W[a.n=='drag'?a.pt:'che']))}}return JSON.stringify(o)})()`).then(JSON.parse);
    gap = Math.max(gap, r.g); jump = Math.max(jump, r.j); low = Math.min(low, r.l); await cam(); await g.tick(1, .0001); await shot(`${n}-${String(i).padStart(2, '0')}`);
  }
  console.log(`${n}: hands to body at most ${gap.toFixed(2)} m, largest step of the hips ${jump.toFixed(2)} m, lowest joint ${low.toFixed(2)} m`);
}
await g.close();
