/* ===== Every screen with a controller, or with only a keyboard (owner msg 148) =====
   One place that knows the screen on top, what can be pressed in it, and moves the focus: for the controller (86 padPoll
   hands its buttons over while a menu is up) and for the arrow keys alike. No screen is named here: the top layer is
   found from the page itself, and where to go from where things are on it, so a new screen works without a word here.
   - The frame round what has the focus is one element of its own (#navR), so no list or rounded box can cut it off.
   - It is only there for keys and controllers: a touch, a click or a moved mouse takes it away.
   - A list that is drawn again keeps the focus: on the same control, or on its nearest neighbour.
   On-screen keyboard and choices for a controller: 97c-osk. The buttons shown at the bottom: 97d-nav-hints. */
const NV = {mode: '', root: null, last: null, ax: null, hist: [], rep: null, repT: 0, repN: 0, stk: '', ring: null, raf: 0};
const NAV_SEL = 'button,input:not([type=hidden]):not([type=file]),select,textarea,a[href],summary,[role=button],[tabindex]:not([tabindex="-1"])';
/* what belongs to playing, never to a menu */
/* (.lza: the arrows and dots beside the pictures of More games; left and right on the pictures do the same, _arrow) */
const NAV_NOT = '#hud,#touch,#c,#navR,#navH,#ctOffer,.tb,.sa,.lza,script,style';

/* ---------- what is on the page ---------- */
const navShown = e => e.checkVisibility ? e.checkVisibility({visibilityProperty: true, checkVisibilityCSS: true}) : e.getClientRects().length > 0 && getComputedStyle(e).visibility != 'hidden';
/* everything in there that can be pressed, turned or typed into now. The arrows of a compact row (stepify) are left out:
   left and right on its value do the same */
const navList = r => (r.matches(NAV_SEL) ? [r] : [...r.querySelectorAll(NAV_SEL)]).filter(e => !e.disabled && !e.matches(NAV_NOT) && !e.closest('[inert]') && e.getClientRects().length && navShown(e));
const navText = e => !!e && (e.tagName == 'TEXTAREA' || e.isContentEditable || e.tagName == 'INPUT' && !/^(button|checkbox|radio|range|submit|reset|color)$/.test(e.type));
/* the screen on top, and its controls: of everything at the top of the page that is showing, the one painted last that
   is a screen (it covers the page, or says it is a dialog). Small things painted over it (the settings gear, a friend's
   invite) count as part of it. An open small menu inside a screen has the keys to itself */
function navTop() {
  const W = innerWidth * innerHeight, all = [];
  let i = 0;
  for (const e of document.body.children) {
    i++; if (e.hidden || e.matches(NAV_NOT) || !e.firstElementChild && e.tagName != 'BUTTON' || e.id == 'bSkip' || !navShown(e)) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (s.position == 'static' || s.pointerEvents == 'none' && !e.querySelector('button')) continue;
    all.push({e, z: (+s.zIndex || 0) * 1000 + i, big: r.width * r.height > W * .5 || /dialog/.test(e.getAttribute('role') || '')});
  }
  all.sort((a, b) => b.z - a.z);
  const k = all.findIndex(q => q.big); if (k < 0) return null;
  let root = all[k].e;
  /* (a pop-up inside a page, as the loadouts of Customize, too) */
  const m = [...root.querySelectorAll('[role=menu],[role=dialog][aria-modal=true]')].filter(navShown).pop(); if (m) return {root: m, list: navList(m), screen: root};
  return {root, screen: root, list: [...navList(root), ...all.slice(0, k).flatMap(q => navList(q.e))]};
}
/* a menu is up (cheap: asked on every frame): not in a night, or something is over it */
const navUi = () => !playing() || paused || !!waiting || uiBlocked();

/* ---------- where things are ---------- */
const navScrolls = p => p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY);
/* the lists an element sits in, from the inside out */
function navScr(e) { const L = []; for (let p = e.parentElement; p && p != document.body; p = p.parentElement) if (navScrolls(p)) L.push(p); return L }
/* its box, cut to what can be seen of it in the lists that do not hold `from` as well; null: scrolled out of sight
   there, or no more than a strip of it is left */
function navBox(e, from) {
  const r = e.getBoundingClientRect(); let t = r.top, b = r.bottom;
  for (const p of navScr(e)) { if (p.contains(from)) break; const q = p.getBoundingClientRect(); t = max(t, q.top); b = min(b, q.bottom); if (b - t < min(40, r.height * .5)) return null }
  return {l: r.left, r: r.right, t, b, w: r.width, h: b - t, x: r.left + r.width / 2, y: (t + b) / 2};
}
/* the one the focus is on. Reading on has scrolled it out of sight: it counts as being at the edge it left by */
function navHere(e) {
  const c = navBox(e, e); if (e !== document.activeElement) return c;   // (a test asks for others: with them it would have scrolled there)
  for (const p of navScr(e)) {
    const q = p.getBoundingClientRect(), y = c.b < q.top + 8 ? q.top : c.t > q.bottom - 8 ? q.bottom : null;
    if (y != null) return {...c, t: y, b: y, y, h: 0, p};
  }
  return c;
}
const navIn = (a, b) => a.l >= b.l - 1 && a.r <= b.r + 1 && a.t >= b.t - 1 && a.b <= b.b + 1;
const navGap = (v, a, b) => v < a ? a - v : v > b ? v - b : 0;
/* the next control that way. Looked for close by first (its own group, its section, its column), then further out:
   down goes to the next row, in it to what is nearest under you; sideways along the row, and with nothing beside it to
   the nearest thing on that side */
