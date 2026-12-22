// Screenshots of the achievements: the main menu's button, the page (all, one category, a tile opened, secrets),
// at phone sizes (sideways and upright), a tablet and desktops, with a mix of unlocked, in progress and locked.
// Also checks that nothing spills off the screen and that keys, the controller's D-pad, B and the browser's Back work.
// Usage: node scripts/shots-ach.mjs [outDir] [sizes=desk,side,...]     (needs: node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-ach'); mkdirSync(out, {recursive: true});
const ALL = {desk: [1280, 720], big: [1920, 1080], tab: [1024, 768], side: [844, 390], side640: [640, 360], up: [390, 844], up360: [360, 740]};
const SIZES = ((process.argv.find(a => a.startsWith('sizes=')) || '').slice(6) || Object.keys(ALL).join(',')).split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errs = []; let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log('FAIL ' + what) } };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
for (const sz of SIZES) {
  const [w, h] = ALL[sz], phone = w < 900 || h < 500;
  const ctx = await b.newContext({viewport: {width: w, height: h}, ...(phone ? {isMobile: true, hasTouch: true} : {}), deviceScaleFactor: 1});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(sz + ' pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon/.test(m.text()) && errs.push(sz + ' console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', '"Ada"') } catch (e) {} });
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  /* a player some way in: a third unlocked over the last weeks (a few since the page was last opened), progress on counters */
  await E(`(()=>{const now=Date.now();let i=0;for(const a of ACH){i++;if(i%3==0||['s_1','n_1','m_1','d_head','e_rim','x_veg','t_kindle'].includes(a.id))ACHS.got[a.id]=now-(i*37%40)*864e5}
    for(const id of ['d_rim','x_branch','m_double'])ACHS.got[id]=now-6e4;
    Object.assign(ACHS.c,{walk:5230,kills:4,climbs:9,mdmg:120,nights:6,time:2400,surv:3,deaths:6,swim:110,gives:3,rims:2,items:6,maps:3,places:3,hats:2,kits:1,dkinds:5,friends:1});
    ACHP.seen=now-36e5;store.set('achseen',ACHP.seen);delete ACHS.got.n_achall;achBtnSync();return 0})()`);
  const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r() }))));
  const draw = () => E(`for(let i=0;i<3;i++)tick(1/60);0`);
  const shot = async n => { await settle(); await sleep(150); await p.screenshot({path: `${out}/${sz}-${n}.png`}); console.log('shot', sz + '-' + n) };
  /* nothing off the screen; the page's card inside the viewport */
  const fits = async (sel, what) => {
    const r = await E(`(()=>{const o=[];for(const e of document.querySelectorAll('${sel}')){if(!e.offsetParent&&getComputedStyle(e).position!='fixed')continue;const b=e.getBoundingClientRect();if(b.width&&(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1))o.push((e.id||e.className)+' '+[b.left,b.top,b.right,b.bottom].map(Math.round))}return o})()`);
    ok(!r.length, sz + ' ' + what + ' fits on screen: ' + r.join('; '));
  };
  await draw(); await shot('01-menu');
  await fits('#mHome button', 'main menu buttons');
  /* the page from the menu button */
  await E(`$('bAch').click()`); await sleep(200); await shot('02-page-all');
  await fits('#ach .achc, #ach .vh *, #achCats', 'the page');
  ok(await E(`!$('ach').hidden&&$('achL').querySelectorAll('.acht').length==ACH.length`), sz + ' the page lists every achievement');
  ok(await E(`$('achL').querySelectorAll('.acht.hid').length>0&&[...$('achL').querySelectorAll('.acht.hid b')].every(b=>b.textContent=='???')`), sz + ' secrets show as ???');
  ok(await E(`$('achPct').textContent==Math.round(100*(achDone()+(achHas('n_achall')?1:0))/ACH.length)+'%'`), sz + ' the percentage');
  /* a category */
  await E(`$('achCats').querySelector('[data-v=mon]').click()`); await sleep(150); await shot('03-page-monster');
  ok(await E(`[...$('achL').querySelectorAll('.acht')].every(t=>ACH_BY[t.dataset.id].cat=='mon')`), sz + ' a category shows only its own');
  await E(`$('achCats').querySelector('[data-v=expl]').click()`); await sleep(100);
  await E(`const t=$('achL').querySelector('.acht:not(.on)');t&&t.click();0`); await shot('04-page-explore-open');
  await E(`$('achCats').querySelector('[data-v=secret]').click()`); await sleep(100); await shot('05-page-secrets');
  /* Back closes it, like every other page (the browser's Back, Esc, the controller's B) */
  if (sz == 'desk' || sz == 'side') {
    await E(`navStep();0`); ok(await E(`$('ach').hidden`), sz + ' Back closes the page');
    await E(`$('bAch').click()`); await p.keyboard.press('Escape'); await sleep(50); ok(await E(`$('ach').hidden`), sz + ' Esc closes the page');
    ok(await E(`!$('menu').hidden&&G.phase=='menu'`), sz + ' and leaves you on the main menu');
    /* keyboard: arrows move between the categories and into the list */
    await E(`DEV='key';$('bAch').click()`); await sleep(80);
    await p.keyboard.press('ArrowDown'); await sleep(40);
    const f1 = await E(`document.activeElement&&document.activeElement.className`);
    await p.keyboard.press('ArrowRight'); await sleep(40);
    const f2 = await E(`document.activeElement&&document.activeElement.className`);
    ok(/achcat|acht/.test(f1) && /acht/.test(f2), sz + ' arrows reach the categories and the tiles: ' + f1 + ' / ' + f2);
    await p.keyboard.press('Enter'); await sleep(40); await shot('06-keys');
    await E(`achClose()`);
  } else await E(`achClose()`);
  /* the toast over the menu */
  await E(`achToast(ACH_BY.e_swim);0`); await sleep(500); await shot('07-toast-menu');
  await fits('#achT', 'the toast');
  const reset = `clearTimeout(ACHP.tT);clearInterval(ACHP.pT);clearTimeout(ACHP.gT);ACHP.gT=0;$('achT').hidden=true;ACHP.showing=0;ACHP.q=[];$('nc').textContent='';0`;
  /* a burst (the end of a night): one card, named for the biggest, with how many came with it */
  await E(reset);
  await E(`for(const id of ['t_dmg','n_1','s_1','t_kill','t_krev','e_wade'])achToast(ACH_BY[id]);0`); await sleep(500); await shot('08-toast-group');
  ok(await E(`!$('achT').hidden&&$('achT').querySelector('b').textContent==ACH_BY.t_kill.name&&/6 achievements/.test($('achT').textContent)&&!ACHP.q.length`), sz + ' a burst is one card, named for the monster\'s fall');
  await fits('#achT', 'the grouped toast');
  /* a friend's invite and an unlock at the same moment: the card stays readable, the toast goes below it */
  await E(reset);
  await E(`ncCard({id:'x1',k:'inv',title:'Mara invited you to her game',text:'Code KQ7D',acts:[['Join','big',()=>{}],['Not now','',()=>{}]],ttl:20});achToast(ACH_BY.t_hit);0`); await sleep(900); await shot('09-toast-invite');
  const ov = await E(`(()=>{const a=$('achT').getBoundingClientRect(),c=$('nc').querySelector('.ncard').getBoundingClientRect();return a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top})()`);
  ok(!ov, sz + ' the toast does not cover a friend\'s invite');
  await fits('#achT', 'the toast below an invite');
  /* the setting: off means no card */
  await E(reset + `;S.achT='off'`); await E(`achToast(ACH_BY.e_swim);0`); await sleep(500);
  ok(await E(`$('achT').hidden`), sz + ' pop-ups off: no card');
  await E(`S.achT='on'`);
  /* the sunrise holds cards back to the results; "After the night" holds them through the night too */
  await E(reset + `;G.phase='rise'`); await E(`achToast(ACH_BY.e_swim);0`); await sleep(700);
  ok(await E(`$('achT').hidden&&ACHP.q.length==1`), sz + ' no card during the sunrise');
  await E(`G.phase='res'`); await sleep(900);
  ok(await E(`!$('achT').hidden`), sz + ' it comes on the results');
  await E(reset + `;S.achT='end';G.phase='play'`); await E(`achToast(ACH_BY.e_swim);0`); await sleep(700);
  ok(await E(`$('achT').hidden&&ACHP.q.length==1`), sz + ' After the night: nothing during the night');
  await E(`G.phase='res'`); await sleep(900);
  ok(await E(`!$('achT').hidden`), sz + ' After the night: on the results');
  await E(reset + `;S.achT='on';G.phase='menu'`);
  /* the page open: the page shows it, no card over its header */
  await E(reset); await E(`$('bAch').click();achToast(ACH_BY.e_swim);0`); await sleep(500);
  ok(await E(`$('achT').hidden`), sz + ' no card over the Achievements page');
  /* every category reachable without scrolling on screens 390 px tall and up */
  if (h >= 390 && w > h) { const cc = await E(`(()=>{const C=$('achCats'),r=C.getBoundingClientRect(),l=C.lastElementChild.getBoundingClientRect();return [Math.round(l.bottom),Math.round(r.bottom),C.scrollHeight,C.clientHeight]})()`); ok(cc[0] <= cc[1] + 1, sz + ' all categories show in the column ' + cc) }
  await E(`achClose();0`);
  /* the settings for the pop-ups (Game tab) */
  await E(reset + `;openSet('game');0`); await sleep(150);
  await E(`const r=[...$('pane').children].find(x=>/Achievement pop-ups/.test(x.textContent));r&&r.scrollIntoView({block:'center'});0`); await sleep(100);
  await shot('10-settings');
  ok(await E(`/Achievement pop-ups/.test($('pane').textContent)&&/Achievement bell/.test($('pane').textContent)`), sz + ' the settings are there');
  await fits('#pane .seg button', 'the pop-up setting');
  await E(`$('set').hidden=true;0`);
  await ctx.close();
}
await b.close();
if (errs.length) { fails++; console.log('ERRORS:\n' + [...new Set(errs)].join('\n')) }
console.log(fails ? fails + ' FAILED' : 'achievements page ok');
process.exit(fails ? 1 : 0);
