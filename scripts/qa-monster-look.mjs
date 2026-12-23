// QA probe for the monster's look in play: first person as the monster (does its own hair block the view?),
// a hunter's view of it on a phone (844x390) and a desktop (1280x720), and triangle / draw-call counts.
// Usage: node scripts/qa-monster-look.mjs out=dir [only=fp,hunter,perf] [q=high]
import {boot} from './lib-gp.mjs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const only = arg('only', '').split(',').filter(Boolean), want = n => !only.length || only.includes(n);
const out = arg('out', '.qa-monster'), q = arg('q', 'high');
async function group(name, o, fn) {
  if (!want(name)) return;
  for (let t = 0; t < 2; t++) {
    let g;
    try { g = await boot({out, day: false, quality: q, ...o}); g.p.setDefaultTimeout(600000); await fn(g); await g.close(); return }
    catch (e) { console.error(name, 'failed:', e.message.split('\n')[0]); try { await g.close() } catch {} }
  }
}
const snap = async (g, n) => { await g.tick(1, .001); await g.shot(n) };
/* first person as the monster, standing, looking ahead and looking down at its hands */
await group('fp', {role: 'm', w: 1280, h: 720}, async g => {
  await g.E(`S.fp=true;CAMV.force=null;0`); await g.logic(20);
  await snap(g, `fp-${q}-ahead`);
});
/* a hunter at eye height; the monster stood 4 m in front of them, facing them */
const hunterView = async (g, nm, d, torch) => {
  console.log(await g.E(`(()=>{const h=G.me,m=G.ents.find(e=>e.mon);if(!m)return 'no monster';const y=h.yaw||0;m.ai=null;m.pos=[h.pos[0]+Math.sin(y)*${d},0,h.pos[2]+Math.cos(y)*${d}];m.pos[1]=terrainH(m.pos[0],m.pos[2]);m.yaw=y+Math.PI;m.vel=[0,0,0];window.__m=m;return 'ok '+m.pos.map(v=>v.toFixed(1))})()`));
  await g.logic(3);
  await g.E(`(()=>{const h=G.me,m=__m;m.ai=null;const e=add(h.pos,[Math.sin(h.yaw||0)*.7,1.65,Math.cos(h.yaw||0)*.7]),t=add(m.pos,[0,1.7,0]);CAMV.force=[e,norm(sub(t,e)),.55];${torch ? `FX.lights=FX.lights.filter(l=>!l.tst);FX.lights.push({p:add(e,[.3,-.3,0]),c:[9,5.2,2.2],r:18,t:1e9,tst:1});` : ''}return 0})()`);
  await snap(g, nm);
};
/* (one drawn frame per page: headless Chromium here runs out of memory after a few) */
await group('hunter', {role: 'h', w: 844, h: 390}, async g => { await hunterView(g, `phone-${q}-4m`, 4, 0) });
await group('hunterT', {role: 'h', w: 844, h: 390}, async g => { await hunterView(g, `phone-${q}-4m-torch`, 4, 1) });
await group('hunter2', {role: 'h', w: 1280, h: 720}, async g => { await hunterView(g, `desk-${q}-3m-torch`, 3, 1) });
await group('hunterE', {role: 'h', w: 1280, h: 720}, async g => { await g.E(`(()=>{const m=G.ents.find(e=>e.mon);m.pow=5;m.eye=1;return 0})()`); await hunterView(g, `desk-${q}-15m-eyes`, 15, 0) });
await group('fpdown', {role: 'm', w: 844, h: 390}, async g => { await g.E(`S.fp=true;CAMV.force=null;IN.pitch=-.9;0`); await g.logic(20); await snap(g, `fp-${q}-down-phone`) });
await group('perf', {role: 'h', w: 640, h: 400}, async g => {
  await hunterView(g, `perf-${q}`, 4, 0);
  /* what drawMonster adds to one frame (main pass and shadow passes), at 4 m and at 15 m */
  const r = await g.E(`(()=>{const o=drawMonster;let tri=0,dc=0,ms=0;window.drawMonster=null;drawMonster=function(...a){const t=ST.tri,c=ST.dc,t0=performance.now();o.apply(this,a);tri+=ST.tri-t;dc+=ST.dc-c;ms+=performance.now()-t0};
    const res=[];for(const d of [4,15]){const h=G.me,y=h.yaw||0;__m.pos=[h.pos[0]+Math.sin(y)*d,__m.pos[1],h.pos[2]+Math.cos(y)*d];tri=dc=ms=0;tick(.001);res.push({d,tri:Math.round(tri),dc,cpuMs:+ms.toFixed(1),frameTri:ST.tri,frameDc:ST.dc})}
    drawMonster=o;return JSON.stringify({res,furCards:MFUR&&MFUR.count,furTri:MFUR&&MFUR.n/3,mon:MS.mon.n/3,monD:MS.monD&&MS.monD.n/3,monH:MS.monH.n/3,monHD:MS.monHD&&MS.monHD.n/3,monK:MS.monK.n/3,monKH:MS.monKH.n/3})})()`);
  console.log('perf', q, r);
});
