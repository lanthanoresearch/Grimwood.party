// A lobby of real pages in one browser, on the game's own server, and everything a page could pile up, counted.
// Unlike most tests the page does not know it is a test (no window.__T): its own frame loop, timers, clothes made bit by bit,
// notices and voice run as they do for a player. Only the drawing calls themselves are left out (a machine without a graphics
// card would measure nothing else); every texture, buffer and program is really made. Used by measure-heavier.mjs and test-heavier.mjs.
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync, readdirSync, mkdtempSync, symlinkSync, copyFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
const {chromium} = createRequire(import.meta.url)('playwright');
export const root = resolve(new URL('..', import.meta.url).pathname);
export const wait = ms => new Promise(r => setTimeout(r, ms));

/* every name declared at the start of a line, anywhere in the game: where the walk below starts */
export function gameNames() {
  const S = new Set();
  for (const f of readdirSync(join(root, 'src/js')).filter(f => f.endsWith('.js')))
    for (const l of readFileSync(join(root, 'src/js', f), 'utf8').split('\n')) {
      const m = /^(?:async\s+)?function\s*\*?\s*([\w$]+)|^(?:let|const|var|class)\s+(.*)/.exec(l); if (!m) continue;
      if (m[1]) S.add(m[1]); else for (const x of m[2].matchAll(/(?:^|,)\s*([A-Za-z_$][\w$]*)\s*(?==|,|;|$)/g)) S.add(x[1]);
    }
  return [...S];
}
/* in the page, before anything else */
function spy() {
  const L = window.__leak = {gl: {}, by: {tex: 0, buf: 0, rb: 0}, iv: new Map(), to: new Map(), raf: new Map(), rafMax: 0, ac: [], pc: [], ms: [], wsIn: 0, wsOut: 0, wsInB: 0, wsOutB: 0, ws: [], wk: 0, long: [], beat: 0};
  const C = window.WebGL2RenderingContext, P = C.prototype, bound = new Map(), size = new WeakMap();
  const bump = (o, k, n) => { const w = size.get(o) || {k, n: {}}; size.set(o, w); return w };
  const total = w => Object.values(w.n).reduce((a, b) => a + b, 0), put = (o, k, lv, n) => { if (!o) return; const w = bump(o, k), a = total(w); w.n[lv] = n; L.by[k] += total(w) - a };
  for (const k of Object.getOwnPropertyNames(P)) {
    const m = /^(create|delete)(Buffer|Texture|VertexArray|Framebuffer|Renderbuffer|Program|Shader|Query|Sampler|TransformFeedback)$/.exec(k); if (!m) continue; const f = P[k];
    P[k] = m[1] == 'create' ? function (...a) { const o = f.apply(this, a); if (o) { L.gl[m[2]] = (L.gl[m[2]] || 0) + 1; o.__lk = 1 } return o }
      : function (o) { if (o && o.__lk == 1) { o.__lk = 2; L.gl[m[2]]--; const w = size.get(o); if (w) { L.by[w.k] -= total(w); size.delete(o) } } return f.call(this, o) };
  }
  const hook = (k, g) => { const f = P[k]; P[k] = function (...a) { g(...a); return f.apply(this, a) } };
  let unit = 0; hook('activeTexture', u => { unit = u }); hook('bindTexture', (t, o) => bound.set('t' + unit + t, o)); hook('bindBuffer', (t, o) => bound.set('b' + t, o)); hook('bindRenderbuffer', (t, o) => bound.set('r', o)); hook('bindVertexArray', () => bound.delete('b34963'));
  hook('bufferData', (t, d) => put(bound.get('b' + t), 'buf', 0, typeof d == 'number' ? d : d ? d.byteLength : 0));
  const tt = t => t >= 34069 && t <= 34074 ? 34067 : t, px = f => ({33321: 1, 33323: 2, 34842: 8, 34836: 16, 33325: 2, 33327: 4, 33326: 4, 33328: 8}[f] || 4);
  hook('texImage2D', (t, lv, f, w, h) => typeof h == 'number' && put(bound.get('t' + unit + tt(t)), 'tex', t + '/' + lv, w * h * px(f)));
  hook('texStorage2D', (t, n, f, w, h) => put(bound.get('t' + unit + t), 'tex', 0, w * h * px(f) * (n > 1 ? 4 / 3 : 1))); hook('texStorage3D', (t, n, f, w, h, d) => put(bound.get('t' + unit + t), 'tex', 0, w * h * d * px(f) * (n > 1 ? 4 / 3 : 1)));
  hook('texImage3D', (t, lv, f, w, h, d) => put(bound.get('t' + unit + t), 'tex', lv, w * h * d * px(f)));
  hook('renderbufferStorage', (t, f, w, h) => put(bound.get('r'), 'rb', 0, w * h * 4)); hook('renderbufferStorageMultisample', (t, s, f, w, h) => put(bound.get('r'), 'rb', 0, w * h * 4 * s));
  if (!window.__DRAW) for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer', 'clear']) P[k] = () => {};
  const line = () => (new Error().stack.split('\n').slice(3).find(l => /127\.0\.0\.1|localhost/.test(l)) || '?').replace(/.*?(at )?([\w$.<> ]*)\(?http.*?:(\d+):(\d+)\)?$/, '$2:$3:$4').trim();
  const sI = setInterval, cI = clearInterval, sT = setTimeout, cT = clearTimeout, rA = requestAnimationFrame, cA = cancelAnimationFrame;
  window.setInterval = (f, ...a) => { const id = sI(f, ...a); L.iv.set(id, line()); return id }; window.clearInterval = id => { L.iv.delete(id); cI(id) };
  window.setTimeout = (f, ms, ...a) => { const id = sT(typeof f == 'function' ? (...b) => { L.to.delete(id); f(...b) } : f, ms, ...a); L.to.set(id, line()); return id }; window.clearTimeout = id => { L.to.delete(id); L.iv.delete(id); cT(id) };
  window.requestAnimationFrame = f => { const id = rA(t => { L.raf.delete(id); f(t) }); L.raf.set(id, f.name || line()); L.rafMax = Math.max(L.rafMax, L.raf.size); return id }; window.cancelAnimationFrame = id => { L.raf.delete(id); cA(id) };
  const wrap = (k, list) => { const F = window[k]; if (!F) return; window[k] = new Proxy(F, {construct(t, a, n) { const o = Reflect.construct(t, a, n); list.push(new WeakRef(o)); return o }}) };
  L.wn = []; { const F = window.AudioWorkletNode; if (F) window.AudioWorkletNode = new Proxy(F, {construct(t, a, n) { const o = Reflect.construct(t, a, n); L.wn.push([a[1], new WeakRef(o)]); return o }}) } wrap('AudioContext', L.ac); wrap('RTCPeerConnection', L.pc);
  { const W = window.Worker; if (W) window.Worker = new Proxy(W, {construct(t, a, n) { const o = Reflect.construct(t, a, n); L.wk++; const f = o.terminate; o.terminate = () => { L.wk--; f.call(o) }; return o }}) }
  const md = navigator.mediaDevices; if (md) for (const k of ['getUserMedia']) { const f = md[k].bind(md); md[k] = async (...a) => { const s = await f(...a); L.ms.push(new WeakRef(s)); return s } }
  window.WebSocket = new Proxy(window.WebSocket, {construct(t, a, n) { const o = Reflect.construct(t, a, n); L.ws.push(new WeakRef(o)); L.sock = o; o.addEventListener('message', e => { L.wsIn++; L.wsInB += e.data.length }); const f = o.send; o.send = d => { L.wsOut++; L.wsOutB += d.length; f.call(o, d) }; return o }});
  /* how long the main thread stood still: every task over half a second */
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration > 400) L.long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({entryTypes: ['longtask']}) } catch (e) {}
}
/* everything the game's names lead to: how many things lie in each array, Map, Set and object used as a list, by its path */
function walk(names, E) {
  const out = {}, seen = new WeakSet(), q = []; let n = 0;
  for (const k of names) { let v; try { v = E(k) } catch (e) { continue } if (v && (typeof v == 'object' || typeof v == 'function')) q.push([v, k, 0]) }
  const skip = v => v instanceof Node || v instanceof Window || v instanceof WebGL2RenderingContext || typeof BaseAudioContext != 'undefined' && v instanceof BaseAudioContext;
  const add = (p, k) => { out[p] = (out[p] || 0) + k };
  for (let i = 0; i < q.length; i++) {
    const [v, p, d] = q[i]; if (seen.has(v)) continue; seen.add(v); let s; try { s = skip(v) } catch (e) { continue } if (s || ++n > 3e6) continue;
    if (ArrayBuffer.isView(v)) { add(p + '#', v.length); continue }
    const go = (x, y) => { if (x && (typeof x == 'object' || typeof x == 'function') && d < 9) q.push([x, y, d + 1]) };
    if (Array.isArray(v)) { add(p, v.length); if (v.length && typeof v[0] == 'number' && v.length > 40) continue; for (const x of v) go(x, p + '[]') }
    else if (v instanceof Map) { add(p, v.size); for (const [a, x] of v) { go(a, p + '{k}'); go(x, p + '{}') } }
    else if (v instanceof Set) { add(p, v.size); for (const x of v) go(x, p + '{}') }
    else { let K; try { K = Object.keys(v) } catch (e) { continue } const many = K.length > 60; if (K.length > 12) add(p + '.', K.length); for (const k of K) { let x; try { x = v[k] } catch (e) { continue } go(x, p + (many ? '.*' : '.' + k)) } }
  }
  out.__all = n; return out;
}

