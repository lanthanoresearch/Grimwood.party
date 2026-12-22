// What's new: the main menu's tile, the page, and the note after an update, at phone sizes (sideways and upright),
// a tablet and desktops. Checks the rules too: a new player never gets the note, a returning one gets it once after an
// update, "Don't show this again" sticks, the page lists every update newest first with the credit at its foot, Back /
// Esc close it, nothing spills off the screen, and no developer-only words reach the players.
// Usage: node scripts/shots-news.mjs [outDir] [sizes=desk,side640,...]     (needs: node scripts/build.mjs)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-news'); mkdirSync(out, {recursive: true});
const ALL = {desk: [1280, 720], big: [1920, 1080], tab: [1024, 768], side: [844, 390], side640: [640, 360], up: [390, 844], up360: [360, 740]};
const SIZES = ((process.argv.find(a => a.startsWith('sizes=')) || '').slice(6) || Object.keys(ALL).join(',')).split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errs = []; let fails = 0;
const ok = (c, what) => { if (!c) { fails++; console.log('FAIL ' + what) } else console.log('ok   ' + what) };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
let first = true;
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
  const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r() }))));
  const shot = async n => { await settle(); await sleep(150); await p.screenshot({path: `${out}/${sz}-${n}.png`}); console.log('shot', sz + '-' + n) };
  const fits = async (sel, what) => {
    const r = await E(`(()=>{const o=[];for(const e of document.querySelectorAll('${sel}')){if(!e.offsetParent&&getComputedStyle(e).position!='fixed')continue;const b=e.getBoundingClientRect();if(b.width&&(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1))o.push((e.id||e.className)+' '+[b.left,b.top,b.right,b.bottom].map(Math.round))}return o})()`);
    ok(!r.length, sz + ' ' + what + ' fits on screen ' + r.join('; '));
  };
  /* the tile must not sit on the menu's buttons */
  const clear = async () => {
    const r = await E(`(()=>{const t=$('bNews').getBoundingClientRect();return [...document.querySelectorAll('#mHome .mnav button,#gear,#mHome h1,#mHome .byline')].filter(e=>e.offsetParent).filter(e=>{const b=e.getBoundingClientRect();return b.width&&t.left<b.right-1&&t.right>b.left+1&&t.top<b.bottom-1&&t.bottom>b.top+1}).map(e=>e.id||e.className)})()`);
    ok(!r.length, sz + ' the tile overlaps nothing ' + r.join(', '));
  };
  await E(`for(let i=0;i<3;i++)tick(1/60);0`);

  if (first) {
    first = false;
    /* ---- the words: player-facing only ---- */
    const bad = await E(`NEWS.flatMap(n=>[n.title,...n.items]).filter(t=>/\\b(commit|branch|merge[ds]?|stream|test(s|ed)?|debug|todo|fixme|refactor|console|api|server\\.js|node|playwright|webgl|shader)\\b|\\.js\\b|\\b[0-9a-f]{7,40}\\b|__/i.test(t))`);
    ok(!bad.length, 'no developer words in the notes ' + JSON.stringify(bad));
    ok(await E(`NEWS.length>=1&&NEWS.every(n=>n.id&&n.title&&n.items.length&&/^\\d{4}-\\d\\d-\\d\\d$/.test(n.date))&&new Set(NEWS.map(n=>n.id)).size==NEWS.length`), 'every update has a unique id, a date, a title and points');
    ok(await E(`NEWS.every((n,i)=>!i||NEWS[i-1].date>=n.date)`), 'newest first');
    /* ---- a new player: no note, and the latest counts as seen ---- */
    await E(`store.del('newsSeen');store.del('newsOff');store.del('hist');store.del('match');store.set('ach',{});store.set('achc',{});ACHS.got={};NEWSP.seen=null;NEWSP.off=false;NEWSP.tries=0;newsWatch();0`);
    await sleep(4500);
    ok(await E(`!DLG.on&&NEWSP.seen==NEWS[0].id&&store.get('newsSeen')==NEWS[0].id&&$('newsDot').hidden`), 'a new player gets no note; the latest counts as seen');
    /* ---- a returning player after an update: the note, once ---- */
    await E(`store.set('hist',[{t:1}]);NEWSP.seen=NEWS[NEWS.length-1].id;store.set('newsSeen',NEWSP.seen);newsTile();NEWSP.tries=0;newsWatch();0`);
    ok(await E(`!$('newsDot').hidden`), 'the tile shows an unread dot after an update');
    await sleep(4500);
    ok(await E(`!!DLG.on&&$('dlg').querySelector('.nwpop h3').textContent==NEWS[0].title`), 'a returning player gets the note after three quiet seconds');
    ok(await E(`/earlier updates since you last played/.test($('dlg').textContent)`), 'the note says how many earlier updates there were');
    await E(`$('dlg').querySelector('.nwck').click()`);
    ok(await E(`$('dlg').querySelector('.nwck').getAttribute('aria-checked')=='true'`), 'the check box ticks');
    await E(`$('dlg').querySelector('.nwck').click()`);
    ok(await E(`$('dlg').querySelector('.nwck').getAttribute('aria-checked')=='false'`), 'and unticks');
    /* "See all updates": the page opens with the unseen ones marked New */
    await E(`[...$('dlgR').children].find(b=>/See all/.test(b.textContent)).click()`); await sleep(100);
    ok(await E(`!DLG.on&&!$('news').hidden&&$('newsL').querySelectorAll('.nwnew').length==NEWS.length-1`), 'See all updates opens the page, the unseen ones marked New');
    ok(await E(`NEWSP.seen==NEWS[0].id&&!NEWSP.off&&$('newsDot').hidden`), 'seen now; the box was left empty so it will show next time');
    await E(`newsClose();0`);
    /* nothing again for the same update */
    await E(`NEWSP.tries=0;newsWatch();0`); await sleep(3800);
    ok(await E(`!DLG.on`), 'not twice for the same update');
    /* "Don't show this again" sticks across updates */
    await E(`NEWSP.seen='2000-01-01';newsPopup();$('dlg').querySelector('.nwck').click();[...$('dlgR').children].find(b=>/Got it/.test(b.textContent)).click();0`);
    ok(await E(`NEWSP.off&&store.get('newsOff')===true&&NEWSP.seen==NEWS[0].id`), 'Don\'t show this again is stored');
    await E(`NEWSP.seen='2000-01-01';NEWSP.tries=0;newsWatch();0`); await sleep(3800);
    ok(await E(`!DLG.on`), 'and no note after the next update');
    ok(await E(`!$('newsDot').hidden`), 'the tile still marks it unread');
    /* Esc closes the note and counts as seen */
    await E(`NEWSP.off=false;NEWSP.seen='2000-01-01';newsPopup();0`); await p.keyboard.press('Escape'); await sleep(60);
    ok(await E(`!DLG.on&&NEWSP.seen==NEWS[0].id`), 'Esc closes the note; it counts as seen');
    /* the first update with this page: someone who played before it existed has never "seen" one. Only the newest is
       new to them; nothing about "earlier updates" (we cannot know which of those they played) */
    await E(`NEWSP.ret=true;NEWSP.off=false;NEWSP.seen=null;store.del('newsSeen');newsPopup();0`); await sleep(60);
    ok(await E(`!!DLG.on&&!/earlier update/.test($('dlg').textContent)`), 'first update with this page: no "earlier updates" line');
    ok(await E(`!/\\d/.test(($('dlg').querySelector('.nwmore')||{}).textContent||'')`), 'the counts in the note are words, not numerals');
    await E(`[...$('dlgR').children].find(b=>/See all/.test(b.textContent)).click()`); await sleep(100);
    ok(await E(`$('newsL').querySelectorAll('.nwnew').length==1&&!!$('newsL').querySelector('.nwr.top .nwnew')`), 'and only the newest update is marked New');
    await E(`newsClose();NEWSP.ret=false;0`);
  }

  /* ---- screenshots: the menu with an unread update, the note, the page ---- */
  await E(`NEWSP.seen=NEWS[2].id;NEWSP.off=false;newsTile();0`);
  await sleep(1300); await shot('01-menu');
  await fits('#mHome button', 'the main menu');
  await clear();
  ok(await E(`!!$('bNews').offsetParent&&$('newsHd').textContent==NEWS[0].title`), sz + ' the tile shows the latest title');
  await E(`newsPopup(1);0`); await sleep(120); await shot('02-note');
  await fits('#dlg .dlg, #dlg button', 'the note');
  await E(`$('dlg').querySelector('.nwck').click()`); await shot('03-note-ticked');
  await E(`dlgCancel();NEWSP.seen=NEWS[2].id;0`);
  await E(`$('bNews').click()`); await sleep(150); await shot('04-page');
  await fits('#news .nwc, #news .vh *', 'the page');
  ok(await E(`!$('news').hidden&&$('newsL').querySelectorAll('.nwr').length==NEWS.length`), sz + ' the page lists every update');
  ok(await E(`$('news').querySelector('.nwf').textContent.trim()=='A game by LanTHANZero'`), sz + ' the credit at its foot, exact');
  await E(`$('newsL').scrollTop=1e5;0`); await shot('05-page-end');
  if (sz == 'desk' || sz == 'side640') {
    await E(`navStep();0`); ok(await E(`$('news').hidden&&!$('menu').hidden`), sz + ' Back closes the page');
    await E(`$('bNews').click()`); await p.keyboard.press('Escape'); await sleep(50); ok(await E(`$('news').hidden`), sz + ' Esc closes the page');
  } else await E(`newsClose();0`);
  await ctx.close();
}
await b.close();
if (errs.length) { fails++; console.log('ERRORS:\n' + [...new Set(errs)].join('\n')) }
console.log(fails ? fails + ' FAILED' : 'whats new ok');
process.exit(fails ? 1 : 0);
