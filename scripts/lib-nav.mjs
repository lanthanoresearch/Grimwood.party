// The page's screens without its pictures, for tests of menus (test-any-input): the whole built game runs in a real
// browser with real layout, focus and keys, but WebGL is a stand-in that draws nothing, so it starts in seconds and
// needs a fraction of the memory. A made-up controller answers navigator.getGamepads(); tests press it with pad().
import {createRequire} from 'node:module';
import {readFileSync, mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
export const PAD = {A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, View: 8, Menu: 9, L3: 10, R3: 11, Up: 12, Down: 13, Left: 14, Right: 15};

/* what runs in the page before the game: its store, and a WebGL that says yes to everything and draws nothing */
export const navInit = ({store, warned, ps}) => {
    window.__T = 1; window.__NOAUDIO = 1;
    /* with __held.on a press is seen and goes no further (test-walk-use) */
    window.__held = {on: false, at: null}; addEventListener('click', e => { if (window.__held.on) { window.__held.at = e.target; e.preventDefault(); e.stopImmediatePropagation() } }, true);
    try { if (!localStorage.getItem('gw_q')) { localStorage.setItem('gw_q', '"low"'); if (warned) localStorage.setItem('gw_set', JSON.stringify({warn: 1, tut: 1})); if (warned) localStorage.setItem('gw_age', '{"v":"a"}'); for (const k in store) localStorage.setItem('gw_' + k, JSON.stringify(store[k])) } } catch (e) {}
    /* WebGL that says yes to everything and draws nothing */
    const num = {MAX_TEXTURE_SIZE: 4096, MAX_SAMPLES: 4, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 4, MAX_VERTEX_UNIFORM_VECTORS: 1024, MAX_FRAGMENT_UNIFORM_VECTORS: 1024};
    const mk = cv => { let n = 1; const C = {}; return new Proxy({canvas: cv}, {get(t, k) {
      if (k in t) return t[k]; if (typeof k != 'string') return undefined;
      if (/^[A-Z][A-Z0-9_]+$/.test(k)) return C[k] ||= ++n;
      if (k == 'getParameter') return v => { const q = Object.keys(C).find(i => C[i] == v); return num[q] ?? (/VERSION|VENDOR|RENDERER/.test(q || '') ? 'stand-in' : 16) };
      if (/^create|^getUniformLocation|^fenceSync/.test(k)) return () => ({});
      if (k == 'getExtension') return () => new Proxy({}, {get: (o, x) => typeof x == 'string' && /^[A-Z_0-9]+$/.test(x) ? ++n : () => {}});
      if (/^getShaderParameter|^getProgramParameter/.test(k)) return (x, v) => /ACTIVE/.test(Object.keys(C).find(i => C[i] == v) || '') ? 0 : true;
      if (/^getAttribLocation/.test(k)) return () => 0; if (/InfoLog/.test(k)) return () => ''; if (k == 'checkFramebufferStatus') return () => C.FRAMEBUFFER_COMPLETE ||= ++n; if (k == 'getError') return () => 0; if (k == 'isContextLost') return () => false; if (k == 'getSupportedExtensions') return () => [];
      return () => undefined;
    }, set(t, k, v) { t[k] = v; return true }}) };
    const g0 = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? this.__gl ||= mk(this) : g0.call(this, t, ...a) };
    Element.prototype.requestPointerLock = async () => {};
    const pad = {id: ps ? 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)' : 'Test pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({length: 17}, () => ({pressed: false, value: 0, touched: false}))};
    window.__pad = pad; window.__padOn = false; navigator.getGamepads = () => window.__padOn ? [pad] : [];
};

export async function navBoot({w = 1280, h = 720, touch = false, warned = true, store = {}, url = 'file://' + resolve('index.html'), browser = null, ps = false} = {}) {
  const b = browser || await chromium.launch({args: ['--disable-gpu', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', ...url.startsWith('file:') ? [] : ['--disable-features=LocalNetworkAccessChecks'] /* (a page handed over by the test may talk to the server on this machine) */]});
  const cx = await b.newContext({viewport: {width: w, height: h}, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', serviceWorkers: 'block'});
  const p = await cx.newPage(), errs = [];
  p.setDefaultTimeout(400000);
  p.on('pageerror', e => { errs.push('pageerror: ' + e.message); console.log('pageerror: ' + (e.stack || e.message).slice(0, 700)) });
  p.on('console', m => { if (m.type() == 'error') errs.push('console: ' + m.text()); if (process.env.NAV_LOG || m.text().startsWith('[t]')) console.log(m.text().slice(0, 300)) });
  await p.addInitScript(navInit, {store, warned, ps});
  /* the pictures are not made: nothing here looks at them */
  if (url.startsWith('file:')) await p.route('**/index.html*', r => r.fulfill({contentType: 'text/html', body: readFileSync(resolve('index.html'), 'utf8').replace('await buildAssets(tick)', 'await 0')}));
  /* (from a server: the same, on the address it answers under) */
  else await p.route(u => u.href == url, async r => { const q = await r.fetch(); await r.fulfill({contentType: 'text/html', body: (await q.text()).replace('await buildAssets(tick)', 'await 0')}) });
  await p.goto(url);
  await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  await E(`PR.te||={p:{},u:new Proxy({},{get:()=>({})})};0`);   // the end map draws the ground with it (no pictures were made)
  /* the controller is read in the game's frame; the frame loop does not run in tests, so it is read here */
  const step = (n = 1, dt = .016) => E(`for(let i=0;i<${n};i++){fenced('input',padPoll,${dt});if(G.phase=='menu'&&typeof custPadTick=='function')custPadTick(${dt})}0`);
  const pad = async (i, frames = 1, dt = .016) => { const k = typeof i == 'string' ? PAD[i] : i; await p.evaluate(k => { window.__padOn = true; Object.assign(window.__pad.buttons[k], {pressed: true, value: 1}) }, k); await step(frames, dt); await p.evaluate(k => Object.assign(window.__pad.buttons[k], {pressed: false, value: 0}), k); await step(1) };
  const at = () => E(`(()=>{const a=document.activeElement;return a&&a!=document.body?(a.id||navSig(a).key):''})()`);
  return {b, cx, p, E, errs, step, pad, at, shot: async (name, out) => { mkdirSync(out, {recursive: true}); await p.screenshot({path: `${out}/${name}.png`}); process.env.NAV_QUIET||console.log('shot', name) }, close: () => browser ? cx.close() : b.close()};
}
