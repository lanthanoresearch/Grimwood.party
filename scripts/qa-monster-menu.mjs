// QA probe on the menu scene's monster (the in-game page runs out of memory here):
// first person as the monster (its own hair in view?), phone landscape torch-lit close-ups, low quality,
// an idle frame sequence (breathing, twitches, fur motion), eyes lit at 15/30 m.
// Usage: node scripts/qa-monster-menu.mjs out [only=a,b] [q=low|med|high] [w=844] [h=390]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const out = resolve(process.argv[2]); mkdirSync(out, {recursive: true});
const only = arg('only', '').split(',').filter(Boolean), want = n => !only.length || only.includes(n);
const q = arg('q', ''), W = +arg('w', 844), H = +arg('h', 390);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.setDefaultTimeout(900000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 600000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
for (let i = 0; i < 120 && !(await E('G.ents&&G.ents[0]&&G.ents[0].rig?1:0')); i++) { await p.waitForTimeout(500); await E('tick(1/30);0').catch(() => 0) }
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud').forEach(x=>x.style.visibility='hidden');0`);
if (q) console.log('rebuilt', await p.evaluate(async q => window.__E(`(async()=>{Q=QUAL['${q}'];const t=performance.now();await monsterBuild();monsterExtras();return Math.round(performance.now()-t)})()`), q));
await E('MF.t=1e9;MF.off=false;0');
await E(`(()=>{const h=G.ents[1];if(h){h.pos=[h.pos[0]+40,h.pos[1],h.pos[2]+40]}return 0})()`);
await E(`(()=>{const m=G.ents[0],o=m.pos;let best=null,bd=1e9;
  for(let r=0;r<60&&!best;r+=2)for(let a=0;a<24;a++){const x=o[0]+Math.cos(a/24*TAU)*r,z=o[2]+Math.sin(a/24*TAU)*r;let c=12;
    treesNear(x,z,q=>{c=Math.min(c,Math.hypot(q.x-x,q.z-z)-q.r)});if(c>8&&r<bd){bd=r;best=[x,z]}}
  if(best){m.pos=[best[0],terrainH(best[0],best[1]),best[1]];m.vel=[0,0,0]}return 0})()`);
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
await tick(10);
const tag = q || 'def';
/* camera at a point relative to the monster: aim (height or 'head'), yaw round it, distance, fov, pitch; light: a torch at the camera */
const cam = (hgt, yaw, d, fov, pt, torch) => E(`(()=>{const c=G.ents[0];const y=(c.yaw||0)+${yaw};const W=c.rig.w;const h=${JSON.stringify(hgt)};
  const t=h=='head'?add(W.hea,[0,.12,0]):add(c.pos,[0,+h||0,0]);const D=norm([-Math.sin(y),${pt},-Math.cos(y)]);CAMV.force=[madd(t,D,-${d}),D,${fov}];
  FX.lights=FX.lights.filter(l=>!l.tst);${torch ? `FX.lights.push({p:madd(CAMV.force[0],[.25,-.3,0],1),c:[9,5.2,2.2],r:18,t:1e9,tst:1});` : ''}return 0})()`);
const shot = async n => { await p.screenshot({path: `${out}/${n}.png`}); console.log('shot', n) };
if (want('torch')) {
  for (const [n, h, y, d, pt] of [['torch-front', 1.7, 0, 3, -.02], ['torch-34', 1.7, .8, 2.5, -.02], ['torch-face', 'head', .4, 1.2, -.03], ['torch-back', 1.7, Math.PI * .8, 2.5, -.1]]) {
    await cam(h, y, d, .6, pt, 1); await tick(2); await shot(`${tag}-${n}`);
  }
}
if (want('idle')) {
  /* the same close view over 2 s: breathing, lip and ear twitches, the mane in the wind */
  await cam('head', .6, 1.6, .5, -.04, 1);
  for (let k = 0; k < 6; k++) { await tick(10); await shot(`${tag}-idle-${k}`) }
}
if (want('far')) {
  await E(`(()=>{const m=G.ents[0];m.pow=5;m.eye=1;return 0})()`);
  for (const d of [15, 30]) { await cam(1.8, .1, d, .45, -.01, 0); await tick(2); await shot(`${tag}-eyes-${d}m`) }
  await E(`(()=>{const m=G.ents[0];m.pow=0;m.eye=0;return 0})()`);
  for (const d of [8, 15]) { await cam(1.8, .1, d, .45, -.01, 0); await tick(2); await shot(`${tag}-dark-${d}m`) }
}
if (want('fp')) {
  /* the monster's own view: the head hidden as in play (CAMV.hide), the camera where camFor puts its eyes */
  for (const [n, pt] of [['ahead', -.05], ['down', -.8], ['up', .4]]) {
    await E(`(()=>{const m=G.ents[0],P=m.rig.w;CAMV.hide=m;m.noHead=true;const y=m.yaw||0;const o=add(P.hea,m3v(P.Rh,[0,.2*MK,.62*MK]));CAMV.force=[o,norm([Math.sin(y),${pt},Math.cos(y)]),.78];return 0})()`);
    await E(`(()=>{const o=tick;return 0})()`);
    await tick(1); await E(`CAMV.hide=G.ents[0];G.ents[0].noHead=true;0`); await tick(1); await shot(`${tag}-fp-${n}`);
  }
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1) }
console.log('done');
