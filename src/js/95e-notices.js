/* ===== Where the small news shows in the menus, and a list of things to do with somebody =====
   Three kinds of news: a friend's card with an answer on it (#nc), an achievement (#achT) and a line about what you just
   did (#toast). In the menus they share one look and one place (one pile), in the free part of the screen: the lower
   right where there is room, never over a header, a tab, the main button or the game's name. A phone shows one card at a
   time and the next waits. In a night each has its own place (86c-touch-layout, social.css), on the results too (social6-end). */
const NOTE = {key: '', on: false, at: null, held: null};
const noteSmall = () => innerWidth <= 620 || innerHeight <= 500;
/* (the chat open over the results is a menu too: what comes keeps off the line you write) */
const noteMenus = () => !(playing() && !paused) && ($('end').hidden || !$('chP').hidden) && G.phase != 'rise' && G.phase != 'cut';
/* A touch keyboard tells the page in one of three ways: only what is seen gets smaller (iPhone, Chrome), the whole page
   does (Firefox, older browsers), or neither (some Android phones with the page shown full screen). For the last one a
   guess is made: about half of the screen; never where one was heard of before (put away with Back, the box keeps the focus).
   KB.full: the page's height at this width without a keyboard; KB.told: full screen, a keyboard was heard of */
const KB = {at: 0, w: 0, full: 0, told: 0};
const kbBox = e => DEV == 'touch' && e && (e.tagName == 'TEXTAREA' || e.tagName == 'INPUT' && /^(text|search|)$/.test(e.type)) && e.inputMode != 'none';
addEventListener('focusin', e => { KB.at = kbBox(e.target) ? performance.now() : 0 });
addEventListener('focusout', () => { KB.at = 0 });
function kbUp(h) {
  if (KB.w != innerWidth) { KB.w = innerWidth; KB.full = 0 } KB.full = max(KB.full, innerHeight);
  return !!KB.at && h < KB.full * .82;
}
function kbGuess(h) {   // (h: what is really seen, before any guess)
  if (!KB.at || !document.fullscreenElement) return 0;
  if (kbUp(h)) { KB.told = 1; return 0 }
  return !KB.told && performance.now() - KB.at > 700 && kbBox(document.activeElement) ? innerHeight * (innerWidth < innerHeight ? .45 : .56) : 0;
}
/* the part of the page a phone's own keyboard, or the controller's, leaves free: [top, bottom] */
function seenY() {
  const v = window.visualViewport, o = typeof OSK != 'undefined' && OSK.on && !OSK.ph && OSK.box, t = v ? v.offsetTop : 0, h = v ? v.height : innerHeight, b = min(innerHeight, t + h) - kbGuess(h);
  return [t, o && !o.hidden ? min(b, o.getBoundingClientRect().top) : b];
}
/* what is on the screen now and how bad it is to cover it: [left, top, right, bottom, weight] */
function noteTaken() {
  const R = [], W = innerWidth, H = innerHeight;
  const P = $('chP'); if (!P.hidden) { const r = P.getBoundingClientRect(); R.push([r.left, r.top, r.right, r.bottom, 90]) }   // (the chat you write in, before what is dimmed behind it)
  for (const e of document.querySelectorAll('button,input,a,h1,h2,h3,[role=tab],p,b,label,.chlog>*')) {
    if (e.closest('#nc,#achT,#toast,#navR,#osk')) continue;
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
    const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; if (x < 0 || y < 0 || x >= W || y >= H) continue;
    if (e.checkVisibility && !e.checkVisibility({visibilityProperty: true, opacityProperty: true})) continue;
    const t = document.elementsFromPoint(x, y).find(t => !t.closest('#nc,#achT,#toast')); if (t && t != e && !e.contains(t) && !t.contains(e)) continue;   // something lies over it (the news itself does not count: it is what moves)
    const head = e.closest('header,[role=tablist],.lhead'), act = e.matches('button,input,a');
    R.push([r.left, r.top, r.right, r.bottom, e.id == 'bGo' ? 300/* (Start: never, on a tall phone either) */ : head || e.matches('.big,.go,h1,h2') || e.closest('.chcomp') ? 120 : act || e.closest('#chP,#dlg') ? 24 : 7]);
  }
  /* in a lobby it stands in the woods, clear of the list, the bar and the countdown (94j) */
  if (LOB_SC.on) for (const k of ['#lobby .lside', '#lbar', '#cd']) { const e = document.querySelector(k), r = e && e.getBoundingClientRect(); if (r && r.width > 4 && r.height > 4) R.push([r.left, r.top, r.right, r.bottom, 400]) }
  return R;
}
/* the best place for a pile this big: a little cost for what it covers, a little for being far from the lower right */
function noteSpot(w, h) {
  const m = noteSmall() ? 10 : 18, s = getComputedStyle(document.documentElement), px = k => parseFloat(s.getPropertyValue(k)) || 0, sl = px('--sl'), sr = px('--sr');
  const [t0, b0] = seenY(), lo = t0 + m + px('--st'), hi = max(lo, b0 - m - px('--sb') - h), mid = (innerWidth - w) / 2;
  const X = innerWidth - w < 90 ? [mid] : [innerWidth - w - m - sr, mid, m + sl], T = noteTaken();
  let best = null, bc = 1e9;
  X.forEach((x, i) => { for (let y = hi; y >= lo; y -= 10) {
    let c = i * 9 + (hi - y) * (noteSmall() ? .2 : .07);
    for (const r of T) { const ow = min(x + w + 6, r[2]) - max(x - 6, r[0]), oh = min(y + h + 6, r[3]) - max(y - 6, r[1]); if (ow > 0 && oh > 0) c += r[4] * (.3 + .7 * ow * oh / ((r[2] - r[0]) * (r[3] - r[1]))) }
    if (c < bc) { bc = c; best = [x, y] }
  } });
  return best;
}
/* where Start is, once it can be seen (a lobby fades in under a line that is already up) */
const goAt = () => { const b = $('bGo'); return !b.offsetParent || b.checkVisibility && !b.checkVisibility({visibilityProperty: true, opacityProperty: true}) ? '' : round(b.getBoundingClientRect().top) };
function notePlace() {
  const L = [$('nc'), $('achT'), $('toast')], here = noteMenus();
  if (here != NOTE.on) { NOTE.on = here; NOTE.key = ''; document.body.classList.toggle('notes', here); if (!here) for (const e of L) for (const k of ['left', 'top', 'right', 'bottom', 'width', 'maxWidth']) e.style[k] = '' }
  if (!here) return;
  if (chpShow.fit) chpShow.fit();   // (a keyboard came up: the chat takes its new place first)
  const w = min(innerHeight <= 500 ? 330 : 400, innerWidth - 20);
  for (const e of L) { const c = e.id == 'toast'; if (e.hidden) continue; e.style.width = c ? 'max-content' : w + 'px'; e.style.maxWidth = w + 'px' }
  const S = L.filter(e => !e.hidden && e.offsetHeight > 4); if (!S.length) { NOTE.key = ''; return }
  const g = 8, hs = S.map(e => e.offsetHeight), h = hs.reduce((a, b) => a + b + g, -g), W = max(...S.map(e => e.offsetWidth));
  /* looked for again only when the pile or the screen under it changes: it does not wander while you read it */
  const key = [W, h, innerWidth, ...seenY(), ...[...document.querySelectorAll('.scr,#set,#cust,#dlg,#chP,#mHome,#how')].map(e => +e.hidden), goAt(), PROF.view, G.phase].join();
  const fresh = !NOTE.key; if (key != NOTE.key) { NOTE.key = key; NOTE.at = noteSpot(W, h) }
  /* the card under the pointer stays under it, whatever comes or goes around it */
  const hn = NC.list.find(n => n.hold && n.el.isConnected), H = NOTE.held;
  if (hn && H && H.n == hn) NOTE.at = [NOTE.at[0], min(max(H.top - hn.el.offsetTop, seenY()[0] + 4), seenY()[1] - h - 4)];
  NOTE.held = hn ? {n: hn, top: NOTE.at[1] + hn.el.offsetTop} : null;
  let [x, y] = NOTE.at; const right = x + W > innerWidth - 60, mid = !right && x > 60 || W > innerWidth - 60;
  S.forEach((e, i) => {
    const st = e.style, ew = e.offsetWidth; if (fresh || hn) st.transition = 'none';
    st.right = st.bottom = 'auto'; st.left = round(right ? x + W - ew : mid ? x + (W - ew) / 2 : x) + 'px'; st.top = round(y) + 'px'; y += hs[i] + g;
    if (fresh || hn) { void e.offsetWidth; st.transition = '' }
  });
}
{
  /* placed before it is painted, and again while anything is up (cards come and go, a page opens under them) */
  const mo = new MutationObserver(() => fenced('notices', notePlace));
  for (const i of ['nc', 'achT', 'toast']) mo.observe($(i), {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden']});
  setInterval(() => fenced('notices', notePlace), 200);
}

/* ---------- a list of things to do (the three dots) ----------
   acts: [icon, words, fn, 'bad' for the ones that take something away]. One under the other, then Close. */
function dlgActs(title, text, acts) {
  const L = el('div', 'actl');
  for (const [ic, t, fn, cls] of acts.filter(Boolean)) {
    const b = el('button', cls || ''); b.innerHTML = svg(ic); b.append(el('span', null, t));
    b.onclick = () => { dlgClose(); fn() }; L.append(b);
  }
  return dlgOpen({title, text, body: L, buttons: [['Close', 'txt']], cls: 'ask acts', focus: DEV == 'touch' ? undefined : L.firstChild});
}