/* the two blocks a page is split into between these two controls: how they stand to one another */
function navBlocks(a, b) {
  let A = a, B = b; while (A.parentElement && !A.parentElement.contains(b)) A = A.parentElement; const P = A.parentElement; while (B.parentElement && B.parentElement !== P) B = B.parentElement;
  const p = A.getBoundingClientRect(), q = B.getBoundingClientRect(), w = min(p.right, q.right) - max(p.left, q.left), h = min(p.bottom, q.bottom) - max(p.top, q.top);
  const tall = min(p.height, q.height); return {beside: w <= 4 && h > 0, over: h <= 4 + tall * .2 && w > 0, tall};
}
/* categories standing under one another at the side of a page */
const navSide = g => { const L = navList(g); return L.length > 2 && L[1].getBoundingClientRect().top >= L[0].getBoundingClientRect().bottom - 4 };
function navFind(cur, list, x, y) {
  const own = cur.closest('[role=tablist]');
  /* up and down stay in the categories or in their page: across is left and right */
  if (y) {
    const G = [...new Set(list.map(b => b.closest('[role=tablist]')))].filter(g => g && navSide(g)), c = cur.getBoundingClientRect();
    if (G.length) list = list.filter(b => { if (b === cur || b.closest('header')) return true; const g = b.closest('[role=tablist]'); if (g === own || !G.includes(g) && !G.includes(own)) return true; const r = b.getBoundingClientRect(); return min(r.right, c.right) - max(r.left, c.left) > 8 });
  }
  let t = navNear(cur, list, x, y);
  /* left from below the last category: still to them */
  if (x < 0 && !t && !own) { const l = cur.getBoundingClientRect().left; t = list.find(b => { const g = b.closest('[role=tablist]'); return g && b.getBoundingClientRect().right <= l + 4 && navSide(g) }) || null }
  const g = x > 0 && own; if (!g || t && g.contains(t)) return t;
  /* out of the categories at the left: to the top of their page, not to whatever lies at that height */
  if (!navSide(g)) return t;
  const f = list.find(b => g.compareDocumentPosition(b) & 4 && !g.contains(b) && !b.closest('header') && navBox(b, cur)); return f && f.getBoundingClientRect().left > g.getBoundingClientRect().left + 20 ? f : t;
}
function navNear(cur, list, x, y) {
  /* pictures that turn with left and right (More games), with their game's button beside them on a phone sideways: down goes to it */
  if (y > 0 && cur._arrow) { const g = cur.closest('.lzg'), a = g && g.querySelector('.lzgo'); if (a && list.includes(a)) return a }
  /* a person you can turn with left and right (a profile): up is the tabs, down is what is said beside them */
  if (y > 0 && cur.matches('.pfst .stage')) { const a = list.find(q => q.closest('.pfa,.pfi')); if (a) return a }
  /* a person's volume in the chat window turns with left and right, so down goes to the buttons beside it (mute first), and on from there */
  if (y > 0 && cur.type == 'range') { const g = cur.closest('.chpr'), a = g && [...g.querySelectorAll('button')].find(q => list.includes(q)); if (a) return a }
  const C = navHere(cur), ax = y ? NV.ax ?? C.x : C.x, Q = [], Z = [];   // Z: scrolled out of sight, only when there is nothing else
  /* (out of sight: on among what stands there, while there is any) */
  const inn = y && C.p && list.some(e => { const r = e.getBoundingClientRect(); return e !== cur && C.p.contains(e) && (y > 0 ? r.top >= C.b : r.bottom <= C.t) });
  const S_ = navScr(cur); let W = null, wd = 1e9; const ci = list.indexOf(cur);
  const F = [];   // up and down: in a column beside this one, only from a small block of its own (the words at the top of the main menu)
  for (const [i, e] of list.entries()) {
    if (e === cur || e.contains(cur) || cur.contains(e)) continue;
    if (inn && !C.p.contains(e)) continue;
    const v = navBox(e, cur), q = v || navBox(e, e);
    /* marks lying half over one another (people who stood together, on the map of the results): by their middles */
    if (v && max(q.h, C.h) < 90 && max(q.w, C.w) < 260 && max(q.h, C.h) < min(q.h, C.h) * 1.7 && min(q.b, C.b) - max(q.t, C.t) > min(C.h, q.h) * .4 && min(q.r, C.r) - max(q.l, C.l) > min(C.w, q.w) * .3) {
      const dx = q.x - C.x, dy = q.y - C.y, same = abs(dx) < 2 && abs(dy) < 2, al = same ? (i - ci) * (x + y) : x ? dx * x : dy * y, ac = same ? 0 : abs(x ? dy : dx);
      if (al > 0 && al >= ac && al + ac < wd) { wd = al + ac; W = e }
      continue;
    }
    /* a button lying on a wide one (a row of the results and the profile on it): sideways, both ways */
    if (x && v && (navIn(q, C) || navIn(C, q))) { if ((q.x - C.x) * x > 0) Q.push({e, q, f: 0, side: 0}); continue }
    const tol = y ? min(C.h, q.h) * .4 : min(C.w, q.w) * .3, f = y ? (y > 0 ? q.t - C.b : C.t - q.b) : (x > 0 ? q.l - C.r : C.l - q.r);
    if (f < -tol) continue;
    /* (scrolled out of a list that is not that way itself: up from Back at the top is not into the page under it) */
    if (y && !v && navScr(e).some(p => { if (p.contains(cur)) return false; const r = p.getBoundingClientRect(); return y > 0 ? r.bottom <= C.b : r.top >= C.t })) continue;
    /* sideways: how far it is from being beside you (0: it is) */
    const o = min(q.b, C.b) - max(q.t, C.t);
    const k = {e, q, f: max(0, f), side: y || o > min(q.h, C.h) * .25 ? 0 : max(0, -o) + 1};
    /* a page in columns: down and up keep to theirs; and what stands in the row under you or over you is not at your side */
    if (y ? min(q.r, C.r) - max(q.l, C.l) < 4 : k.side) { const b = navBlocks(cur, e); if (y && b.beside) { if (v && b.tall < 150) F.push(k); continue } if (x && b.over) continue }
    (v ? Q : Z).push(k);
  }
  if (W) return W;
  if (!Q.length && y) Q.push(...Z.length ? Z : F);
  /* Customize with its lists at the side: up and down stay on the side you are on, left and right cross over */
  if (y && innerWidth > innerHeight * .8 && cur.closest('#cust')) { const in_ = !!cur.closest('.cpanel'), S = Q.filter(k => !!k.e.closest('.cpanel') == in_); if (!S.length) return null; Q.splice(0, Q.length, ...S) }
  for (let p = cur.parentElement; p; p = p.parentElement) {
    const I = Q.filter(k => p.contains(k.e) && (y || !k.side)); if (!I.length) { if (p == document.body) break; continue }
    if (!y) return I.reduce((a, b) => b.f + abs(b.q.y - C.y) * .5 < a.f + abs(a.q.y - C.y) * .5 ? b : a).e;
    const n = I.reduce((a, b) => b.f < a.f - .5 || abs(b.f - a.f) < .5 && b.q.h < a.q.h ? b : a), row = I.filter(k => y > 0 ? k.q.t < n.q.b - n.q.h * .5 : k.q.b > n.q.t + n.q.h * .5);
    /* whole controls right under you and before that one: its group lies round them (the code at the top and Open lobby at the foot, the settings between), so not past them */
    /* (but a list you are in goes on out of sight: what stands round it comes after its end) */
    if (Q.some(k => k.f + k.q.h <= n.f + 1 && !p.contains(k.e) && min(k.q.r, C.r) - max(k.q.l, C.l) > 8 && !S_.some(q => q.contains(n.e) && !q.contains(k.e)))) continue;
    /* Customize on an upright phone: its header is at the top of the screen and its lists at the foot, and the small buttons over
       your person are between the two */
    if (p.classList.contains('cpanel') && Q.some(k => !p.contains(k.e) && k.f < n.f - 40)) continue;
    const s = k => navGap(ax, k.q.l, k.q.r) * 10 + abs(k.q.x - C.x) * .1;
    const t = row.reduce((a, b) => s(b) < s(a) ? b : a, n);
    /* (the nearest row is far off to the side, and something else stands right over or under you: that. Not in a page that scrolls: it is gone through row by row) */
    if (navGap(ax, t.q.l, t.q.r) > innerWidth * .35 && !S_.some(q => q.contains(t.e))) { const u = Q.filter(k => min(k.q.r, C.r) - max(k.q.l, C.l) > 8); if (u.length) return u.reduce((a, b) => b.f < a.f ? b : a).e }
    return t.e;
  }
  /* sideways, nothing beside it: the nearest on that side, if it is anywhere near that height (a leap from the foot of a
     list to the head of the page is not what anybody means; up goes there) */
  const N = y ? [...Q, ...Z] : [...Q, ...Z].filter(k => k.side < max(110, innerHeight * .2));
  return N.length ? N.reduce((a, b) => b.side * 1.5 + b.f < a.side * 1.5 + a.f ? b : a).e : null;
}
/* coming into a row of choices or tabs from outside: onto the one that is chosen */
function navInto(t, cur, y) {
  const g = t.closest('[role=tablist],[role=radiogroup],.seg,.achf'); if (!g || g.contains(cur)) return t;
  const on = navList(g).find(b => /true/.test(b.getAttribute('aria-selected') || b.getAttribute('aria-pressed') || b.getAttribute('aria-checked'))); if (!on) return t;
  if (g.getAttribute('role') == 'tablist') return on;
  return y && abs(on.getBoundingClientRect().top - t.getBoundingClientRect().top) < 6 && navBox(on, cur) ? on : t;
}

