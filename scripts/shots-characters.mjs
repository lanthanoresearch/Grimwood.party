// Close-up screenshots of the characters for visual checks.
// Usage: node scripts/shots-characters.mjs [outDir] [only=name,name] [day] [ap=k:v,k:v] [w=900] [h=900]
// Poses the camera with CAMV.force (test hook) around the menu character (G.ents[1]) and the
// menu monster (G.ents[0]), driving frames by hand (the frame loop does not run under window.__T).
// Views: the plain set (full, face, hands, feet, monster), plus
//   female-*      a female body in the default clothes
//   rand-N        random appearances (fixed seeds)
//   heads         a sheet of every head shape (written as heads-N.png, one per shape)
//   mon-walk-N    the monster walking (several frames: fur and breathing move)
//   mon-eyes-on   the monster's eyes while it sees in the dark
//   tag           a person close by, with the name tag on the chest
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-characters'); mkdirSync(out, {recursive: true});
const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
const want = n => !only.length || only.some(o => n == o || n.startsWith(o + '-') || (o.endsWith('*') && n.startsWith(o.slice(0, -1))));
const day = process.argv.includes('day');
const W = +(process.argv.find(a => a.startsWith('w=')) || 'w=900').slice(2), H = +(process.argv.find(a => a.startsWith('h=')) || 'h=900').slice(2);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => (m.type() == 'error' || m.text().startsWith('[shot]')) && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 400000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
/* wait for the menu scene (its people) to be up; tick it along if it needs frames */
for (let i = 0; i < 120 && !(await p.evaluate(() => window.__E('G.ents&&G.ents[1]&&G.ents[1].rig?1:0'))); i++) { await p.waitForTimeout(500); await p.evaluate(() => window.__E('tick(1/30);0')).catch(() => 0) }
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud').forEach(x=>x.style.visibility='hidden');0`);
if (day) await E('window.DAY=1');
await E('MF.t=1e9;MF.off=false;0');  // keep the menu monster where it stands
/* a fixed, ordinary appearance so shots compare run to run (ap=k:v,... overrides) */
const BASE = `{st:1,sx:0,ht:0,bw:0,mu:0,ag:.2,sk:1,hs:0,hair:2,hc:1,beard:2,hat:0,f:0,top:1,tpt:1,c1:3,c2:11,jk:0,pt:1,pc:0,bt:0,btc:0,gl:0}`;
const extra = (process.argv.find(a => a.startsWith('ap=')) || '').slice(3).replace(/(\w+):/g, '$1:');
const setAp = s => E(`(()=>{const e=G.ents[1];e.ap=cleanAp({...${BASE},${s}});e.name='Robin Hale';if(typeof menuEquip=='function')menuEquip(e,e.ap.st,true);return 0})()`);
await setAp(extra);
const pre = (process.argv.find(a => a.startsWith('js=')) || '').slice(3);
if (pre) await E(pre + ';0');  // a debugging hook: any expression, run once before the shots
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
await tick(10);
/* camera: entity index, aim point (height above the feet, or 'head'), yaw around it, distance, fov, pitch */
const shoot = async (name, ei, hgt, yaw, d, fov, pt, n = 3) => {
  await E(`(()=>{const c=G.ents[${ei}];const y=(c.yaw||0)+${yaw};const W=c.rig.w;const t=${JSON.stringify(hgt)}=='head'&&W&&W.hea?add(W.hea,[0,${ei ? .06 : .1},0]):${JSON.stringify(hgt)}=='eye'&&W&&W.hea?add(W.hea,m3v(W.Rh,[.033,.112,.1])):add(c.pos,[0,${+hgt || 0},0]);const D=[-Math.sin(y),${pt},-Math.cos(y)];const cam=madd(t,norm(D),-${d});window.__cf=[cam,D,${fov}];CAMV.force=window.__cf;return 0})()`);
  await tick(n);
  await p.screenshot({path: `${out}/${name}.png`});
  console.log('shot', name);
};
const basic = [
  ['full-front', 1, 0.95, 0, 3.4, .36, 0],
  ['full-side', 1, 0.95, Math.PI / 2, 3.4, .36, 0],
  ['full-back', 1, 0.95, Math.PI, 3.4, .36, 0],
  ['face', 1, 'head', 0.25, 0.75, .2, 0],
  ['face-side', 1, 'head', Math.PI / 2 - .1, 0.75, .2, 0],
  ['face-close', 1, 'head', 0.15, 0.42, .2, 0],
  ['eye', 1, 'eye', 0.2, 0.2, .12, 0],
  ['torso', 1, 1.2, 0.3, 1.5, .3, 0],
  ['hands', 1, 0.95, 0.6, 1.2, .25, -.1],
  ['feet', 1, 0.15, 0.5, 1.4, .25, -.25],
  ['mon-full', 0, 1.9, 0, 6.5, .42, 0],
  ['mon-head', 0, 'head', 0.3, 1.9, .3, 0],
];
for (const s of basic) if (want(s[0])) await shoot(...s);
if (want('female')) {
  await setAp(`sx:1,hair:3,beard:0,${extra}`); await tick(2);
  await shoot('female-front', 1, 0.9, 0, 3.2, .36, 0);
  await shoot('female-side', 1, 0.9, Math.PI / 2, 3.2, .36, 0);
  await shoot('female-face', 1, 'head', 0.3, 0.75, .2, 0);
}
if (want('rand')) for (let i = 0; i < 6; i++) {
  await E(`(()=>{let s=${i * 7919 + 13};const r=Math.random;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const a=randAp();Math.random=r;G.ents[1].ap=cleanAp(a);return 0})()`);
  await tick(2);
  await shoot(`rand-${i}`, 1, 0.95, 0.35, 3.3, .36, 0);
  await shoot(`rand-${i}-face`, 1, 'head', 0.35, 0.8, .2, 0);
}
if (want('heads')) for (let i = 0; i < 8; i++) {
  await setAp(`hs:${i},hair:0,beard:0,hat:2,${extra}`); await tick(2);
  await shoot(`heads-${i}`, 1, 'head', 0.4, 0.8, .2, 0);
}
if (want('mon-walk')) {
  /* the monster walks a straight line toward the camera's side; frames from a moving camera that keeps it framed */
  await E(`(()=>{const m=G.ents[0];m.ai=null;window.__mw={p:[...m.pos],t:0};return 0})()`);
  for (let k = 0; k < 4; k++) {
    await E(`(()=>{const m=G.ents[0];for(let i=0;i<9;i++){m.vel=[0,0,2.6];m.pos[2]+=2.6/30;m.yaw=0;tick(1/30)}return 0})()`);
    await shoot(`mon-walk-${k}`, 0, 1.4, 0.9, 4.2, .42, 0, 1);
  }
}
if (want('mon-eyes-on')) {
  await E(`(()=>{const m=G.ents[0];m.pow=5;m.eye=1;return 0})()`);
  await shoot('mon-eyes-on', 0, 'head', 0.25, 1.7, .3, 0);
  await E(`(()=>{const m=G.ents[0];m.pow=0;m.eye=0;return 0})()`);
}
if (want('tag')) {
  await setAp(extra); await tick(2);
  await shoot('tag', 1, 1.35, 0.15, 2.2, .25, -.05);
  await shoot('tag-far', 1, 1.2, 0.15, 5.6, .3, -.05);
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
