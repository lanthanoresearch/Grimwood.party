/* ===== Pop-ups keep clear of the controls and of each other (owner msg 98) =====
   Several small things can come up at the top of the screen in a night at the same moment: a tip, a friend's invite,
   "the host is not answering", an achievement, a toast, the line in the middle. Each has its place in the CSS; this
   moves one only when something else is there: the menu, chat and microphone buttons, the monster's map and life, the
   touch buttons, the phone in your hand, or a pop-up that goes first. In order: the friend cards, the tip, the
   stalled host, the toast (on a touch screen in a night: the bottom of the screen is for the thumbs), the
   achievement, the line. Only runs while one of them is showing. */
const PUP = {k: '', seen: false};
const PU_CTRL = '#pz,#gear,#chT,#vB,#map,#mst,.chdock[data-at=menu],#touch .tb:not(.phoff),#gup,#phS';
const puShown = e => e && !e.hidden && e.getClientRects().length > 0;
const puBox = e => { const r = e.getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom} };
/* what must stay uncovered right now (only what is on screen has a box) */
const puCtrls = () => [...document.querySelectorAll(PU_CTRL)].filter(puShown).map(puBox).filter(r => r.r > r.l && r.b > r.t && r.t < innerHeight);
/* where a pop-up w by h can go, from height y0 down: in the middle if that is free, else beside what is in the way,
   else further down; when nothing is wide enough, the widest gap (max says how wide it may be) */
function puSlot(w, h, y0, O) {
  const cs = getComputedStyle(document.documentElement), px = k => parseFloat(cs.getPropertyValue(k)) || 0;
  const L = 8 + px('--sl'), R = innerWidth - 8 - px('--sr'), mid = innerWidth / 2, low = innerHeight * .62;
  const Y = [y0, ...O.map(o => o.b + 8).filter(y => y > y0)].filter((y, i) => !i || y + h < low).sort((a, b) => a - b);
  let best = null;
  for (const y of Y) {
    /* the free stretches of this row, left to right */
    const B = O.filter(o => o.t < y + h + 6 && o.b > y - 6).sort((a, b) => a.l - b.l);
    let x = L; const F = [];
    for (const o of B) { if (o.l - 8 > x) F.push([x, o.l - 8]); x = max(x, o.r + 8) }
    if (R > x) F.push([x, R]);
    for (const [a, b] of F) {
      if (a <= mid - w / 2 && b >= mid + w / 2) return {x: mid, y, max: 0};
      if (!best || b - a > best.w + .5 && best.w < w) best = {x: clamp(mid, a + min(w, b - a) / 2, b - min(w, b - a) / 2), y, w: b - a};
    }
  }
  return best ? {x: best.x, y: best.y, max: best.w < w ? best.w : 0} : {x: mid, y: y0, max: 0};
}
/* a label of half width w and height h whose foot is at x, y (a teammate's line, 52-ask): off the controls */
function puClear(x, y, w, h) {
  for (let i = 0, C = puCtrls(); i < 3; i++) {
    const o = C.find(o => o.l < x + w + 4 && o.r > x - w - 4 && o.t < y + 2 && o.b > y - h - 2); if (!o) break;
    if (o.l - 6 - 2 * w > 8) x = o.l - 6 - w; else if (o.r + 6 + 2 * w < innerWidth - 8) x = o.r + 6 + w; else y = o.b + 8 + h;
  }
  return [x, y];
}
function puTick() {
  const night = typeof G != 'undefined' && !$('hud').hidden, msg = $('msg');
  const E = [$('nc').childElementCount ? $('nc') : null, night ? $('tip') : null, $('stall'), $('toast'), $('achT'), night && +msg.style.opacity ? msg : null].filter(puShown);
  /* put away: back to its own place in the CSS */
  for (const e of [$('tip'), $('stall'), $('toast'), $('achT'), msg, $('nc')]) if (e._pu && !E.includes(e)) { e._pu = 0; puSet(e, '') }
  if (!E.length) { PUP.k = ''; return }
  const O = puCtrls(), low = night && TOUCH;
  document.body.classList.toggle('putop', low);   // (the toast at the top: zz-fit.css)
  const k = innerWidth + '|' + innerHeight + '|' + low + '|' + (S.txt || 1) + '|' + $('nc').className + '|' + O.map(o => [o.l, o.t, o.r, o.b].map(round).join()).join(' ') + '|' + E.map(e => e.id + (e.id == 'nc' ? e.childElementCount : e.textContent)).join('|');
  if (k == PUP.k) return; PUP.k = k;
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
      for (const o of [...O].sort((p, q) => p.t - q.t)) if (o.l < b.r + 6 && o.r > b.l - 6 && o.t < y + h + 6 && o.b > y - 6) y = o.b + 8;
      e.style.transition = '';
      if (y != b.t) { e.style.top = y + 'px'; e._pu = 1 }
      O.push({l: b.l, r: b.r, t: y, b: y + h}); continue;
    }
    const s = puSlot(w, h, y0, O);
    if (s.max) { e.style.maxWidth = floor(s.max) + 'px'; w = min(w, s.max); h = e.offsetHeight }
    if (was) { e.style.top = was; e.offsetHeight }
    e.style.transition = ''; e.style.top = '';
    if (s.y != y0 || s.x != innerWidth / 2 || s.max) {
      e._pu = 1; e.style.top = s.y + 'px';
      if (e.id != 'msg') e.style.left = s.x + 'px';
      else if (s.x != innerWidth / 2 || s.max) { e.style.left = s.x - w / 2 - 1 + 'px'; e.style.right = innerWidth - s.x - w / 2 - 1 + 'px'; h = e.offsetHeight }
    }
    O.push({l: s.x - w / 2, r: s.x + w / 2, t: s.y, b: s.y + h});
  }
}
function puSet(e, v) { e.style.top = e.style.left = e.style.right = e.style.maxWidth = v }
setInterval(puTick, 200);
addEventListener('resize', puTick);
/* placed before it is first painted, not a moment later */
{
  const mo = new MutationObserver(puTick);
  for (const id of ['tip', 'stall', 'toast', 'achT', 'msg', 'nc']) mo.observe($(id), {attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true});
}
