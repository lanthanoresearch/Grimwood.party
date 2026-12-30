// Settings > Graphics and the hold/tap switches: presets fill every option and reach the live renderer numbers,
// one changed option makes the preset Custom, options built at load ask for a restart, the frame rate limit and the
// depth of field reach the frame loop and the menu, and "Hold to run" drives every run button.
// Usage: node scripts/test-graphics.mjs
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const errs = [], fails = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m) };
for (const mobile of [true, false]) {
  const ctx = await b.newContext({viewport: mobile ? {width: 844, height: 390} : {width: 1280, height: 720}, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__T = 1 });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  const dev = mobile ? 'phone' : 'desktop';
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  /* a fresh device starts on Auto; phones are capped at 30 frames a second */
  ok(await E(`gfxPre()`) == 'auto', `${dev}: a new device starts on Auto`);
  ok(await E(`GFX.fps`) == (mobile ? 30 : 0), `${dev}: Auto frame rate limit is ${mobile ? '30' : 'none'}`);
  ok(await E(`Q===QUAL[GFX.boot.tier]`), `${dev}: the renderer was built with Auto's tier (${await E('GFX.boot.tier')})`);
  /* Battery saver */
  await E(`openSet('graphics');[...$('pane').querySelector('.sr.wide .seg').querySelectorAll('button[data-v]')].find(b=>b.dataset.v=='battery').click();0`);
  const bs = await E(`({p:gfxPre(),sc:Q.sc,fps:GFX.fps,nl:Q.nl,ao:Q.ao,dof:GFX.dof,ug:Q.ug,saved:JSON.parse(localStorage.getItem('gw_set')).gfx.p})`);
  ok(bs.p == 'battery' && bs.saved == 'battery', `${dev}: Battery saver is chosen and saved`);
  ok(bs.sc == .6 && bs.fps == 30 && bs.nl == 4 && bs.ao == 0 && bs.dof === false, `${dev}: Battery saver reaches the renderer at once (resolution ${bs.sc}, ${bs.fps} fps, ${bs.nl} lights, no contact shadows, no depth of field)`);
  ok(await E(`gfxPending()==(GFX.boot.tier!='low')&&!!$('pane').querySelector('.sr.warn')==gfxPending()`), `${dev}: a restart is offered only if the tier differs from the one loaded`);
  /* every preset keeps a phone at 30 frames a second (a computer has no limit) */
  const pf = await E(`['low','med','high'].map(k=>{gfxSet(k);return GFX.fps}).join(',')`);
  ok(pf == (mobile ? '30,30,30' : '0,0,0'), `${dev}: Low, Medium and High frame rate limit ${pf}`);
  await E(`gfxSet('battery');drawSet();0`);
  /* one option changed: Custom */
  await E(`[...$('pane').querySelectorAll('.sr')].find(r=>r.firstChild.firstChild.textContent=='Resolution').querySelector('button[data-v="1"]').click();0`);
  const cu = await E(`({p:gfxPre(),sc:Q.sc,fps:GFX.fps,label:$('pane').querySelector('.sr.wide button[aria-pressed=true]').textContent})`);
  ok(cu.p == 'custom' && cu.sc == 1 && cu.fps == 30 && cu.label == 'Custom', `${dev}: changing one option makes it Custom and keeps the rest (resolution ${cu.sc}, ${cu.fps} fps)`);
  /* depth of field off reaches the menu scene */
  await E(`gfxOpt('dof',false);openCust('body');for(let i=0;i<4;i++)tick(1/30);0`);
  ok(await E(`DOF.amt`) == 0, `${dev}: depth of field off: no blur in the menus`);
  await E(`closeCust();gfxSet('high');0`);
  ok(await E(`Q.sc==1&&GFX.dof&&Q.ao>0`), `${dev}: High brings everything back`);
  await E(`gfxSet('auto');0`);
  /* hold or tap to run: every run button follows the switch */
  ok(await E(`ctlOf('run')`) === false, `${dev}: run is hold by default`);
  await E(`ctlTab=DEV;openSet('controls');[...$('pane').querySelectorAll('.tog')].find(t=>t.firstChild.firstChild.textContent=='Hold to run').click();0`);
  ok(await E(`ctlOf('run')`) === true, `${dev}: switching Hold to run off makes run a tap`);
  await E(`ctlTab=null;closeSet();0`);
}
await b.close();
if (errs.length) { console.error('ERRORS', errs.slice(0, 5)); process.exit(1) }
if (fails.length) { console.error(fails.length + ' failed'); process.exit(1) }
console.log('graphics ok');