export async function stage(o = {}) {
  const port = 20000 + Math.floor(Math.random() * 20000), url = `http://127.0.0.1:${port}/`;
  /* a copy of the game in which one thing is changed: the page has a way in, as a test page has anyway */
  const from = resolve(process.env.ROOT || root), game = mkdtempSync(join(tmpdir(), 'gw-game-'));
  for (const f of readdirSync(from)) if (!/^(\.git|index\.html|scripts|docs)$/.test(f)) /\.(js|json|webmanifest)$/.test(f) ? copyFileSync(join(from, f), join(game, f)) : symlinkSync(join(from, f), join(game, f));   // (copies: another build meanwhile must not look like an update)
  { const t = readFileSync(join(from, 'index.html'), 'utf8'), a = 'if(window.__T)window.__E='; if (!t.includes(a)) throw new Error('no way into the page (99-boot)'); writeFileSync(join(game, 'index.html'), t.replace(a, 'window.__E=')) }
  const srv = spawn(process.execPath, [join(root, 'server/server.js')], {env: {...process.env, PORT: String(port), BIND: '127.0.0.1', GAME_ROOT: game, DATA_DIR: mkdtempSync(join(tmpdir(), 'gw-heavy-'))}, stdio: ['ignore', 'pipe', 'pipe']});
  let log = ''; srv.stdout.on('data', d => log = (log + d).slice(-9000)); srv.stderr.on('data', d => log = (log + d).slice(-9000)); for (let i = 0; i < 100 && !log.includes('server on'); i++) await wait(100);
  if (!log.includes('server on')) throw new Error('the server did not start: ' + log);
  const b = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--js-flags=--expose-gc']});
  const names = gameNames(), errs = [], P = [];
  async function page(name, opt = {}) {
    const ctx = await b.newContext({viewport: {width: 900, height: 520}, serviceWorkers: 'block', permissions: ['microphone'], ...opt}), p = await ctx.newPage(); p.setDefaultTimeout(180000);
    p.on('pageerror', e => errs.push(name + ': ' + e.message + ' ' + String(e.stack).split('\n')[1])); p.on('console', m => m.type() == 'error' && !/WebSocket|ERR_|favicon|AudioContext|Failed to load resource/.test(m.text()) && errs.push(name + ' says: ' + m.text().slice(0, 500))); p.on('crash', () => errs.push(name + ': the page crashed'));
    if (o.draw) await p.addInitScript(() => { window.__DRAW = 1 });
    await p.addInitScript(spy);
    await p.addInitScript(([n, x]) => { window.__NOAUDIO = !!x; try { if (!localStorage.getItem('gw_q')) { localStorage.setItem('gw_q', '"low"'); localStorage.setItem('gw_name', JSON.stringify(n)) } } catch (e) {} }, [name, opt.noAudio]);
    await p.goto(url); await p.waitForFunction(() => window.__E && window.__ready); await p.evaluate(() => window.__ready.then(() => 0));
    const cdp = await ctx.newCDPSession(p), au = {live: 0, kinds: {}}, kind = new Map();
    cdp.on('WebAudio.audioNodeCreated', e => { au.live++; kind.set(e.node.nodeId, e.node.nodeType); au.kinds[e.node.nodeType] = (au.kinds[e.node.nodeType] || 0) + 1 }); cdp.on('WebAudio.audioNodeWillBeDestroyed', e => { const t = kind.get(e.nodeId); if (t) { au.live--; au.kinds[t]--; kind.delete(e.nodeId) } });
    await cdp.send('WebAudio.enable'); await cdp.send('HeapProfiler.enable'); await cdp.send('Performance.enable');
    const E = s => p.evaluate(s => { const v = window.__E(s); return v && typeof v == 'object' ? 0 : v }, s), J = s => E(`JSON.stringify(${s})`).then(t => t === undefined ? t : JSON.parse(t));
    const until = async (s, ms = 25000) => { for (const t = Date.now(); Date.now() - t < ms;) { try { if (await E(s)) return true } catch (e) {} await wait(100) } const m = `${name}: waited in vain for ${s} (${await J('[G.phase,G.ct,G.t,G.winner,LB.code,LB.in,LB.host,LB.players.length,Net.kind,document.querySelector("#dlg:not([hidden])")?.textContent]').catch(e => e.message)})`; errs.push(m); console.log('  ! ' + m); return false };
    if (await p.isVisible('#wY')) await E(`$('wY').click()`);
    await E(`S.tut=1;S.warn=1;G.howNext=0;0`);
    const q = {name, p, ctx, E, J, until, cdp, au};
    /* everything there is to count, after the garbage is gone */
    q.count = async deep => {
      for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await wait(250) }
      const M = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
      const w = await p.evaluate(async ([names, walk, deep]) => {
        const L = __leak, alive = R => R.map(r => r.deref()).filter(Boolean), tally = M => { const o = {}; for (const v of M.values()) o[v] = (o[v] || 0) + 1; return o };
        /* the game's own work in a picture: its whole tick, sixty of them in a row, the middle one */
        const a = [L.wsIn, L.wsOut, L.wsInB, L.wsOutB], t0 = performance.now(); const T = []; await new Promise(r => { let last = 0, k = 0; const iv = setInterval(() => {}, 1e9); clearInterval(iv); const tick0 = __E('tick'); __E('(f=>{tick=f})')(dt => { const s = performance.now(); tick0(dt); T.push(performance.now() - s) }); setTimeout(() => { __E('(f=>{tick=f})')(tick0); r() }, 3000) });
        const s = (performance.now() - t0) / 1000; T.sort((x, y) => x - y);
        return {gl: {...L.gl}, mb: {tex: +(L.by.tex / 1048576).toFixed(1), buf: +(L.by.buf / 1048576).toFixed(1), rb: +(L.by.rb / 1048576).toFixed(1)}, iv: L.iv.size, ivs: tally(L.iv), to: L.to.size, tos: tally(L.to), raf: L.raf.size, rafs: tally(L.raf), ac: alive(L.ac).filter(c => c.state != 'closed').length, pc: alive(L.pc).filter(c => c.connectionState != 'closed').length, pcMade: L.pc.length, ms: alive(L.ms).filter(m => m.active).length, ws: alive(L.ws).filter(w => w.readyState < 2).length, wk: L.wk, wns: tally(new Map(L.wn.filter(w => w[1].deref()).map((w, i) => [i, w[0]]))),
          in: +((L.wsIn - a[0]) / s).toFixed(1), out: +((L.wsOut - a[1]) / s).toFixed(1), inB: Math.round((L.wsInB - a[2]) / s), outB: Math.round((L.wsOutB - a[3]) / s), work: +(T[T.length >> 1] || 0).toFixed(2), best: +(T[Math.floor(T.length * .1)] || 0).toFixed(2), slow: +(T[Math.floor(T.length * .95)] || 0).toFixed(1), fps: Math.round(T.length / s),
          g: JSON.parse(__E('JSON.stringify({ents:G.ents.length,parts:FX.parts.length,lights:FX.lights.length,notices:NC.list.length,oops:OOPS.size})')), W: deep ? (0, eval)('(' + walk + ')')(names, __E) : null, long: L.long.splice(0)};
      }, [names, walk.toString(), !!deep]);
      return {heap: +(M.JSHeapUsedSize / 1048576).toFixed(1), nodes: M.Nodes, ears: M.JSEventListeners, docs: M.Documents, au: au.live, auK: Object.fromEntries(Object.entries(au.kinds).filter(e => e[1])), ...w};
    };
    P.push(q); return q;
  }
  return {b, url, port, srv, errs, P, page, log: () => log, close: async () => { await b.close().catch(() => {}); srv.kill() }};
}
/* the loop of a game's life, step by step */
export const LOOK = (seed) => `{const A=randAp(rng(${seed}));A.hat=${seed}%9;A.f=${seed}%10;Object.assign(ME.ap,A);ME.ap=cleanAp(ME.ap);typeof meFresh=='function'&&LB.host&&meFresh();0}0`;
export const inLobby = n => `!$('lobby').hidden&&LB.code&&LB.players.length==${n}`;
