// AI people's profiles (owner message 70), and the profile view's keyboard handling, offline (file://, no server):
// a solo night with bots and an AI monster; pause > Friends lists them under "In this game" marked AI; an AI hunter's
// and the AI monster's profiles (live stats, no friend button); Escape while renaming only cancels the rename; the
// arrow keys turn the portrait; how long a turn of the portrait takes to draw; the results give every AI row a
// profile; once the game is over (main menu), an AI profile can no longer be opened and one left open says it is gone.
// Usage: node scripts/shots-ai-profiles.mjs [outDir] [sizes=desk,side,up]       Needs: node scripts/build.mjs
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-aiprof'); mkdirSync(out, {recursive: true});
const SIZES = ((process.argv.find(a => a.startsWith('sizes=')) || '').slice(6) || 'desk,side,up').split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errs = [], fails = [];
const ok = (c, what) => { console.log((c ? 'ok   ' : 'FAIL ') + what); if (!c) fails.push(what) };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const VIEW = {desk: {viewport: {width: 1280, height: 720}}, side: {viewport: {width: 844, height: 390}, isMobile: true, hasTouch: true, deviceScaleFactor: 2}, up: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2}};
for (const sz of SIZES) {
  const ctx = await b.newContext(VIEW[sz]), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(sz + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|net::/.test(m.text()) && errs.push(sz + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"med"'); localStorage.setItem('gw_name', '"Ada"'); localStorage.setItem('gw_warn', '1') } catch (e) {} });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 240000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r() }))));
  const frames = n => E(`for(let i=0;i<${n};i++)draw(.016);0`);
  const shot = async (n, f = 2) => { await frames(f); await sleep(500); await settle(); await sleep(150); await settle(); await p.screenshot({path: `${out}/${sz}-${n}.png`}); console.log('shot', sz + '-' + n) };
  /* a solo night: four bots and an AI monster */
  await E(`S.tut=1;SET.soloWho='ai';SET.role='h';SET.mon=1;hostGame(1)`);
  await E(`$('bGo').click()`);
  for (let i = 0; i < 40 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;tick(.05)`);
  if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
  for (let i = 0; i < 8; i++) await E(`tick(.05)`);
  ok(await E(`G.phase`) == 'play', 'the night is on');
  const bots = await E(`JSON.stringify(aiPeople().map(a=>[a.ai,a.name,a.mon]))`);
  console.log('AI people', bots);
  const A = JSON.parse(bots);
  ok(A.filter(a => !a[2]).length >= 1 && A.filter(a => a[2]).length == 1, 'AI hunters and the AI monster are listed');
  /* some of a night: one bot has fought, one is dead */
  await E(`(()=>{const H=G.ents.filter(e=>!e.mon&&aiIsBot(e.id));H[0].sd=64;H[0].sh=3;H[0].wl=820;H[0].life*=.55;if(H[1]){H[1].state='dead';H[1].how='claw';H[1].deadAt=G.t;H[1].life=0}const M=G.ents.find(e=>e.mon);M.sd=180;M.wl=1500;M.sl=1})()`);
  /* pause > Friends: "In this game" with the AI people, marked AI, offline */
  await E(`togglePause(true);frOpen()`);
  const rows = await E(`[...$('frL').querySelectorAll('.frr.ai')].length`);
  ok(rows == A.length, 'pause > Friends lists every AI (' + rows + ')');
  ok(await E(`[...$('frL').querySelectorAll('.frr.ai .frtag.ai')].every(t=>t.textContent=='AI')`), 'each AI row says AI');
  await sleep(1500); await shot('01-pause-friends-ai');
  /* an AI hunter's profile */
  await E(`$('frL').querySelector('.frr.ai .frt').click()`);
  await sleep(2500); await shot('02-ai-hunter');
  ok(await E(`!!$('frV3').querySelector('.pfn .aibadge')&&!!$('frV3').querySelector('.pfainote')`), 'AI profile: badge and note');
  ok(await E(`!$('frV3').querySelector('.pfa,.pfc,[data-k=add],[data-k=blk]')`), 'AI profile: no friend code, no friend or block button');
  ok(await E(`$('frV3').querySelectorAll('.pft .pftt').length>=4`), 'AI profile: this night\'s stats');
  /* the stage: arrow keys turn it; a redraw is quick (GPU tone pass, byte readback) */
  const y0 = await E(`PROF.stage.want`);
  await E(`$('frV3').querySelector('.port.stage').focus()`); await p.keyboard.press('ArrowRight'); await sleep(100);
  ok(await E(`PROF.stage.want`) > y0 + .3 && await E(`document.activeElement.classList.contains('stage')`), 'ArrowRight turns the portrait and keeps focus');
  const ms = await E(`(()=>{const t=performance.now();for(let i=0;i<5;i++)PROF.stage.redraw();return (performance.now()-t)/5})()`);
  console.log('stage redraw ms (software GL)', ms.toFixed(1));
  if (sz == 'desk') { await E(`PROF.stage.turn(2.6)`); for (let i = 0; i < 30; i++) await sleep(20); await shot('02b-ai-hunter-turned') }
  /* the dead bot */
  if (A.filter(a => !a[2]).length > 1) { await E(`profOpen({ai:${A.filter(a => !a[2])[1][0]},name:'x'})`); await sleep(2000); await shot('03-ai-dead');
    ok(await E(`/Killed|Torn|claw|Clawed|Killed/i.test($('frV3').querySelector('.pffate').textContent)||$('frV3').querySelector('.pffate.gone')!=null`), 'dead AI: how it died') }
  /* the AI monster */
  await E(`profOpen({ai:${A.find(a => a[2])[0]},name:'x'})`); await sleep(2500); await shot('04-ai-monster');
  ok(await E(`$('frV3').querySelector('.eyebrow').textContent=='AI monster'`), 'AI monster profile');
  /* Back goes to the list it came from */
  await E(`frClose()`); ok(await E(`!$('fr').hidden&&PROF.view=='friends'`), 'Back from a profile returns to the list');
  /* your own profile: Escape while renaming cancels the rename only */
  await E(`$('frTM').click()`); await sleep(400);
  await E(`$('frV3').querySelector('[data-k=name]').click()`); await sleep(100);
  await p.keyboard.type('Zed'); await p.keyboard.press('Escape'); await sleep(150);
  ok(await E(`!$('fr').hidden&&!PROF.edit&&ME.name=='Ada'`), 'Escape in the name box cancels the rename, the panel stays');
  if (sz == 'desk') { await p.keyboard.press('Escape'); await sleep(100); ok(await E(`$('fr').hidden`), 'a second Escape closes the panel') }
  await E(`frClose(true);togglePause(false)`);
  /* the results: every AI row has a profile */
  await E(`G.winner='dawn';startRise();resScene(G.R,false)`);
  for (let i = 0; i < 4; i++) await E(`draw(.05)`);
  const nAI = await E(`[...$('tbl').querySelectorAll('.rwf.ai .rwp')].length`);
  ok(nAI == A.length, 'results: a profile on each AI row (' + nAI + ')');
  await shot('05-results', 6);
  await E(`$('tbl').querySelector('.rwf.ai .rwp').click()`); await sleep(2500); await shot('06-results-ai-prof');
  ok(await E(`!$('fr').hidden&&!!$('frV3').querySelector('.pfainote')`), 'results: an AI profile opens');
  /* the game ends: back to the menu; the profile left open says it is gone, and none can be opened */
  await E(`frClose(true);toMenu();$('fr').hidden=false;frView('prof')`); await sleep(1200);
  ok(await E(`/game is over/.test($('frV3').textContent)`), 'after the game: the AI profile is gone');
  await shot('07-ai-gone');
  ok(await E(`aiPeople().length`) == 0, 'after the game: no AI people to open');
  await E(`frClose(true)`);
  await ctx.close();
}
await b.close();
if (errs.length) console.log('errors:\n' + [...new Set(errs)].join('\n'));
if (errs.length || fails.length) { console.log('FAILED: ' + fails.join('; ')); process.exit(1) }
console.log('ai profiles ok');
