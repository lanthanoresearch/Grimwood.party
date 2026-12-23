/* ===== A place for everything on the screen (docs/work/clear-screen.md) =====
   In a night no two things on the screen may touch or cover each other, whatever is showing at once, on any screen, at
   any text size. Every box has a home (the task top left, prompts low in the middle, the big words above it...). They
   are placed one after another, the lasting ones first, each as near to its home as there is room: clear of the buttons,
   of the phone in your hand, of what is placed already, and of the middle of the view. A thing that finds no room at all
   waits, unseen, until there is some. The lasting ones come first, so a passing word never pushes them about.
   Nothing is measured per frame: the browser says when a box appeared, went or changed its size (ResizeObserver), and
   only then is everything placed again. In the menus the boxes that are shared with them go back to their own CSS. */
const PLC = {on: false, dirty: true, R: new Map(), sz: new Map(), obs: [], seen: new WeakSet(), ring: 0, key: ''};
const PLC_GAP = 6;
/* id, home(w, h, V) = where its top left corner would like to be, kx/ky: what a pixel away from there costs, across
   and down (a big kx keeps it in its column); up: how much dearer higher than its home is than lower (a prompt stays low); ctr: its words
   stand in the middle, on two lines if need be; mid: may stand in the middle of the view; out: how long it fades (ms) */
