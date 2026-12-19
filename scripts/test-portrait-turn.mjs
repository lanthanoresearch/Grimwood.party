// The profile portrait never vanishes while it is turned: drags (mouse and touch), arrow keys, fast spins,
// on your own profile, at desktop and phone sizes. Counts the figure's pixels on the visible canvas each step.
// Usage: node scripts/test-portrait-turn.mjs [outDir]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.shots-portrait'); mkdirSync(out, {recursive: true});
const url = 'file://' + resolve('index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errs = []; let bad = 0;
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const VIEW = {desk: {viewport: {width: 1280, height: 720}}, side: {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 2}};
for (const sz of Object.keys(VIEW)) {
  const ctx = await b.newContext(VIEW[sz]), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(sz + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(sz + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1 });
  await p.goto(url);
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  /* the game's own frame loop runs behind the panel, as on a real device (the menu scene keeps drawing) */
  await E(`running=true;last=performance.now();requestAnimationFrame(frame);0`);
  await E(`frOpen();profOpen('me',true);0`); await sleep(1500);
  /* how much of the visible picture is the figure (non-transparent pixels), and which canvas shows */
  const cover = () => E(`(()=>{const box=$('frV3').querySelector('.port.stage');if(!box)return -1;const cv=[...box.querySelectorAll('canvas')].find(c=>!c.hidden&&c.style.visibility!='hidden');if(!cv||!cv.width)return -2;const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]>20)n++;return n/(d.length/16)})()`);
  const check = async (what) => { const c = await cover(); if (!(c > .01)) { bad++; console.log('VANISHED', sz, what, c); await p.screenshot({path: `${out}/${sz}-vanished-${bad}.png`}) } return c };
  console.log(sz, 'at rest', (await check('rest')).toFixed(3));
  const box = await p.locator('#frV3 .port.stage').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  /* mouse / touch drags: slow, fast, very long, back and forth; check while dragging and after */
  for (const [dx, steps] of [[60, 6], [300, 3], [900, 2], [-1500, 4], [2400, 30], [-200, 1]]) {
    if (sz == 'side') {
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: cx, y: cy}]});
      for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: cx + dx * i / steps, y: cy}]}); await sleep(30); await check('touch drag ' + dx + ' step ' + i) }
      await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    } else {
      await p.mouse.move(cx, cy); await p.mouse.down();
      for (let i = 1; i <= steps; i++) { await p.mouse.move(cx + dx * i / steps, cy); await sleep(30); await check('drag ' + dx + ' step ' + i) }
      await p.mouse.up();
    }
    for (let i = 0; i < 6; i++) { await sleep(60); await check('after drag ' + dx + ' ' + i) }
  }
  await p.screenshot({path: `${out}/${sz}-after-drags.png`});
  /* arrow keys, held */
  await E(`$('frV3').querySelector('.port.stage').focus()`);
  for (let i = 0; i < 25; i++) { await p.keyboard.press(i < 15 ? 'ArrowRight' : 'ArrowLeft'); await sleep(25); await check('key ' + i) }
  for (let i = 0; i < 8; i++) { await sleep(80); await check('after keys ' + i) }
  /* every angle */
  for (let a = 0; a < 64; a++) { await E(`PROF.stage.want=PROF.stage.yaw=${(a / 64 * Math.PI * 2).toFixed(3)}+${a > 32 ? 'Math.PI*40' : 0};PROF.stage.redraw();0`); await check('angle ' + a) }
  await p.screenshot({path: `${out}/${sz}-end.png`});
  await ctx.close();
}
await b.close();
if (errs.length) console.log('ERRORS:\n' + [...new Set(errs)].join('\n'));
console.log(bad ? 'FAIL: the figure vanished ' + bad + ' times' : 'portrait ok');
process.exit(bad || errs.length ? 1 : 0);
