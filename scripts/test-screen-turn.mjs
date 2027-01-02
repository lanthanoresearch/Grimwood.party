// Which way up the game is (81-screen-turn.js; owner message 487: it never turns the screen by itself; only with "Turn my
// screen for me" in Settings, and then the way picked there). A made-up phone: how it is held, whether it turns pages by itself,
// full screen and the hold on the screen, with the rules of Android (a hold only in full screen, let go when that ends)
// or of an iPhone (no hold, no full screen). Every turn of the page is counted through a whole game.
// Usage: node scripts/test-screen-turn.mjs [root]
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++ };
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const fake = o => {
  window.__T = 1; window.__scr = 1; window.__NOAUDIO = 1;
  for (const k in o.kept) localStorage.setItem('gw_' + k, JSON.stringify(o.kept[k]));
  const D = window.__D = {hold: o.hold, auto: o.auto, lock: null, fs: null, shown: null, flips: [], locks: 0, ios: o.ios, sensor: o.sensor !== false};
  const way = () => D.lock ? /land/.test(D.lock) ? 'land' : 'port' : D.auto ? D.hold : 'port', O = new EventTarget();
  Object.defineProperty(O, 'type', {get: () => D.shown == 'land' ? 'landscape-primary' : 'portrait-primary'}); Object.defineProperty(O, 'angle', {get: () => D.shown == 'land' ? 90 : 0});
  D.go = () => { const w = way(); if (w == D.shown) return; const first = !D.shown; D.shown = w; if (first) return; D.flips.push(w); setTimeout(() => { window.__size(w); O.dispatchEvent(new Event('change')); dispatchEvent(new Event('orientationchange')) }, 40) };
  O.unlock = () => { D.lock = null; D.go() };
  if (!o.ios) O.lock = w => { D.locks++; if (!D.fs) return Promise.reject(new Error('needs full screen')); D.lock = w; D.go(); return Promise.resolve() };
  Object.defineProperty(screen, 'orientation', {value: O, configurable: true});
  Object.defineProperty(document, 'fullscreenElement', {get: () => D.fs}); Object.defineProperty(document, 'fullscreenEnabled', {get: () => !o.ios});
  D.act = 0; addEventListener('touchend', () => D.act = performance.now(), true); addEventListener('click', () => D.act = performance.now(), true);
  Object.defineProperty(navigator, 'userActivation', {value: {get isActive() { return D.act && performance.now() - D.act < 5000 }}});
  Element.prototype.requestFullscreen = o.ios ? undefined : function () { if (!navigator.userActivation.isActive) return Promise.reject(new Error('no tap')); D.fs = this; setTimeout(() => document.dispatchEvent(new Event('fullscreenchange')), 10); return Promise.resolve() };
  Element.prototype.webkitRequestFullscreen = undefined;
  D.leave = () => { D.fs = null; D.lock = null; D.go(); setTimeout(() => document.dispatchEvent(new Event('fullscreenchange')), 10) };
  document.exitFullscreen = () => { D.leave(); return Promise.resolve() };
  D.go(); D.flips = [];
  if (D.sensor) setInterval(() => { const e = new Event('devicemotion'); e.accelerationIncludingGravity = D.hold == 'land' ? {x: 9, y: 1.5, z: 3} : D.hold == 'port' ? {x: .8, y: 9, z: 3} : {x: 1, y: 1, z: 9.6}; dispatchEvent(e) }, 50);
};
async function phone(o) {
  const c = await b.newContext({viewport: o.hold == 'land' && o.auto ? {width: 480, height: 270} : {width: 270, height: 480}, isMobile: true, hasTouch: true, deviceScaleFactor: 1}), p = await c.newPage(); p.setDefaultTimeout(150000);
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  await p.exposeFunction('__size', w => p.setViewportSize(w == 'land' ? {width: 480, height: 270} : {width: 270, height: 480}));
  await p.addInitScript(fake, {...o, kept: {q: 'low', warn: 1, news: 1, ...o.kept}});
  await p.goto('file://' + resolve(process.argv[2] || '.', 'index.html')); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s), w = ms => p.waitForTimeout(ms);
  /* a tap somewhere harmless: what the listeners on the window see */
  const tap = () => p.evaluate(() => { const T = document.body; { const e = new Event('touchend', {bubbles: true}); e.touches = []; T.dispatchEvent(e) }; T.dispatchEvent(new MouseEvent('click', {bubbles: true})) });
  return {c, p, E, w, tap, D: () => p.evaluate(() => ({way: __D.shown, flips: __D.flips.splice(0).join(), locks: __D.locks, fs: !!__D.fs})), hold: h => p.evaluate(h => { __D.hold = h; __D.go() }, h),
    night: () => E(`{const r=castNight();G.pids=r.pids;startMatch(r.setup);G.me=G.me||hunters()[0];0}`), play: () => E(`G.ct=CUTL;T0+=.05;logic(.05);$('how').hidden=true;G.howNext=0;G.phase`),
    die: () => E(`G.me=G.me||hunters()[0];G.me.state='dead';G.me.deadT=4;hud(.1);0`), results: () => E(`G.winner='m';G.phase='res';0`),
    lobby: () => E(`G.phase='menu';G.winner=null;show('lobby');0`), menu: () => E(`G.phase='menu';show('menu');0`)};
}
/* a whole evening: two nights with everything that happens in between */
async function evening(x, h) {
  await x.tap(); await x.night(); await x.w(400); await x.play(); await x.tap(); await x.w(500); const a = await x.D();
  await x.E(`togglePause(true);openSet('controls');0`); await x.w(300); await x.tap(); await x.E(`closeSet();0`); await x.E(`togglePause(false);0`); await x.w(300);
  await x.p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('visibilitychange')) }); await x.w(300);
  await x.die(); await x.tap(); await x.w(400); await x.results(); await x.tap(); await x.w(800); await x.lobby(); await x.w(3000); await x.tap();
  await x.night(); await x.w(500); await x.play(); await x.w(2800); const z = await x.D();
  return {a, z};
}
const L = {
  async held() { console.log('Android, turns pages by itself, as the game comes');
    for (const h of ['land', 'port']) { const x = await phone({hold: h, auto: true, kept: {ori: 'land', oriT: 1, set: {ori: 'land'}}}), {a, z} = await evening(x), o = h == 'land' ? 'port' : 'land';
      ok(a.way == h && !a.flips && z.way == h && !z.flips && !z.locks, h + ': in and through a whole evening as it is held, never turned, never held (' + a.flips + '|' + z.flips + ')');
      await x.hold(o); await x.w(600); let d = await x.D(); ok(d.way == o && d.flips == o, 'the player turns the phone: it follows, once');
      await x.w(2500); await x.tap(); await x.w(400); d = await x.D(); ok(d.way == o && !d.flips, 'and it stays there');
      await x.menu(); await x.w(2200); d = await x.D(); ok(!d.flips && !d.fs, 'out in the main menu full screen is over, and nothing turned'); await x.c.close() } },
  async stuck() { console.log('Android, never turns pages by itself (rotation locked)');
    const x = await phone({hold: 'land', auto: false}), {a, z} = await evening(x); ok(a.way == 'port' && !a.flips && !z.flips && !z.locks && !await x.E(`!!$('turnB')`), 'the page stays as the phone has it, and nothing asks');
    await x.E(`scrSet(true,'land')`); await x.w(500); const d = await x.D(); ok(d.way == 'land', 'with the switch on it goes sideways'); await x.c.close() },
  async apple() { console.log('iPhone: no hold, no full screen');
    const x = await phone({hold: 'port', auto: true, ios: true}), {a, z} = await evening(x); ok(!a.flips && !z.flips && z.way == 'port', 'upright stays upright'); await x.hold('land'); await x.w(500); const d = await x.D(); ok(d.way == 'land' && !d.locks, 'turned: it follows, and nothing is asked of the browser'); await x.c.close() },
  async set() { console.log('The switch');
    const x = await phone({hold: 'port', auto: true, kept: {set: {turn: true, ori: 'land'}}}); await x.tap(); await x.night(); await x.play(); await x.w(1500); let d = await x.D(); ok(d.way == 'land' && d.flips == 'land', 'Sideways: a phone held upright goes sideways, once');
    await x.E(`scrSet(true,'port')`); await x.w(400); d = await x.D(); ok(d.way == 'port', 'changed to Upright in the night'); await x.hold('land'); await x.w(1500); d = await x.D(); ok(d.way == 'port' && !d.flips, 'and it stays upright');
    await x.E(`scrSet(false)`); await x.w(400); d = await x.D(); ok(d.way == 'land', 'switched off: it is the phone\'s affair again');
    await x.E(`openSet('display');0`); ok(await x.p.evaluate(() => [...document.querySelectorAll('#pane .sr')].filter(r => /Turn my screen|Turn it/.test(r.textContent)).length) == 1, 'off, there is only the switch'); await x.E(`scrSet(true);drawSet();0`);
    ok(await x.p.evaluate(() => [...document.querySelectorAll('#pane .sr')].filter(r => /Turn my screen|Turn it/.test(r.textContent)).length) == 2, 'on, the way is there to pick'); await x.c.close() },
};
await Promise.all(Object.values(L).map(f => f()));
await b.close(); console.log(fails ? fails + ' faults' : 'screen-turn ok'); process.exit(fails ? 1 : 0);