const PLC_L = [
  {id: 'map', home: (w, h, V) => [V.l, V.t], kx: 4, ky: 1},
  {id: 'mst', home: (w, h, V) => [V.l, scrUnder('map', V.t)], kx: 4, ky: 1},
  {id: 'mobj', home: (w, h, V) => [V.l, V.t], kx: 4, ky: 1},
  {id: 'dlog', home: (w, h, V) => [V.r - w, V.port ? V.b - h : scrUnder('pz', V.t)], kx: 4, ky: 1},
  {id: 'dlogT', home: (w, h, V) => [V.r - w, V.port ? V.b - h : scrUnder('pz', V.t)], kx: 4, ky: 1},
  /* (upright, the room beside the task and under the corner buttons is theirs: the thumbs have the bottom) */
  {id: 'mlb', home: (w, h, V) => V.port ? [V.r - w, scrUnder('pz', V.t)] : [V.cx - w / 2, V.b - h], kx: 1.6, ky: 1},
  {id: 'kitr', home: (w, h, V) => V.port ? [V.r - w, scrUnder('mlb', scrUnder('pz', V.t))] : [V.l, TOUCH ? V.t + V.h * .47 : V.b - h], kx: 4, ky: 1},
  {id: 'gup', home: (w, h, V) => [V.cx - w / 2, V.t + V.h * .76 - h], kx: 1.2, ky: 1},
  {id: 'gnd', home: (w, h, V) => [V.cx - w / 2, V.t + V.h * .74 - h], kx: 1.6, ky: 1},
  {id: 'pr', home: (w, h, V) => [V.cx - w / 2, V.t + V.h * (TOUCH ? .7 : .8) - h], kx: 1.2, ky: 1, up: 4},
  {id: 'stall', home: (w, h, V) => [V.cx - w / 2, V.t], kx: 2, ky: 1},
  {id: 'msg', home: (w, h, V) => [V.cx - w / 2, V.t + V.h * .2], kx: 2, ky: 1, ctr: 1, out: 950, shown: e => +e.style.opacity > 0},
  {id: 'tip', home: (w, h, V) => [V.cx - w / 2, V.t], kx: 2, ky: 1},
  {id: 'phP', home: (w, h, V) => [V.r - w, scrUnder('chT', V.t)], kx: 3, ky: 1},
  {id: 'vT', home: (w, h, V) => [V.l, V.t + V.h * .34], kx: 4, ky: 1},
  {id: 'tcue', home: (w, h, V) => [V.cx - w / 2, V.t + V.h * .84 - h], kx: 1.6, ky: 1, out: 400, shown: e => e.classList.contains('on')},
  {id: 'nc', home: (w, h, V) => [V.r - w, scrUnder('pz', V.t)], kx: 1, ky: 1},
  {id: 'achT', home: (w, h, V) => [V.cx - w / 2, V.t], kx: 2, ky: 1},
  {id: 'toast', home: (w, h, V) => [V.cx - w / 2, V.b - h], kx: 1.6, ky: 1},
  {id: 'mwC', home: (w, h, V) => [V.cx - w / 2, V.b - h - V.h * .05], kx: 2, ky: 1, out: 1000, shown: e => e.classList.contains('on')},
  {id: 'rot', home: (w, h, V) => [V.cx - w / 2, V.t + V.h * .38 - h / 2], kx: 2, ky: 1, mid: 1, shown: e => +e.style.opacity > 0, out: 650}
];
/* the corner buttons: they have their own places (CSS), everything else keeps clear of them */
const PLC_FIX = ['pz', 'chT', 'vB', 'bSkip'];
const scrUnder = (id, y) => { const r = PLC.R.get(id); return r ? r[3] + PLC_GAP : y };
/* in a night, with nothing over it (a menu over the night hides the HUD) */
const scrActive = () => (G.phase == 'play' || G.phase == 'over') && !!G.setup && !$('hud').hidden;
/* the part of the screen that can be used: clear of a notch, and of the keyboard of a phone while it is up */
function scrView() {
  const vv = window.visualViewport, cs = getComputedStyle(document.documentElement), n = k => parseFloat(PLC.inset ? PLC.inset[k] : 0) || 0;
  if (!PLC.probe) { PLC.probe = el('div', 'scrp'); document.body.append(PLC.probe) }
  const p = getComputedStyle(PLC.probe); PLC.inset = [p.paddingTop, p.paddingRight, p.paddingBottom, p.paddingLeft];
  const W = innerWidth, H = innerHeight, vh = vv && vv.height < H * .8 ? vv.height + vv.offsetTop : H, m = H < 500 || W < 500 ? 8 : 14;
  const V = {l: m + n(3), t: m + n(0), r: W - m - n(1), b: vh - m - n(2), W, H, port: W < H};
  V.w = V.r - V.l; V.h = V.b - V.t; V.cx = W / 2; V.cy = H / 2;
  return V;
}
const scrRect = (e, g = 0) => { const r = e.getBoundingClientRect(); return r.width && r.height ? [r.left - g, r.top - g, r.right + g, r.bottom + g] : null };
const scrHit = (a, L) => { for (const b of L) if (a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) return true; return false };
/* the free spot nearest to (x, y) for a box of w by h: right there, or against the edge of something */
function scrSpot(V, L, w, h, x, y, kx, ky, up = 1) {
  const X1 = V.r - w, Y1 = V.b - h; if (X1 < V.l - 1 || Y1 < V.t - 1) return null;
  x = clamp(x, V.l, max(V.l, X1)); y = clamp(y, V.t, max(V.t, Y1));
  if (!scrHit([x, y, x + w, y + h], L)) return [x, y];
  const G_ = PLC_GAP, xs = [x, V.l, X1], ys = [y, V.t, Y1];
  for (const b of L) { xs.push(b[0] - G_ - w, b[2] + G_); ys.push(b[1] - G_ - h, b[3] + G_) }
  let best = null, bc = 1e9;
  for (const px of xs) {
    if (px < V.l - .5 || px > X1 + .5) continue; const c = kx * abs(px - x); if (c >= bc) continue;
    for (const py of ys) { if (py < V.t - .5 || py > Y1 + .5) continue; const q = c + ky * (py < y ? up : 1) * abs(py - y); if (q < bc && !scrHit([px, py, px + w, py + h], L)) { bc = q; best = [px, py] } }
  }
  return best;
}
/* is this one to be seen now? (one that fades out keeps its place until it is gone) */
function scrShown(q, e) {
  if (e.hidden || !e.offsetWidth) return false;
  if (!q.shown) return e.id != 'nc' && e.id != 'vT' || e.childElementCount > 0;
  if (q.shown(e)) { q.off = 0; q.was = 1; return true }
  if (q.was) { q.was = 0; q.off = performance.now() + q.out; setTimeout(scrPlace, q.out + 20) }
  return performance.now() < (q.off || 0);
}
/* the phone in your hand, where it rests when it is up (96h phGeo): the handset, not the empty edges of its picture */
function scrPhone() { if ($('ph').hidden || PH.st == 'down') return null; const g = phGeo(); return [g.x + g.Wd * .13, g.y + 6, g.x + g.Wd * .87, g.V] }
/* tight: a second and a third try, when the big words, a prompt or the ground's panel found no room: the task's longer
   note waits for them, then the list of what you carry too */
