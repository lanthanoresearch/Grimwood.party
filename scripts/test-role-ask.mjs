// The public game's question (src/js/94f-pub-role.js, owner message 295) in a real browser: person, monster or either, with
// real taps, a mouse, keys and a made-up controller, on upright and sideways phones, a tablet and a computer. All of it on
// screen, buttons big enough to tap, the last answer first, Back leaves, a screen reader hears it, and the answer goes along.
// Usage: node scripts/test-role-ask.mjs [out=<folder for pictures>]
import {createRequire} from 'node:module'; import {resolve} from 'node:path'; import {mkdirSync} from 'node:fs';
const {chromium} = createRequire(import.meta.url)('playwright');
const OUT = (process.argv.find(a => /^out=/.test(a)) || '').slice(4); if (OUT) mkdirSync(OUT, {recursive: true});
let fails = 0; const ok = (c, what, more) => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + what + (c || more === undefined ? '' : '  ' + JSON.stringify(more))) };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--allow-file-access-from-files']}), errs = [];
const DEVS = [['computer', {viewport: {width: 1200, height: 720}}], ['upright phone', {viewport: {width: 390, height: 780}, isMobile: true, hasTouch: true}], ['small upright phone', {viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true}], ['sideways phone', {viewport: {width: 780, height: 360}, isMobile: true, hasTouch: true}], ['small sideways phone', {viewport: {width: 568, height: 320}, isMobile: true, hasTouch: true}]];
for (const [name, opt] of DEVS) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
  const ctx = await b.newContext(opt), p = await ctx.newPage(), touch = !!opt.hasTouch; console.log('--- ' + name);
  p.on('pageerror', e => errs.push(name + ': ' + e.message)); p.setDefaultTimeout(240000);
  await p.addInitScript(() => { window.__T = 1; window.__NOAUDIO = 1; try { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', '"Ada"'); localStorage.setItem('gw_warnOK', 'true') } catch (e) {} });
  await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify(${s})??'null'`));
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  /* a server that says nothing until asked, and what the page sends it */
  await E(`window.__sent=[];Net.kind='online';Net.tr=m=>{__sent.push(m)};Net.id='me1';NAV.self=0;S.tut=1;window.__who=(mo,ppl=1)=>Net.on.who({from:'server',n:3,at:Date.now(),pub:ppl,pg:ppl?{n:pubClock(pubTime()).n,left:500,mo,po:5}:undefined});__who(1);0`);
  const tap = async sel => { const r = await p.locator(sel).boundingBox(); touch ? await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2) : await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2) };
  const start = async () => { await E(`joinStop();LB.code='';Net.room=null;pubFind.at=0;clearTimeout(pubFind.t);__sent.length=0;openPlay();0`) }, view = () => E(`$('play').hidden?'':pView`), pub = () => J(`__sent.filter(m=>m.t=='pub').length`);
  const focus = () => E(`(document.activeElement&&document.activeElement.closest('#pRole')&&document.activeElement.dataset.v)||''`), btn = k => `#pRole .choice[data-v="${k}"]`;
  await start(); await p.waitForTimeout(600); await tap('#cPub');
  ok(await view() == 'role' && !await pub(), 'a tap on the public game asks, and nothing is asked of the server yet', await view());
  if (!touch) ok(await J(`[...$('pRole').querySelectorAll('.choice')].filter(b=>b.matches(':hover,:focus')).length`) <= 1, '  one card is lit, the one under the mouse', await focus());
  await p.waitForTimeout(700); if (OUT) await p.screenshot({path: `${OUT}/ask-${name.replace(/ /g, '-')}.png`});
  const R = await J(`(()=>{const W=innerWidth,H=innerHeight,f=e=>{const r=e.getBoundingClientRect();return[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]},B=[...$('pRole').querySelectorAll('button')].filter(e=>e.offsetParent).map(f),T=[...$('pRole').querySelectorAll('b,.choice span,#roG,h2')].map(e=>[e.textContent,e.scrollWidth<=e.clientWidth+1||getComputedStyle(e).display=='inline',f(e)]);return{W,H,B,T,scroll:document.querySelector('#play').scrollHeight-document.querySelector('#play').clientHeight,svg:[...$('pRole').querySelectorAll('.choice svg')].map(e=>f(e))}})()`);
  ok(R.B.length == 4 && R.B.every(r => r[0] >= 0 && r[1] >= 0 && r[2] <= R.W + 1 && r[3] <= R.H + 1) && R.T.every(t => t[1] && t[2][2] <= R.W + 1 && t[2][3] <= R.H + 1), '  all of it is on the screen, no word cut off', R);
  ok(R.B.slice(1).every(r => r[2] - r[0] >= 90 && r[3] - r[1] >= 64) && R.svg.every(r => r[2] - r[0] >= 40), '  three big buttons with pictures', [R.B, R.svg]);
  ok(R.B.slice(1).every((a, i) => R.B.slice(1).every((c, j) => i == j || a[2] <= c[0] || c[2] <= a[0] || a[3] <= c[1] || c[3] <= a[1])), '  none over another');
  const ax = await p.locator('#pRole').ariaSnapshot(); ok(/heading "What do you want to be\?"/.test(ax) && /group "What do you want to be\?"/.test(ax) && /button "Person/.test(ax) && /button "Monster/.test(ax) && /button "Either/.test(ax) && /button "Back"/.test(ax), '  a screen reader hears the question and three answers', ax);
  /* the monster is taken: said, and it can still be chosen */
  await E('__who(0);0'); ok(/Taken right now/.test(await E(`$('pRole').querySelector('[data-v=m]').innerText`)) && !await E(`$('pRole').querySelector('[data-v=m]').disabled`), '  the monster is taken: its button says so'); await E('__who(1);0'); ok(!/Taken/.test(await E(`$('pRole').innerText`)), '  free again: so too');
  await E('__who(0,0);0'); ok(!/Taken/.test(await E(`$('pRole').innerText`)), '  nobody is in: nothing is taken'); await E('__who(1);0');
  await tap('#bRoB'); ok(await view() == 'choose' && !await pub(), '  Back leaves, nothing was sent');
  await tap('#cPub'); await tap(btn('m')); ok(await view() == 'go' && await pub() == 1, 'Monster: on the way in', [await view(), await pub()]);
  await E(`Net.on.pub({t:'pub',from:'server',to:'me1',code:'WXYZ'});0`); let j = await J(`__sent.filter(m=>m.t=='join').pop()`); ok(j && j.pw == 'm' && j.ask == 1 && j.role, '  and the wish goes along', j);
  await tap('#bGoB'); ok(await view() == 'choose', '  Back from there: to Play');
  await start(); await E(`joinCode('ABCD');0`); j = await J(`__sent.filter(m=>m.t=='join').pop()`); ok(j && j.code == 'ABCD' && !j.pw && !j.ask, 'a friend\'s game: no question and no wish', j); await E('joinStop();0');
  /* from the list of open games */
  await start(); await E(`playView('open');Net.on.list({from:'server',rooms:[]});0`); await p.waitForTimeout(300); await tap('#olist .choice.pub'); ok(await view() == 'role', 'from the open list it asks too'); await tap('#bRoB'); ok(await view() == 'open', '  Back: to the list');
  if (!touch) {
    /* keys */
    await start(); await E(`$('cPub').focus();0`); await p.keyboard.press('Enter'); ok(await focus() == 'm', 'keys: the last answer has the focus', await focus());
    await p.keyboard.press('ArrowRight'); ok(await focus() == 'e', '  right: Either', await focus()); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); ok(await focus() == 'h', '  left, left: Person', await focus()); await p.keyboard.press('Tab'); ok(await focus() == 'm', '  Tab goes on', await focus());
    await p.keyboard.press('Escape'); ok(await view() == 'choose' && await E(`document.activeElement==$('cPub')`), '  Esc leaves, back where you were', await view());
    await p.keyboard.press('Enter'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); ok(await view() == 'go' && await J(`store.get('pubwish')`) == 'e', '  Enter answers'); await start();
    await E(`$('cPub').click();0`); ok(await focus() == 'e', '  and it is first the next time'); await p.evaluate(() => history.back()); await p.waitForTimeout(800); ok(await view() == 'choose', 'the browser\'s Back leaves the question, not the page', await view());
    /* a controller: what the page asks for is a made-up one (the frame loop does not run here: read by hand) */
    await start(); await E(`window.__pad={id:'made up',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0})),timestamp:1};Object.defineProperty(navigator,'getGamepads',{value:()=>[window.__pad],configurable:true});0`);
    const press = async i => { for (const v of [1, 0]) { await E(`__pad.buttons[${i}]={pressed:!!${v},value:${v}};__pad.timestamp++;for(let i=0;i<2;i++){T0+=.05;padPoll(.05)}0`) } };
    await press(15); await E(`$('cPub').focus();0`); await press(0); ok(await view() == 'role' && await focus() == 'e', 'a controller: A on the public game asks', [await view(), await focus()]);
    await press(14); ok(await focus() == 'm', '  left: Monster', await focus()); await press(1); ok(await view() == 'choose', '  B leaves', await view());
    await E(`$('cPub').focus();0`); await press(0); await press(14); await press(14); await press(0); ok(await view() == 'go' && await J(`store.get('pubwish')`) == 'h', '  A answers', [await view(), await J(`store.get('pubwish')`)]);
  } else {
    await start(); await E(`window.dispatchEvent(new Event('resize'));0`); await tap('#cPub'); await tap(btn('e')); ok(await view() == 'go' && await J(`store.get('pubwish')`) == 'e', 'a tap on Either answers');
  }
  /* no server: no question */
  await start(); await E(`Net.kind='offline';$('cPub').onclick();0`); ok(await view() == 'choose', 'no game server: no question, it says why', await view());
  await ctx.close();
}
await b.close(); if (errs.length) ok(false, 'no errors on the pages', [...new Set(errs)].slice(0, 6));
console.log(fails ? fails + ' FAILED' : 'ALL GOOD'); process.exit(fails ? 1 : 0);
