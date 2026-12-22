// Pictures of the Monster toughness option in Advanced options with the line under it that says what it means
// (its life in revolver shots and axe blows, whoever plays the monster): desktop 1280x720, a phone sideways
// (844x390) and upright (390x844), at each of Weak, Normal, Tough and Ridiculous. Also checks the line's text
// follows the setting and that the summary on Create a game names it.
// Usage: node scripts/shots-monster-toughness.mjs [out=.shots-gp/toughness]
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)('playwright');
import {resolve} from 'node:path';
import {mkdirSync} from 'node:fs';
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = arg('out', '.shots-gp/toughness'); mkdirSync(out, {recursive: true});
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const errs = []; let fails = 0;
for (const [nm, w, h, touch] of [['desk', 1280, 720, false], ['phone', 844, 390, true], ['tall', 390, 844, true]]) {
  const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(nm + ': ' + e.message));
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1 });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  await p.waitForTimeout(800);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`SET.role='h';SET.soloWho='ai';hostGame(1)`); await p.waitForTimeout(600);
  await E(`$('bAdv').click()`); await p.waitForTimeout(500);
  for (const t of [0, 1, 2, 3]) {
    await E(`SET.opt={...SET.opt,tough:${t}};svL()`); await p.waitForTimeout(250);
    await p.evaluate(() => document.querySelector('#sTough').scrollIntoView({block: 'center'}));
    await p.waitForTimeout(200);
    const txt = await E(`$('sTough').querySelector('[aria-pressed=true] small').textContent`), vis = await p.isVisible('#sTough');
    const life = [400, 700, 1100, 2500][t];
    const good = vis && parseInt(txt) == life;
    console.log(nm, t, good ? 'ok  ' : 'FAIL', JSON.stringify(txt)); if (!good) fails++;
    await p.screenshot({path: `${out}/${nm}-tough${t}.png`});
  }
  await E(`$('bAdvX').click()`); await p.waitForTimeout(300);
  console.log(nm, 'summary:', await E(`$('advSum').textContent`));
  await ctx.close();
}
await b.close();
if (errs.length) { console.log('page errors', errs); fails++ }
console.log(fails ? 'TOUGHNESS FAIL' : 'toughness ok'); process.exit(fails ? 1 : 0);
