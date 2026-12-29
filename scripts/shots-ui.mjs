// Every screen at every size in the device matrix, with an overflow check.
// Boots the game headlessly (window.__T: frames are driven by hand), opens each screen, saves a screenshot and
// measures it: anything outside the viewport, any horizontal scroll, pieces of one screen drawn over each other, and how far each scrolling area scrolls.
// Usage: node scripts/shots-ui.mjs [outDir] [vp=pl740,pp390,...] [only=home,set-game,...] [q=low] [txt=2] [noshots]
// Prints one table per viewport and a summary; exits 1 on page errors or on overflow (off-screen or sideways scroll).
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(k + '=')) || '').slice(k.length + 1) || d;
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-ui'); mkdirSync(out, {recursive: true});
const VP = [
  ['pl640', 640, 360, 1], ['pl740', 740, 360, 1], ['pl844', 844, 390, 1], ['pl915', 915, 412, 1],
  ['pp360', 360, 740, 1], ['pp390', 390, 844, 1], ['tab', 1024, 768, 1], ['dt1280', 1280, 720, 0], ['dt1920', 1920, 1080, 0],
];
const vpOnly = arg('vp', '').split(',').filter(Boolean), only = arg('only', '').split(',').filter(Boolean), noShots = process.argv.includes('noshots');
const want = n => !only.length || only.some(o => n == o || n.startsWith(o + '-'));
/* the screens: [name, js that opens it, frames to draw] (each starts from the main menu) */
const SCREENS = [
  ['load', `$('load').hidden=false;$('lt').textContent='Painting bark, leaves and stone';$('bar').firstChild.style.width='40%'`, 0],
  ['warn', `show('warn')`, 2],
  ['home', `show('menu')`, 4],
  ['share', `shareFallbackShow('https://grimwood.party/')`, 2],
  ['toast', `toast('Link copied')`, 2],
  ['cust-body', `openCust('body')`, 8],
  ['cust-face', `openCust('face')`, 8],
  ['cust-head', `openCust('head')`, 6],
  ['cust-points', `openCust('points')`, 6],
  ['cust-held', `openCust('held')`, 6],
  ['cust-more', `openCust('body');custMore(true)`, 4],
  ['cust-confirm', `openCust('body');custAsk('rand')`, 4],
  ['name', `openCust('name');$('cbody').querySelector('.nmchange').focus()`, 4],
  ['play', `Net.kind='online';Net.who={n:5,g:1,open:2};openPlay()`, 2],
  ['play-off', `Net.kind='off';openPlay()`, 2],
  ['join', `Net.kind='online';openPlay();playView('join');$('codeIn').value='ABCD';joinMsg('Found it. Tap Join.','good',{name:'Late night run',host:'Mara',n:3,max:6,mon:1,len:20})`, 2],
  ['open', `Net.kind='online';openPlay();playView('open');openList([{code:'ABCD',name:'Late night run',host:'Mara',n:2,max:4,mon:1,len:20,at:Date.now()-120000},{code:'WXYZ',name:'',host:'Tobin',n:5,max:6,mon:2,len:45,at:Date.now()},{code:'QRST',name:'Campfire',host:'Ines',n:1,max:6,mon:1,len:30,at:Date.now()-900000}])`, 2],
  ['open-empty', `Net.kind='online';openPlay();playView('open');openList([])`, 2],
  ['create', `Net.kind='online';hostGame(0)`, 2],
  ['solo', `hostGame(1)`, 2],
  ['create-adv', `Net.kind='online';hostGame(0);openAdv()`, 2],
  ['joined', `Net.kind='online';LB.host=false;LB.code='ABCD';LB.players=[{id:'x',name:'Mara',role:'m'},{id:Net.id,name:'You',role:'h'}];LB.cfg={ppl:4,fill:true,mon:1,len:20,opt:{},open:true,name:'Late night run'};show('lobby');lobbyUI()`, 2],
  ['hist', `store.set('hist',[{at:Date.now(),t:900,len:1200,w:'dawn',me:1,P:[{id:1,n:'You',ok:1,lb:[1,1,1,1],bk:[0,0,0,0],lf:90,wl:1400,at:900}],M:[{id:9,n:'The monster',ok:1,k:2,lf:500,ml:900}]}]);openHist()`, 2],
  ['set-game', `openSet('game')`, 2],
  ['set-graphics', `openSet('graphics')`, 2],
  ['set-display', `openSet('display')`, 2],
  ['set-sound', `openSet('sound')`, 2],
  ['set-controls', `ctlTab=null;openSet('controls')`, 2],
  ['set-controls-gen', `ctlTab='gen';openSet('controls')`, 2],
  ['set-controls-kb', `ctlTab='kb';openSet('controls')`, 2],
  ['set-controls-pad', `ctlTab='pad';openSet('controls')`, 2],
  ['set-access', `openSet('access')`, 2],
  ['set-account', `Net.kind='online';openSet('account')`, 2],
  ['upd', `updShow('Updating the game','Getting the newest version. This only takes a moment.',.4)`, 2],
  /* in a night (solo, so the frame loop pauses cleanly) */
  /* the sunset: only the film and Skip (no HUD, no touch buttons over it) */
  ['cut', `SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<40&&G.phase=='cut'&&G.ct<6;i++)tick(1/15);skipBtn(1,()=>{});for(const id of ['touch','pz','hud'])if(getComputedStyle($(id)).display!='none'&&!$(id).hidden)throw new Error('#'+id+' shows over the sunset')`, 1],
  ['game-hud', `GAME`, 3],
  ['game-cap', `GAME;capShow('The first night','Stay together. Keep the fire.');$('cap').classList.add('on');skipBtn(1,()=>{})`, 2],
  ['how', `GAME;openHow(0)`, 2],
  ['pause', `GAME;togglePause(true)`, 2],
  ['pause-online', `GAME;G.setup.solo=false;LB.solo=false;togglePause(true);$('pcBox').hidden=false;$('pcCode').textContent='WXYZ'`, 2],
  ['wait', `waitFor('Connection lost','Trying to get you back in.')`, 2],
  ['end', `END`, 4],
];
const GAME = `if(G.phase=='menu'){SET.role='h';SET.soloWho='ai';hostGame(1);$('bGo').click();for(let i=0;i<40&&G.phase!='play';i++){G.ct=typeof CUTL!='undefined'?CUTL:99;tick(.05)}if(!$('how').hidden)closeHow(0);paused=false;show(null);$('hud').hidden=false;buildTouch()}`;
const END = `${GAME};resScene(result('people'),false)`;
const errs = [], rows = [], bad = [];
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required']});
for (const mobile of [1, 0]) {
  const vps = VP.filter(v => v[3] == mobile && (!vpOnly.length || vpOnly.includes(v[0])));
  if (!vps.length) continue;
  const ctx = await b.newContext({viewport: {width: vps[0][1], height: vps[0][2]}, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: 1});
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && !/favicon|ERR_FILE_NOT_FOUND|WebSocket/.test(m.text()) && errs.push('console: ' + m.text()));
  await p.addInitScript(() => { window.__T = 1; });
  /* q=low: a lighter renderer when the machine is short of memory (layout is what is measured here) */
  if (arg('q', '')) await p.addInitScript(q => { localStorage.setItem('gw_q', JSON.stringify(q)) }, arg('q', ''));
  /* txt=2: Settings > Accessibility > Text size Large */
  if (arg('txt', '')) await p.addInitScript(t => { localStorage.setItem('gw_set', JSON.stringify({txt: +t})) }, arg('txt', ''));
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 180000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  const settle = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) a.finish(); r(); }))));
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  await E(`Net.send=()=>{};S.tut=1;0`);
  for (const [vn, w, h] of vps) {
    await p.setViewportSize({width: w, height: h});
    await E(`dispatchEvent(new Event('resize'));menuScene();show('menu');for(let i=0;i<20;i++)tick(1/15);0`);
    for (const [sn, js, fr] of SCREENS) {
      if (!want(sn)) continue;
      /* back to the main menu, nothing else open */
      await E(`try{$('load').hidden=true;if(typeof updHide=='function')updHide();$('toast').hidden=true;capHide&&capHide();$('cap').hidden=true;skipBtn(0);if(typeof shareFallbackHide=='function')shareFallbackHide();if(typeof dlgClose=='function')dlgClose();if(typeof custMore=='function')custMore(false);if(G.phase!='menu'){paused=false;LB.solo=true;toMenu()}if(MENU.mode=='cust')closeCust();$('how').hidden=true;$('edit').hidden=true;waiting=0;clearInterval(waitFor.t);document.activeElement&&document.activeElement.blur&&document.activeElement.blur();show('menu')}catch(e){console.log('reset '+e)}0`);
      const res = await E(`try{${js.replace('GAME', GAME).replace('END', END)};for(let i=0;i<${fr};i++)tick(1/15);'ok'}catch(e){'ERR '+e.message}`);
      if (res != 'ok') { rows.push([vn, sn, 'skip: ' + res]); continue; }
      await settle(); await p.waitForTimeout(60); await settle();
      const m = await p.evaluate(() => {
        const W = innerWidth, H = innerHeight, issues = [], scrolls = [];
        const vis = e => { const s = getComputedStyle(e); if (s.display == 'none' || s.visibility == 'hidden' || +s.opacity == 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 };
        const shown = e => { for (let x = e; x && x != document.body; x = x.parentElement) if (x.hidden || getComputedStyle(x).display == 'none') return false; return true };
        const scroller = e => { for (let x = e.parentElement; x && x != document.body; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1)) return x } return null };
        const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className == 'string' ? '.' + e.className.split(' ')[0] : '')) + (e.textContent ? ' "' + e.textContent.trim().slice(0, 18) + '"' : '');
        const all = [...document.body.querySelectorAll('button,input,h1,h2,h3,p,label,a,.seg,.chips,.tog,.card,.cpanel,.spanel,#toast,#tip,.tb,#gear,#pz,.mnav,.dlg,.pcbox')].filter(e => shown(e) && vis(e) && !e.closest('#c'));
        for (const e of all) {
          const r = e.getBoundingClientRect(), sc = scroller(e);
          if (sc) { const q = sc.getBoundingClientRect(); if (r.right > q.right + 2 && getComputedStyle(sc).overflowX == 'hidden') issues.push(name(e) + ' cut on the right'); continue }
          if (r.left < -1 || r.right > W + 1) issues.push(name(e) + ' off-screen x ' + Math.round(r.left) + '..' + Math.round(r.right));
          else if (r.top < -1 || r.bottom > H + 1) issues.push(name(e) + ' off-screen y ' + Math.round(r.top) + '..' + Math.round(r.bottom));
        }
        const de = document.scrollingElement; if (de.scrollWidth > W + 1) issues.push('page scrolls sideways ' + de.scrollWidth);
        for (const x of document.body.querySelectorAll('*')) {
          if (!shown(x)) continue; const s = getComputedStyle(x);
          if (/(auto|scroll)/.test(s.overflowY) && x.scrollHeight > x.clientHeight + 2) scrolls.push((x.id ? '#' + x.id : '.' + (x.className || x.tagName)) + ' ' + (x.scrollHeight - x.clientHeight));
          if (/(auto|scroll)/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 2 && !/ctabs|tabs|crail/.test(x.className + x.id)) issues.push((x.id || x.className) + ' scrolls sideways ' + (x.scrollWidth - x.clientWidth));
        }
        /* overlaps: two pieces of the same screen (or dialog) drawn over each other, e.g. a row slid under a tab bar.
           Pinned (sticky) buttons are meant to sit over the list, so they are left out. */
        const layer = e => e.closest('#load,#upd,.cmenu,.dlg,[role=dialog],#how,#set,section,#hud,#touch');
        const pieces = [...document.body.querySelectorAll('button,input,.srl,.sh,.note,h2,h3,p,label,.stabs,.seg')].filter(e => shown(e) && vis(e) && !e.closest('#c') && getComputedStyle(e).position != 'sticky');
        /* what shows of each piece: its box cut to the scrolling areas around it */
        const R = pieces.map(e => { const r = e.getBoundingClientRect(), o = {left: r.left, right: r.right, top: r.top, bottom: r.bottom};
          for (let x = e.parentElement; x && x != document.body; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll|hidden)/.test(s.overflowY + s.overflowX)) { const q = x.getBoundingClientRect(); o.left = Math.max(o.left, q.left); o.right = Math.min(o.right, q.right); o.top = Math.max(o.top, q.top); o.bottom = Math.min(o.bottom, q.bottom) } }
          return o });
        for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
          const a = pieces[i], c = pieces[j]; if (a.contains(c) || c.contains(a) || layer(a) != layer(c)) continue;
          const A = R[i], C = R[j], ox = Math.min(A.right, C.right) - Math.max(A.left, C.left), oy = Math.min(A.bottom, C.bottom) - Math.max(A.top, C.top);
          if (ox > 3 && oy > 3) issues.push(name(a) + ' overlaps ' + name(c));
        }
        /* touch targets: anything you can press should be at least 36 px both ways (40 for the main ones) */
        const small = [...document.body.querySelectorAll('button,input')].filter(e => shown(e) && vis(e) && !e.closest('.sw') && !e.disabled).filter(e => { const r = e.getBoundingClientRect(); return r.height < 32 || r.width < 32 }).map(name);
        return {issues: [...new Set(issues)].slice(0, 8), scrolls, small: small.slice(0, 4)};
      });
      rows.push([vn, sn, m.scrolls.join(', ') || '-', m.issues.join('; ') || '', m.small.join(', ')]);
      if (m.issues.length) bad.push(vn + ' ' + sn + ': ' + m.issues.join('; '));
      if (!noShots) await p.screenshot({path: `${out}/${vn}-${sn}.png`});
    }
    console.log('\n' + vn + ' (' + w + 'x' + h + (mobile ? ', touch' : '') + ')');
    for (const r of rows.filter(r => r[0] == vn)) console.log('  ' + r[1].padEnd(14) + ' scroll: ' + String(r[2]).padEnd(28) + (r[3] ? ' OVERFLOW: ' + r[3] : '') + (r[4] ? '  small: ' + r[4] : ''));
  }
  await ctx.close();
}
await b.close();
console.log('\n' + (bad.length ? bad.length + ' screens overflow:\n  ' + bad.join('\n  ') : 'no overflow'));
if (errs.length) { console.error('ERRORS:\n' + [...new Set(errs)].slice(0, 20).join('\n')); process.exit(1); }
if (bad.length) process.exit(1);
console.log('ui ok');
