// The game's page for looking at its screens (words, layout), without its 3D world: WebGL answers yes to everything and
// draws nothing, so the page starts in seconds even on a busy machine. For pictures with the woods in them use
// shots-home.mjs, shots-world.mjs or shots-cutscenes.mjs.
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync, rmSync} from 'node:fs';
import {resolve, dirname, join} from 'node:path';
const {chromium} = createRequire(import.meta.url)('playwright');

export async function openUI({page = 'index.html', w = 1280, h = 720, init} = {}) {   // init: js that runs before the page's own
  const b = await chromium.launch({args: ['--disable-gpu', '--allow-file-access-from-files']});
  const ctx = await b.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1}), p = await ctx.newPage(), errs = [];
  p.setDefaultTimeout(600000);
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    window.__T = 1; window.__NOAUDIO = 1;
    localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_age', '{"v":"a"}');
    /* a WebGL that draws nothing */
    const obj = () => ({}), fn = {getError: () => 0, getExtension: n => /lose_context/.test(n) ? {loseContext() {}} : {}, getParameter: () => 16, getProgramParameter: () => 1, getShaderParameter: () => 1, checkFramebufferStatus: () => 36053,
      getProgramInfoLog: () => '', getShaderInfoLog: () => '', isContextLost: () => false, clientWaitSync: () => 37146, getSyncParameter: () => 37145, getUniformLocation: obj, getAttribLocation: () => 0, getActiveUniform: () => ({name: "u", size: 1, type: 5126}), getActiveAttrib: () => ({name: "a", size: 1, type: 5126}), fenceSync: obj};
    const gl = cv => new Proxy({canvas: cv}, {get: (t, k) => k in t ? t[k] : fn[k] || (typeof k != 'string' ? undefined : /^[A-Z0-9_]+$/.test(k) ? ({FRAMEBUFFER_COMPLETE: 36053, NO_ERROR: 0})[k] ?? 1 : /^create/.test(k) ? obj : () => undefined)});
    const g0 = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? this._g || (this._g = gl(this)) : g0.call(this, k, ...a) };
  });
  if (init) await p.addInitScript(init);
  /* the page without the pictures it bakes at the start */
  const src = readFileSync(resolve(page), 'utf8').replace('await buildAssets(tick);', ''), tmp = join(dirname(resolve(page)), `.ui-${process.pid}.html`);
  writeFileSync(tmp, src);
  try { await p.goto('file://' + tmp, {timeout: 600000}); await p.waitForFunction(() => window.__E); await p.evaluate(() => window.__ready) } finally { rmSync(tmp, {force: true}) }
  const E = s => p.evaluate(s => window.__E(s), s);
  /* two layouts, then every animation at its end */
  const settle = () => p.evaluate(() => new Promise(r => setTimeout(() => setTimeout(() => { for (const a of document.getAnimations()) if (a.effect && a.effect.getTiming().iterations != Infinity) try { a.finish() } catch (e) {} r() }, 30), 30)));
  await E(`if(!$('warn').hidden)$('wY').click();dlgClose(true);AGE.v='a';ageSave();Net.send=()=>{};S.tut=1;ME.ap=cleanAp({...ME.ap,st:0,hat:1,f:0});0`);
  return {b, p, E, settle, errs, close: () => b.close()};
}
