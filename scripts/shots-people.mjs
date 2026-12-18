// Close-ups of worn items, outfits and bodies on several appearances, for visual checks.
// Usage: node scripts/shots-people.mjs [outDir] [only=name,name*] [day] [w=600] [h=600]
// Each case sets an appearance on the menu character (G.ents[1]) and shoots it from a few angles with
// CAMV.force, driving frames by hand (the frame loop does not run under window.__T).
// Cases (prefix names): scarf, scarf-f (female), hockey, hockey-f, bandana, bandana-f, bandana-big, poncho, ghillie, ghillie-1, ghillie-2,
// run-* (several frames of a run cycle with the scarf and mask), bodies (male/female/heavy/thin/tall/short).
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = k => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1);
const out = resolve(process.argv[2] && !process.argv[2].includes('=') && process.argv[2] != 'day' ? process.argv[2] : '.shots-people'); mkdirSync(out, {recursive: true});
const only = arg('only').split(',').filter(Boolean);
const want = n => !only.length || only.some(o => n == o || n.startsWith(o + '-') || (o.endsWith('*') && n.startsWith(o.slice(0, -1))));
const W = +(arg('w') || 600), H = +(arg('h') || 600), day = process.argv.includes('day');
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 400000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
/* wait for the menu scene (its people) to be up; tick it along if it needs frames */
for (let i = 0; i < 120 && !(await p.evaluate(() => window.__E('G.ents&&G.ents[1]&&G.ents[1].rig?1:0'))); i++) { await p.waitForTimeout(500); await p.evaluate(() => window.__E('tick(1/30);0')).catch(() => 0) }
await E(`document.querySelectorAll('#menu,#warn,.scr,#hud,#cust').forEach(x=>x.style.visibility='hidden');0`);
if (day) await E('window.DAY=1');
/* ev=<expression>: evaluated once before the shots (debugging: hide a layer, change a setting) */
if (arg('ev')) await E(arg('ev'));
await E('MF.t=1e9;MF.off=false;0');
const BASE = `st:1,sx:0,ht:0,bw:0,mu:0,ag:.2,sk:1,hs:0,hair:2,hc:1,beard:0,hat:0,f:0,sf:0,top:1,tpt:1,c1:3,c2:11,jk:0,pt:1,pc:0,bt:0,btc:0,gl:0,ov:0`;
const setAp = s => E(`(()=>{const e=G.ents[1];e.ap=cleanAp({${BASE},${s}});e.name='Robin Hale';if(typeof menuEquip=='function')menuEquip(e,e.ap.st,true);return 0})()`);
const tick = n => E(`for(let i=0;i<${n};i++)tick(1/30);0`);
/* camera: aim point (height above the feet, or 'head'), yaw around the person, distance, fov, pitch */
const shoot = async (name, hgt, yaw, d, fov, pt = 0, n = 2) => {
  await E(`(()=>{const c=G.ents[1];const y=(c.yaw||0)+${yaw};const W=c.rig.w;const h=${JSON.stringify(hgt)};const t=h=='head'&&W&&W.hea?add(W.hea,[0,.06,0]):add(c.pos,[0,+h||0,0]);const D=[-Math.sin(y),${pt},-Math.cos(y)];CAMV.force=[madd(t,norm(D),-${d}),D,${fov}];return 0})()`);
  await tick(n);
  await p.screenshot({path: `${out}/${name}.png`}); console.log('shot', name);
};
const around = async (name, hgt, d, fov, pt = 0) => {
  await shoot(name + '-front', hgt, 0.12, d, fov, pt);
  await shoot(name + '-3q', hgt, 0.75, d, fov, pt);
  await shoot(name + '-side', hgt, Math.PI / 2, d, fov, pt);
  await shoot(name + '-back', hgt, Math.PI - .2, d, fov, pt);
};
const cases = [
  ['scarf', 'sf:1,sc:0', 'head', .95, .26],
  ['scarf-f', 'sf:1,sc:2,sx:1,hair:3,c1:8', 'head', .95, .26],
  ['scarf-big', 'sf:1,sc:6,bw:1,mu:.6,hs:4,beard:2,top:5', 'head', 1.0, .26],
  ['hockey', 'f:2,hair:1', 'head', .8, .26],
  ['hockey-f', 'f:2,sx:1,hair:4,hs:2,es:.6', 'head', .8, .26],
  ['hockey-hat', 'f:2,hat:1,hs:3,jw:1', 'head', .8, .26],
  ['bandana', 'f:1,sc:0', 'head', .8, .26],
  ['bandana-f', 'f:8,sc:2,sx:1,hair:4,hs:2', 'head', .8, .26],
  ['bandana-big', 'f:1,sc:5,beard:2,hs:4,jw:1,bw:1', 'head', .8, .26],
  ['glasses', 'f:5,hs:2', 'head', .75, .26],
  ['shades-f', 'f:6,sx:1,hair:8,hs:3', 'head', .75, .26],
  ['hood', 'hat:3,top:5', 'head', .95, .26],
  ['hood-f', 'hat:3,sx:1,hair:3,hs:2,sf:1,sc:4', 'head', .95, .26],
  ['beanie-f', 'hat:1,sx:1,hair:3', 'head', .9, .26],
  ['poncho', 'ov:2', 0.95, 3.2, .38],
  ['poncho-f', 'ov:2,sx:1,hair:3', 0.95, 3.2, .38],
  ['ghillie', 'ov:1,oc:0', 0.95, 3.2, .38],
  ['ghillie-1', 'ov:1,oc:1,sx:1', 0.95, 3.2, .38],
  ['ghillie-2', 'ov:1,oc:2,bw:.8', 0.95, 3.2, .38],
];
for (const [name, ap, h, d, fov] of cases) {
  if (!want(name)) continue;
  await setAp(ap); await tick(3);
  await around(name, h, d, fov);
}
if (want('run')) {
  /* a few frames of running toward the camera's side: the scarf, mask and suit must stay on the body */
  await setAp('sf:1,f:2,hair:3');
  await E(`(()=>{const c=G.ents[1];c.ai=null;window.__r=[...c.pos];return 0})()`);
  for (let k = 0; k < 4; k++) {
    await E(`(()=>{const c=G.ents[1];for(let i=0;i<5;i++){c.vel=[0,0,5];c.pos[2]+=5/30;c.yaw=0;c.run=1;tick(1/30)}return 0})()`);
    await shoot('run-' + k, 1.2, 0.9, 2.4, .4, 0, 1);
  }
  await E(`(()=>{const c=G.ents[1];c.pos=window.__r;c.vel=[0,0,0];return 0})()`);
}
if (want('hair') || only.some(o => o.startsWith('hair-'))) {
  /* every hair style from three-quarter, then hats over long and short hair */
  for (let h = 1; h <= 9; h++) { if (!want('hair-' + h) && only.some(o => o.startsWith('hair-'))) continue; await setAp(`hair:${h},hc:${h % 5},sx:${h % 2}`); await tick(3); await shoot('hair-' + h, 'head', 0.8, .85, .26) }
  for (const [n, ap] of [['beanie', 'hat:1,hair:3,sx:1'], ['cap', 'hat:2,hair:4,sx:1'], ['brim', 'hat:4,hair:2'], ['trapper', 'hat:5,hair:7'], ['hood', 'hat:3,hair:3,sx:1'], ['bucket', 'hat:7,hair:5']]) {
    await setAp(ap); await tick(3); await shoot('hat-' + n, 'head', 0.7, .9, .26);
  }
}
if (want('bodies')) {
  for (const [n, ap] of [['male', ''], ['female', 'sx:1,hair:4,top:4,c1:0'], ['heavy', 'bw:1,top:6'], ['thin', 'bw:-1,mu:-.5,top:4'], ['tall', 'ht:1'], ['short', 'ht:-1,sx:1,hair:8']]) {
    await setAp(ap); await tick(3);
    await shoot('bodies-' + n, 0.95, 0.35, 3.2, .38);
  }
}
await b.close();
if (errs.length) { console.error([...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
