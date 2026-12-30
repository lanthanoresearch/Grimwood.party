// The maker's name opens "More games by LanTHANZero": both games with pictures to flip through (arrows, dots, keys, controller,
// a finger), their icons, a button that opens each in a new tab; nothing cut off at any size; the arrow keys reach every
// control; Back, Esc and the controller's B close it, and from What's new they go back there.
// node scripts/test-more-games.mjs [outDir] (needs scripts/build.mjs)
import {boot} from './lib-gp.mjs';
const out = process.argv[2] || '.shots-more', bad = [], ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad.push(t) };
const g = await boot({out, role: 'h', w: 1280, h: 720}), {E, p} = g, J = async s => JSON.parse(await E(`JSON.stringify(${s})`)), w = ms => p.waitForTimeout(ms);
await E(`document.querySelectorAll('.scr').forEach(x=>x.style.visibility='');G.phase='menu';show('menu');0`);
const at = n => J(`[...document.querySelectorAll('.lzs')].map(s=>{const v=s.querySelector('.lzv');return[((x)=>Math.round(((x+2)%3)*100)/100)(Math.round(v.scrollLeft/v.clientWidth*100)/100),[...s.querySelectorAll('.lzd button')].findIndex(d=>d.classList.contains('on'))]})[${n}]`);
const settle = async (n, i) => { for (let k = 0; k < 40; k++) { const a = await at(n); if (a[0] == i && a[1] == i) return true; await w(100) } return false };
const foc = () => E(`(e=>e?(e.id||e.classList[0])+'|'+[...document.querySelectorAll('.lzg')].findIndex(c=>c.contains(e)):'')(document.activeElement)`);
ok(!await E(`document.querySelector('#moreL img')`), 'no picture is fetched before the page is opened');
for (const [n, W, H] of [['desktop', 1280, 720], ['upright', 390, 844], ['small', 320, 568], ['sideways', 844, 390], ['tablet', 820, 1180]]) {
  await p.setViewportSize({width: W, height: H}); await w(1300);
  await p.click('#mHome [data-lz]'); await p.waitForFunction(() => [...document.querySelectorAll('#moreL img')].every(i => i.complete)); await w(400);
  const q = await J(`(()=>{const A=[...document.querySelectorAll('.lzg')],R=e=>e.getBoundingClientRect(),L=R($('moreL')),vis=e=>{const r=R(e);return r.top>=L.top-1&&r.bottom<=Math.min(L.bottom,innerHeight)+1};return{open:!$('more').hidden,title:$('moreH').textContent,
    l:A.map(a=>{const x=a.querySelector('a');return[x.href,x.target,x.rel,x.textContent]}),
    ask:A.flatMap(a=>[...a.querySelectorAll('.lzq')].map(x=>x.textContent)),pics:A.map(a=>[...a.querySelectorAll('.lzv img')].filter(i=>i.naturalWidth==960&&i.naturalHeight==540&&i.alt).length),
    icons:A.every(a=>a.querySelector('.lzi').naturalWidth>0),
    first:['.lzv','h3','.lzgo'].every(s=>vis(A[0].querySelector(s))),
    wide:A.every(a=>R(a).left>=0&&R(a).right<=innerWidth+1),
    ratio:A.every(a=>{const r=R(a.querySelector('.lzv'));return Math.abs(r.width/r.height-16/9)<.03}),
    cut:[...document.querySelectorAll('#more .lzb,#more .lzgo,#more h2,#more h3,#more .lzt,#more .lzk')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+4).map(e=>e.className||e.tagName),
    over:A.some(a=>{const E=['.lzs','.lzh','.lzt','.lzgo'].map(s=>R(a.querySelector(s)));return E.some((r,i)=>E.some((s,j)=>j>i&&r.left<s.right-1&&s.left<r.right-1&&r.top<s.bottom-1&&s.top<r.bottom-1))}),
    flash:A[1].textContent.includes('Flashing images')}})()`);
  ok(q.open && q.title == 'More games by LanTHANZero', n + ': the name opens the page');
  ok(q.l.length == 2 && q.l[0][0] == 'https://ballpit.party/' && q.l[1][0] == 'https://visualsuffering.party/' && q.l[0][3] == 'Play Ballpit.Party' && q.l[1][3] == 'Play VisualSuffering.Party' && q.l.every(x => x[1] == '_blank' && x[2] == 'noopener'), n + ': a button for both games, in a new tab');
  ok(q.pics.every(x => x == 3) && q.icons, n + ': three pictures of each game, and its icon'); ok(q.flash, n + ': the note about flashing images'); ok(q.ask.length == 1 && q.ask[0] == 'Which ball is a different color?', n + ': the puzzle asks its question');
  ok(q.first, n + ': the first game\'s picture, name and button are in sight at once');
  ok(q.wide && q.ratio && !q.cut.length && !q.over, n + ': nothing is cut off or overlaps ' + q.cut);
  /* the same frame as the news it can be opened from (owner message 246): edge, corners, ground, shadow, the room at the sides, the line
     under its name, the look and the place of Back; it covers the news, and the whole of it is on the screen, clear of the edges */
  const fr = await J(`(()=>{newsOpen();const K=['borderRadius','backgroundImage','borderTopWidth','borderTopColor','boxShadow','paddingLeft','paddingRight','paddingTop'],V=['borderBottomWidth','borderBottomColor','paddingBottom'],X=['fontSize','fontFamily','color','minHeight'],f=id=>{const c=document.querySelector('#'+id+' .card'),v=c.querySelector('.vh'),b=c.querySelector('.back'),G=(e,L)=>{const s=getComputedStyle(e);return L.map(k=>k+': '+s[k])};for(const a of c.getAnimations({subtree:false}))a.finish();const r=c.getBoundingClientRect(),q=b.getBoundingClientRect();return{s:[...G(c,K),...G(v,V),...G(b,X),'back: '+Math.round(q.left-r.left)+','+Math.round(q.top-r.top)],r:[r.left,r.top,r.right,r.bottom]}},a=f('news'),b=f('more');newsClose();return{a,b,w:innerWidth,h:innerHeight}})()`);
  ok(!fr.a.s.filter((x, i) => x != fr.b.s[i]).length, n + ': the same frame as the news ' + fr.a.s.flatMap((x, i) => x != fr.b.s[i] ? [x + ' / ' + fr.b.s[i]] : []));
  const gap = n == 'desktop' || n == 'tablet' ? 5 : 0;   // (on a phone a page is the whole screen: docs/work/menus.md)
  ok(fr.b.r[0] <= fr.a.r[0] + 1 && fr.b.r[1] <= fr.a.r[1] + 1 && fr.b.r[2] >= fr.a.r[2] - 1 && fr.b.r[3] >= fr.a.r[3] - 1 && fr.b.r[0] >= gap && fr.b.r[1] >= gap && fr.b.r[2] <= fr.w - gap && fr.b.r[3] <= fr.h - gap, n + ': it covers the news and stays on the screen ' + [fr.b.r, fr.a.r].map(r => r.map(Math.round)).join(' / '));
  await g.shot('more-' + n);
  await E(`document.querySelectorAll('.lzg')[1].scrollIntoView({block:'end'});0`); await w(300); await g.shot('more-' + n + '-2');
  if (n == 'desktop') {
    /* the mouse: arrows and dots */
    const S = p.locator('.lzs').first();
    await S.locator('.lzn.l').click(); ok(await settle(0, 2), 'mouse: back from the first picture comes the last');
    await S.locator('.lzn.r').click(); ok(await settle(0, 0), 'mouse: and on from the last the first'); ok(await S.locator('.lzn:disabled').count() == 0 && await S.locator('.lzn').count() == 2, 'mouse: always an arrow both ways');
    for (let i = 0; i < 7; i++) await S.locator('.lzn.r').click(); ok(await settle(0, 1), 'mouse: seven quick presses, twice round and one on'); await S.locator('.lzn.l').click(); await settle(0, 0);
    await S.locator('.lzn.r').click(); ok(await settle(0, 1), 'mouse: the arrow slides to the second picture'); await w(400); await g.shot('flip-2');
    await S.locator('.lzd button').nth(2).click(); ok(await settle(0, 2), 'mouse: a dot goes to the third');
    await S.locator('.lzv').click(); ok(await settle(0, 0), 'a press on the last picture goes back to the first');
    /* the keyboard: left and right turn the pictures, then move on; the arrows reach every control, both ways */
    await p.keyboard.press('Escape'); await w(80); ok(await E(`$('more').hidden`), 'Esc closes it');
    await p.click('#mHome [data-lz]'); await w(200); ok(await foc() == 'lzv|0', 'keys: starts on the first pictures');
    await p.keyboard.press('ArrowRight'); ok(await settle(0, 1), 'keys: right turns the picture'); await p.keyboard.press('ArrowLeft'); await settle(0, 0); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); ok(await settle(0, 2), 'keys: two quick presses turn two');
    await w(200); await g.shot('focus-pictures');
    const seen = new Set([await foc()]); const go = async k => { await p.keyboard.press('Arrow' + k); const f = await foc(); seen.add(f); return f };
    await p.keyboard.press('ArrowRight'); ok(await settle(0, 0) && await foc() == 'lzv|0', 'keys: past the last picture comes the first');
    ok(await go('Down') == 'lzgo|0', 'keys: down to its button'); ok(await go('Right') == 'lzgo|1', 'keys: right to the other button'); ok(await go('Up') == 'lzv|1', 'keys: up to the other pictures'); await go('Down'); await go('Left'); await w(200); await g.shot('focus-button');
    ok(await go('Up') == 'lzv|0', 'keys: up to its pictures'); ok(await go('Up') == 'bMoreX|-1', 'keys: up to Back');
    const all = await J(`[...$('more').querySelectorAll('button:not(.lza),a,[tabindex="0"]')].length`); ok(seen.size == all && all == 5, 'keys: every control was reached (' + seen.size + ' of ' + all + ')');
    /* the controller goes the same way (padNav) */
    await E(`document.querySelectorAll('.lzv')[1].focus();padNav(1,0);0`); ok(await settle(1, 1), 'controller: right turns the picture'); await E(`padNav(-1,0);0`); ok(await settle(1, 0), 'controller: and left turns it back');
    await E(`padNav(0,1);0`); ok(await foc() == 'lzgo|1', 'controller: down to the button');
    /* from the news: one step closes this page only, the next the news */
    await p.keyboard.press('Escape'); await w(80); await E(`newsOpen();0`); await w(200); await p.click('#news [data-lz]'); await w(200);
    ok(await E(`!$('more').hidden&&!$('news').hidden`), 'news: opens over What\'s new');
    await p.keyboard.press('Escape'); await w(80); ok(await E(`$('more').hidden&&!$('news').hidden`), 'news: Esc goes back to What\'s new');
    await p.keyboard.press('Escape'); await w(80); ok(await E(`$('news').hidden&&!$('menu').hidden`), 'news: and Esc again to the menu');
    /* less motion wanted: the picture changes at once */
    await p.emulateMedia({reducedMotion: 'reduce'}); await p.click('#mHome [data-lz]'); await w(200);
    ok(await J(`(()=>{const v=document.querySelector('.lzv');v._arrow(1);return Math.round(v.scrollLeft)==2*v.clientWidth})()`), 'less motion: the picture changes without sliding'); await p.emulateMedia({reducedMotion: null});
  }
  if (n == 'upright') {
    /* a finger: across turns the picture, up and down still scrolls the page */
    await E(`$('moreL').scrollTop=0;0`); const c = await p.context().newCDPSession(p); await c.send('Emulation.setTouchEmulationEnabled', {enabled: true});
    const drag = async (x0, y0, x1, y1) => { const t = (type, x, y) => c.send('Input.dispatchTouchEvent', {type, touchPoints: type == 'touchEnd' ? [] : [{x, y}]}); await t('touchStart', x0, y0); for (let i = 1; i <= 10; i++) { await t('touchMove', x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10); await w(16) } await t('touchEnd') };
    const b = await p.locator('.lzv').first().boundingBox(), y = b.y + b.height / 2;
    await drag(b.x + b.width - 40, y, b.x + 50, y + 4); ok(await settle(0, 1), 'finger: a swipe turns the picture, and the dots follow');
    await drag(b.x + 50, y, b.x + b.width - 40, y); ok(await settle(0, 0), 'finger: and back');
    await p.setViewportSize({width: 390, height: 600}); await w(500); await drag(b.x + 100, y + 60, b.x + 103, y - 120); await w(900); ok(await E(`$('moreL').scrollTop`) > 30, 'finger: up and down over a picture scrolls the page');
    await p.setViewportSize({width: 390, height: 844}); await w(300); await c.send('Emulation.setTouchEmulationEnabled', {enabled: false});
  }
  /* closing: the controller's B and the browser's Back take the same step (98-back), the Back button, Esc */
  if (n == 'upright') await E('navStep();0'); else if (n == 'small') await p.click('#bMoreX'); else await p.keyboard.press('Escape');
  await w(80); ok(await E(`$('more').hidden&&!$('menu').hidden`), n + ': and closes again');
}
await g.close(); console.log(bad.length ? bad.length + ' FAILED' : 'ALL GOOD'); process.exit(bad.length ? 1 : 0);
