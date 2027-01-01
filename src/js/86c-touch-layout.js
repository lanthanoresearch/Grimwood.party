/* ===== Where everything goes on a touch screen =====
   (owner: "every time I turn on different controls for touchscreen, they're overlapping and all kinds of stuff";
   msg 103: separate layouts for upright and sideways; "options to hide different buttons behind one button")
   One function places every button, tlPlace(): it gets the screen and what is switched on, and gives back a box for each,
   none on top of another, none off the screen, under a notch, under the menu, chat and mic buttons or on the map.
   - Where the player put a button is where it goes. The main ones come next, each at its own place; the extra ones look
     for the free spot nearest to theirs. When it can not all fit, every button gets a little smaller (never under 44).
   - The room for the thumb that walks stays free.
   - Words on the screen (hudPack) go where no button is, nearest to where they belong.
   Lengths are in pixels from the top left; a left-handed layout is the same one, mirrored. */
const TL_MIN = 44, TL_GAP = 7;
/* the calm ones: they may go behind the More button (never what you need at once: attack, aim, run, jump, crouch, take) */
const TL_CALM = {gog: 'Goggles on or off', sight: 'Monster: ability', view: 'First or third person', torch: 'Torch or flashlight higher or lower', light: 'Light', drop: 'Drop', flare: 'Belt', sback: 'Back', phone: 'Chat', mic: 'Mute your microphone'};
const tlHit = (a, b, g = 0) => a[0] < b[2] + g && a[2] > b[0] - g && a[1] < b[3] + g && a[3] > b[1] - g;
/* the free spot for a w by h box nearest to (x, y), inside B, clear of every box in T; null when there is none. pen: what a
   spot costs besides its distance */
function tlFree(w, h, x, y, T, B, gap = TL_GAP, pen) {
  if (w > B[2] - B[0] || h > B[3] - B[1]) return null;
  const cx = v => clamp(v, B[0], B[2] - w), cy = v => clamp(v, B[1], B[3] - h), X = [cx(x)], Y = [cy(y)];
  const at = (a, b) => { const r = [a, b, a + w, b + h]; for (const t of T) if (tlHit(r, t, gap - .01)) return null; return r };
  const first = at(X[0], Y[0]); if (first && !pen) return first;
  X.push(B[0], B[2] - w); Y.push(B[1], B[3] - h);
  for (const t of T) { X.push(cx(t[0] - gap - w), cx(t[2] + gap)); Y.push(cy(t[1] - gap - h), cy(t[3] + gap)) }
  let best = null, bc = 1e9;
  for (const a of X) for (const b of Y) { const c = hypot(a - x, b - y) + (pen ? pen(a, b) : 0); if (c < bc) { const r = at(a, b); if (r) { best = r; bc = c } } }
  return best;
}
/* o: W, H, st, sr, sb, sl (the notch), hit (a menu button's size), mon, swap, size, ids, pos, fixed (the stick stays put),
   map (the monster's map: its side). Gives {k, R: {id: [x0, y0, x1, y1]}, T: what was taken, B: the room} */
