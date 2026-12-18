// Screenshots of the cutscenes: the sunset intro for a few match seeds (same framing, different sky),
// the sunrise at the end of a night (survivors, then the monster alone), and the results screen.
// Drives frames by hand (window.__T).
// Usage: node scripts/shots-cutscenes.mjs [outDir] [w=960] [h=540] [only=cut,rise,mon]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-cut'); mkdirSync(out, {recursive: true});
const W = +arg('w', 960), H = +arg('h', 540), only = arg('only', '').split(',').filter(Boolean);
const want = n => !only.length || only.includes(n);
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: W, height: H}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto('file://' + resolve('index.html'));
await p.waitForFunction(() => window.__E, null, {timeout: 120000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const tick = (n, dt = 1 / 30) => E(`for(let i=0;i<${n};i++)tick(${dt});0`);
const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r(); }))));
const shot = async n => { await settle(); await p.waitForTimeout(250); await settle(); await p.screenshot({path: `${out}/${n}.png`, timeout: 180000}); console.log('shot', n); };
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
/* start a solo night as one of the hunted and wait for the intro */
async function startNight(role = 'h') {
  await E(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1)`); await p.waitForTimeout(300);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 60; i++) { await p.waitForTimeout(500); if (await p.isVisible('#hwS')) await E(`$('hwS').click()`); if (['cut', 'play'].includes(await E('G.phase'))) break; }
  console.log('phase', await E('G.phase'));
}
if (want('cut')) {
  await startNight();
  /* same match, three different seeds for the sky: framing stays, the sunset changes */
  for (const sd of ['A1', 'QX', 'Z9']) {
    await E(`T0=0;G.cutL=null;cutStart({seed:'${sd}'});G.ct=4.5;0`); await tick(2);
    await shot('01-sunset-' + sd);
  }
  await E(`G.ct=10.5;0`); await tick(2); await shot('02-sunset-late');
  await E(`G.ct=CUTL;0`); await tick(4);
}
if (want('rise') || want('mon')) {
  if (!want('cut')) { await startNight(); await E(`G.ct=CUTL;0`); await tick(4); }
  await tick(10);
  /* a couple of the AI live, at the player's side */
  const kind = want('rise') ? 'dawn' : 'monster';
  if (kind == 'monster') await E(`for(const h of hunters()){h.state='dead';h.life=0;h.deadAt=G.t}0`);
  await E(`G.R=null;endGame('${kind}');G.R=result('${kind}');showEnd();0`);
  for (const [t, n] of [[0, 1], [3, 2], [6, 3], [9.5, 4]]) {
    await E(`RISE.t=${t};0`); await tick(2);
    await shot(`10-rise-${kind}-${n}`);
  }
  await E(`RISE.t=RISEL-.1;0`); await tick(3); await tick(20, 1 / 15);
  await shot(`11-results-${kind}`);
  await E(`$('end').querySelector('.rw') && $('end').querySelector('.rw').click();0`); await tick(15, 1 / 15);
  await shot(`12-results-${kind}-focus`);
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
console.log('shots ok');
