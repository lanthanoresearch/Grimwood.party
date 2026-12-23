// Screenshots of the achievements: the main menu's button, the page (all, one category, a tile opened, secrets),
// at phone sizes (sideways and upright), a tablet and desktops, with a mix of unlocked, in progress and locked.
// Also checks that nothing spills off the screen and that keys, the controller's D-pad, B and the browser's Back work,
// and the All / Done / Not yet filter (owner msg 96): what it shows, with the categories, empty results, remembered.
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
  const p = await ctx.newPage(); p.setDefaultTimeout(300000); p.setDefaultNavigationTimeout(300000);   // a crowded machine is slow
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
  /* the filter (owner msg 96): All / Done / Not yet, with the categories; a tap or a click on a phone or a desk */
  const fpress = async f => { if (phone) await p.tap('#achF [data-f=' + f + ']', {timeout: 120000}); else await p.click('#achF [data-f=' + f + ']', {timeout: 120000}); await sleep(120) };
  await E(`$('achCats').querySelector('[data-v=all]').click()`);
  await fits('#achF, #achF *', 'the filter');
  await fpress('done'); await shot('05b-filter-done');
  ok(await E(`(()=>{const T=[...$('achL').querySelectorAll('.acht')];return T.length==ACH.filter(a=>achHas(a.id)).length&&T.every(t=>t.classList.contains('on'))})()`), sz + ' Done shows only the unlocked ones, all of them');
  ok(await E(`[...$('achL').querySelectorAll('.achh span')].every(s=>{const k=ACH_CATS.find(c=>c[1]==s.textContent)[0];return ACH.some(a=>a.cat==k&&achHas(a.id))})`), sz + ' Done: headings only for categories with something done');
  ok(await E(`$('achF').querySelector('[aria-pressed=true]').dataset.f=='done'&&store.get('achf')=='done'`), sz + ' Done is marked and kept');
  ok(await E(`[...$('achCats').children].every(b=>{const k=b.dataset.v,L=k=='all'?ACH:ACH.filter(a=>a.cat==k);return b.querySelector('small').textContent==L.filter(a=>achHas(a.id)).length+'/'+L.length})`), sz + ' the category counts stay done/total');
  await fpress('todo'); await E(`$('achCats').querySelector('[data-v=mon]').click()`); await sleep(120); await shot('05c-filter-todo-monster');
  ok(await E(`(()=>{const T=[...$('achL').querySelectorAll('.acht')];return T.length==ACH.filter(a=>a.cat=='mon'&&!achHas(a.id)).length&&T.every(t=>!t.classList.contains('on')&&ACH_BY[t.dataset.id].cat=='mon')})()`), sz + ' Not yet + Monster: only its locked ones');
  await E(`$('achCats').querySelector('[data-v=all]').click()`); await sleep(80);
  ok(await E(`(()=>{const T=[...$('achL').querySelectorAll('.acht')];return T.length==ACH.filter(a=>!achHas(a.id)).length&&$('achL').querySelectorAll('.acht.hid').length==ACH.filter(a=>!achShown(a)).length})()`), sz + ' Not yet: every locked one, the secrets still as ???');
  /* empty results say so plainly: nothing done in a category; everything done in one */
  await E(`window.__got=JSON.stringify(ACHS.got);for(const a of ACH)if(a.cat=='soc')delete ACHS.got[a.id];else if(a.cat=='look')ACHS.got[a.id]=Date.now()-864e5;ACHP.cat='look';achDraw();0`); await sleep(100); await shot('05d-filter-all-done-here');
  ok(await E(`$('achL').querySelectorAll('.acht').length==0&&$('achL').textContent=='All done here'`), sz + ' Not yet with everything done: All done here');
  await fpress('done'); await E(`$('achCats').querySelector('[data-v=soc]').click()`); await sleep(100); await shot('05e-filter-nothing-done');
  ok(await E(`$('achL').querySelectorAll('.acht').length==0&&$('achL').textContent=='Nothing done here yet'`), sz + ' Done with nothing done: Nothing done here yet');
  await E(`ACHS.got=JSON.parse(window.__got);achDraw();0`);
  /* remembered: closed and opened again, and as a fresh start reads it (store key achf) */
  await E(`achClose();$('bAch').click();0`); await sleep(100);
  ok(await E(`ACHP.f=='done'&&$('achF').querySelector('[aria-pressed=true]').dataset.f=='done'&&$('achL').querySelectorAll('.acht:not(.on)').length==0&&store.get('achf')=='done'`), sz + ' the filter is remembered after reopening');
  await E(`$('achCats').querySelector('[data-v=all]').click()`); await fpress('all');
  ok(await E(`$('achL').querySelectorAll('.acht').length==ACH.length&&store.get('achf')=='all'`), sz + ' All shows every one again');
  /* Back closes it, like every other page (the browser's Back, Esc, the controller's B) */
  if (sz == 'desk' || sz == 'side') {
    await E(`navStep();0`); ok(await E(`$('ach').hidden`), sz + ' Back closes the page');
    await E(`$('bAch').click()`); await p.keyboard.press('Escape'); await sleep(50); ok(await E(`$('ach').hidden`), sz + ' Esc closes the page');
    ok(await E(`!$('menu').hidden&&G.phase=='menu'`), sz + ' and leaves you on the main menu');
    /* keyboard: arrows move between the categories and into the list */
    await E(`DEV='key';$('bAch').click()`); await sleep(80);
    /* the page puts the focus on the chosen category a moment after it opens (slow on a crowded machine) */
    await p.waitForFunction(() => document.activeElement && document.activeElement.classList.contains('achcat'), null, {timeout: 20000}).catch(() => {});
    await p.keyboard.press('ArrowDown'); await sleep(40);
    const f1 = await E(`document.activeElement&&document.activeElement.className`);
    await p.keyboard.press('ArrowRight'); await sleep(40);
    const f2 = await E(`document.activeElement&&document.activeElement.className`);
    ok(/achcat|acht/.test(f1) && /acht/.test(f2), sz + ' arrows reach the categories and the tiles: ' + f1 + ' / ' + f2);
    await p.keyboard.press('Enter'); await sleep(40); await shot('06-keys');
    /* the filter with the keys and the D-pad: up from the categories reaches it, left and right step along it, Enter picks */
    await E(`$('achCats').querySelector('[data-v=all]').focus();0`);
    await p.keyboard.press('ArrowUp'); await sleep(40); await p.keyboard.press('ArrowUp'); await sleep(40);
    ok(await E(`$('ach').contains(document.activeElement)`), sz + ' arrows stay inside the page');
    await E(`$('achF').children[1].focus();0`); await p.keyboard.press('ArrowRight'); await sleep(40);
    ok(await E(`document.activeElement==$('achF').children[2]`), sz + ' arrows step along the filter');
    await p.keyboard.press('Enter'); await sleep(80);
    ok(await E(`ACHP.f=='todo'&&!$('achL').querySelector('.acht.on')`), sz + ' Enter picks Not yet');
    await E(`$('achCats').querySelector('[data-v=all]').focus();for(let i=0;i<4;i++)padNav(0,-1);0`);
    ok(await E(`$('ach').contains(document.activeElement)`), sz + ' the D-pad stays inside the page');
    await E(`$('achF').children[0].focus();padNav(1,0);0`);
    ok(await E(`document.activeElement==$('achF').children[1]`), sz + ' the D-pad steps along the filter');
    await E(`document.activeElement.click();0`); await sleep(60);
    ok(await E(`ACHP.f=='done'`), sz + ' A picks Done');
    await E(`$('achF').children[0].click();0`);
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
  /* the settings for the pop-ups (Notifications tab) */
  await E(reset + `;openSet('notify');0`); await sleep(150);
  await E(`$('pane').scrollTop=1e5;0`); await sleep(100);
  await shot('10-settings');
  ok(await E(`/Achievements/.test($('pane').textContent)&&/Pop-ups/.test($('pane').textContent)&&/Bell/.test($('pane').textContent)`), sz + ' the settings are there (Notifications)');
  await fits('#pane .sr:last-child, #pane .sr:last-child *', 'the achievement settings');
  await E(`$('set').hidden=true;0`);
  await ctx.close();
}
await b.close();
if (errs.length) { fails++; console.log('ERRORS:\n' + [...new Set(errs)].join('\n')) }
console.log(fails ? fails + ' FAILED' : 'achievements page ok');
process.exit(fails ? 1 : 0);
