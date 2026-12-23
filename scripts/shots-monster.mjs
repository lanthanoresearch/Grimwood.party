// Screenshots of the monster's look: turnarounds, close-ups of the head, face, hands and feet, walking and
// running frames, its eyes with night sight on, and how hunters see it in the dark at normal brightness.
// Usage: node scripts/shots-monster.mjs [outDir] [only=name,name] [day] [w=640] [h=640]
// Uses the menu scene's monster (G.ents[0]) and drives frames by hand (the frame loop does not run under window.__T).
// 'day' lights it with a flat white key light to judge the sculpt; without it the shots are the real night.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(k + '=')); return a ? a.slice(k.length + 1) : d };
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-monster'); mkdirSync(out, {recursive: true});
const only = arg('only', '').split(',').filter(Boolean);
const want = n => !only.length || only.some(o => n == o || n.startsWith(o + '-') || (o.endsWith('*') && n.startsWith(o.slice(0, -1))));
const day = process.argv.includes('day');
const W = +arg('w', 640), H = +arg('h', 640);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.setDefaultTimeout(600000);
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 600000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
for (let i = 0; i < 120 && !(await E('G.ents&&G.ents[0]&&G.ents[0].rig?1:0')); i++) { await p.waitForTimeout(500); await E('tick(1/30);0').catch(() => 0) }
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud').forEach(x=>x.style.visibility='hidden');0`);
if (day) await E('window.DAY=1');
await E('MF.t=1e9;MF.off=false;0');   // keep the menu monster where it stands
/* the person stands out of the way so it never blocks a view */
await E(`(()=>{const h=G.ents[1];if(h){h.pos=[h.pos[0]+40,h.pos[1],h.pos[2]+40]}return 0})()`);
/* and the monster stands in the nearest clearing (no trunk or prop within 6 m), so turnarounds are not blocked */
console.log(await E(`(()=>{const m=G.ents[0],o=m.pos;let best=null,bd=1e9;
  for(let r=0;r<40&&!best;r+=2)for(let a=0;a<24;a++){const x=o[0]+Math.cos(a/24*TAU)*r,z=o[2]+Math.sin(a/24*TAU)*r;let c=9;
    treesNear(x,z,q=>{c=Math.min(c,Math.hypot(q.x-x,q.z-z)-q.r)});for(const p of (typeof propsAt=='function'?propsAt(x,z):[]))if(p&&p.x!=null)c=Math.min(c,Math.hypot(p.x-x,p.z-z)-1);
    if(c>6&&r<bd){bd=r;best=[x,z]}}
  if(best){m.pos=[best[0],terrainH(best[0],best[1]),best[1]];m.vel=[0,0,0]}return 'clearing '+(best?bd:'none')})()`));
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
await tick(10);
/* camera: aim point (height above the feet, or 'head'), yaw around the monster, distance, fov, pitch */
const shoot = async (name, hgt, yaw, d, fov, pt, n = 3) => {
  await E(`(()=>{const c=G.ents[0];const y=(c.yaw||0)+${yaw};const W=c.rig.w;const h=${JSON.stringify(hgt)};
    const t=h=='face'&&W&&W.hea?add(W.hea,m3v(W.Rh||[1,0,0,0,1,0,0,0,1],[0,.02,.2])):h=='head'&&W&&W.hea?add(W.hea,[0,.12,0]):h=='hand'?add(W.haR,[0,-.3,0]):h=='foot'?W.anR:add(c.pos,[0,+h||0,0]);
    const D=[-Math.sin(y),${pt},-Math.cos(y)];CAMV.force=[madd(t,norm(D),-${d}),D,${fov}];return 0})()`);
  await tick(n);
  await p.screenshot({path: `${out}/${name}.png`});
  console.log('shot', name);
};
const PI = Math.PI;
for (let k = 0; k < 8; k++) if (want(`turn-${k}`)) await shoot(`turn-${k}`, 1.6, k * PI / 4, 4.2, .6, -.04);
const close = [
  ['head-front', 'head', 0, 1.6, .45, -.05],
  ['head-34', 'head', .7, 1.6, .45, -.05],
  ['head-side', 'head', PI / 2, 1.6, .45, -.05],
  ['head-low', 'head', .3, 1.8, .45, .35],      // a hunter on the ground looking up at it
  ['head-back', 'head', PI * .85, 1.8, .45, -.1],
  ['face-close', 'head', .2, .85, .45, -.02],
  ['face-front', 'face', 0, 1.0, .5, .05],
  ['face-34', 'face', .75, 1.0, .5, .05],
  ['face-side', 'face', PI / 2, 1.0, .5, .02],
  ['face-low', 'face', .35, 1.0, .5, .4],
  ['torso', 2.0, .35, 3.0, .5, -.02],
  ['hand', 'hand', .9, 1.4, .5, -.2],
  ['foot', 'foot', .5, 1.2, .5, -.35],
];
for (const s of close) if (want(s[0])) await shoot(...s);
if (want('walk') || want('run')) {
  /* it moves along a straight line; the camera follows so the fur and breathing can be seen moving */
  for (const [nm, sp] of [['walk', 2.6], ['run', 7.5]]) {
    if (!want(nm)) continue;
    for (let k = 0; k < 4; k++) {
      await E(`(()=>{const m=G.ents[0];m.ai=null;for(let i=0;i<7;i++){m.vel=[0,0,${sp}];m.pos[2]+=${sp}/30;m.yaw=0;tick(1/30)}return 0})()`);
      await shoot(`${nm}-${k}`, 1.6, .9, 6, .45, -.03, 1);
    }
  }
}
if (want('eyes')) {
  /* (the menu scene eases its monster's eyes back toward its own: set them on again right before the frame) */
  await E(`(()=>{const m=G.ents[0];m.pow=0;m.eye=0;return 0})()`);
  await shoot('eyes-off', 'head', .25, 1.8, .45, -.05, 1);
  await E(`(()=>{const m=G.ents[0];m.pow=5;m.eye=1;return 0})()`);
  for (const [n, h, y, d, f, pt] of [['eyes-on', 'head', .25, 1.8, .45, -.05], ['eyes-on-34', 'head', .7, 1.6, .45, -.02], ['eyes-on-low', 'head', .15, 3, .5, .3], ['eyes-on-far', 1.8, .2, 22, .3, -.02]]) {
    await shoot(n, h, y, d, f, pt, 2); await E(`(()=>{const m=G.ents[0];m.eye=1;tick(1/30);m.eye=1;tick(1/30);return 0})()`); await p.screenshot({path: `${out}/${n}.png`});
  }
  await E(`(()=>{const m=G.ents[0];m.pow=0;m.eye=0;return 0})()`);
}
if (want('climb')) {
  /* up a trunk: latched to the nearest tree, raised a little each frame so the hands and feet climb; the camera stands
     off to the side and behind it (the trunk is between the monster and anyone in front of it) and follows it up */
  console.log(await E(`(()=>{const m=G.ents[0];let t=null,bd=1e9;for(let a=-20;a<=20;a+=4)for(let b=-20;b<=20;b+=4)treesNear(m.pos[0]+a,m.pos[2]+b,q=>{const d=Math.hypot(q.x-m.pos[0],q.z-m.pos[2]);if(q.r>.15&&q.r<.6&&q.H>8&&d<bd){bd=d;t=q}});
    if(!t)return 'no tree';window.__mm=MENU.mon;MENU.mon=null;/* (the menu scene's own walking and turning stops while it climbs) */const a=Math.atan2(m.pos[0]-t.x,m.pos[2]-t.z);m.pos=[t.x+Math.sin(a)*(t.r+.9),terrainH(t.x,t.z)+.4,t.z+Math.cos(a)*(t.r+.9)];m.yaw=a+Math.PI;latch(m,t);window.__ct=t;return 'tree '+bd.toFixed(1)})()`));
  for (let k = 0; k < 3; k++) {
    await E(`(()=>{const m=G.ents[0];for(let i=0;i<12;i++){m.pos[1]+=.06;m.vel=[0,1.5,0];m.state='tree';m.climb=1;tick(1/30)}return 0})()`);
    const st = await E(`(()=>{const m=G.ents[0];return m.state+' y '+(m.pos[1]-terrainH(m.pos[0],m.pos[2])).toFixed(2)})()`);
    console.log('climb', k, st);
    await shoot(`climb-${k}`, 1.4, PI * .72, 5.5, .6, .12, 1);
  }
  await E(`(()=>{const m=G.ents[0];m.state='ok';m.tree=null;m.ground=true;m.pos[1]=terrainH(m.pos[0],m.pos[2]);MENU.mon=window.__mm;return 0})()`);
}
if (want('heat')) {
  /* its own night sight: the monster player's view (the post look it gets in play: post.mon and post.sense) */
  await E(`(()=>{const m=G.ents[0];m.pow=1;m.eye=1;window.POSTF={mon:.6,sense:1};return 0})()`);
  await shoot('heat-34', 1.7, .7, 4.5, .6, -.05);
  await shoot('heat-back', 2.0, PI * .9, 4.2, .6, -.12);
  await E(`(()=>{const m=G.ents[0];m.pow=0;m.eye=0;window.POSTF=null;return 0})()`);
}
if (want('view')) {
  /* how hunters see it: at the height of a person's eyes, at normal brightness */
  for (const d of [5, 10, 20]) await shoot(`view-${d}m`, 1.7, .15, d, .55, -.01);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
