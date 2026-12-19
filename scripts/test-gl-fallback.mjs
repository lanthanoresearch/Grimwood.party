// A weak GPU: no float colour targets (EXT_color_buffer_float / _half_float missing) and the smallest texture limit
// WebGL 2 allows (2048). The page's WebGL 2 context is wrapped so it reports exactly that, and any texture or
// renderbuffer larger than the limit is an error. The game must still boot, start a night as a hunter and as the
// monster, draw without GL errors or incomplete framebuffers, and show a picture (not a black screen).
// Usage: node scripts/test-gl-fallback.mjs [outDir] [--q low|med|high]   (needs node scripts/build.mjs first)
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const out = resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.shots-gl-fallback'); mkdirSync(out, {recursive: true});
const qi = process.argv.indexOf('--q'), q = qi > 0 ? process.argv[qi + 1] : 'high';
const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files', '--in-process-gpu']});
const errs = [];
let fail = 0;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) fail = 1 };
try {
  const p = await b.newPage({viewport: {width: 960, height: 540}});
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => m.type() == 'error' && errs.push('console: ' + m.text()));
  await p.addInitScript(qq => {
    window.__T = 1; try { localStorage.setItem('gw_q', JSON.stringify(qq)) } catch (e) {}
    const LIM = 2048, gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, o) {
      const g = gc.call(this, k, o);
      if (!g || k != 'webgl2' || g.__weak) return g;
      g.__weak = 1;
      const ge = g.getExtension.bind(g), gp = g.getParameter.bind(g);
      g.getExtension = n => /^EXT_color_buffer_(half_)?float$/.test(n) ? null : ge(n);
      g.getSupportedExtensions = () => gc.call(document.createElement('canvas'), 'webgl2').getSupportedExtensions().filter(n => !/^EXT_color_buffer_(half_)?float$/.test(n));
      g.getParameter = n => n == g.MAX_TEXTURE_SIZE || n == g.MAX_RENDERBUFFER_SIZE ? LIM : gp(n);
      const big = (f, ws) => { const o = g[f].bind(g); g[f] = (...a) => { if (ws.some(i => a[i] > LIM)) console.error(`${f} ${ws.map(i => a[i]).join('x')} is over ${LIM}`); return o(...a) } };
      big('texStorage2D', [3, 4]); big('texStorage3D', [3, 4]); big('texImage2D', [3, 4]); big('renderbufferStorage', [2, 3]); big('renderbufferStorageMultisample', [3, 4]);
      return g;
    };
  }, q);
  await p.goto('file://' + resolve('index.html'));
  await p.waitForFunction(() => window.__E, null, {timeout: 300000});
  await p.evaluate(() => window.__ready);
  const E = s => p.evaluate(s => window.__E(s), s);
  check(await E(`$('load').hidden`), 'boots to the menu (the loading screen is gone)');
  check(await E(`!hdrOK&&RTF===gl.RGBA8&&MAXT==2048`), 'sees the weak GPU (byte targets, 2048 texture limit)');
  if (await p.isVisible('#wY')) await E(`$('wY').click()`);
  for (const role of ['h', 'm']) {
    await E(`S.tut=1;SET.role='${role}';SET.soloWho='${role}'=='m'?'me':'ai';SET.max=6;hostGame(1)`);
    await E(`$('bGo').click()`);
    for (let i = 0; i < 60 && await E('G.phase') != 'play'; i++) await E(`G.ct=CUTL;T0+=.05;logic(.05);0`);
    if (await p.isVisible('#hwS')) await E(`$('hwS').click()`);
    await E(`document.querySelectorAll('#warn,.scr').forEach(x=>x.style.visibility='hidden');gl.getError();0`);
    await E(`for(let i=0;i<40;i++)tick(1/30);0`);
    const st = JSON.parse(await E(`(()=>{const e=gl.getError();const fbs=[RTs.f,RTs.f2,...RTs.bl.map(x=>x.f),RTs.m].filter(Boolean).map(f=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);return gl.checkFramebufferStatus(gl.FRAMEBUFFER)==gl.FRAMEBUFFER_COMPLETE});gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);let s=0,n=0;for(let i=0;i<px.length;i+=4*97){s+=px[i]+px[i+1]+px[i+2];n++}
      return JSON.stringify({phase:G.phase,err:e,fbs,mean:s/n/3})})()`));
    check(st.phase == 'play', `${role}: the night is on (${st.phase})`);
    check(st.err == 0, `${role}: no GL error while drawing (${st.err})`);
    check(st.fbs.every(x => x), `${role}: every scene framebuffer is complete (${st.fbs.join(',')})`);
    check(st.mean > 2, `${role}: the picture is not black (mean ${st.mean.toFixed(1)} of 255)`);
    await p.screenshot({path: `${out}/${role}.png`});
    await E('toMenu()'); await p.waitForTimeout(500);
  }
} finally { await b.close() }
const big = errs.filter(e => /is over/.test(e));
check(!big.length, 'no texture over the limit' + (big.length ? ': ' + [...new Set(big)].join('; ') : ''));
const other = errs.filter(e => !/is over/.test(e));
check(!other.length, 'no page errors' + (other.length ? ':\n' + [...new Set(other)].slice(0, 10).join('\n') : ''));
console.log(fail ? 'gl fallback: FAIL' : 'gl fallback ok');
process.exitCode = fail;
