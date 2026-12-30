// Customize gives your person the room (owner message 336: "not always a ton of room for seeing your character"):
// on a computer about half of the width, with the stats only as tall as what is in them; on a phone, either way up, more than
// half of the screen, with the stats behind a small button that remembers how you left it, and nothing over the head.
//   node scripts/test-cust-room.mjs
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
/* the camera at rest: the free room it frames, and where the person's head and feet come on the screen */
const LOOK = `for(const a of document.getAnimations())try{a.finish()}catch(e){};MENU.freeT=0;MENU.F=null;for(let i=0;i<6;i++){T0+=.05;menuCam(.05)}`;
const BOX = `const R=e=>{const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}},W=innerWidth,H=innerHeight,
  I=MENU.camInfo,c=G.ents[1],V=M4.mul(M4.persp(I.hx,I.hy,CAMN,CAMF),M4.look(I.cam,add(I.cam,I.D),[0,1,0])),y=h=>{const w=[c.pos[0],c.pos[1]+h,c.pos[2]],a=V[1]*w[0]+V[5]*w[1]+V[9]*w[2]+V[13],b=V[3]*w[0]+V[7]*w[1]+V[11]*w[2]+V[15];return(1-(a/b*.5+.5))*H};
  return{W,H,c:R(document.querySelector('#cust .cpanel')),hd:R(document.querySelector('#cust .chead')),cb:R($('cbody')),s:R($('spanel')),t:R($('thing')),bt:R($('stBtn')),st:R($('stats')),f:MENU.free,top:y(1.84*sizeOf(c)),feet:y(0),n:$('stats').childElementCount}`;
const open = async (w, h) => { await p.setViewportSize({width: w, height: h}); await E(`if(!$('cust').hidden)closeCustNow();menuScene();show('menu');openCust('body');resize();${LOOK}0`); await p.waitForTimeout(60) };
const hit = (a, q) => a.l < q.r - .5 && q.l < a.r - .5 && a.t < q.b - .5 && q.t < a.b - .5;
try {
  await E(`S.calm=1;S.txt=1;menuScene();show('menu');0`);
  for (const [w, h] of [[1280, 720], [1440, 810], [1600, 900], [1920, 1080], [2560, 1080]]) {
    await open(w, h); const q = await J(BOX), at = `${w}x${h} computer`, stage = q.s.l - q.c.r;
    ok(stage / q.W >= .46, at + ': your person has at least 46% of the width', {share: +(stage / q.W).toFixed(3)});
    ok(q.f.x0 >= q.c.r - 1 && q.f.x1 <= q.s.l + 1, at + ': the camera frames them in the middle of that room', {f: q.f, c: q.c.r, s: q.s.l});
    ok(q.top >= q.f.y0 && q.feet <= q.f.y1 + 1 && q.feet - q.top > q.H * .62, at + ': hat to feet, and they fill the height', {top: Math.round(q.top), feet: Math.round(q.feet), H: q.H});
    ok(q.s.h < q.H * .62 && q.t.t >= q.s.b && q.t.b <= q.H - 8 && Math.abs(q.t.w - q.s.w) < 1, at + ': the stats are as tall as what is in them, the thing you picked right under them', {s: q.s, t: q.t});
    ok(q.bt.w == 0 && q.st.h > 0, at + ': the stats are simply there, no button');
    ok(q.c.t >= 8 && q.c.l >= 8 && q.s.r <= q.W - 8, at + ': the panels keep the same margin from the edges');
  }
  /* a phone: closed as it is the first time, then open, and it stays as you left it */
  for (const [w, h, up] of [[390, 844, 1], [360, 740, 1], [360, 640, 1], [844, 390, 0], [667, 375, 0], [640, 360, 0]]) {
    const at = `${w}x${h} phone ${up ? 'upright' : 'sideways'}`;
    await E(`statsShow(false);0`); await open(w, h); let q = await J(BOX);
    const share = r => up ? (r.f.y1 + 14 - r.hd.b) / r.H : (r.f.x1 - r.c.r) / r.W;
    ok(share(q) > .5, at + ': your person has more than half of the ' + (up ? 'height' : 'width'), +share(q).toFixed(3));
    ok(q.s.w == 0 && q.bt.w >= 40 && q.bt.h >= 40 && q.t.h >= 40, at + ': the stats are a button, and so is the thing you picked', {bt: q.bt, t: q.t});
    ok(q.top >= q.f.y0 && q.feet <= q.f.y1 + 1 && q.feet - q.top > (q.f.y1 - q.f.y0) * .72, at + ': hat to feet, and they fill the room there is', {top: Math.round(q.top), feet: Math.round(q.feet), f: q.f});
    ok(up ? Math.abs(q.hd.t) < .5 && q.c.l == 0 && Math.abs(q.c.r - q.W) < 1 && Math.abs(q.c.b - q.H) < 1 && q.hd.b < q.top : q.c.l == 0 && q.c.t == 0 && Math.abs(q.c.b - q.H) < 1, at + ': the header and the lists meet the edges, clear of the head', {hd: q.hd, c: q.c, top: q.top});
    ok(!hit(q.bt, q.t) && !hit(q.bt, q.c) && !hit(q.t, q.c) && !hit(q.bt, q.hd), at + ': the small buttons lie over nothing else');
    ok(q.cb.h >= 110, at + ': the list keeps its room', Math.round(q.cb.h));
    const b0 = q.bt; await E(`$('stBtn').click();${LOOK}0`); q = await J(BOX);
    ok(q.s.w > 0 && q.n == 8 && Math.abs(up ? q.bt.l - b0.l : q.bt.r - b0.r) < 1 && Math.abs(q.bt.t - b0.t) < 1, at + ': one press shows all of them and the button stays where it was', {s: q.s, bt: q.bt, b0});
    ok(q.top >= q.f.y0 && q.feet <= q.f.y1 + 1 && (up ? q.feet <= q.s.t : q.f.x1 <= q.s.l + 1), at + ': then the camera makes room: nothing covers your person', {top: q.top, feet: q.feet, f: q.f, s: q.s});
    ok(!hit(q.s, q.c) && !hit(q.t, q.st) && q.st.b <= q.s.b + .5, at + ': the open stats lie over nothing else', {s: q.s, c: q.c, t: q.t});
    await open(w, h); ok(await E(`$('cust').dataset.stats=='open'&&$('spanel').getBoundingClientRect().width>0`), at + ': they are still open the next time');
  }
  /* closed, the button says what a choice changed most, and then it is only the button again */
  await E(`statsShow(false);custGo('body');ME.ap=cleanAp({});menuSync();setAp({...ME.ap,b:1});0`);
  ok(await E(`/[+\\u2212]\\d/.test($('stBtnT').textContent)&&($('stBtn').classList.contains('good')||$('stBtn').classList.contains('bad'))`), 'closed: the button shows the biggest change: ' + await E(`$('stBtnT').textContent`));
  await p.waitForTimeout(3400); ok(await E(`$('stBtnT').textContent=='Stats'&&!$('stBtn').classList.contains('good')&&!$('stBtn').classList.contains('bad')`), 'and a moment later only Stats');
} catch (e) { fails++; console.log('FAIL threw: ' + (e && e.stack || e)); }
if (errs.length) { fails++; console.log('FAIL page errors: ' + errs.slice(0, 3).join(' | ')) }
await b.close(); console.log(fails ? fails + ' failed' : 'customize room ok'); process.exit(fails ? 1 : 0);
