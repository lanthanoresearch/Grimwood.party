// Counts what a long session could pile up in a page of the game: live WebGL objects (created minus deleted, per
// kind, by wrapping the context), live Web Audio nodes (the browser's own WebAudio events), running intervals and
// pending timeouts, event listeners and DOM nodes (the browser's DOM counters) and the JS heap after a full GC.
// Used by scripts/test-leaks.mjs. Install with leakInit(page) BEFORE the page loads; read with leakCounts(page, cdp).
export async function leakInit(p) {
  await p.addInitScript(() => {
    const L = window.__leak = {gl: {}, au: {}, iv: new Set(), to: new Set(), ivMade: 0};
    /* WebGL: every create* adds one, every delete* of a real object takes one away */
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
      if (!C) continue;
      const P = C.prototype;
      for (const k of Object.getOwnPropertyNames(P)) {
        const m = /^(create|delete)(Buffer|Texture|VertexArray|Framebuffer|Renderbuffer|Program|Shader|Query|Sampler|TransformFeedback)$/.exec(k);
        if (!m || P['__' + k]) continue;
        const f = P[k]; P['__' + k] = f;
        P[k] = m[1] == 'create'
          ? function (...a) { const o = f.apply(this, a); if (o) { L.gl[m[2]] = (L.gl[m[2]] || 0) + 1; o.__lk = 1 } return o }
          : function (o, ...a) { if (o && o.__lk == 1) { o.__lk = 2; L.gl[m[2]] = (L.gl[m[2]] || 0) - 1 } return f.call(this, o, ...a) };
      }
    }
    /* timers: running intervals, timeouts not yet fired or cleared */
    const sI = window.setInterval, cI = window.clearInterval, sT = window.setTimeout, cT = window.clearTimeout;
    window.setInterval = function (fn, ...a) { const id = sI.call(window, fn, ...a); L.iv.add(id); L.ivMade++; return id };
    window.clearInterval = function (id) { L.iv.delete(id); return cI.call(window, id) };
    window.setTimeout = function (fn, ...a) { let id; const g = typeof fn == 'function' ? function (...b) { L.to.delete(id); return fn.apply(this, b) } : fn; id = sT.call(window, g, ...a); L.to.add(id); return id };
    window.clearTimeout = function (id) { L.to.delete(id); return cT.call(window, id) };
  });
}
export async function leakCdp(p) {
  const cdp = await p.context().newCDPSession(p);
  const au = {live: 0, made: 0, kinds: {}};
  const kind = new Map();
  cdp.on('WebAudio.audioNodeCreated', e => { au.live++; au.made++; kind.set(e.node.nodeId, e.node.nodeType); au.kinds[e.node.nodeType] = (au.kinds[e.node.nodeType] || 0) + 1 });
  cdp.on('WebAudio.audioNodeWillBeDestroyed', e => { au.live--; const t = kind.get(e.nodeId); if (t) { au.kinds[t]--; kind.delete(e.nodeId) } });
  await cdp.send('WebAudio.enable').catch(() => {});
  await cdp.send('HeapProfiler.enable');
  return {cdp, au};
}
export async function leakCounts(p, {cdp, au}, extra = '0') {
  await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(300); await cdp.send('HeapProfiler.collectGarbage');
  const heap = await cdp.send('Runtime.getHeapUsage');
  const dom = await cdp.send('Memory.getDOMCounters');
  const pg = await p.evaluate(x => { const L = window.__leak; return {gl: {...L.gl}, iv: L.iv.size, to: L.to.size, x: window.__E ? window.__E(x) : null} }, extra);
  return {heapMB: +(heap.usedSize / 1048576).toFixed(1), nodes: dom.nodes, listeners: dom.jsEventListeners, docs: dom.documents,
    au: au.live, auKinds: Object.fromEntries(Object.entries(au.kinds).filter(([, v]) => v)), ...pg};
}
