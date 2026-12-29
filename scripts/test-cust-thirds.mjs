// Customize gives the lists, your person and your stats about a third of the screen each on a computer and on a sideways
// phone, edge to edge so the panels meet the dark like the menu; on an upright phone the stats sit at the top and the
// lists at the bottom, with your person on the stage between them.
//   node scripts/test-cust-thirds.mjs
import {createRequire} from 'node:module'; import {dirname, join} from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url))), {chromium} = createRequire(import.meta.url)('playwright');
let fails = 0; const ok = (v, what, extra) => { console.log((v ? 'ok   ' : 'FAIL ') + what + (extra !== undefined && !v ? ' ' + JSON.stringify(extra) : '')); if (!v) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
const p = await b.newPage({viewport: {width: 1280, height: 720}}), errs = []; p.setDefaultTimeout(0);
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { window.__T = 1; localStorage.setItem('gw_q', '"low"') });
await p.goto(pathToFileURL(join(root, 'index.html')).href); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
const E = s => p.evaluate(s => window.__E(s), s), J = async s => JSON.parse(await E(`JSON.stringify((()=>{${s}})())`));
if (await p.isVisible('#wY')) await E(`$('wY').click();0`);
try {
  await E(`S.calm=1;S.txt=1;menuScene();show('menu');0`);
  /* a computer and a sideways phone: three columns, each about a third, the panels meet the screen edges on a phone */
  for (const [w, h, kind] of [[1280, 720, 'computer'], [1600, 730, 'computer'], [1920, 1080, 'computer'], [844, 390, 'sideways phone'], [667, 375, 'small sideways phone'], [640, 360, 'small sideways phone']]) {
    await p.setViewportSize({width: w, height: h});
    await E(`if(!$('cust').hidden)closeCustNow();menuScene();show('menu');openCust('body');0`); await p.waitForTimeout(80);
    await E(`for(const a of document.getAnimations())try{a.finish()}catch(e){};MENU.freeT=0;resize();for(let i=0;i<6;i++){T0+=.05;menuCam(.05)}tick(.05);0`); await p.waitForTimeout(60);
    const q = await J(`const R=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}},W=innerWidth,H=innerHeight;
      const c=R(document.querySelector('#cust .cpanel')),cb=R($('cbody')),s=R($('spanel')),d=R($('sside')),t=R($('thing')),f=MENU.free,q=document.querySelector('#cust'),bg=getComputedStyle(q,'::before').backgroundImage,ov=getComputedStyle(q).overflow;
      return {W,H,c,cb,s,d,t,f,bg,ov}`);
    const {W, H, c, cb, s, d, t, f, bg} = q, at = `${w}x${h} ${kind}`;
    ok(c.w / W >= .30 && c.w / W <= .42 && d.w / W >= .30 && d.w / W <= .38, at + ': the lists and the stats each take about a third of the width', {list: +(c.w / W).toFixed(3), stats: +(d.w / W).toFixed(3)});
    ok(d.l - c.r >= Math.min(120, W * .20) - 1 && c.r <= d.l, at + ': the stage between them keeps about a third for your person', {stage: Math.round(d.l - c.r), share: +((d.l - c.r) / W).toFixed(3)});
    ok(f.x0 >= c.r - 1 && f.x1 <= s.l + 1, at + ': the camera frames your person inside the stage, clear of both panels', {f, cRight: c.r, sLeft: s.l});
    ok(s.l >= d.l - .5 && s.r <= d.r + .5 && s.t >= d.t - .5 && t.l >= d.l - .5 && t.r <= d.r + .5 && t.b <= d.b + .5 && t.t >= s.b - .5, at + ': your stats and the thing you picked sit inside the right dock, one above the other', {s, t, d});
    ok(cb.t >= c.t && cb.b <= c.b + .5 && cb.h >= 100, at + ': the list has room to scroll', {cbody: Math.round(cb.h)});
    ok(/gradient/.test(bg), at + ': the stage fades to dark at its edges like the menu', bg.slice(0, 40));
    if (kind != 'computer') ok(c.l == 0 && c.t == 0 && Math.abs(c.b - H) < 1 && Math.abs(d.r - W) < 1 && d.t == 0 && Math.abs(d.b - H) < 1, at + ': the list panel and the stats dock are flush with the screen edges', {c, d});
    else ok(c.t >= 8 && d.r <= W - 8, at + ': the panels keep the menu margin from the screen edges', {c, d});
  }
  /* an upright phone: stats across the top, the lists as a sheet at the bottom, your person on the stage between */
  for (const [w, h] of [[360, 740], [390, 844], [360, 640]]) {
    await p.setViewportSize({width: w, height: h});
    await E(`if(!$('cust').hidden)closeCustNow();menuScene();show('menu');openCust('body');0`); await p.waitForTimeout(80);
    await E(`for(const a of document.getAnimations())try{a.finish()}catch(e){};MENU.freeT=0;resize();for(let i=0;i<6;i++){T0+=.05;menuCam(.05)}tick(.05);0`); await p.waitForTimeout(60);
    const q = await J(`const R=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}},W=innerWidth,H=innerHeight;
      const c=R(document.querySelector('#cust .cpanel')),s=R($('spanel')),t=R($('thing')),f=MENU.free,bg=getComputedStyle($('cust'),'::before').backgroundImage;return {W,H,c,s,t,f,bg}`);
    const {W, H, c, s, t, f, bg} = q, at = `${w}x${h} upright phone`;
    ok(s.l == 0 && Math.abs(s.r - W) < 1 && s.t == 0 && c.l == 0 && Math.abs(c.r - W) < 1 && Math.abs(c.b - H) < 1, at + ': the stats strip meets the top and the sheet meets the bottom edge to edge', {s, c});
    ok(c.t >= s.b + 80 && c.h >= 300 && c.h <= H * .56, at + ': the sheet leaves a clear stage above it for your person', {stage: Math.round(c.t - s.b), sheet: Math.round(c.h)});
    ok(t.t < c.t, at + ': the thing you picked sits by your person on the stage, not on the sheet', {thing: t, sheetTop: c.t});
    ok(f.y0 >= s.b - 1 && f.y1 <= c.t + 1 && f.x0 >= 0 && f.x1 <= W, at + ': the camera frames your person on the stage between the strip and the sheet', f);
    ok(/gradient/.test(bg), at + ': the stage fades to dark like the menu', bg.slice(0, 40));
  }
} catch (e) { fails++; console.log('FAIL threw: ' + (e && e.stack || e)); }
if (errs.length) { fails++; console.log('FAIL page errors: ' + errs.slice(0, 3).join(' | ')) }
await b.close(); console.log(fails ? fails + ' failed' : 'customize thirds ok'); process.exit(fails ? 1 : 0);
