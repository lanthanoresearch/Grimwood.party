/* ===== Pop-ups keep clear of the controls and of each other (owner msg 98) =====
   Several small things can come up at the top of the screen in a night at the same moment: a tip, a friend's invite,
   "the host is not answering", an achievement, a toast, the line in the middle. Each has its place in the CSS; this
   moves one only when something else is there: the menu, chat and microphone buttons, the monster's map and life, the
   touch buttons, the phone in your hand, or a pop-up that goes first. In order: the friend cards, the tip, the
   stalled host, the toast (on a touch screen in a night: the bottom of the screen is for the thumbs), the
   achievement, the line. Only runs while one of them is showing. */
const PUP = {k: '', c: null, cAt: 0, cW: 0};
const PU_CTRL = '#pz,#gear,#chT,#vB,#map,#mst,#end>.rp,.chdock[data-at=menu],#touch .tb:not(.phoff),#gup,#phS';
const puShown = e => e && !e.hidden && e.getClientRects().length > 0;
const puBox = e => { const r = e.getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom} };
/* what must stay uncovered right now (only what is on screen has a box); the results' own column too, except by the
   friend cards, which have to go somewhere */
const puCtrls = () => [...document.querySelectorAll(PU_CTRL)].filter(puShown).map(e => ({...puBox(e), res: e.className == 'rp'})).filter(r => r.r > r.l && r.b > r.t && r.t < innerHeight);
/* the part of the screen clear of a notch and the home bar */
function puSafe() {
  const cs = getComputedStyle(document.documentElement), px = k => parseFloat(cs.getPropertyValue(k)) || 0;
  return {l: 8 + px('--sl'), r: innerWidth - 8 - px('--sr'), t: 8 + px('--st')};
}
/* where a pop-up w by h can go, from height y0 down: in the middle if that is free, else beside what is in the way,
   else further down. When its whole width fits nowhere it is narrowed (max), never under what it needs (need) */
function puSlot(w, h, y0, O, need) {
  const {l: L, r: R, t: T} = puSafe(), mid = innerWidth / 2; need = min(w, need);
  let best = null;
  /* near its own place first, then further down, then above it */
  for (const [low, top] of [[innerHeight * .62, y0], [innerHeight * .92, y0], [innerHeight * .92, T]]) {
    const Y = [y0, ...(top < y0 ? [top] : []), ...O.map(o => o.b + 8).filter(y => y > top && y + h < low)].sort((a, b) => a - b);
    for (const y of Y) {
      /* the free stretches of this row, left to right */
      const B = O.filter(o => o.t < y + h + 6 && o.b > y - 6).sort((a, b) => a.l - b.l), F = [];
      let x = L;
      for (const o of B) { if (o.l - 8 > x) F.push([x, o.l - 8]); x = max(x, o.r + 8) }
      if (R > x) F.push([x, R]);
      for (const [a, b] of F) {
        if (a <= mid - w / 2 && b >= mid + w / 2) return {x: mid, y, max: 0};
        const f = min(w, b - a);
        if (f >= need && (!best || f > best.w + .5)) best = {x: clamp(mid, a + f / 2, b - f / 2), y, w: f};
      }
    }
    if (best) return {x: best.x, y: best.y, max: best.w < w ? best.w : 0};
  }
  return {x: mid, y: y0, max: 0, no: 1};
}
/* a label of half width w and height h whose foot is at x, y (a teammate's line, 52-ask): on the screen, off the
   controls. Called every frame while it shows, so where the controls are is looked up only now and then */
function puClear(x, y, w, h) {
  const now = performance.now();
  if (!PUP.c || now - PUP.cAt > 300 || PUP.cW != innerWidth) { PUP.c = {O: puCtrls(), ...puSafe()}; PUP.cAt = now; PUP.cW = innerWidth }
  const {O, l, r, t} = PUP.c;
  x = clamp(x, l + w, max(l + w, r - w)); y = max(y, t + h);
  for (let i = 0; i < 6; i++) {
    const o = O.find(o => o.l < x + w + 4 && o.r > x - w - 4 && o.t < y + 2 && o.b > y - h - 2); if (!o) break;
    if (o.l - 6 - 2 * w > l) x = o.l - 6 - w; else if (o.r + 6 + 2 * w < r) x = o.r + 6 + w; else y = o.b + 8 + h;
  }
  return [x, y];
}
/* what the action button would do, over the thumbs' buttons on a touch screen: it keeps to the free width between
   them, and goes above them when that is too narrow to read */
