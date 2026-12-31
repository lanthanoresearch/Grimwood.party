/* ===== The results under a finger, whatever the phone does with it (owner message 356) =====
   The list scrolls and every button answers by the browser's own means. This is for when those fail, as they did on phones:
   - nothing left over from the night lies over the results (its buttons, the stick, a pop-up, the chat, a hint);
   - a finger that went down and up on a button and got no click from the browser presses it all the same;
   - a list the browser does not move under a finger is moved by hand;
   - a finger still down from the night presses nothing when it is lifted. */
const EH = {b: null, id: 0, x: 0, y: 0, t: 0, on: 0, L: null, y0: 0, s0: 0, own: 0, at: 0, not: null, nt: 0, wait: 0};
const EH_NIGHT = ['touch', 'pz', 'pause', 'rot', 'turnB', 'tip', 'spP', 'spN'];
const ehHide = () => { for (const i of EH_NIGHT) { const e = $(i); if (e && !e.hidden && !$('end').contains(e)) e.hidden = true } };
const ehUp = () => G.phase == 'res' && !$('end').hidden;
/* what belongs to the night is put away, and a finger still down on it lets go */
function ehClear() {
  ehHide(); bindFree(); IN.mx = IN.my = 0; EN.pts.clear(); EN.g = null; ENHAND.n.clear();
  if (typeof grpClose == 'function') grpClose(); if (typeof phClose == 'function' && PH.st) phClose(); if (!$('chP').hidden) chpClose();
}
{ const o0 = endOpen; endOpen = (...a) => { fenced('results', ehClear); return o0(...a) } }
/* now and then, while the results show: nothing of the night has come back, and the way on is really on top */
setInterval(() => {
  if (!ehUp() || document.hidden) return; ehHide(); if (DLG.on) return; const b = ['bAgain', 'bMenu'].map($).find(b => !b.hidden && b.getClientRects().length); if (!b) return;
  const r = b.getBoundingClientRect(); let e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (!e || $('end').contains(e) || e === document.body || e === document.documentElement) return;
  while (e.parentElement && e.parentElement !== document.body) e = e.parentElement;
  if (EH.over != e.id) { EH.over = e.id; console.warn('Grimwood.Party: ' + (e.id || e.className) + ' lies over the results') }
}, 600);
{ const E = $('end'), drop = () => { EH.b = EH.L = null; EH.own = 0 };
  E.addEventListener('pointerdown', e => {
    EH.at = performance.now(); EH.not = null;   // (another press is another press)
    if (e.pointerType == 'mouse' || EH.on) { if (e.pointerId != EH.id) drop(); return }
    EH.on = 1; EH.id = e.pointerId; EH.x = e.clientX; EH.y = e.clientY; EH.t = performance.now(); EH.own = 0;
    const b = e.target.closest('button,a[href]'); EH.b = b && !b.disabled && !b._hold ? b : null;   // (one that is held, to talk, is no tap)
    const L = e.target.closest('#tbl'); EH.L = L && L.scrollHeight > L.clientHeight + 1 ? L : null; EH.s0 = L ? L.scrollTop : 0; EH.y0 = e.clientY;
  }, {capture: true, passive: true});
  addEventListener('pointermove', e => {
    if (!EH.on || e.pointerId != EH.id) return; const dy = e.clientY - EH.y0;
    if (hypot(e.clientX - EH.x, e.clientY - EH.y) > 12) EH.b = null;
    if (!EH.L) return;
    if (!EH.own) { if (abs(dy) < 26) return; if (abs(EH.L.scrollTop - EH.s0) > 1) { EH.L = null; return } EH.own = 1 }   // (the browser moves it: it is left to it)
    EH.L.scrollTop = EH.s0 - dy;
  }, {capture: true, passive: true});
  addEventListener('pointercancel', e => { if (e.pointerId == EH.id) { EH.on = 0; drop() } }, {capture: true, passive: true});   // (the browser took the finger over: it scrolls)
  addEventListener('pointerup', e => {
    if (e.pointerId != EH.id) return; const b = EH.b, own = EH.own; EH.on = 0; drop(); if (!b || own || performance.now() - EH.t > 900) return;
    clearTimeout(EH.wait); EH.wait = setTimeout(() => { EH.wait = 0; if (!ehUp() || !b.isConnected || !b.getClientRects().length || DLG.on && !b.closest('.dlgw')) return; EH.nt = performance.now(); EH.not = b; b.click() }, 260);
  }, {capture: true, passive: true});
  /* the browser's own click came after all: once is enough */
  addEventListener('click', e => {
    if (!e.isTrusted) return;
    if (TOUCH && e.detail && ehUp() && E.contains(e.target) && EH.at < EN.t0 && performance.now() - EN.t0 < 1500) { e.preventDefault(); e.stopImmediatePropagation(); return }
    if (EH.wait) { clearTimeout(EH.wait); EH.wait = 0 }
    if (EH.not && performance.now() - EH.nt < 700 && EH.not.contains(e.target)) { EH.not = null; e.preventDefault(); e.stopImmediatePropagation() }
  }, true);
}