/* ---------- moving ---------- */
/* how much of a list's foot its pinned button covers (Start the night, on an upright phone) */
function navPinned(p, e, q) {
  for (const b of p.querySelectorAll('.big')) {
    if (b === e || !navShown(b)) continue; const c = getComputedStyle(b); if (c.position != 'sticky') continue;
    const r = b.getBoundingClientRect(), d = q.bottom - r.bottom - (parseFloat(c.bottom) || 0);
    if (r.top > q.top + q.height * .5 && d > -3 && d < parseFloat(getComputedStyle(p).paddingBottom) + 3) return q.bottom - r.top;
  }
  return 0;
}
/* put the focus there, and bring it into sight with some room round it */
function navFocus(e, quick) {
  if (!e) return; NV.stay = null; NV.go = 1; e.focus({preventScroll: true}); NV.go = 0;
  const how = quick || S.calm ? 'auto' : 'smooth';
  for (const p of navScr(e)) {
    const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(), m = min(64, max(8, (q.height - r.height) * .3)), low = q.bottom - navPinned(p, e, q);
    const d = r.top < q.top + m ? r.top - q.top - m : r.bottom > low - m ? min(r.bottom - low + m, r.top - q.top - 8) : 0;
    if (abs(d) > 1) p.scrollBy({top: d, behavior: how});
  }
  /* a row that slides sideways (tabs on a narrow screen) */
  for (let p = e.parentElement; p && p != document.body; p = p.parentElement) {
    if (p.scrollWidth <= p.clientWidth + 4 || !/auto|scroll/.test(getComputedStyle(p).overflowX)) continue;
    const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(), m = min(40, max(0, (q.width - r.width) * .3)), d = r.left < q.left + m ? r.left - q.left - m : r.right > q.right - m ? min(r.right - q.right + m, r.left - q.left) : 0;
    if (abs(d) > 1) p.scrollBy({left: d, behavior: how});
  }
  navRing();
}
/* the list to scroll for reading: the one the focus is in, else the biggest on the screen that still can that way */
function navReader(T, cur, y) {
  const can = p => y > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 3 : y < 0 ? p.scrollTop > 3 : true;
  const own = cur && navScr(cur).find(can); if (own) return own;
  return [T.root, ...T.root.querySelectorAll('*')].filter(p => p.scrollHeight > p.clientHeight + 4 && p.clientHeight > 60 && navScrolls(p) && navShown(p) && can(p)).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0];
}
/* a press glides on; pressed again at once, or held, it moves on straight away: a glide that is started over and over never gets going */
function navScroll(p, d, n = 0) {
  const now = performance.now(), L = NV.sc, on = L && L.p == p && now - L.t < 260 && L.d * d > 0;
  if (!on) { NV.sc = {p, d, t: now, to: p.scrollTop + d}; p.scrollBy({top: d, behavior: S.calm ? 'auto' : 'smooth'}); return }
  L.t = now; L.d = d;
  /* the rest of the glide first (a little of it with each step), then on */
  const go = d * (.3 + min(n, 30) * .02), left = L.to - p.scrollTop; p.scrollTo({top: p.scrollTop + (left * d > 0 && abs(left) > abs(go) ? left * .5 : go), behavior: 'auto'}); L.to = p.scrollTop;
}
/* one step that way; n: how many times it has repeated since it was pressed (0: a fresh press) */
const padNav = (x, y) => navGo(x, y);   // its old name, in tests and in work that began before this file
function navGo(x, y, n = 0) {
  const T = navKeep(); if (!T) return; NV.stay = null;
  const cur = document.activeElement; if (!T.list.includes(cur)) return;
  if (NV.fresh) { NV.fresh = 0; return }   // the first press only shows where you are
  if (x && navTurn(cur, x, n)) return;
  let t = navFind(cur, T.list, x, y);
  /* the filter over the list of Achievements, with the categories at its left: down goes from it into the list and up
     from there back to it, not across to them */
  if (t && y && t.getBoundingClientRect().right < cur.getBoundingClientRect().left) t = (y > 0 ? cur.closest('.achf') && navList($('achL'))[0] : cur.closest('#achL') && $('achF').querySelector('[aria-pressed=true]')) || t;
  /* the one you are on was scrolled away while reading, and lies that way: back to it before what stands past it */
  if (y && t) { const p = navScr(cur)[0], r = cur.getBoundingClientRect(), q = p && p.getBoundingClientRect(), b = t.getBoundingClientRect(); if (q && (y < 0 ? r.bottom < q.top + 8 && b.top <= r.top + 4 : r.top > q.bottom - 8 && b.bottom >= r.bottom - 4)) t = cur }
  if (y) {
    /* something to read lies between here and there (or past the end): that is scrolled first */
    const p = navReader(T, cur, y), k = navHere(cur), c = {top: k.t, bottom: k.b};
    if (p) {
      const q = p.getBoundingClientRect(), far = t && abs(t.getBoundingClientRect().top - c.top) > p.clientHeight * .9 && p.contains(cur);
      const past = t && !p.contains(t) && !p.contains(cur) && !navList(p).length && (y > 0 ? q.top >= c.top && t.getBoundingClientRect().top >= q.bottom - 4 : q.bottom <= c.bottom && t.getBoundingClientRect().bottom <= q.top + 4);
      if (!t || far || past) { navScroll(p, y * p.clientHeight * .6, n); return }
    }
  }
  if (!t) return;
  t = navInto(t, cur, y);
  /* going down a page of wide and narrow rows keeps to the column you started in */
  if (y) { if (NV.ax == null) { const r = cur.getBoundingClientRect(); NV.ax = r.left + r.width / 2 } NV.axEl = t }
  navFocus(t, n > 0); navOpens(t, n);
}
/* a page that puts the focus on something of its own when its tab is opened, or a moment after (the box to search in, to write in),
   does not get it while you are walking along the tabs */
