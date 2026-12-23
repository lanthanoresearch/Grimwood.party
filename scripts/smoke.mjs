// Headless smoke test: boots the game, shoots the menu, starts a solo night as a hunter and as the
// monster, plays a few seconds each (stepped by hand), and fails on any page error, a black picture, a clock that
// stands still or a person who cannot walk.
// Usage: node scripts/smoke.mjs [outDir]   (screenshots go to outDir, default ./.smoke)
// ONE_PROCESS=1: the graphics run inside the browser process (less memory, for a crowded machine)
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.smoke'); mkdirSync(out, {recursive: true});
/* a machine short of memory: QA_ROLE=h or m plays only that one, in a browser of its own; QA_SIZE=320x180 draws less */
const [VW, VH] = (process.env.QA_SIZE || '640x360').split('x').map(Number);
const url = 'file://' + resolve('index.html');
let errs = [], bad = [], b = null;
/* one role in a browser of its own: a night each, so that neither has to hold two in memory */
async function run(role) {
errs = []; bad = [];
b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', ...(process.env.ONE_PROCESS ? ['--in-process-gpu'] : []), ...(process.env.QA_EXTRA ? process.env.QA_EXTRA.split(' ') : [])]});
const p = await b.newPage({viewport: {width: VW, height: VH}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
p.setDefaultTimeout(240000);
/* headless Chromium runs away under pointer lock: even an empty page takes gigabytes in a minute or two and is killed.
   The night never needs the real lock here, so it is not taken; everything else is as players have it. */
await p.addInitScript(() => { Element.prototype.requestPointerLock = async () => {} });
/* the lowest quality: this proves that a night draws and plays, on a machine without a graphics card */
await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', JSON.stringify('low')) } catch (e) {} });
await p.goto(url);
await p.waitForFunction(() => window.__E, null, {timeout: 240000});
await p.evaluate(() => window.__ready);
await p.evaluate(() => window.__E(`Q=QUAL.low;0`));
const E = s => p.evaluate(s => window.__E(s), s);
const shot = async n => { await p.screenshot({path: `${out}/${n}.png`}); console.log('shot', n); };
await p.waitForTimeout(1500);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await p.waitForTimeout(4000); await shot('01-menu');
/* under window.__T the page's own frame loop does not run: the night is played here, step by step, with the same calls */
const need = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) bad.push(what) };
/* one drawn frame, read back at once: how bright it is on average, and how much is in it */
const look = async n => {
  const q = JSON.parse(await E(`(()=>{tick(.016);draw(.016);const c=document.createElement('canvas');c.width=480;c.height=270;const x=c.getContext('2d');x.drawImage(canvas,0,0,480,270);const d=x.getImageData(0,0,480,270).data;let s=0,v=0,n=d.length/4;for(let i=0;i<d.length;i+=4){const l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;s+=l;v+=l*l}return JSON.stringify({mean:s/n,dev:Math.sqrt(Math.max(0,v/n-(s/n)**2)),url:canvas.toDataURL('image/jpeg',.9)})})()`));
  writeFileSync(`${out}/${n}.jpg`, Buffer.from(q.url.split(',')[1], 'base64')); console.log('shot', n, 'light', q.mean.toFixed(1), 'detail', q.dev.toFixed(1)); return q;
};
{
  const who = role == 'h' ? 'hunter' : 'monster';
  await E(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1)`); await p.waitForTimeout(500);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 60 && await E(`G.phase`) != 'play'; i++) { if (await p.isVisible('#hwS')) await E(`$('hwS').click()`); await E(`if(G.phase=='cut')G.ct=CUTL;logic(.05);0`); await p.waitForTimeout(100) }
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  need(await E(`G.phase`) == 'play' && await E(`!!G.me&&!!G.me.mon`) == (role == 'm'), who + ': the night begins');
  const a = await look(`02-play-${role}`);
  need(a.mean > 1.5 && a.dev > 2, who + ': the woods are on the screen, not black');
  /* five seconds of play, walking */
  const t0 = await E(`JSON.stringify([G.t,G.me.pos])`);
  for (let k = 0; k < 10; k++) await E(`IN.d.fwd=1;for(let i=0;i<30;i++)logic(.0167);0`);
  const [[g0, p0], [g1, p1]] = [JSON.parse(t0), JSON.parse(await E(`IN.d={};JSON.stringify([G.t,G.me.pos])`))];
  need(g1 - g0 > 4, who + ': the clock runs (' + (g1 - g0).toFixed(1) + ' s)');
  need(p1.every(Number.isFinite) && Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 1.5, who + ': walking walks (' + Math.hypot(p1[0] - p0[0], p1[2] - p0[2]).toFixed(1) + ' m)');
  await look(`03-move-${role}`);
  await E('toMenu()'); await p.waitForTimeout(1000);
}
await b.close();
}
/* a browser that dies (a machine out of memory) is started again, three times at most; a failure of the game is not tried again */
const allErrs = [], allBad = [];
for (const role of process.env.QA_ROLE || 'hm') for (let n = 1; ; n++) try { await run(role); allErrs.push(...errs); allBad.push(...bad); break } catch (e) {
  await b?.close().catch(() => {});
  if (n > 3 || !/crashed|has been closed/.test(e.message)) throw e;
  console.log('the browser died (' + e.message.split('\n')[0] + '), once more');
}
if (allErrs.length) { console.error('ERRORS:\n' + [...new Set(allErrs)].join('\n')); process.exit(1); }
if (allBad.length) { console.error('NOT RIGHT:\n' + allBad.join('\n')); process.exit(1); }
console.log('smoke ok');
process.exit(0);
