// QA round 2 probes for ui-phone: controls sub-tab overlap, sunset -> how to play -> touch HUD sequence,
// graphics presets/custom/restart offer, keyboard focus on desktop, customize at 360x740.
// Usage: node scripts/qa2-ui-phone.mjs [outDir] [part]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] || '.qa2-ui'); mkdirSync(out, {recursive: true});
const part = process.argv[3] || 'all';
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const errs = [];
async function page(w, h, mobile, q) {
  const ctx = await b.newContext({viewport: {width: w, height: h}, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.addInitScript(() => { window.__T = 1; });
  if (q) await p.addInitScript(q => localStorage.setItem('gw_q', JSON.stringify(q)), q);
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`Net.send=()=>{};menuScene();show('menu');for(let i=0;i<10;i++)tick(1/15);0`);
  return {p, E, ctx};
}
const OVL = `(()=>{const t=document.querySelector('#pane .stabs');if(!t)return 'no stabs';const r=t.getBoundingClientRect(),n=t.nextElementSibling.getBoundingClientRect();return {tabs:[Math.round(r.top),Math.round(r.bottom)],next:[Math.round(n.top),Math.round(n.bottom)],overlap:n.top<r.bottom-1,scrollTop:$('pane').scrollTop}})()`;
if (part == 'all' || part == 'tabs') {
  for (const [w, h, m, q] of [[844, 390, true], [390, 844, true], [1280, 720, false, 'low']]) {
    const {p, E, ctx} = await page(w, h, m, q);
    for (const t of ['gen', 'touch', 'kb', 'pad']) {
      await E(`ctlTab='${t}';openSet('controls');0`);
      await p.waitForTimeout(300);
      console.log(w + 'x' + h, t, JSON.stringify(await E(OVL)));
      await p.screenshot({path: `${out}/tabs-${w}-${t}.png`});
    }
    /* a real click on the Keyboard sub-tab */
    await E(`ctlTab='gen';openSet('controls');0`);
    await p.click('#pane .stabs button:nth-child(3)');
    await p.waitForTimeout(300);
    console.log(w + 'x' + h, 'clicked kb', JSON.stringify(await E(OVL)));
    await p.screenshot({path: `${out}/tabs-${w}-kb-click.png`});
    await ctx.close();
  }
}
if (part == 'all' || part == 'cut') {
  const {p, E, ctx} = await page(844, 390, true);
  await E(`S.tut=0;SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();0`);
  const st = () => E(`({ph:G.phase,ct:+G.ct.toFixed(1),cine:document.body.classList.contains('cine'),touch:getComputedStyle($('touch')).display!='none'&&!$('touch').hidden,pz:getComputedStyle($('pz')).display!='none'&&!$('pz').hidden,skip:!$('bSkip').hidden,how:!$('how').hidden,lock:!!document.pointerLockElement})`);
  for (const [i, n] of [[0, 8], [1, 30], [2, 40]]) {
    await E(`for(let i=0;i<${n};i++)tick(1/15);0`);
    console.log('cut', i, JSON.stringify(await st()));
    await p.screenshot({path: `${out}/cut-${i}.png`});
  }
  await E(`G.ct=CUTL-.05;for(let i=0;i<3;i++)tick(1/15);0`);
  await p.waitForTimeout(2500);
  console.log('after sunset', JSON.stringify(await st()));
  await p.screenshot({path: `${out}/cut-how.png`});
  await p.tap('#hwY').catch(e => console.log('click how failed', e.message));
  await E(`for(let i=0;i<6;i++)tick(1/15);0`);
  console.log('after how', JSON.stringify(await st()));
  await p.screenshot({path: `${out}/cut-after-how.png`});
  await ctx.close();
}
if (part == 'all' || part == 'gfx') {
  const {p, E, ctx} = await page(844, 390, true);
  await E(`openSet('graphics');0`);
  await p.screenshot({path: `${out}/gfx-0.png`});
  /* Quality stepper: press the right arrow until Battery saver or High */
  const steps = [];
  for (let i = 0; i < 6; i++) { await p.tap('#pane button.sa[aria-label=Next] >> nth=0').catch(() => {}); steps.push(await E(`gfxPre()`)); }
  console.log('quality steps', steps.join(' '));
  await E(`gfxSet('battery');drawSet();0`);
  await p.screenshot({path: `${out}/gfx-battery.png`});
  await E(`gfxOpt('tier','high');drawSet();0`);
  await p.waitForTimeout(300);
  await p.screenshot({path: `${out}/gfx-custom-restart.png`});
  console.log('pending', await E(`gfxPending()`), 'pane scroll', await E(`$('pane').scrollHeight-$('pane').clientHeight`));
  await ctx.close();
}
if (part == 'all' || part == 'kb') {
  const {p, E, ctx} = await page(1280, 720, false, 'low');
  await E(`openSet('graphics');0`);
  for (let i = 0; i < 9; i++) await p.keyboard.press('Tab');
  console.log('focus', await E(`(document.activeElement.closest('.sr')||document.activeElement).textContent.slice(0,40)`));
  await p.screenshot({path: `${out}/kb-gfx.png`});
  await E(`closeSet();show('menu');0`);
  await E(`Net.kind='online';hostGame(0);0`);
  await p.waitForTimeout(300);
  await p.screenshot({path: `${out}/dt-create.png`});
  await E(`openAdv();0`); await p.waitForTimeout(300);
  await p.screenshot({path: `${out}/dt-create-adv.png`});
  await ctx.close();
}
await b.close();
console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'no page errors');
