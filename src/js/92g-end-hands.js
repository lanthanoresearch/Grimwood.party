/* ===== The results under a finger, whatever the phone does with it (owner messages 356, 363) =====
   The list scrolls and every button answers by the browser's own means. This is for when those fail, as they did on phones:
   - nothing left over from the night lies over the results (its buttons, the stick, a pop-up, the chat, a hint), and nothing unseen;
   - a finger that went down and up on a button and got no click from the browser presses it all the same;
   - a list the browser does not move under a finger is moved by hand;
   - a finger still down from the night presses nothing when it is lifted. */
const EH = {b: null, id: 0, x: 0, y: 0, t: 0, on: 0, L: null, y0: 0, s0: 0, own: 0, at: 0, not: null, nt: 0, wait: 0, off: new Set()};
const EH_NIGHT = ['touch', 'pz', 'pause', 'rot', 'turnB', 'tip', 'spP', 'spN'];
const ehHide = () => { for (const i of EH_NIGHT) { const e = $(i); if (e && !e.hidden && !$('end').contains(e)) e.hidden = true } };
const ehUp = () => G.phase == 'res' && !$('end').hidden;
/* what belongs to the night is put away, and a finger still down on it lets go */
function ehClear() {
  /* read while the night ended (online it goes on meanwhile): How to play, and the page where the touch buttons are moved */
  if (!$('how').hidden) { if (openHow.f) closeHow(0); else $('how').hidden = true } if (!$('edit').hidden) { $('edit').hidden = true; saveAll() } paused = false;
  ehHide(); bindFree(); IN.mx = IN.my = 0; endLoose(); ENHAND.n.clear(); ehBack();
  if (typeof grpClose == 'function') grpClose(); if (typeof phClose == 'function' && PH.st) phClose(); if (!$('chP').hidden) chpClose();
}
{ const o0 = endOpen; endOpen = (...a) => { fenced('results', ehClear); const r = o0(...a); fenced('results', ehZoom); return r }
  const s0 = endShut; endShut = () => { ehBack(); s0() } }
/* A page that was zoomed in the night (an iPhone lets you, whatever the page says) left the results as a corner of themselves, with
   nothing on them to zoom back with. It is put back to its size; where the browser will not, two fingers are the browser's again
   until it is (.zoomed, 92e endSize) */
function ehZoom() {
  if (!endZoomed()) return; const m = document.querySelector('meta[name=viewport]'), c = m && m.content; if (!m || EH.meta) return;
  EH.meta = 1; m.content = c + ',minimum-scale=1'; setTimeout(() => { m.content = c; EH.meta = 0 }, 400);
}
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => { if (!endZoomed()) e.preventDefault() }, {passive: false});   // (Safari's own two fingers: the page never gets zoomed at all)
/* what lies over something that must answer, and is no page or question somebody opened: it lets fingers through until the results are gone
   (never the map itself or the panel: they are what is under a button on its way in or out) */
const EH_PAGE = '.scr,.dlgw,#chP,#load,#upd,#osk,#ph,#nc,#cust,#lobby,#menu';
function ehBack() { for (const e of EH.off) e.style.pointerEvents = ''; EH.off.clear() }
function ehThrough(x, y, fine) {
  const E = $('end');
  for (let n = 0; n < 4; n++) {
    let e = document.elementFromPoint(x, y); if (!e || fine(e) || e === document.body || e === document.documentElement || e.closest(EH_PAGE)) return;
    if (E.contains(e)) { if (e === E || $('enS').contains(e) || e.matches('#enL,#enK') || e.closest('.rp') && !e.closest('.chdock') || e.closest('button,a,input,#tbl,.row')) return } else while (e.parentElement && e.parentElement !== document.body) e = e.parentElement;
    if (EH.off.has(e)) return; EH.off.add(e); e.style.pointerEvents = 'none'; console.warn('Grimwood.Party: ' + (e.id || e.className) + ' lay over the results');
  }
}
/* now and then, while the results show: nothing of the night has come back, and the map, the first of the list and every button of the
   way on are really on top */
function ehWatch() {
  if (!ehUp() || document.hidden) return; ehHide(); if (DLG.on) return;
  for (const b of [...['bAgain', 'bLobby', 'bMenu', 'enB', 'enQi', 'enQo', 'enQw'].map($), EN.mode == 'map' && $('tbl').querySelector('.rw')]) {
    if (!b || b.hidden || !b.getClientRects().length) continue; const r = b.getBoundingClientRect(); ehThrough(r.x + r.width / 2, r.y + r.height / 2, e => b.contains(e) || b.closest('#tbl') && !!e.closest('#tbl'));
  }
  if (EN.mode == 'map' && EN.V) { const F = EN.V.F, E = $('end').getBoundingClientRect(); ehThrough(E.x + F.x + F.w / 2, E.y + F.y + F.h / 2, e => $('enS').contains(e)) }
}
setInterval(() => fenced('results', ehWatch), 600);
/* a finger whose lift never came (a call, another app, the browser's own swipe) is down no longer */
function ehLost() { EH.on = 0; EH.b = EH.L = null; EH.own = 0; endLoose(); ENHAND.n.clear() }
addEventListener('blur', () => { if (ehUp()) ehLost() }); document.addEventListener('visibilitychange', () => { if (document.hidden) ehLost() });
{ const E = $('end'), drop = () => { EH.b = EH.L = null; EH.own = 0 };
  E.addEventListener('pointerdown', e => {
    EH.at = performance.now(); EH.not = null; if (e.isPrimary) EH.on = 0;   // (another press is another press, and the first finger of a touch: no other is down)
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