function navHold(t) { const g = t.closest('[role=tablist]'); NV.stay = {t, gid: g.id, to: performance.now() + 250} }
const navHeld = k => k.t.isConnected && navShown(k.t) ? k.t : k.gid && $(k.gid)?.querySelector('[aria-selected=true]');
/* a tab or a category opens as you come onto it; held down, only the one you stop on */
function navOpens(t, n) {
  clearTimeout(NV.tabT); if (t.getAttribute('role') != 'tab' || t.getAttribute('aria-selected') == 'true' || !t.closest('[role=tablist]')) return;
  const go = () => { if (document.activeElement !== t || !t.isConnected) return; navHold(t); const k = NV.stay; t.click(); navKeep(); const h = navHeld(k); if (!h || !navTop()?.list.includes(h)) return; if (document.activeElement !== h) navFocus(h, true); navHold(h) };   // (again: drawing the page took its time)
  if (n) NV.tabT = setTimeout(go, 170); else go();
}
/* pressed on the tab that is open: into its page */
function navEnter(t) {
  if (t.getAttribute('role') != 'tab' || t.getAttribute('aria-selected') != 'true') return false;
  const g = t.closest('[role=tablist]'), T = navTop(), e = g && T && navPageOf(T, g); if (e) navFocus(e); return true;
}
/* the first control of the page a row of tabs is for */
const navPageOf = (T, g) => { const e = T.list.find(b => g.compareDocumentPosition(b) & 4 && !g.contains(b) && !b.closest('header')); return e && navInto(e, g, 1) };
/* how long until the next step while it is held: slow to begin with, so that one press is one step, then quicker */
const navPace = (n, t) => t && t.type == 'range' ? .045 : n < 4 ? .14 : n < 12 ? .09 : .06;
/* left and right on something that turns: a slider, a compact row of choices, a portrait. True: taken */
function navTurn(e, x, n) {
  if (e._arrow && e._arrow(x)) return true;
  if (e.type == 'range') {
    const lo = +e.min || 0, hi = e.max === '' ? 100 : +e.max, st = +e.step || 1, v = +e.value;
    if (!n && (x < 0 ? v <= lo : v >= hi)) return false;   // at its end already: on to what is beside it
    /* a tap is one small step; held, it goes faster */
    const k = max(1, round((hi - lo) / st / 100)) * (n > 22 ? 5 : n > 8 ? 2 : 1);
    e.value = v + x * k * st; if (+e.value != v) { e.dispatchEvent(new Event('input', {bubbles: true})); NV.slid = e }
    return true;
  }
  const g = e.closest('.step'), a = g && [...g.querySelectorAll('.sa')];
  if (a && a.length == 2 && a[0].getClientRects().length) {
    const id = g.id, was = e.dataset.v; (x < 0 ? a[0] : a[1]).click();
    const h = g.isConnected ? g : id && $(id); if (h) { const on = navList(h).find(b => b.getAttribute('aria-pressed') == 'true'); if (on) { if (on.dataset.v == was && !n) return false; navFocus(on, true) } }
    return true;
  }
  return false;
}
/* a slider that was let go: what it saves on "change" */
function navSlid() { const e = NV.slid; if (e) { NV.slid = null; e.dispatchEvent(new Event('change', {bubbles: true})) } }