function tlPlace(o) {
  const {W, H, st, sr, sb, sl, hit, mon} = o, low = min(W, H), S0 = o.size * (low <= 380 ? .82 : low <= 460 ? .9 : 1), up = H > W;
  /* everything is worked out for a right hand, then mirrored: L and R are the notch on the walking side and the button side */
  const L = o.swap ? sr : sl, Rr = o.swap ? sl : sr, mir = r => o.swap ? [W - r[2], r[1], W - r[0], r[3]] : r;
  const B = [L + 6, st + 6, W - Rr - 6, H - sb - 6], T = [];
  /* menu, chat and mic, always at the top right of the real screen */
  const strip = [W - sr - 14 - hit * 3 - 24, 0, W, st + 14 + hit]; T.push(mir(strip));
  /* the top left: the task (people), the map with the life under it (the monster; on the menu side for a left hand, where the thumb is not) */
  if (mon) T.push(mir(tlMap(o))); else T.push(mir([0, 0, min(W * .46, 330) + sl, st + 74]));
  /* the thumb that walks; and the middle, where the dot is */
  const wx = o.fixed ? max(W * .34, L + 158) : up ? W * .36 : W * .4;
  T.push([0, H * (up ? .6 : .34), wx, H]); T.push([W / 2 - 30, H / 2 - 30, W / 2 + 30, H / 2 + 30]);
  const main = ['use', 'act', 'jump', 'run', 'crouch', ...(mon ? ['sight', 'throw'] : ['torch']), 'more', 'gog', 'mview', 'flare', 'sback', 'throw', 'drop', 'light', 'bind', 'view', 'roar', 'prone', 'ask', 'dropl', 'map', 'mkfire'];
  const own = o.ids.filter(i => o.pos[i]), ids = [...main.filter(i => own.includes(i)), ...main.filter((i, k) => o.ids.includes(i) && !own.includes(i) && main.indexOf(i) == k)];
  /* last: a small screen with nearly every button on. Their own sizes and "near enough" do not count any more, and the
     thumb that walks has a little less room, so that every button is there */
  for (let k = 1; ; k *= .94) {
    const s = S0 * k, R = {}, last = k <= .45, D = last ? T.slice(0, 2) : [...T]; let bad = 0;
    for (const id of ids) {
      const p = o.pos[id] || TBL[id], z = max(TL_MIN, 66 * TBL[id][2] * s * (!last && (o.pos[id] || [])[2] || 1)), x = W - Rr - p[0] * s - z, y = H - sb - p[1] * s - z, mine = own.includes(id);
      /* the torch button has its little scale on the right */
      const e = id == 'torch' ? 11 : 0;
      /* a button of the player's own may stand anywhere that is free, on the walking side too */
      const r = tlFree(z + e, z, x, y, last ? D : mine ? D.filter((t, i) => i != 2 && i != 3 || i >= T.length) : D, B, TL_GAP, last ? null : mine ? null : (a, b) => (a < W * .45 ? (W * .45 - a) * .6 : 0) + (b < H * .34 && up ? 60 : 0));
      if (!r || !last && !mine && id != 'more' && main.indexOf(id) < 5 && hypot(r[0] - x, r[1] - y) > 110) { bad = 1; break }
      if (o.swap && e) { r[0] += 0 } R[id] = r; D.push(r);
    }
    if (bad && !last) continue;
    for (const id in R) { const r = mir(R[id]); if (id == 'torch') r[2] -= 11; R[id] = r }
    return {k, s, R, T: T.map(mir), B: mir(B), bad};
  }
}
/* the monster's map and the lines under it, on the real screen */
function tlMap(o) {
  const w = clamp(min(o.W * .19, o.H * .3), 96, 196), y = o.swap ? o.st + 14 + o.hit + 8 : o.st + 12, x = o.swap ? o.W - o.sr - 14 - w : o.sl + 14;
  return [x - 6, y - 4, x + w + 6, y + w + 84 * (o.txt || 1)];
}
/* what the real screen is right now */
let tlProbe = null;
function tlScreen() {
  if (!tlProbe) { tlProbe = el('div'); tlProbe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:var(--st) var(--sr) var(--sb) var(--sl)'; document.body.append(tlProbe) }
  const c = getComputedStyle(tlProbe), n = v => parseFloat(v) || 0;
  return {W: innerWidth, H: innerHeight, st: n(c.paddingTop), sr: n(c.paddingRight), sb: n(c.paddingBottom), sl: n(c.paddingLeft), hit: n(getComputedStyle(document.documentElement).getPropertyValue('--hit')) || 46, txt: S.txt == 2 ? 1.2 : 1};
}
/* upright and sideways each keep their own places. Until the upright ones are changed they are the same as before */
const tlUp = () => innerHeight > innerWidth;
const tlPos = () => tlUp() ? S.posU || S.pos : S.pos;
function tlPosSet(o) { if (tlUp()) S.posU = o; else S.pos = o }
/* what sits behind the More button now, for this side (at most four) */
function grpOf(mon) { const g = S.grp; return g && g.on ? (g.ids || []).filter(i => TL_CALM[i] && grpFits(i, mon)).slice(0, 4) : [] }
const grpFits = (i, mon) => ageMinor() && i == 'mic' ? false : i == 'phone' ? !mon : i == 'mic' ? !mon && vcs('mode') == 'open' : i == 'sight' ? mon && monSightOn(G.me) : i == 'view' ? true : i == 'drop' ? !mon : !mon;
/* the buttons this side has. all: the ones that come and go too (goggles), so that nothing jumps when they do */
function tBtns(mon, all) {
  const g = grpOf(mon), own = ['use', 'act', 'jump', 'run', ...(mon ? (monSightOn(G.me) ? ['sight'] : []) : ['crouch', 'torch', ...(all || G.me && G.me.nvg ? ['gog'] : []), 'flare', 'sback']), ...(mon && S.x.view ? ['mview'] : []), ...(mon && !S.x.roar && G.me && (clicker(G.me) || isSkin(G.me) && monSightOn(G.me)) ? ['roar'] : [])/* (the Pale One sees by its click, the Skinwalker calls as a person: always there) */, ...(!mon && G.me && G.me.amr && !S.x.drop ? ['drop'] : [])/* (a suit of armor comes off with it: 39q) */, ...['drop', 'throw', 'light', 'bind', 'view', 'roar', 'prone', 'ask', 'dropl', 'map', 'mkfire'].filter(k => (S.x[k] || mon && k == 'throw') && (mon ? /^(drop|throw|roar|map)$/.test(k) : !/roar|map/.test(k)))];/* the creature always has Throw: with something in its fist, that and clubbing are all it can do */
  return [...own.filter(k => !g.includes(k == 'mview' ? 'view' : k)), ...(g.length ? ['more'] : [])];
}
function tlNow(mon) { return tlPlace({...tlScreen(), mon, swap: S.swap, size: S.size, ids: tBtns(mon, 1), pos: tlPos(), fixed: S.stick == 'fixed'}) }
const TLAY = {L: null, n: 0, mon: false, fly: null, t: 0};
function place(x, id, L = TLAY.L) { const r = L.R[id]; if (!r) return; x.style.width = x.style.height = r[3] - r[1] + 'px'; x.style.right = x.style.bottom = 'auto'; x.style.left = r[0] + 'px'; x.style.top = r[1] + 'px' }

/* ---------- a few calm buttons behind one ----------
   Off unless the player turns it on. A tap opens them round the button, each with its word; a tap on one does it and
   closes; a tap anywhere else, or four seconds, closes. */
const GRPW = {gog: 'Goggles', sight: 'Ability', view: 'View', torch: 'Height', light: 'Light', drop: 'Drop', flare: 'Belt', sback: 'Back', phone: 'Chat', mic: 'Mute'};
function grpDo(i) {
  if (i == 'gog' || i == 'sight') IN.e.q = 1; else if (i == 'light') IN.e.f = 1; else if (i == 'drop') IN.e.g = 1; else if (i == 'flare') IN.e.sh = 1; else if (i == 'sback') IN.e.sb = 1;
  else if (i == 'view') { S.fp = !S.fp; saveAll() } else if (i == 'torch') torchNudge(1, 1);
  else if (i == 'phone') $('chT').onclick(); else if (i == 'mic') vPttDown();
}
/* what there is to do with it right now */
const grpReady = (i, me) => i == 'gog' ? !!me.nvg : i == 'torch' ? !!lvKind(me) : i == 'light' ? !!me.lt || !!me.nvg : i == 'drop' ? !!(me.tool || me.lt || wkCanDrop(me) || armCanOff(me)) : i == 'flare' ? !!beltPlan(me) : i == 'sback' ? !!backPlan(me) : i == 'phone' ? !chatMon() :/* (with nobody to write to it says where you are, 96h) */ i == 'mic' ? VC.live : true;
function grpClose() { if (!TLAY.fly) return; clearTimeout(TLAY.t); TLAY.fly.remove(); TLAY.fly = null; TLAY.fr = null; if (TB.more) { TB.more.classList.remove('on'); TB.more.setAttribute('aria-expanded', 'false') } }
/* where the shortcuts go round the button at r: free of everything on the screen */
function grpSpots(r, n, T, B, up) {
  const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
  for (const [w, h] of [[66, 68], [58, 62], [50, 54], [46, 46]]) {
    const D = [...T], out = [];
    for (let k = 0; k < n; k++) { const q = tlFree(w, h, cx - w / 2, cy - h / 2, D, B, 5); if (!q) break; out.push(q); D.push(q) }
    if (out.length == n) return out;
  }
  return null;
}
function grpOpen() {
  if (TLAY.fly) { grpClose(); return }
  const me = G.me, b = TB.more; if (!me || !b) return;
  const ids = grpOf(me.mon), L = TLAY.L, T = [...L.T.filter((t, i) => i != 2), ...Object.values(L.R)];
  const q = grpSpots(L.R.more, ids.length, T, L.B) || grpSpots(L.R.more, ids.length, [L.T[0], ...Object.values(L.R)], L.B); if (!q) return;
  const F = TLAY.fly = el('div', 'tfly'); F.setAttribute('role', 'menu'); TLAY.fr = q;
  ids.forEach((i, k) => {
    const x = el('button', 'tfb'), r = q[k], rdy = grpReady(i, me); x.setAttribute('role', 'menuitem'); x.setAttribute('aria-label', i == 'phone' && chatWhy() ? 'Your phone' : TL_CALM[i]); x.dataset.id = i;
    x.innerHTML = svg({gog: 'goggles', sight: powerOf(G.me).ic, view: 'view', torch: lvKind(G.me) == 'flash' ? 'flashlv' : 'torchlv', light: 'flame', drop: 'drop', flare: 'belt', sback: 'sback', phone: chatWhy() ? 'phone' : 'chat', mic: VC.selfMute ? 'micx' : 'mic'}[i]) + (r[3] - r[1] > 50 ? '<span>' + (i == 'mic' && VC.selfMute ? 'Unmute' : i == 'phone' && chatWhy() ? 'Phone' : GRPW[i]) + '</span>' : '');
    if (!rdy) x.classList.add('off');
    x.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2] - r[0]}px;height:${r[3] - r[1]}px`;
    x.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); x.classList.add('on') });
    x.addEventListener('pointerup', e => { e.stopPropagation(); if (rdy) { audioInit(); grpDo(i) } grpClose() }); F.append(x);
  });
  $('touch').append(F); b.classList.add('on'); b.setAttribute('aria-expanded', 'true'); TLAY.t = setTimeout(grpClose, 4000); TLAY.n++;
}
addEventListener('pointerdown', e => { if (TLAY.fly && !(e.target.closest && e.target.closest('.tfly,.tb[data-k=more]'))) grpClose() }, true);
/* chat and mic behind the button: their own ones at the top go, and what waits is counted on it */
function grpHud() {
  const g = TB.more ? grpOf(TLAY.mon) : [], c = g.includes('phone'), m = g.includes('mic'), B = document.body.classList;
  if (B.contains('gchat') != c) B.toggle('gchat', c); if (B.contains('gmic') != m) B.toggle('gmic', m);
  if (!TB.more) return;
  const n = c && !$('chT').hidden && !$('chTn').hidden ? $('chTn').textContent : ''; if (TB.more.dataset.n != n) TB.more.dataset.n = n;
}

/* ---------- the words on the screen ----------
   Each has a place it belongs, and moves to the nearest free one: never on a button, never on another line.
   [id, across (0 left, .5 middle, 1 right), where it belongs from the top (how high it is, the screen)] */
const HUDT = [
  ['gup', .5, (h, o) => o.H * .76 - o.sb - h], ['turnB', .5, (h, o) => o.H * .3 + o.st - h / 2], ['gnd', .5, (h, o) => o.H * .57 - o.sb - h], ['pr', .5, (h, o) => o.H * (o.H <= 500 ? .66 : .7) - h],
  ['mobj', 0, (h, o) => o.st + 14], ['vT', 0, (h, o) => o.H * .34 + o.st], ['toast', .5, (h, o) => o.H - o.sb - 20 - h], ['phP', 1, (h, o) => o.st + 20 + o.hit], ['mlb', .5, (h, o) => o.H - o.sb - 16 - h], ['stall', .5, (h, o) => o.st + 14], ['tip', .5, (h, o) => o.st + 14],
  ['msg', .5, (h, o) => o.H * .22], ['spName', .5, (h, o) => o.H - o.sb - 18 - h], ['kitr', .5, (h, o) => o.st + 10],
  /* the card of an achievement; what the game is, for somebody who joined in the middle of it (322) */
  ['achT', .5, (h, o) => o.st + 12], ['mwC', .5, (h, o) => o.H * .94 - o.sb - h]];
/* the ones you press: there is always a place for them */
const HUDB = {gup: 1, turnB: 1};
const HUDP = {s: '', on: 0}, HUDW = ['pz', 'chT', 'vB', 'spP', 'bfc'];
const hudSeen = e => !!e && !e.hidden && (e.id != 'vT' || e.childElementCount > 0) && (e.id != 'mwC' || e.classList.contains('on')) && (e.id != 'msg' || +e.style.opacity > 0 && !!e.textContent) && (e.id != 'pr' || !!$('prt').textContent || !$('use').hidden);
/* how wide its words are; the ones cut off with dots, or a list that is cut, stay as they are */
function hudWords(e) {
  if (e.id == 'spName' || e.id == 'phP' || !document.createRange) return 0;
  const g = document.createRange(), s = getComputedStyle(e); g.selectNodeContents(e); return g.getBoundingClientRect().width + (parseFloat(s.paddingLeft) || 0) + (parseFloat(s.paddingRight) || 0);
}
function hudUnpack() {
  if (!HUDP.on) return; HUDP.on = 0; HUDP.s = '';
  for (const [id] of HUDT) { const e = $(id); if (e) for (const k of ['left', 'top', 'right', 'bottom', 'width', 'maxWidth', 'padding', 'visibility']) e.style[k] = '' }
}
function hudPack(force) {
  if (!TOUCH || !TLAY.L || $('hud').hidden || G.phase != 'play') { if (HUDP.on) hudUnpack(); return }
  let s = TLAY.n + '|' + (TLAY.fly ? 1 : 0) + BLT.open + document.body.classList.contains('gone') + document.body.classList.contains('onground') + $('map').hidden + ' ';
  /* the row at the top right can fill up while words are already standing there */
  /* how wide they are: asking makes the page lay itself out at once, which is dear on a phone; so only when one of them shows, hides or
     says something else, and otherwise a few times a second */
  let q = innerWidth + document.body.className; for (const i of HUDW) { const e = $(i); q += e ? (e.hidden ? 'h' : e.className + e.style.display + e.textContent) : '-' }
  const now = performance.now(); if (q != HUDP.q || force || !(now - HUDP.wt < 250)) { HUDP.q = q; HUDP.wt = now; HUDP.w = ''; for (const i of HUDW) HUDP.w += ($(i) ? $(i).offsetWidth : 0) + ',' }
  s += HUDP.w;   // (bfc: boot or forgive, 94l)
  for (const [id] of HUDT) { const e = $(id); if (hudSeen(e)) s += '|' + id + e.textContent + (id == 'mobj' || id == 'pr' ? e.querySelectorAll('[hidden]').length : '') }
  if (s == HUDP.s && !force) return; HUDP.s = s; HUDP.on = 1;
  NAH.bx = null; askPlace.k = '';   // (the words over people look again at what is in their way)
  const o = tlScreen(), L = TLAY.L, B = [o.sl + 8, o.st + 6, o.W - o.sr - 8, o.H - o.sb - 6], mid = [o.W / 2 - 24, o.H / 2 - 24, o.W / 2 + 24, o.H / 2 + 24], T = [];
  const box = e => { const r = e.getBoundingClientRect(); return r.width ? [r.left, r.top, r.right, r.bottom] : null }, put = e => { const r = e && !e.hidden && box(e); if (r) T.push(r) };
  for (const i of ['pz', 'chT', 'vB', 'spP', 'spN', 'bfc']) put($(i)); if (!$('map').hidden) { put($('map')); put($('mst')) }
  if (BLT.open && BLT.dev == 'touch') T.push(...BLT.R);
  for (const k in TB) put(TB[k]); if (TLAY.fr) T.push(...TLAY.fr); if (S.stick == 'fixed' && S.vis) put($('stk')); T.push(mid);
  for (const [id, ax, hy] of HUDT) {
    const e = $(id); if (!hudSeen(e)) continue; const st = e.style;
    st.left = '0'; st.top = '0'; st.right = st.bottom = 'auto'; st.width = 'max-content'; st.padding = id == 'pr' ? '0' : ''; const own = id == 'mlb' ? min(320, o.W * .34) : 0;
    let best = null, bc = 1e9, h0 = 0;
    /* gap 1: a button with no room left takes a tighter place, over the dot in the middle if need be */
    for (const gap of HUDB[id] ? [5, 1] : [5]) { if (best) break; const D = gap == 1 ? T.filter(t => t !== mid) : T;
    for (const mw of own ? [own, 120] : id == 'gup' ? [240] : [min(o.W * .84, 420), o.W * .62, o.W * .46, o.W * .34]) {
      st.maxWidth = max(118, mw) + 'px'; st.width = own ? max(110, mw) + 'px' : 'max-content';
      /* one long word can be wider than that and would stick out over the button beside it: the box is never narrower than its words */
      const ww = hudWords(e); if (ww > e.offsetWidth + 1) st.width = st.maxWidth = Math.ceil(ww + e.offsetWidth - e.clientWidth) + 'px';
      const w = Math.ceil(e.offsetWidth) + 1, h = e.offsetHeight; h0 = h0 || h;
      const hx = ax ? ax == 1 ? B[2] - w : o.W / 2 - w / 2 : B[0] + 6, r = tlFree(w, h, hx, hy(h, o), D, B, gap); if (!r) continue;
      /* a line much narrower than it would like is only better when the wide one has to go far */
      const c = hypot(r[0] - hx, (r[1] - hy(h, o)) * 1.2) + max(0, h - h0) * .9 + (best ? 20 : 0); if (c < bc) { bc = c; best = [r, st.maxWidth, st.width] } if (bc < 14 || id == 'mwC' && best/* (a title: in one line where there is room for it, though that is further off) */) break;
    } }
    /* no room at all just now (a small screen with a lot to say): it waits, and comes when something else has gone */
    st.visibility = best ? '' : 'hidden'; if (!best) continue;
    const r = best[0]; st.maxWidth = best[1]; st.width = best[2];
    /* these are drawn from their middle (their own CSS) */
    st.left = (/^(pr|mobj|msg|phP|vT|mwC)$/.test(id) ? r[0] : (r[0] + r[2]) / 2) + 'px'; st.top = r[1] + 'px'; T.push(r);
  }
}

/* ---------- moving them ---------- */
const TEDIT = {mon: false, L: null, id: null/* the button the size is for; none: all of them */, base: null/* the places as they were when its size began to change */, hold: 0};
const tlSized = id => (tlPos()[id] || [])[2] || 1;
function openEdit() {
  const E = $('edit'); E.hidden = false; $('set').hidden = true; TEDIT.mon = !!(G.me && G.phase != 'menu' && G.me.mon);
  TEDIT.id = TEDIT.base = null; TEDIT.hold = 0;
  $('eS').onchange = () => { TEDIT.hold = 0; drawEdit() };
  $('eS').oninput = () => {
    TEDIT.hold = 1;
    const v = +$('eS').value, id = TEDIT.id; if (!id) { S.size = v; drawEdit(); return }
    /* one button: it gets a place of its own along with its size, and the others stay where they are */
    if (!TEDIT.base || TEDIT.base.id != id || TEDIT.base.up != tlUp()) { tlKeep(TEDIT.L, tlScreen()); TEDIT.base = {id, up: tlUp(), p: tlPos()} }
    /* (it grows from its middle, and always from where it was, so that back to the old size is back to the old place) */
    const p = {...TEDIT.base.p}, q = p[id], c = 33 * TBL[id][2] * (v - (q[2] || 1)); p[id] = [q[0] - c, q[1] - c, v]; tlPosSet(p); drawEdit();
  };
  /* beside the buttons: the size is for all of them again */
  E.onpointerdown = e => { if (e.target == E && TEDIT.id) { TEDIT.id = null; drawEdit() } };
  for (const [i, m] of [['eH', false], ['eM', true]]) $(i).onclick = () => { TEDIT.mon = m; TEDIT.id = null; drawEdit() };
  $('eR').onclick = () => { tlPosSet({}); S.size = 1; TEDIT.id = null; drawEdit() };
  $('eD').onclick = () => { E.hidden = true; saveAll(); buildTouch(); $('set').hidden = false; drawSet() };
  drawEdit();
}
function drawEdit() {
  const E = $('edit'), mon = TEDIT.mon; if (E.hidden) return; E.querySelectorAll('.tb,.tgh').forEach(b => b.remove());
  $('eH').setAttribute('aria-pressed', !mon); $('eM').setAttribute('aria-pressed', mon); $('eW').textContent = tlUp() ? 'These are the places for upright. Turn your phone for the sideways ones.' : 'These are the places for sideways. Turn your phone for the upright ones.';
  if (TEDIT.id && !tBtns(mon, 1).includes(TEDIT.id)) TEDIT.id = null;
  $('eS').value = TEDIT.id ? tlSized(TEDIT.id) : S.size; $('eSt').textContent = TEDIT.id ? TNM[TEDIT.id] : 'All buttons'; $('eS').setAttribute('aria-label', 'Size: ' + $('eSt').textContent); sldFill($('eS'));
  const L = TEDIT.L = tlNow(mon), o = tlScreen(), ghost = (r, t) => { const g = el('i', 'tgh', t); g.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2] - r[0]}px;height:${r[3] - r[1]}px`; E.append(g) };
  /* what stays where it is: the menu, chat and mic buttons, the monster's map, the stick */
  for (let k = 0; k < 3; k++) ghost([o.W - o.sr - 14 - k * (o.hit + 10) - o.hit, o.st + 12, o.W - o.sr - 14 - k * (o.hit + 10), o.st + 12 + o.hit], '');
  if (mon) ghost(L.T[1], 'Map'); if (S.stick == 'fixed') { const [x, y] = tlStk(o); ghost([x - 56, y - 56, x + 56, y + 56], 'Stick') }
  for (const id of tBtns(mon, 1)) {
    const x = el('button', 'tb'); x.innerHTML = svg(TIC[id]); x.setAttribute('aria-label', TNM[id]); x.dataset.k = id; x.classList.toggle('sel', TEDIT.id == id); place(x, id, L);
    let d = null; const others = () => [...Object.keys(L.R).filter(k => k != id).map(k => L.R[k]), L.T[0], ...(mon ? [L.T[1]] : []), ...(S.stick == 'fixed' ? [[...tlStk(o).map(v => v - 56), ...tlStk(o).map(v => v + 56)]] : [])];
    x.onpointerdown = e => { e.preventDefault(); x.setPointerCapture(e.pointerId); d = {x: e.clientX, y: e.clientY, r: [...L.R[id]]}; TEDIT.id = id; TEDIT.base = null; E.classList.add('drag'); x.classList.add('mv') };
    x.onpointermove = e => { if (!d) return; const z = d.r[3] - d.r[1], a = clamp(d.r[0] + e.clientX - d.x, L.B[0], L.B[2] - z), b = clamp(d.r[1] + e.clientY - d.y, L.B[1], L.B[3] - z), r = [a, b, a + z, b + z]; L.R[id] = r; place(x, id, L); x.classList.toggle('no', others().some(t => tlHit(r, t, 2))) };
    x.onpointerup = x.onpointercancel = () => {
      if (!d) return; const was = d.r; d = null; E.classList.remove('drag');
      /* only tapped: it is the one the size is for */ if (hypot(L.R[id][0] - was[0], L.R[id][1] - was[1]) < 4) { L.R[id] = was; drawEdit(); return }
      const r = L.R[id], z = r[3] - r[1];
      /* dropped on another: the nearest free place beside it (or back where it was) */
      L.R[id] = tlFree(z, z, r[0], r[1], others(), L.B) || was; tlKeep(L, o); drawEdit();
    };
    E.append(x);
  }
  if (!TEDIT.hold) edPanel(o, L);   // (the slider under your finger does not run away)
}
/* every button stays where it is now, as the player's own places */
function tlKeep(L, o) {
  const Rr = S.swap ? o.sl : o.sr, p = {...tlPos()};
  for (const id in L.R) { const r = L.R[id], z = r[3] - r[1]; p[id] = [...[round(((S.swap ? r[0] : o.W - r[2]) - Rr) / L.s * 10) / 10, round((o.H - o.sb - r[3]) / L.s * 10) / 10], ...(p[id] && p[id][2] ? [p[id][2]] : [])] }
  tlPosSet(p);
}
/* the panel goes where no button is; with no such place, over the emptiest one, and it fades while you drag */
function edPanel(o, L) {
  const P = $('edit').querySelector('.top'), T = [...Object.values(L.R), L.T[0]]; let r = null;
  for (const w of [min(420, o.W - 24), 300, 236]) { P.style.width = w + 'px'; const h = P.offsetHeight; r = tlFree(P.offsetWidth, h, o.W / 2 - w / 2, o.st + 12, T, L.B, 8); if (r) break }
  P.style.left = (r ? r[0] : L.B[0] + 4) + 'px'; P.style.top = (r ? r[1] : o.st + o.hit + 22) + 'px';
}
/* the fixed stick: from the corner on the walking side, clear of the notch */
function tlStk(o) { const p = S.pos.stk || [96, 96], x = p[0] + (S.swap ? o.sr : o.sl); return [S.swap ? o.W - x : x, o.H - o.sb - p[1]] }
function stkHome() { const s = $('stk'); s.classList.toggle('inv', !S.vis); if (S.stick == 'fixed' && TOUCH) { s.hidden = false; const [x, y] = tlStk(tlScreen()); s.style.left = x + 'px'; s.style.top = y + 'px' } else s.hidden = true }
addEventListener('resize', () => { if (!$('edit').hidden) drawEdit() });