function scrPlace(tight, again) {
  tight = tight | 0; document.body.classList.toggle('scrt', tight > 0); document.body.classList.toggle('scrt2', tight > 1);
  const on = scrActive();
  if (on != PLC.on) { PLC.on = on; document.body.classList.toggle('scr1', on) }
  PLC.dirty = false; if (!on) { PLC.R.clear(); return }
  const V = scrView(), L = [], R = PLC.R; R.clear(); PLC.V = V;
  /* what stands where it stands: the corner buttons, the buttons to play with, the phone */
  for (const id of PLC_FIX) { const e = $(id), r = e && !e.hidden && scrRect(e, 2); if (r) { L.push(r); R.set(id, r) } }
  const ph = scrPhone(); if (ph) { L.push(ph); R.set('ph', ph) }
  const T = $('touch');
  if (T && !T.hidden) for (const e of T.children) {
    if (e.id == 'gup' || e.id == 'stk') continue;
    const r = scrRect(e, 2); if (!r || ph && r[0] < ph[2] && r[2] > ph[0] && r[1] < ph[3] && r[3] > ph[1]) continue;   // (the phone hides those it covers)
    L.push(r);
  }
  scrStick(V, L);
  /* the middle of the view stays clear: a square just round the ring that shows where sounds come from (88-hear-cue),
     which is as big as there is room for between the buttons */
  let q = min(V.W, V.H) * .23; q = min(q, 190);
  for (const b of L) { const dx = max(b[0] - V.cx, V.cx - b[2], 0), dy = max(b[1] - V.cy, V.cy - b[3], 0); q = min(q, max(26, hypot(dx, dy) - 4)) }
  const sq = q => [V.cx - q, V.cy - q, V.cx + q, V.cy + q];
  let mid = sq(q);
  const core = [V.cx - 24, V.cy - 24, V.cx + 24, V.cy + 24];
  for (const it of PLC_L) {
    const e = $(it.id); if (!e) continue;
    if (!scrShown(it, e)) { if (e.classList.contains('scrw')) e.classList.remove('scrw'); continue }
    /* clear of the middle; with no such room, the same words smaller; then clear of the point you aim at. (While the
       ring of sounds is on nothing lies over it: it draws in for as long as the room is needed) */
    let w, h, p, sm = 0, mw = 0;
    const flex = it.ctr || it.up, key = flex ? [it.id, V.W, V.H, S.txt, S.size, TOUCH, e.innerHTML].join('|') : '';
    const wear = () => {
      if (e.classList.contains('scrs') != !!sm) e.classList.toggle('scrs', !!sm);
      if (flex) { const v = mw ? mw + 'px' : ''; if (e.style.getPropertyValue('--mw') != v) if (mw) e.style.setProperty('--mw', v); else e.style.removeProperty('--mw') }
    };
    /* measuring words means laying the page out: the same words the same way are measured once and remembered */
    const size = () => {
      const k = key + '|' + sm + '|' + mw; let z = flex && PLC.sz.get(k);
      if (!z) { wear(); z = [Math.ceil(e.offsetWidth), Math.ceil(e.offsetHeight)]; if (flex) { if (PLC.sz.size > 300) PLC.sz.clear(); PLC.sz.set(k, z) } }
      [w, h] = z;
    };
    const fit = (O, kx = it.kx) => { const [x, y] = it.home(w, h, V); return scrSpot(V, O, w, h, x, y, kx, it.ky, it.up) };
    /* is that a good place? The big words in the middle, a prompt low: a place that is not is only taken when nothing
       else will do */
    const good = () => p && (it.ctr ? abs(p[0] + w / 2 - V.cx) < 12 && h < V.h * .45 : it.up ? p[1] > V.cy - h / 2 : true);
    /* one way to stand: sm: the same words smaller; k: broken into lines, at most this part of their width; m: how much of
       the clear middle is left */
    const ways = (s, k, m, kx) => {
      sm = s; mw = flex && k < 1 ? round(k * wide) : 0; size();
      return p = fit(it.mid ? L : [...L, m < 1 ? sq(q * m) : mid], kx);
    };
    let wide = 0, one = null; ways(0, 1, 1); wide = w;
    if (!good() && flex) {
      /* the first good one of these; with none, the one nearest the middle */
      const T = it.ctr ? [[0, .8, 1], [0, .64, 1], [0, .5, 1], [0, .4, 1], [1, 1, 1], [1, .64, 1], [1, .5, 1], [1, .4, 1], [1, .36, 1], [0, 1, 1, 9], [1, .95, 1, 9]] : [[1, 1, 1], [1, .7, 1], [1, 1, .75], [1, .7, .75], [1, 1, .5], [1, .7, .5], [1, .5, .5]];
      let bad = 1e9; const off = () => abs(p[0] + w / 2 - V.cx) + 2 * max(0, h - V.h * .25);
      if (p) { one = [0, 1, 1]; bad = off() }
      for (const t of T) { if (t[1] * wide < 130) continue; ways(...t); if (good()) { one = t; break } if (p && off() < bad - 8) { one = t; bad = off() } }
      if (one) { ways(...one); if (one[2] < 1) mid = sq(q *= one[2]) }
    }
    if (!p) { ways(1, 1, 1); if (!p && !S.hear) p = fit([...L, core]) }
    if (!p && S.hear) for (const k of [.75, .5]) if (!p && (p = fit([...L, sq(q * k)]))) mid = sq(q *= k);
    if (!p && tight < 2 && (it.id == 'msg' || it.id == 'gnd' || it.id == 'pr')) return scrPlace(tight + 1, again);
    wear();
    /* (remembered wrongly, a font that came in late: once more, measured afresh) */
    if (flex && !again && (Math.ceil(e.offsetWidth) != w || Math.ceil(e.offsetHeight) != h)) { PLC.sz.clear(); return scrPlace(0, 1) }
    if (e.classList.contains('scrw') == !!p) e.classList.toggle('scrw', !p);
    if (!p) continue;
    const l = round(p[0]) + 'px', t = round(p[1]) + 'px';
    if (e.style.getPropertyValue('--px') != l) e.style.setProperty('--px', l);
    if (e.style.getPropertyValue('--py') != t) e.style.setProperty('--py', t);
    const r = [p[0], p[1], p[0] + w, p[1] + h]; L.push(r); R.set(it.id, r);
  }
  if (q != PLC.ring) { PLC.ring = q; $('hud').style.setProperty('--ring', (q * 2).toFixed(0) + 'px') }
  PLC.obs = L;
}
/* the fixed stick (Settings, Controls): where you put it, or in its corner, moved up where the buttons need the room */
function scrStick(V, L) {
  const s = $('stk'); if (!s || !TOUCH || S.stick != 'fixed') return;
  if (s.hidden || !s.offsetWidth) return;
  const p = S.pos.stk || [96, 96], w = 112, x = (S.swap ? V.W - p[0] : p[0]) - w / 2, y = V.H - p[1] - w / 2;
  const q = S.pos.stk ? [x, y] : scrSpot(V, L, w, w, x, y, 2, 1) || [x, y];
  s.style.left = q[0] + w / 2 + 'px'; s.style.top = q[1] + w / 2 + 'px';
  L.push([q[0], q[1], q[0] + w, q[1] + w]);
}
/* a line that follows someone about (what a teammate says, 52-ask): over their head, or beside or under what is there
   already. x, y: the middle of its bottom edge. null: no room, it is not shown this moment */