/* ---------- keeping the focus ---------- */
/* a control as it can be known again after its list was drawn anew */
function navSig(e) {
  let p = e.parentElement; while (p && !p.id) p = p.parentElement;
  const g = e.closest('[aria-label]:not(button):not(input),[data-k]');
  return {el: e, id: e.id, box: p, bid: p && p.id, key: [e.tagName, e.dataset.k || '', e.dataset.v || '', e.getAttribute('aria-label') || (e.textContent || '').trim().slice(0, 60)].join('|'), grp: g && g !== e ? g.dataset.k || g.getAttribute('aria-label') : '', r: e.getBoundingClientRect(), root: NV.root};
}
addEventListener('focusin', e => {
  const t = e.target; if (!(t instanceof HTMLElement) || t == document.body || !navUi()) return;
  const k = NV.stay; if (k && t !== k.t) { const h = navHeld(k); if (h !== t) { NV.stay = null; if (h && NV.mode && performance.now() < k.to) { navFocus(h, true); return } } }
  /* put there by the page itself, in a part of a list that is out of sight: brought into it (not when a list was only drawn again) */
  const was = NV.last; if (NV.mode && !NV.go && was && was.el !== t && (was.key != navSig(t).key || was.root != NV.root)) queueMicrotask(() => { if (document.activeElement === t && !navBox(t, document.body)) navFocus(t, true) });
  if (t !== NV.axEl) NV.ax = NV.axEl = null;
  NV.last = navSig(t); NV.hist = [...NV.hist.filter(q => q.el !== t), NV.last].slice(-24);
});
/* the same one again, or the nearest to where it was */
function navAgain(L, s) {
  if (!s) return null;
  if (L.includes(s.el)) return s.el;
  if (s.id) { const e = L.find(b => b.id == s.id); if (e) return e }
  const S_ = L.map(navSig), same = S_.filter(q => q.key == s.key && q.bid == s.bid), g = same.filter(q => q.grp == s.grp), d = q => hypot(q.r.left - s.r.left, q.r.top - s.r.top), near = A => A.reduce((a, b) => d(b) < d(a) ? b : a).el;
  if (g.length || same.length) return near(g.length ? g : same);
  const h = S_.filter(q => q.bid == s.bid);
  return h.length ? near(h) : null;
}
/* where to start on a screen: what it asks you to press if that is in sight, else a choice made on it, else its first
   control; never the way back */
