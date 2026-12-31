// The character screen as a new player meets it (docs/work/show-stats.md): on an upright phone all three body sliders are in
// sight when it opens and a real finger moves the stats; no achievement card covers the stats on a phone, it comes when you
// are done; a mark fades as it is (a lost piece of a bar never lights up as if it had come back); what you
// hold moves nothing here. Saves pictures. Usage: node scripts/test-stats-feel.mjs [outDir] [only=phone-390-t1|computer...]
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
const out = resolve(process.argv[2] && !process.argv[2].includes('=') ? process.argv[2] : '.shots-stats-feel'); mkdirSync(out, {recursive: true});
let fails = 0; const ok = (v, what) => { console.log(v ? '  ok  ' : '  FAIL', what); if (!v) fails++ };
/* a browser of its own for each screen: on a small machine one that has drawn several of them runs out of memory */
const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5), launch = () => chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files']});
async function open(w, h, touch) {
  const b = await launch(), c = await b.newContext({viewport: {width: w, height: h}, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1}), p = await c.newPage(); p.setDefaultTimeout(0);
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  await p.addInitScript(() => { window.__T = 1 });
  await p.goto('file://' + resolve('index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`Q=QUAL.low;resize();0`); if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  const draw = () => E(`resize();for(let i=0;i<90;i++){T0+=.05;menuCam(.05)}tick(.05);0`);
  return {b, c, p, E, draw};
}
const shown = `JSON.stringify(Object.fromEntries([...$('stats').children].map(r=>[r.dataset.k,r.querySelector('.stv').textContent])))`;
const inSight = `JSON.stringify(['h','b','wi'].map(k=>{const i=document.querySelector('.cf[data-k='+k+'] input').getBoundingClientRect(),c=$('cbody').getBoundingClientRect(),s=$('spanel').getBoundingClientRect();return i.top>=c.top&&i.bottom<=c.bottom&&i.bottom<=innerHeight&&s.bottom<=c.top&&i.width>90}))`;

for (const [w, h] of [[390, 844], [360, 640]]) for (const txt of [1, 2]) {
  if (!`phone-${w}-t${txt}`.includes(only)) continue;
  const {b, c, p, E, draw} = await open(w, h, true), at = `${w}x${h} text ${txt}`;
  await E(`S.txt=${txt};accApply();ME.ap=cleanAp({});menuScene();store.set('achap',null);0`); await p.waitForFunction(() => window.__E(`store.get('achap',null)!=null`)); await p.tap('#bCust'); await p.waitForTimeout(700); await p.tap('#stBtn'); await E(`custGo('body');0`); await p.waitForTimeout(300); await draw(); await p.screenshot({path: `${out}/up-${w}-t${txt}.png`});
  ok(JSON.parse(await E(inSight)).every(Boolean), at + ': Height, Build and Wits are all in sight with every stat as the screen opens');
  if (txt == 1) {
    /* a real finger drags Build; no card may lie on the stats, then or in the six seconds after */
    const r = await p.locator('.cf[data-k=b] input').boundingBox(), y = r.y + r.height / 2, cdp = await c.newCDPSession(p), T = (type, x) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type == 'touchEnd' ? [] : [{x, y}]});
    const seen = new Set(); await T('touchStart', r.x + r.width / 2);
    for (let i = 1; i <= 8; i++) { await T('touchMove', r.x + r.width / 2 + (r.width / 2 - 12) * i / 8); await p.waitForTimeout(50); seen.add(await E(shown)) }
    ok(seen.size >= 6, `${at}: the stats follow the finger (${seen.size} different panels in 8 steps)`);
    await p.screenshot({path: `${out}/up-${w}-drag.png`}); await T('touchEnd');
    let card = 0; for (let t = 0; t < 40; t++) { await p.waitForTimeout(150); if (await E(`!$('achT').hidden`)) card++ }
    ok(!card, at + ': no achievement card while you change yourself');
    ok(+await E(`ACHP.q.length`) > 0, at + ': the first one is waiting');
    await p.tap('#bCDone'); await p.locator('#dlgR button.big').tap(); let came = false; for (let t = 0; t < 40 && !came; t++) { await p.waitForTimeout(150); came = await E(`!$('achT').hidden`) }
    ok(came, at + ': it comes when you are done');
    /* turned sideways while you change yourself: the list and the stats take their new places whole */
    await p.tap('#bCust'); await p.setViewportSize({width: h, height: w}); await p.waitForTimeout(900); await E(`custGo('body');0`); await p.waitForTimeout(300);
    ok(await E(`(()=>{const c=$('cbody').getBoundingClientRect(),i=[...document.querySelectorAll('#cbody input[type=range]')].map(i=>i.getBoundingClientRect()),s=$('spanel').getBoundingClientRect();return c.bottom>innerHeight*.9&&i.every(r=>r.top>=c.top&&r.bottom<=c.bottom)&&s.bottom<=innerHeight&&s.left>=c.right})()`), at + ': turned sideways, both sliders and every stat are in sight');
    await draw(); await p.screenshot({path: `${out}/side-${h}.png`});
  }
  await b.close();
}
if ('computer'.includes(only)) {
  const {b, c, p, E, draw} = await open(1280, 720, false);
  await E(`ME.ap=cleanAp({});openCust('top');0`); await p.waitForTimeout(900); await draw();
  await E(`setAp({...ME.ap,ol:5});clearTimeout(STP.settle);0`); await p.waitForTimeout(900);
  /* the moment the marks go: what each bar shows as solid, frame by frame */
  const solid = `JSON.stringify([...document.querySelectorAll('.st')].filter(r=>{const q=r.querySelector('.sb1'),cs=getComputedStyle(q);return parseFloat(cs.opacity)>.02&&q.getBoundingClientRect().width>2&&!q.classList.contains('gone')&&!r.matches('.good')}).map(r=>r.dataset.k))`;
  await p.locator('#spanel').screenshot({path: `${out}/fade-0-marked.png`});
  await E(`setAp({...ME.ap,ol:0});clearTimeout(STP.tidy);0`);
  for (const ms of [40, 120, 200]) {
    await E(`for(const a of document.getAnimations())if(a instanceof CSSTransition){a.pause();a.currentTime=${ms}};0`);
    const L = JSON.parse(await E(solid)); ok(!L.length, `${ms} ms into the fade no lost piece is solid` + (L.length ? ': ' + L : '')); await p.locator('#spanel').screenshot({path: `${out}/fade-${ms}.png`});
  }
  await E(`for(const a of document.getAnimations())if(a instanceof CSSTransition)a.finish();0`); ok(!+await E(`[...document.querySelectorAll('.sb1,.std')].filter(e=>getComputedStyle(e).opacity>0).length`), 'nothing of the marks is left after it');
  await E(`statsTidy();0`); await p.locator('#spanel').screenshot({path: `${out}/fade-end.png`});
  /* what you hold has no numbers anywhere (owner message 149): not among your stats, and not on its card */
  { const a = await E(shown); await E(`custGo('held');setAp({...ME.ap,hp:2,pg:1,so:2});0`); ok(await E(shown) == a && !/"(hit|shot|mag|glow|lure|ties)"/.test(a), 'a gun and a first-aid kit move none of your stats, and have no lines');
    /* the card of the thing itself now shows its real numbers (owner request): a gun shows its gun damage */
    const t = await E(`$('thing').textContent`); ok(/Shotgun/i.test(t) && /Shot damage\s*260/.test(t) && /Holds\s*2/.test(t), `the shotgun's card has its name, gun damage and rounds: "${t}"`) }
  await p.waitForTimeout(400); await p.screenshot({path: `${out}/desk-shotgun.png`});
  await p.keyboard.press('Tab'); await E(`document.querySelector('#ctabs [aria-selected=true]').focus();0`); await p.waitForTimeout(200); await p.locator('.ctabs').screenshot({path: `${out}/tab-focus.png`});
  await b.close();
}
console.log(fails ? fails + ' faults' : 'all ok'); process.exit(fails ? 1 : 0);
