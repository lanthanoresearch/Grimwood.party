// Feet stay planted while the height (and build, and body type) changes on the character screen.
// Drives frames by hand (window.__T), sweeps the Height slider frame by frame like a drag, jumps it end to end,
// and checks every frame: the lowest foot joint stays on the ground (scaled by height) and the hips do not sit
// down and pop back. Also checks a person in a night (in-game) the same way. Saves a strip of frames to look at.
// Usage: node scripts/test-height.mjs [outDir]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-height'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 320, height: 240}});  // small: the numbers do not need pixels
const errs = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 180000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
/* one frame, then where the feet and hips are, relative to the ground and to the person's height */
await E(`window.__probe=(c)=>{const W=c.rig.w,g=terrainH(c.pos[0],c.pos[2]),h=c.ap.h||1;const foot=Math.min(W.anL[1],W.anR[1],W.baL[1],W.baR[1])-g;return{h,foot:foot/h,pel:(W.pel[1]-g)/h}};0`);
const fails = [];
const run = async (label, setup, frames, each) => {
  await E(setup);
  return E(`(()=>{const R=[],f=${each};for(let i=0;i<${frames};i++){f(i);tick(1/30);R.push(__probe(${label.startsWith('game') ? 'G.me' : 'G.ents[1]'}))}return R})()`);
};
const check = (label, R, ref) => {
  let worst = 0, wp = 0;
  for (const r of R) { worst = Math.max(worst, Math.abs(r.foot - ref.foot)); wp = Math.max(wp, Math.abs(r.pel - ref.pel)) }
  const ok = worst < .02 && wp < .03;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label.padEnd(34)} foot drift ${(worst * 100).toFixed(1)} cm/m, hip drift ${(wp * 100).toFixed(1)} cm/m over ${R.length} frames`);
  if (!ok) fails.push(label);
};
/* the character screen, body tab */
await E(`openCust('body');for(let i=0;i<40;i++)tick(1/30);0`);
for (const [sx, bld] of [[0, 0], [1, 1], [.5, -1]]) {
  const base = `setAp({...ME.ap,sx:${sx},b:${bld},h:1});for(let i=0;i<30;i++)tick(1/30);0`;
  await E(base);
  const ref = await E(`__probe(G.ents[1])`);
  /* dragging: a new value every frame, down to the shortest and up to the tallest */
  const drag = await run(`cust drag sx${sx} b${bld}`, '0', 50, `i=>{const v=i<25?1-.08*i/24:.92+.16*(i-25)/24;setAp({...ME.ap,h:+v.toFixed(2)})}`);
  /* a jump from one end to the other, then holding still */
  const jump = await run(`cust jump sx${sx} b${bld}`, `setAp({...ME.ap,h:.92});0`, 30, `i=>{if(i==8)setAp({...ME.ap,h:1.08})}`);
  /* build changes too */
  const bl = await run(`cust build sx${sx}`, '0', 30, `i=>{setAp({...ME.ap,b:Math.sin(i*.4)})}`);
  check(`customize: drag height (sex ${sx}, build ${bld})`, drag, ref);
  check(`customize: jump height (sex ${sx}, build ${bld})`, jump, ref);
  check(`customize: change build (sex ${sx})`, bl, ref);
}
/* a strip to look at: the person while the slider is dragged */
await p.setViewportSize({width: 700, height: 500});
await E(`setAp({...ME.ap,sx:0,b:0,h:1});for(let i=0;i<60;i++)tick(1/30);0`);
for (let i = 0; i < 6; i++) {
  await E(`setAp({...ME.ap,h:${(0.92 + 0.032 * i).toFixed(3)}});tick(1/30);tick(1/30);0`);
  await p.screenshot({path: `${out}/drag-${i}.png`});
}
/* the main menu after leaving the character screen */
await E(`closeCust();for(let i=0;i<40;i++)tick(1/30);0`);
const refM = await E(`__probe(G.ents[1])`);
check('main menu: idle after closing', await run('menu idle', '0', 20, 'i=>0'), refM);
/* in a night: a person of a different height stands on the ground, and nothing pops when they start moving */
await p.setViewportSize({width: 320, height: 240});
await E(`ME.ap={...ME.ap,h:1.08};SET.role='h';S.tut=1;hostGame(1);$('bGo').click();0`);
for (let k = 0; k < 10 && await E(`G.phase`) != 'play'; k++) await E(`G.ct=CUTL;for(let i=0;i<5;i++)tick(1/30);0`);
for (let k = 0; k < 4; k++) await E(`for(let i=0;i<15;i++)tick(1/30);0`);
const refG = await E(`__probe(G.me)`);
check('in a night: standing, height 1.08', await run('game stand', '0', 20, 'i=>0'), refG);
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
if (fails.length) { console.error(fails.length + ' checks failed'); process.exit(1); }
console.log('height ok');