function navFirst(L) {
  const seen = e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && navBox(e, document.body) }, ok = L.filter(e => !e.closest('.back,.chpx')), in_ = ok.filter(e => !e.closest('header'));
  const c = in_.find(e => navText(e) && e.closest('#pJoin')) || in_.find(e => e.matches('.big') && seen(e)) || in_.find(e => /true/.test(e.getAttribute('aria-pressed') || e.getAttribute('aria-checked')) && !e.matches('.tog') && seen(e)) || in_[0] || ok[0] || L[0];
  return c && navInto(c, document.body, 0);
}
/* the screen as it is now with the focus on something in it: called before every step, and a few times a second */
function navKeep() {
  const T = navUi() ? navTop() : null;
  if (!T) { if (NV.root) { NV.root = null; if (NV.mo) NV.mo.disconnect(); navRing() } return null }
  const L = T.list, a = document.activeElement, s = NV.last;
  /* a list drawn again under the focus: put back at once, before it is seen */
  if (NV.root != T.root) { (NV.mo ||= new MutationObserver(() => { if (NV.mode && document.activeElement == document.body) navKeep() })).disconnect(); NV.mo.observe(T.screen, {childList: true, subtree: true}) }
  NV.root = T.root;
  if (!L.length || L.includes(a)) { if (s && s.el === a) { s.root = T.root; if (a.isConnected) s.r = a.getBoundingClientRect() } if (NV.mode && !NV.raf) navRing(); return T }
  if (!NV.mode) return T;
  /* it was here and is gone: drawn again (the same, or its neighbour). Another screen, or another part of this one: where
     you last were on it, else where it starts */
  const here = s && s.root == T.root, hid = here && s.el.isConnected && !navShown(s.el);
  const back = () => { for (const q of [...NV.hist].reverse()) { const e = L.includes(q.el) ? q.el : q.id && L.find(b => b.id == q.id); if (e && !e.closest('.back,.chpx')) return e } };
  navFocus(here && !hid && navAgain(L, s) || back() || navFirst(L), true);
  return T;
}
/* which hands are on it: 'pad', 'kb', or '' (a finger or the mouse: no frame, nothing is focused by itself) */
function navMode(m) {
  if (NV.mode == m) return;
  const was = NV.mode; NV.mode = m; document.body.classList.toggle('nav', !!m);
  /* from the mouse to keys: the first press shows where you are, unless something has the focus already */
  NV.fresh = 0; if (m && !was && navUi()) { const T = navTop(), a = document.activeElement; if (T && T.list.length && !T.list.includes(a)) NV.fresh = 1 }
  if (m) { clearInterval(NV.t); NV.t = setInterval(navKeep, 70); navKeep() } else { clearInterval(NV.t); if (typeof oskClose == 'function') oskClose() }
  navRing();
}
addEventListener('pointerdown', () => navMode(''), true);
/* (a mouse that moves: 80d) */

