// Monster look probe (fix round 2): the menu monster frozen in a clearing, facing +z, shot from named views.
// Usage: node scripts/qa3-monster.mjs out [v=face34,body-front,...] [q=low|med|high] [w=960] [h=540] [js="MFUR=null"]
//   [tag=name] [count=1] (count: print red eye pixel counts per shot: r>70 and r>2.2g)
// Views (torch = a hunter's torch at the camera; eyes-* turn its night sight on):
//   face-front face-34 face-side body-front body-34 body-back body-side   (torch, eyes off)
//   face-eyes (torch, eyes on)  moon-front moon-side (no torch)  eyes-2 eyes-6 eyes-12 eyes-20 eyes-35 (eyes on, moonlight)
//   dark-6 dark-12 (eyes off, moonlight)  day-face day-34 day-front (flat key light: the sculpt)  hand foot hock (torch)
//   idle-0..5 (torch, the head over 2 s)  climb (three frames up a trunk, from behind, torch-lit; put it last)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const out = resolve(process.argv[2]); mkdirSync(out, {recursive: true});
const q = arg('q', ''), W = +arg('w', 960), H = +arg('h', 540), tag = arg('tag', (q || 'def') + '-' + W), count = arg('count', '');
const views = arg('v', 'face-34,body-front,eyes-12').split(',').filter(Boolean);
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
const js = arg('js', ''); if (js) await E(js + ';0');
/* stop the menu's walk, move the hunter away, find a clearing with a long open line along +z */
await E('MF.t=1e9;MF.off=false;MENU.mon=null;0');
await E(`(()=>{const h=G.ents[1];if(h){h.pos=[h.pos[0]+40,h.pos[1],h.pos[2]+40]}return 0})()`);
console.log(await E(`(()=>{const m=G.ents[0],o=m.pos;let best=null,bd=1e9;
  const clear=(x,z,r)=>{let c=99;treesNear(x,z,q=>{c=Math.min(c,Math.hypot(q.x-x,q.z-z)-q.r)});return c>r};
  for(let r=0;r<120&&!best;r+=3)for(let a=0;a<24;a++){const x=o[0]+Math.cos(a/24*TAU)*r,z=o[2]+Math.sin(a/24*TAU)*r;
    let ok=clear(x,z,5);for(let s=6;ok&&s<=40;s+=3)ok=clear(x,z+s,2.2);if(ok&&r<bd){bd=r;best=[x,z]}}
  if(best){m.pos=[best[0],terrainH(best[0],best[1]),best[1]];m.vel=[0,0,0]}m.yaw=0;m.look=0;return 'clearing '+(best?bd:'none')})()`));
const tick = n => E(`for(let i=0;i<${n};i++){const m=G.ents[0];m.vel=[0,0,0];m.yaw=0;m.look=0;if(window.__EY!=null){m.eye=window.__EY;m.pow=window.__EY?5:0}tick(1/30)}0`);
await tick(15);
/* camera along yaw round the monster (0 = in front of it), aimed at the head or a height above its feet */
const cam = (hgt, yaw, d, fov, camH, torch, day) => E(`(()=>{const c=G.ents[0];const W=c.rig.w;const h=${JSON.stringify(hgt)};
  const t=h=='head'?add(W.hea,[0,.08,0]):add(c.pos,[0,+h||0,0]);const y=${yaw};
  const o=[t[0]+Math.sin(y)*${d},${camH == null ? 't[1]' : `terrainH(t[0]+Math.sin(y)*${d},t[2]+Math.cos(y)*${d})+${camH}`},t[2]+Math.cos(y)*${d}];
  CAMV.force=[o,norm(sub(t,o)),${fov}];window.DAY=${day ? 1 : 0};
  FX.lights=FX.lights.filter(l=>!l.tst);${torch ? `FX.lights.push({p:add(o,[.25,-.25,.1]),c:[17,7.2,2.3],r:29,t:1e9,tst:1});` : ''}return 0})()`);