function puPrompt(O) {
  const e = $('pr'), H = innerHeight; e.style.left = e.style.right = e.style.bottom = e.style.padding = '';
  if (!TOUCH || !$('prt').textContent) return;
  const g = document.createRange(), mid = innerWidth / 2, S0 = puSafe(), B = O.filter(o => o.t > H * .25);
  g.selectNodeContents($('prt'));
  const r = g.getBoundingClientRect(); let b = r.bottom, h = max(r.height, 44), L, R;
  const free = () => { L = S0.l; R = S0.r; for (const o of B) if (o.t < b + 18 && o.b > b - h - 6) { if ((o.l + o.r) / 2 < mid) L = max(L, o.r + 10); else R = min(R, o.l - 10) } };
  for (let i = 0; i < 8; i++) { free(); if (R - L >= min(210, innerWidth * .5)) break; b -= 24 }
  if (r.left > L && r.right < R && b == r.bottom) { O.push({l: r.left, t: r.top, r: r.right, b: r.bottom}); return }
  const k = max(0, min(mid - L, R - mid)) > 105 ? min(mid - L, R - mid) : 0;   // (in the middle of the screen when that leaves room)
  e.style.left = (k ? mid - k : L) + 'px'; e.style.right = innerWidth - (k ? mid + k : R) + 'px'; e.style.padding = '0';
  if (b != r.bottom) e.style.bottom = H - b - (r.bottom - puBox(e).b) + 'px';
  O.push(puBox($('prt')));
}
/* everything placed in turn, most lasting first. False when there was no free place for something */
function puAll(E, low) {
  const O = puCtrls(); let ok = true;
  puPrompt(O);
  for (const e of E) {
    if (e.id == 'toast' && !low) continue;   // at the bottom, as ever
    /* measured in its own place; a card that slides (its top has a transition) then starts from where it was */
    const was = e.style.top; e.style.transition = 'none'; puSet(e, '');
    const cs = getComputedStyle(e), y0 = parseFloat(cs.top) || 0;
    let w = e.offsetWidth, h = e.offsetHeight;
    if (e.id == 'msg') { const g = document.createRange(); g.selectNodeContents(e); w = Math.ceil(g.getBoundingClientRect().width) + 2 }
    if (e.id == 'nc' && cs.right != 'auto' && cs.transform == 'none') {
      /* the cards at the side (a mouse and keyboard, the results): only ever moved down */
      const b = puBox(e); let y = b.t;
      for (const o of O.filter(o => !o.res).sort((p, q) => p.t - q.t)) if (o.l < b.r + 6 && o.r > b.l - 6 && o.t < y + h + 6 && o.b > y - 6) y = o.b + 8;
      e.style.transition = '';
      if (y != b.t) { e.style.top = y + 'px'; e._pu = 1 }
      O.push({l: b.l, r: b.r, t: y, b: y + h}); continue;
    }
    const need = PU_NEED[e.id] || innerWidth * .4;
    let s = puSlot(w, h, y0, O, need);
    /* narrowed it is taller: look again with the height it has then */
    for (let i = 0; i < 3 && s.max; i++) {
      e.style.maxWidth = floor(s.max) + 'px'; const h1 = e.offsetHeight; if (h1 <= h + 1) break;
      h = h1; w = s.max; const s1 = puSlot(w, h, y0, O, min(w, need)); s = {...s1, max: s1.max || w};
    }
    if (s.no) ok = false;
    if (s.max) { w = min(w, s.max); h = e.offsetHeight }
    if (was) { e.style.top = was; e.offsetHeight }
    e.style.transition = ''; e.style.top = '';
    if (s.y != y0 || s.x != innerWidth / 2 || s.max) {
      e._pu = 1; e.style.top = s.y + 'px';
      if (e.id != 'msg') e.style.left = s.x + 'px';
      else if (s.x != innerWidth / 2 || s.max) { e.style.left = s.x - w / 2 - 1 + 'px'; e.style.right = innerWidth - s.x - w / 2 - 1 + 'px'; e.style.maxWidth = ''; h = e.offsetHeight }
    }
    O.push({l: s.x - w / 2, r: s.x + w / 2, t: s.y, b: s.y + h});
  }
  return ok;
}
/* never narrower than this, whatever is in the way */
const PU_NEED = {achT: 240, stall: 240, toast: 200, tip: 220, nc: 280};
function puTick() {
  const night = typeof G != 'undefined' && !$('hud').hidden, msg = $('msg'), low = night && TOUCH;
  const E = [$('nc').childElementCount ? $('nc') : null, night ? $('tip') : null, $('stall'), $('toast'), $('achT'), night && +msg.style.opacity ? msg : null].filter(puShown);
  /* put away: back to its own place in the CSS */
  for (const e of [$('tip'), $('stall'), $('toast'), $('achT'), msg, $('nc')]) if (e._pu && !E.includes(e)) { e._pu = 0; puSet(e, '') }
  const pr = low ? $('prt').textContent : '';
  if (!E.includes($('tip'))) $('tip').style.visibility = '';
  if (!E.length && !pr) { PUP.k = ''; return }
  const O = puCtrls();
  document.body.classList.toggle('putop', low);   // (the toast at the top: zz-fit.css)
  const k = innerWidth + '|' + innerHeight + '|' + low + '|' + (S.txt || 1) + '|' + $('nc').className + '|' + pr + '|' + O.map(o => [o.l, o.t, o.r, o.b].map(round).join()).join(' ') + '|' + E.map(e => e.id + (e.id == 'nc' ? e.childElementCount : e.textContent)).join('|');
  if (k == PUP.k) return; PUP.k = k;
  /* no room for all of it (a small phone, everything at once): the tip waits until something has gone */
  const tip = $('tip'); tip.style.visibility = '';
  if (!puAll(E, low) && E.length > 1 && E.includes(tip)) { tip.style.visibility = 'hidden'; puAll(E.filter(e => e != tip), low) }
}
function puSet(e, v) { e.style.top = e.style.left = e.style.right = e.style.maxWidth = v }
setInterval(puTick, 200);
addEventListener('resize', puTick);
/* placed before it is first painted, not a moment later */
{
  const mo = new MutationObserver(puTick);
  for (const id of ['prt', 'tip', 'stall', 'toast', 'achT', 'msg', 'nc']) mo.observe($(id), {attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true});
}
