// Headless smoke test: boots the game, shoots the menu, starts a solo night as a hunter and as the
// monster, plays a few seconds each, and fails on any page error.
// Usage: node scripts/smoke.mjs [outDir]   (screenshots go to outDir, default ./.smoke)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.smoke'); mkdirSync(out, {recursive: true});
const url = 'file://' + resolve('index.html');
const errs = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}});
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
await p.addInitScript(() => { window.__T = 1; });
await p.goto(url);
await p.waitForFunction(() => window.__E, null, {timeout: 60000});
await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s);
const shot = async n => { await p.screenshot({path: `${out}/${n}.png`}); console.log('shot', n); };
await p.waitForTimeout(1500);
if (await p.isVisible('#wY')) await E(`$('wY').click()`);
await p.waitForTimeout(4000); await shot('01-menu');
for (const role of ['h', 'm']) {
  await E(`SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';hostGame(1)`); await p.waitForTimeout(500);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(500); if (await p.isVisible('#hwS')) await E(`$('hwS').click()`); if (await E(`G.phase`) == 'cut') await E('G.ct=CUTL'); if (await E(`G.phase`) == 'play') break; }
  console.log(role, 'phase', await E('G.phase'));
  await p.waitForTimeout(5000); await shot(`02-play-${role}`);
  await E(`IN.d.KeyW=1`); await p.waitForTimeout(3000); await E(`IN.d={}`); await shot(`03-move-${role}`);
  await E('toMenu()'); await p.waitForTimeout(2000);
}
await b.close();
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].join('\n')); process.exit(1); }
console.log('smoke ok');