function scrFollow(x, y, w, h) {
  if (!PLC.on) return [x, y];
  const V = PLC.V, p = scrSpot({...V, l: 8, t: 8, r: V.W - 8, b: V.H - 8}, PLC.obs, w, h, x - w / 2, y - h, 1, 1);
  /* how far it had to go from where it belongs on the screen: too far, and nobody could tell who said it */
  const x0 = clamp(x - w / 2, 8, max(8, V.W - 8 - w)), y0 = max(8, y - h);
  return p && hypot(p[0] - x0, p[1] - y0) < max(V.W * .3, 160) ? [p[0] + w / 2, p[1] + h] : null;
}
/* when to place again: a box came, went or changed its size; one of the fading ones was turned on or off; the screen
   turned; the night began or ended (scrTick, once a frame, a comparison) */
const scrRO = typeof ResizeObserver == 'function' ? new ResizeObserver(() => scrPlace()) : null;
const scrMO = new MutationObserver(L => { for (const m of L) { const q = PLC_L.find(x => x.id == m.target.id); if (q && !!q.shown(m.target) != !!q.was) return scrPlace() } });
function scrWatch() {
  const see = (e, q) => {
    if (!e || PLC.seen.has(e)) return; PLC.seen.add(e); PLC.dirty = true;
    if (scrRO) scrRO.observe(e, {box: 'border-box'}); if (q && q.shown) scrMO.observe(e, {attributes: true, attributeFilter: ['style', 'class']});
  };
  see($('hud')); for (const id of PLC_FIX) see($(id)); for (const q of PLC_L) see($(q.id), q);
  const T = $('touch'); if (T) for (const e of T.children) see(e);
}
function scrTick() {
  const k = G.phase + $('hud').childElementCount + '/' + $('touch').childElementCount + (S.hear ? 'h' : '') + (typeof PH != 'undefined' && PH.st != 'down' ? 'p' + PH.lsd : '') + TOUCH + S.size + S.swap;
  if (k != PLC.key) { PLC.key = k; PLC.dirty = true } else if (!PLC.dirty && (PLC.n = (PLC.n || 0) + 1) % 30) return;
  scrWatch();
  if (PLC.dirty) scrPlace();
}
addEventListener('resize', () => { PLC.dirty = true });
if (window.visualViewport) visualViewport.addEventListener('resize', () => { PLC.dirty = true });