const V = {
  'face-front': ['head', 0, 1.1, .55, null, 1, 0, 0], 'face-34': ['head', .7, 1.1, .55, null, 1, 0, 0], 'face-side': ['head', 1.5, 1.1, .55, null, 1, 0, 0],
  'face-eyes': ['head', .3, 1.3, .55, null, 1, 0, 1], 'face-close': ['head', .35, .7, .5, null, 1, 0, 0],
  'body-front': [1.3, 0, 3, .55, 1.6, 1, 0, 0], 'body-34': [1.3, .8, 3, .55, 1.6, 1, 0, 0], 'body-back': [1.3, 3.0, 3, .55, 1.6, 1, 0, 0], 'body-side': [1.3, 1.6, 3, .55, 1.6, 1, 0, 0],
  'moon-front': [1.3, 0, 3.2, .6, 1.6, 0, 0, 0], 'moon-side': [1.3, Math.PI / 2, 3.2, .6, 1.6, 0, 0, 0],
  'day-face': ['head', .5, .9, .5, null, 0, 1, 0], 'day-34': [1.3, .7, 3.4, .6, 1.6, 0, 1, 0], 'day-front': [1.3, 0, 3.4, .6, 1.6, 0, 1, 0], 'day-back': [1.3, 3.0, 3.4, .6, 1.6, 0, 1, 0],
  'hand': [.5, .9, 1.4, .5, 1.0, 1, 0, 0], 'hock': [.35, 2.6, 1.4, .5, .8, 1, 0, 0],
};
for (const d of [2, 6, 12, 20, 35]) { V['eyes-' + d] = ['head', 0, d, d > 15 ? .3 : .45, 1.65, 0, 0, 1]; V['dark-' + d] = ['head', 0, d, d > 15 ? .3 : .45, 1.65, 0, 0, 0] }
for (let k = 0; k < 6; k++) V['idle-' + k] = ['head', .6, 1.4, .5, null, 1, 0, 0];
for (const n of views) {
  if (n == 'climb') {
    /* up a real trunk: latched to the nearest climbable tree and raised a little each frame (hands and feet climb); the
       camera stands on the far side from the trunk, looking at its back on the bark, lit by a torch */
    console.log(await E(`(()=>{const m=G.ents[0];let t=null,bd=1e9;for(let a=-24;a<=24;a+=4)for(let b=-24;b<=24;b+=4)treesNear(m.pos[0]+a,m.pos[2]+b,q=>{const d=Math.hypot(q.x-m.pos[0],q.z-m.pos[2]);if(q.r>.15&&q.r<.6&&q.H>8&&d<bd){bd=d;t=q}});
      if(!t)return 'no tree';const a=Math.atan2(m.pos[0]-t.x,m.pos[2]-t.z);m.pos=[t.x+Math.sin(a)*(t.r+.9),terrainH(t.x,t.z)+.4,t.z+Math.cos(a)*(t.r+.9)];m.yaw=a+Math.PI;latch(m,t);window.__ct=t;return 'tree '+bd.toFixed(1)+' r '+t.r.toFixed(2)})()`));
    for (let k = 0; k < 3; k++) {
      await E(`(()=>{const m=G.ents[0];for(let i=0;i<14;i++){m.pos[1]+=.07;m.vel=[0,1.5,0];m.climb=1;tick(1/30)}return 0})()`);
      console.log('climb', k, await E(`(()=>{const m=G.ents[0],t=window.__ct;return m.state+' up '+(m.pos[1]-terrainH(m.pos[0],m.pos[2])).toFixed(2)+' from trunk '+(Math.hypot(m.pos[0]-t.x,m.pos[2]-t.z)-t.r).toFixed(2)})()`));
      await E(`(()=>{const m=G.ents[0],t=window.__ct,W=m.rig.w;const c=add(W.che||m.pos,[0,0,0]);const a=Math.atan2(c[0]-t.x,c[2]-t.z)+${(k - 1) * .5};
        const o=[c[0]+Math.sin(a)*3.4,c[1]-.6,c[2]+Math.cos(a)*3.4];CAMV.force=[o,norm(sub(c,o)),.6];
        FX.lights=FX.lights.filter(l=>!l.tst);FX.lights.push({p:add(o,[.2,-.2,0]),c:[17,7.2,2.3],r:29,t:1e9,tst:1});return 0})()`);
      await E('tick(1/30);0');
      await p.screenshot({path: `${out}/${tag}-climb-${k}.png`}); console.log('shot climb', k);
    }
    continue;
  }
  const v = V[n]; if (!v) { console.log('no view', n); continue }
  await E(`window.__EY=${v[7]};0`);
  await cam(...v.slice(0, 7)); await tick(n.startsWith('idle') ? 8 : 3);
  const f = `${out}/${tag}-${n}.png`; await p.screenshot({path: f});
  if (count) {
    const {execSync} = await import('node:child_process');
    console.log('shot', n, 'red', execSync(`python3 -c "from PIL import Image;im=Image.open('${f}').convert('RGB');print(sum(1 for r,g,b in im.getdata() if r>70 and r>2.2*g))"`).toString().trim());
  } else console.log('shot', n);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1) }
console.log('done');