/* ---------- the frame ---------- */
function navRing() {
  let R = NV.ring;
  if (!R) { if (!NV.mode) return; R = NV.ring = el('div'); R.id = 'navR'; R.setAttribute('aria-hidden', 'true'); R.hidden = true; document.body.append(R) }
  const a = document.activeElement, on = NV.mode && NV.root && a && a != document.body && a.getClientRects().length && navUi() && !(typeof OSK != 'undefined' && OSK.on && !OSK.ph);
  if (!on) { R.hidden = true; NV.raf = 0; return }
  const r = a.getBoundingClientRect(), o = 4, c = getComputedStyle(a), k = [r.left - o, r.top - o, r.width + o * 2, r.height + o * 2].map(v => round(v * 2) / 2);
  /* never past the edge of the page */
  const x = max(1, k[0]), y = max(1, k[1]), w = min(innerWidth - 1, k[0] + k[2]) - x, h = min(innerHeight - 1, k[1] + k[3]) - y;
  R.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${min(26, (parseFloat(c.borderTopLeftRadius) || 4) + o)}px`;
  if (/%/.test(c.borderTopLeftRadius)) R.style.borderRadius = '50%';
  R.className = a.matches('.big') ? 'lt' : ''; R.hidden = false;
  if (!NV.raf) NV.raf = requestAnimationFrame(() => { NV.raf = 0; navRing() });
}

/* ---------- pressing, back, tabs, pages ---------- */
/* A on the controller (Enter and Space press by themselves) */
function navPress() {
  audioInit(); const T = navKeep(); if (!T) return; const e = document.activeElement;
  if (NV.fresh) { NV.fresh = 0; return }
  if (!T.list.includes(e)) return;
  if (e._hold) { NV.held = e; e._hold[0](); return }   // hold to talk
  if (navText(e) && typeof oskOpen == 'function') { oskOpen(e); return }
  if (e.tagName == 'SELECT' && typeof oskPick == 'function') { oskPick(e); return }
  if (e.type == 'range' || navEnter(e)) return;
  e.click(); queueMicrotask(navKeep);
}
/* one step back from whatever is on top. how: 'pad' or 'key' */
function navBack(how) {
  /* B always puts an open chat window away, even if its keyboard is up */
  const cP = $('chP');
  if (cP && !cP.hidden && !DLG.on) { if (typeof OSK != 'undefined' && OSK.on && !OSK.ph) oskClose(); chpBack(); return }
  if (typeof OSK != 'undefined' && OSK.on && !OSK.ph) { oskClose(); return }
  const T = navTop(), r = T && T.screen; if (!r) return;
  if (DLG.on && r.id == 'dlg') { dlgCancel(); return }
  const P = $('chP'); if (r == P) { chpBack(); return }
  if (LO_POP.open) { loPopClose(); navKeep(); return }   // the loadouts, over Customize
  if (CUST.more) { custMore(false); if (DEV != 'touch') $('bMore').focus({preventScroll: true}); return }
  if (r.id == 'how' && playing()) { if (how == 'pad') closeHow(0); else $('hwY').click(); return }
  if (r.id == 'pause') { togglePause(false); return }
  /* its own way back, if it has one; else what the browser's Back does there (98-back) */
  const b = [...r.querySelectorAll('.back')].find(e => !e.disabled && navShown(e)); if (b) { b.click(); queueMicrotask(navKeep); return }
  /* the first question (96a-age): back from its second step, never past it */
  if (r.id == 'warn') { const g = r.querySelector('[data-goback]'); if (g) { g.click(); queueMicrotask(navKeep) } return }
  if (navDeep()) navStep();
}
/* Esc: skips a scene, steps back on a screen, else the night's menu (86) */
function navEsc() { const k = $('bSkip'); if (!k.hidden) k.click(); else if (navUi()) navBack('key'); else togglePause() }
/* the rows of tabs on this screen: the first is the screen's own, the second (a part of the clothes, one way to play) lies under it */
function navTabs() { const T = navTop(); return T ? [...T.root.querySelectorAll('[role=tablist]')].filter(navShown).map(g => navList(g).filter(b => b.getAttribute('role') == 'tab')).filter(L => L.length > 1) : [] }
function navTab(d, k = 0) {
  const L = navTabs()[k]; if (!L) return false;
  const i = L.findIndex(b => b.getAttribute('aria-selected') == 'true'), g = L[0].parentElement, on = g.contains(document.activeElement), id = g.id, n = L[(i + d + L.length) % L.length];
  n.click();
  /* from the tabs: on to the new tab; from inside the page: its first control */
  const T = navTop(), M = navTabs()[k] || [], s = M.find(b => b.getAttribute('aria-selected') == 'true') || M[0]; if (!T || !s) return true;
  NV.fresh = 0; const e = on ? s : navPageOf(T, s.closest('[role=tablist]')) || s; NV.stay = null;
  navFocus(e, true); if (on) navHold(s); return true;
}
/* a screenful up or down, and the focus with it */
function navPage(d) {
  const T = navKeep(); if (!T) return; const cur = document.activeElement, p = navReader(T, cur, d); if (!p) return;
  p.scrollBy({top: d * p.clientHeight * .85, behavior: 'auto'});
  const q = p.getBoundingClientRect(), I = T.list.filter(e => p.contains(e)).filter(e => { const r = e.getBoundingClientRect(); return r.top >= q.top - 2 && r.bottom <= q.bottom + 2 });
  const e = d > 0 ? I[0] : I[I.length - 1]; if (e && !(p.contains(cur) && I.includes(cur))) navFocus(navInto(e, cur, 1), true); navRing();
}
/* Start in the menus: to the button the screen is for (Play, Start the night), and pressed when you are on it */
function navStart() { const T = navKeep(); if (!T) return; const b = T.list.find(e => e.matches('.big')); if (!b) return; if (document.activeElement === b) navPress(); else navFocus(b) }

/* ---------- the keyboard ---------- */
const navTyped = e => e.isComposing || e.keyCode == 229 || e.key == 'Unidentified';
addEventListener('keydown', e => {
  if (e._nav || navTyped(e) || capt || e.altKey || e.ctrlKey || e.metaKey) return;
  const c = e.code, t = e.target, text = navText(t) && t.getClientRects().length;
  if (DEV == 'touch' && text) return;   // a phone's own keyboard
  /* W A S D too, by where they are on the keyboard; not while writing */
  const k = text || e.shiftKey ? c : {KeyD: 'ArrowRight', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyW: 'ArrowUp'}[c] || c;
  const x = k == 'ArrowRight' ? 1 : k == 'ArrowLeft' ? -1 : 0, y = k == 'ArrowDown' ? 1 : k == 'ArrowUp' ? -1 : 0;
  const mine = x || y || /^(Tab|Enter|Space|NumpadEnter|PageUp|PageDown|Backspace|KeyQ|KeyE)$/.test(c); if (!mine || !navUi()) return;
  const stop = () => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation() };
  if (text) {
    /* in a text box left and right move in the text; past its end they go on */
    if (x) { const v = t.value, i = t.selectionStart; if (e.repeat || t.selectionEnd !== i || (x < 0 ? i > 0 : i < v.length)) return }
    if (!x && !y && c != 'Tab') return;
  }
  if (!navTop()) return;
  navMode('kb');
  if (x || y) {
    stop(); const now = performance.now();
    /* held: at our own pace, not at that of the computer */
    if (!e.repeat) NV.keyN = 0; else if (now - NV.keyT < navPace(NV.keyN, document.activeElement) * 1000) return; else NV.keyN++;
    NV.keyT = now; navGo(x, y, NV.keyN); return;
  }
  if (c == 'Tab') {
    /* Tab goes through the screen on top only, round and round */
    stop(); const T = navKeep(), L = T.list, i = L.indexOf(document.activeElement); if (NV.fresh) { NV.fresh = 0; return }
    if (L.length) navFocus(L[(i + (e.shiftKey ? L.length - 1 : 1)) % L.length], true); return;
  }
  if (/Enter|Space/.test(c)) {
    /* nothing had the focus: this press only shows it. Something that is no button of its own: pressed here */
    if (NV.fresh) { stop(); NV.fresh = 0; return }
    const a = document.activeElement; if (a && a.tagName == 'SELECT') { stop(); if (!e.repeat) oskPick(a); return }
    if (e.repeat && a && a.tagName == 'BUTTON' && !a._hold) { stop(); return }   // held down: pressed once
    if (a && navEnter(a)) { stop(); return }
    if (a && a.getAttribute('role') == 'button' && a.tagName != 'BUTTON' && !e.repeat) { stop(); a.click() }
    if (a && a.tagName == 'BUTTON') setTimeout(navKeep, 0);
    return;
  }
  if (/Page/.test(c)) { stop(); navPage(c == 'PageDown' ? 1 : -1); return }
  if (c == 'Backspace') { stop(); if (!e.repeat) navBack('key'); return }
  if (e.repeat || e.shiftKey) return;
  NV.fresh = 0; if (navTab(c == 'KeyE' ? 1 : -1)) stop();
}, true);
addEventListener('keyup', e => { if (/^(Arrow(Left|Right)|Key[AD])$/.test(e.code)) navSlid() });

/* ---------- the controller ---------- */
/* while a menu is up, padPoll (86) hands everything here: B now, was the frame before, g the controller */
function navPad(B, was, g, dt) {
  const P = i => B[i] && !was[i], ax = i => g.axes[i] || 0;
  if (typeof OSK != 'undefined' && OSK.on && !OSK.ph) { oskPad(B, was, g, dt); return }
  if (NV.held && !B[0]) { NV.held._hold[1](); NV.held = null }
  /* the pad and the left stick; held, it repeats after a pause. A stick is let go well inside of where it was taken, and keeps to
     its way until another is plainly meant: a thumb that shakes at the edge, or leans a little, makes no second step */
  const [sx, sy] = padRest(g, 0), hx = abs(sx), hy = abs(sy), s = max(hx, hy) > (NV.stk ? .36 : .55);
  NV.stk = !s ? '' : NV.stk == 'x' ? hy > hx * 1.4 ? 'y' : 'x' : NV.stk == 'y' ? hx > hy * 1.4 ? 'x' : 'y' : hx > hy ? 'x' : 'y';
  const x = B[15] ? 1 : B[14] ? -1 : NV.stk == 'x' ? Math.sign(sx) : 0, y = x ? 0 : B[13] ? 1 : B[12] ? -1 : NV.stk == 'y' ? Math.sign(sy) : 0;
  /* (whether it is in use, or only lies there with a stick off its middle: 80d padUsed) */
  if (DEV == 'pad' && (B.some((v, i) => v && !was[i]) || s)) navMode('pad');
  if (NV.mode != 'pad') return;
  /* a stick just set as a button (81 padCaptPoll) comes back to the middle first */ if (NV.wait) { if (x || y) return; NV.wait = 0 }
  const d = x + ',' + y;
  if (!x && !y) { if (NV.rep) { NV.rep = null; navSlid() } }
  else if (NV.rep != d) { NV.rep = d; NV.repT = .36; NV.repN = 0; navGo(x, y, 0) }
  else if ((NV.repT -= dt) <= 0) { navGo(x, y, ++NV.repN); NV.repT = navPace(NV.repN, document.activeElement) }
  /* the right stick scrolls what there is to read (it turns your person while customizing, 93, and the view of everyone in an open lobby, 94j) */
  const ry = padRest(g, 1)[1]; if (abs(ry) > .25 && !lobTurns() && !endPushes() && !(MENU.mode == 'cust' && G.phase == 'menu' && abs(ax(2)) > abs(ry))) { const T = NV.rd ? 0 : navTop(), p = NV.rd ||= T && navReader(T, document.activeElement, Math.sign(ry)); if (p) p.scrollTop += ry * 900 * dt } else NV.rd = null
  if (P(4)) navTab(-1); if (P(5)) navTab(1);
  if (!endPushes()) { if (P(6)) navTab(-1, 1) || navPage(-1); if (P(7)) navTab(1, 1) || navPage(1); }   // (on the map at the end of a night they bring it nearer and further)
  if (P(0)) navPress(); else if (P(1)) navBack('pad');
  NV.fresh = 0;
}
/* a controller without the standard layout sends its pad as a ninth axis (a hat): the four directions as buttons again */
function padHat(g, B) {
  if (g.mapping == 'standard' || g.axes.length < 10) return B;
  const v = g.axes[9]; if (!(v >= -1.05 && v <= 1.05)) return B;
  const k = round((v + 1) * 3.5) % 8; B[12] = k == 7 || k < 2; B[15] = k > 0 && k < 4; B[13] = k > 2 && k < 6; B[14] = k > 4; return B;
}
