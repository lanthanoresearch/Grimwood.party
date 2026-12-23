// Feet stay planted while the height (and build, and body type) changes on the character screen.
// Drives frames by hand (window.__T), sweeps the Height slider frame by frame like a drag, jumps it end to end,
// and checks every frame: the lowest foot joint stays on the ground (scaled by height) and the hips do not sit
// down and pop back. Also checks a person in a night (in-game) the same way. Saves a strip of frames to look at.
// Usage: node scripts/test-height.mjs [outDir] [q=low]   (q=low: the light renderer, when the machine is short of memory)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-height');
const q = (process.argv.find(a => a.startsWith('q=')) || '').slice(2); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 320, height: 240}});  // small: the numbers do not need pixels
const errs = [];
p.setDefaultNavigationTimeout(0);   // (a busy machine takes longer than half a minute to open the page)
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.addInitScript(() => { window.__T = 1; });
if (q) await p.addInitScript(q => localStorage.setItem('gw_q', JSON.stringify(q)), q);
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
  const drag = await run(`cust drag sx${sx} b${bld}`, '0', 50, `i=>{const v=i<25?1-.17*i/24:.83+.34*(i-25)/24;setAp({...ME.ap,h:+v.toFixed(2)})}`);
  /* a jump from one end to the other, then holding still */
  const jump = await run(`cust jump sx${sx} b${bld}`, `setAp({...ME.ap,h:.83});0`, 30, `i=>{if(i==8)setAp({...ME.ap,h:1.17})}`);
  /* build changes too */
  const bl = await run(`cust build sx${sx}`, '0', 30, `i=>{setAp({...ME.ap,b:Math.sin(i*.4)})}`);
  check(`customize: drag height (sex ${sx}, build ${bld})`, drag, ref);
  check(`customize: jump height (sex ${sx}, build ${bld})`, jump, ref);
  check(`customize: change build (sex ${sx})`, bl, ref);
  if (sx == 0 && bld == 0) var refC = ref;
}
/* a strip to look at: the person while the slider is dragged */
await p.setViewportSize({width: 700, height: 500});
await E(`setAp({...ME.ap,sx:0,b:0,h:1});for(let i=0;i<60;i++)tick(1/30);0`);
for (let i = 0; i < 6; i++) {
  await E(`setAp({...ME.ap,h:${(0.83 + 0.068 * i).toFixed(3)}});tick(1/30);tick(1/30);0`);
  await p.screenshot({path: `${out}/drag-${i}.png`});
}
/* the main menu after leaving the character screen */
await E(`closeCust();for(let i=0;i<40;i++)tick(1/30);0`);
const refM = await E(`__probe(G.ents[1])`);
check('main menu: idle after closing', await run('menu idle', '0', 20, 'i=>0'), refM);
/* in a night: a person of a different height stands on the ground exactly as a default person does on the
   character screen (refC: the same feet and hips per metre of height), and stays there. Each night starts in a
   fresh page, entered one frame per call the way shots-world does. */
await p.close();
for (const hh of [1.17, .83]) {
  /* a phone-sized touch page: desktop-sized headless pages run the software renderer out of memory in a night */
  const gx = await b.newContext({viewport: {width: 640, height: 360}, isMobile: true, hasTouch: true, deviceScaleFactor: 1});
  const g0 = await gx.newPage();  g0.setDefaultNavigationTimeout(0);
  g0.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await g0.addInitScript(() => { window.__T = 1; });
  if (q) await g0.addInitScript(q => localStorage.setItem('gw_q', JSON.stringify(q)), q);
  await g0.goto('file://' + resolve('index.html'));
  await g0.waitForFunction(() => window.__E, null, {timeout: 180000});
  await g0.evaluate(() => window.__ready);
  const G0 = s => g0.evaluate(s => window.__E(s), s);
  if (await g0.isVisible('#wY')) await G0(`$('wY').click()`);
  await G0(`window.__probe=(c)=>{const W=c.rig.w,g=terrainH(c.pos[0],c.pos[2]),h=c.ap.h||1;const foot=Math.min(W.anL[1],W.anR[1],W.baL[1],W.baR[1])-g;return{h,foot:foot/h,pel:(W.pel[1]-g)/h}};0`);
  await G0(`setAp({...ME.ap,sx:0,b:0,h:${hh}});SET.role='h';SET.soloWho='ai';S.tut=1;hostGame(1);$('bGo').click();0`);
  for (let k = 0; k < 30 && await G0(`G.phase`) != 'play'; k++) await G0(`G.ct=CUTL;tick(.05);0`);
  for (let k = 0; k < 40; k++) await G0(`tick(1/30);0`);
  const g = []; for (let k = 0; k < 20; k++) g.push(await G0(`tick(1/30);__probe(G.me)`));
  console.log(`     in a night, height ${hh} (${await G0('G.me.ap.h')}): feet ${(g[0].foot * 100).toFixed(1)} cm/m above the ground, hips ${(g[0].pel * 100).toFixed(1)} (character screen ${(refC.foot * 100).toFixed(1)}, ${(refC.pel * 100).toFixed(1)})`);
  check(`in a night: standing, height ${hh}`, g, refC);
  await gx.close();
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
if (fails.length) { console.error(fails.length + ' checks failed'); process.exit(1); }
console.log('height ok');