/* ---------- Settings, Controls, Touch ---------- */
function drawTouchSet(p, sv) {
  const x = (k, n) => togCtl(n, S.x[k], sv(v => { S.x[k] = v; buildTouch() }));
  p.append(segCtl('Layout', Object.entries(TLY).map(([k, v]) => [k, v[0]]), S.tly, sv(v => { S.tly = v; Object.assign(S, JSON.parse(JSON.stringify(TLY[v][1]))); if (lefty() && v != 'std') S.swap = true; /* (80e: for a left-handed person they are all mirrored but the standard one) */ S.posU = {...S.pos}; buildTouch() }), 'Ready-made button layouts. ' + (lefty() ? 'Standard puts the stick on the left, the others on the right.' : 'Left-handed puts the stick on the right.')),
    btnCtl('Buttons', 'Move and resize', () => openEdit(), 'Drag each button where your thumbs want it. Tap one to change only its size. Upright and sideways each have their own places.'),
    ...ctlEvery('touch'));
  ctlRest(p, 'touch', [
    togCtl('Show the thumb stick', S.vis, sv(v => { S.vis = v; buildTouch() }), [`You see the ring under your ${S.swap ? 'right' : 'left'} thumb.`, 'The ring is hidden. It works the same.']),
    sldCtl('Button visibility', .25, 1, .05, S.op, sv(v => { S.op = v; buildTouch() }), null, 'Fainter buttons show more of the woods.')]); ctlBack(p, 'touch');
  const g = S.grp || {on: false, ids: []}, set = o => { S.grp = {...g, ...o}; saveAll(); buildTouch() };
  /* a button that lives behind the More button has no separate switch of its own (one place, never both) */
  const extras = [['drop', 'Drop'], ['throw', 'Throw'], ['light', 'Torch or flashlight'], ['bind', 'Tie off your wound'], ['view', 'First or third person'],
    ['prone', 'Lie down or get up'], ['ask', 'Ask a teammate for a thing'], ['dropl', 'Drop your light'], ['mkfire', 'Make a fire'], ['roar', 'Monster: roar (the Pale One and the Skinwalker always have theirs)'], ['map', 'Monster: show or hide its map']];
  p.append(setHead('Extra buttons'), setNote('A button of its own for each. The main buttons already work out what you mean.'), ...extras.filter(([k]) => !(g.on && g.ids.includes(k))).map(([k, n]) => x(k, n)));
  p.append(setHead('One button for several'), togCtl('More button', g.on, v => set({on: v, ids: g.ids.length ? g.ids : ['gog', 'view', 'drop', 'sight']}), ['Up to four calm buttons wait behind one. Tap it and they pop up round it.', 'Every button has its own place on the screen.']));
  if (g.on) for (const i in TL_CALM) if (!ageMinor() || i != 'mic') p.append(togCtl(i == 'phone' && ageMinor() ? 'Your phone' : TL_CALM[i], g.ids.includes(i), v => {
    const n = g.ids.filter(k => k != i); if (!v) { set({ids: n}); return }
    for (const m of [false, true]) if (grpCount([...n, i], m) > 4) { toast('Four fit behind the More button. Take one out first.', 4); return }
    set({ids: [...n, i]});
  }, i == 'mic' ? 'Only with an open microphone. To talk with a button held, that button stays out.' : ''));
}
const grpCount = (ids, mon) => ids.filter(i => i == 'mic' ? !mon : i == 'sight' ? mon : i == 'view' ? true : !mon).length;
