/* ===== Touch: the buttons, where they are, what they do =====
   A layout for each way the phone is held: S.posL (sideways) and S.posP (upright); S.pos is the one in use (81-binds
   touchPosSync). In a layout:
     id: [across, up, size, how much it shows, anchor]
         across and up are measured from the button's own corner of the screen (the anchor), so another screen size
         keeps the arrangement: from the side the buttons are on ('' ), from the other side ('o' in the anchor), from the
         bottom, or from the top ('t' in the anchor). Layouts saved before there were anchors read the same as ever.
     stk   the same for the thumb stick when it stays put
     zone  [how much of the width moves you, how much of the height at the top only looks]
     x     buttons added to or taken off this layout only (S.x: both)
     g     size, swap (left-handed), stick (float, fixed) for the whole layout; what is not there comes from S
   Whatever is saved, a button is always drawn inside the screen and its safe areas, and never smaller than a thumb needs. */
const TB_MIN = 44;
/* each button: [icon, name, who has it, when it is there, base size]. h hunters, m the monster, a both */
const TBT = {
  use: ['hit', 'Use', 'a', 'Always there. It does what the thing in your hands is for.', 1.32],
  act: ['grab', 'Pick up, help or drop', 'a', 'Always there: pick up, help, climb, sit. While you aim it turns into Stop aiming.', 1],
  jump: ['jump', 'Jump', 'a', 'Always there. The monster holds it to load a leap.', 1],
  run: ['run', 'Run', 'a', 'Always there. It also stops aiming.', 1],
  crouch: ['crouch', 'Crouch', 'h', 'Always there: crouch, lie down, stand.', .86],
  torch: ['torchlv', 'Torch higher or lower', 'h', 'Only while you carry a torch: tap, or swipe up or down.', .74],
  throw: ['throw', 'Throw', 'a', 'Only while there is something to throw. The monster grabs with it too.', .82],
  aim: ['sights', 'Aim', 'h', 'Only while you hold a gun: tap to aim, tap again to stop, or hold it.', .82],
  sight: ['eye', 'Night sight', 'm', 'Always there for the monster.', .92],
  gup: ['stand', 'Get up', 'h', 'Only when you have been knocked down.', 1],
  drop: ['drop', 'Drop', 'a', 'An extra: puts down what you hold.', .82],
  light: ['flame', 'Light', 'h', 'An extra: flashlight on or off, torch out.', .82],
  bind: ['aid', 'Tie off wound', 'h', 'An extra: hold it to tie off your own wound.', .82],
  view: ['view', 'Change view', 'h', 'An extra: first or third person.', .82],
  mview: ['view', 'First or third person', 'm', 'An extra: first or third person.', .82],
  roar: ['roar', 'Roar', 'm', 'An extra: roar.', .82],
  noaim: ['stop', 'Stop aiming', 'a', 'An extra: only while you aim. Without it, Pick up turns into Stop.', .86],
  prone: ['prone', 'Lie down', 'h', 'An extra: straight down flat, and up again.', .82],
  dropl: ['bulb', 'Drop your light', 'h', 'An extra: puts your light down.', .74],
  head: ['helmet', 'Goggles or helmet off', 'h', 'An extra: takes off goggles, then a helmet.', .74],
  ask: ['team', 'Ask a teammate', 'h', 'An extra: hold it in front of a teammate.', .74],
  grab: ['grab', 'Grab', 'm', 'An extra: grab, or finish who you hold.', .82],
  mcrouch: ['crouch', 'Creep', 'm', 'An extra: hold to creep; lets go of a tree.', .82],
  map: ['mapi', 'Map', 'm', 'An extra: shows or hides the map.', .74],
};
/* a job given its own button (80b-jobs) */
const JOB_IC = {oFire: 'gun', oSwing: 'hit', oPunch: 'fist', oTq: 'aid', oClaw: 'claw', oClub: 'hit', oSlam: 'slam', oTake: 'grab', oHelp: 'aid', oFlame: 'flame', oTeam: 'team', oSit: 'sit', oBranch: 'branch', oClimb: 'climb', oFinish: 'claw', oLetgo: 'drop', oFlash: 'bulb', oSnuff: 'snuff', oRelease: 'drop', oHelm: 'helmet'};
for (const j of JOBS) if (JOB_IC[j.own] && !TBT[j.tb || j.own]) TBT[j.own] = [JOB_IC[j.own], j.s, j.r, 'Its own button: ' + j.n.charAt(0).toLowerCase() + j.n.slice(1) + '.', .8];
Object.assign(IC, {
  sights: '<path d="M2.500 17V9.500h3.500V13h12V9.500h3.500V17z"/><path d="M12 13V6.500"/><circle cx="12" cy="4.800" r="1.100"/>',
  stop: '<circle cx="12" cy="12" r="8.500"/><path d="m8.600 8.600 6.800 6.800M15.400 8.600l-6.800 6.800"/>',
  helmet: '<path d="M4 15.500v-2a8 8 0 0 1 16 0v2M2.800 15.500h18.400M12 5.500V11"/>', team: '<circle cx="8" cy="7.500" r="2.500"/><path d="M3 19c.4-4 2.300-6 5-6 1.500 0 2.800.6 3.700 1.800M14 14h7M18 11l3 3-3 3"/>',
  sit: '<circle cx="9" cy="5" r="2"/><path d="M9 8.500v6h6l1.500 5.500M9 11.500h4.500M5 20v-8"/>', branch: '<path d="M4 20 18 6M9 15l-1.500-5M13 11l5 .5M18 6l2.500-2.500M15 9l-.5-4"/>',
  fist: '<path d="M7 11V8.200a1.600 1.600 0 0 1 3.200 0 1.600 1.600 0 0 1 3.200 0 1.600 1.600 0 0 1 3.200 0V13c0 4-1.800 6.500-5 6.500-3.500 0-5.600-2-5.600-5.500 0-1.800.5-3 1-3zM7 11h4.500a1.500 1.500 0 0 1 0 3H9.500"/>',
  slam: '<path d="M12 3v10M8 9.500l4 4 4-4M4 20h16M6.500 17l-2-2M17.500 17l2-2"/>', mapi: '<path d="M4 6.500 9 4.500l6 2 5-2v13l-5 2-6-2-5 2zM9 4.500v13M15 6.500v13"/>',
  undo: '<path d="M8.500 5 4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3.500"/>', redo: '<path d="M15.500 5 20 9.500 15.500 14M19.500 9.500H10a5.500 5.500 0 0 0 0 11h3.500"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.200"/>', phP: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', phL: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M18 11v2"/>',
  person: '<circle cx="12" cy="6.500" r="3"/><path d="M5.500 20c.5-5 3-7.500 6.500-7.500s6 2.500 6.500 7.500"/>',
});

/* where each button is by default, sideways and upright: [from the side, from the bottom] */
const TBL = {use: [26, 30], act: [30, 134], jump: [130, 26], run: [132, 112], sight: [42, 218], mview: [112, 262], crouch: [220, 30], drop: [222, 104], throw: [124, 196], aim: [206, 166], light: [286, 206], bind: [286, 140], view: [300, 24], roar: [200, 178], torch: [40, 214]};
for (const k in TBL) TBL[k][2] = TBT[k][4];
/* upright, the buttons stack higher up the right side instead of spreading toward the stick */
const TBLP = {use: [24, 40], act: [28, 150], jump: [126, 30], run: [130, 124], crouch: [30, 246], throw: [128, 218], aim: [132, 306], torch: [36, 330], sight: [36, 330], drop: [36, 498], light: [132, 390], roar: [132, 390], bind: [36, 414], view: [132, 474], mview: [132, 474]};

/* ---------- a layout's values ---------- */
/* size, swap, stick for a whole layout (its own, or the older ones for both) */
const tG = (k, pos = S.pos) => pos && pos.g && pos.g[k] != null ? pos.g[k] : S[k];
/* is a button on this layout */
const TB_ON = {torch: 1, aim: 1};
const tX = (id, pos = S.pos) => { const k = id == 'mview' ? 'view' : id; return !!(pos && pos.x && k in pos.x ? pos.x[k] : S.x[k] ?? TB_ON[k]) };
const TB_BASE = {h: ['use', 'act', 'jump', 'run', 'crouch', 'throw'], m: ['use', 'act', 'jump', 'run', 'sight', 'throw']};
/* the ones you can add or take off, for hunters or the monster: jobs' own buttons only once a job has been given one */
const tbExtras = mon => Object.keys(TBT).filter(id => !TB_BASE[mon ? 'm' : 'h'].includes(id) && id != 'gup' && (TBT[id][2] == 'a' || (TBT[id][2] == 'm') == !!mon) && (!/^o[A-Z]/.test(id) || S.sep && S.sep[ACT[id].job]));
function tBtns(mon, pos = S.pos) { return [...TB_BASE[mon ? 'm' : 'h'], ...tbExtras(mon).filter(id => tX(id, pos))] }

/* ---------- the screen a layout is for ---------- */
/* the notch, the home bar: the page's safe areas in px */
function safeIns() {
  const k = innerWidth + 'x' + innerHeight; if (safeIns.k == k) return safeIns.v;
  let x = $('tbIns'); if (!x) { x = el('div'); x.id = 'tbIns'; x.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:var(--st) var(--sr) var(--sb) var(--sl)'; document.body.append(x) }
  const c = getComputedStyle(x), n = v => parseFloat(v) || 0;
  safeIns.k = k; return safeIns.v = {t: n(c.paddingTop), r: n(c.paddingRight), b: n(c.paddingBottom), l: n(c.paddingLeft)};
}
/* V: {ori, W, H, ins, pos}: the layout for the way the phone is held, or (editor preview) for the other way */
function layView(ori = touchOri()) {
  const now = touchOri(), I = safeIns(), pos = S['pos' + ori];
  if (ori == now) return {ori, W: innerWidth, H: innerHeight, ins: I, pos};
  /* turned: the notch goes to a side, the home bar stays at the bottom */
  return {ori, W: innerHeight, H: innerWidth, pos, ins: now == 'P' ? {l: I.t, r: I.t, t: 0, b: I.b * .6} : {t: max(I.l, I.r), l: 0, r: 0, b: I.b}};
}
const layScale = V => tG('size', V.pos) * (min(V.H, V.W) <= 380 ? .82 : min(V.H, V.W) <= 460 ? .9 : 1);
const SC = () => layScale(layView());
/* the entry a layout uses for a button: yours, or the default. 'stk' and 'gup' have places of their own */
function layEnt(id, V) {
  const e = V.pos[id]; if (e) return e;
  const d = V.ori == 'P' && TBLP[id] || TBL[id];
  if (d) return [d[0], d[1]];
  if (id == 'stk') return [40, 40, 1, 1, 'o'];
  /* Get up: low in the middle, clear of the buttons; upright on the stick's side, where there is room */
  if (id == 'gup') { const s = layScale(V); return V.ori == 'P' ? [16, V.H * .34 / s, 1, 1, 'o'] : [max((V.W - V.ins.l - V.ins.r - 150 * s) / 2 / s, 372), V.H * .24 / s] }
  return tbAuto(id, V);
}
/* a button's box on that screen: {l, t, w, h} in px, always inside it */
function tbRect(id, V = layView(), e = layEnt(id, V)) {
  const k = layScale(V), s = e[2] || 1, I = V.ins, anc = e[4] || '';
  let w, h, u = k;
  if (id == 'stk') { w = h = 112 * s; u = 1 }
  else if (id == 'gup') { w = max(120, 150 * s * k); h = max(TB_MIN, 58 * s * k) }
  else w = h = max(TB_MIN, 66 * (TBT[id] || [])[4] * s * k);
  const far = anc.includes('o') ? !tG('swap', V.pos) : !!tG('swap', V.pos);   // measured from the left edge
  const l = far ? I.l + e[0] * u : V.W - I.r - e[0] * u - w, t = anc.includes('t') ? I.t + e[1] * u : V.H - I.b - e[1] * u - h;
  return {l: clamp(l, I.l, max(I.l, V.W - I.r - w)), t: clamp(t, I.t, max(I.t, V.H - I.b - h)), w, h};
}
/* and back: the entry for a box, measured from the corner it is nearest to */
function tbEntry(id, r, V, e = layEnt(id, V)) {
  const u = id == 'stk' ? 1 : layScale(V), I = V.ins, swap = !!tG('swap', V.pos);
  const left = r.l + r.w / 2 < V.W / 2, top = r.t + r.h / 2 < V.H * .42, q = v => round(v / u * 10) / 10;
  return [q(left ? r.l - I.l : V.W - I.r - r.l - r.w), q(top ? r.t - I.t : V.H - I.b - r.t - r.h), e[2] || 1, e[3] ?? 1, (left != swap ? 'o' : '') + (top ? 't' : '')];
}
const tbRound = id => id != 'gup';
/* how far two boxes are into each other (0: apart). Buttons are round, Get up and the corner buttons are not */
function tbOver(a, b, ra = 1, rb = 1) {
  const ax = a.l + a.w / 2, ay = a.t + a.h / 2, bx = b.l + b.w / 2, by = b.t + b.h / 2;
  if (ra && rb) return max(0, (a.w + b.w) / 2 - hypot(ax - bx, ay - by));
  if (!ra && !rb) { const x = min(a.l + a.w, b.l + b.w) - max(a.l, b.l), y = min(a.t + a.h, b.t + b.h) - max(a.t, b.t); return x > 0 && y > 0 ? min(x, y) : 0 }
  const [c, R] = ra ? [a, b] : [b, a], cx = c.l + c.w / 2, cy = c.t + c.h / 2;
  return max(0, c.w / 2 - hypot(cx - clamp(cx, R.l, R.l + R.w), cy - clamp(cy, R.t, R.t + R.h)));
}
/* what the corner of the screen already has: the menu button and, in a game with others, chat and voice */
const cornerRects = V => [{l: V.W - V.ins.r - 14 - 48, t: V.ins.t + 10, w: 48, h: 48}];
/* a free spot for a button that has no place yet: near the thumb, clear of everything on that layout */
function tbAuto(id, V) {
  const mon = TBT[id][2] == 'm', sw = !!tG('swap', V.pos), k = layScale(V), z = max(TB_MIN, 66 * TBT[id][4] * k);
  const have = [...new Set([...tBtns(mon, V.pos), ...(TBT[id][2] == 'a' ? tBtns(1, V.pos) : [])])].filter(o => o != id && (V.pos[o] || TBL[o]));
  const R = have.map(o => tbRect(o, V)).concat(mon ? [] : [tbRect('gup', V)], cornerRects(V)), I = V.ins, u = tbRect('use', V), ux = u.l + u.w / 2, uy = u.t + u.h / 2;
  let b = null, bd = 1e9;
  for (let t = V.H - I.b - z - 10; t > I.t + 60; t -= 8) for (let l = sw ? I.l + 10 : V.W - I.r - z - 10; sw ? l < V.W * .55 : l > V.W * .45 - z / 2; l += sw ? 8 : -8) {
    const q = {l, t, w: z, h: z}, d = hypot(l + z / 2 - ux, (t + z / 2 - uy) * (V.ori == 'P' ? .75 : 1.1)); if (d >= bd) continue;
    if (R.some((r, i) => tbOver({l: l - 4, t: t - 4, w: z + 8, h: z + 8}, r, 1, i < have.length) > 0)) continue;
    b = q; bd = d;
  }
  return tbEntry(id, b || {l: sw ? I.l + 10 : V.W - I.r - z - 10, t: I.t + 70, w: z, h: z}, V, [0, 0, 1, 1]);
}
/* put a button on both layouts, or take it off. A new one gets a free place on each, and keeps it */
function tbShow(id, on) {
  if (!TBT[id] || id == 'gup' || TB_BASE.h.includes(id)) return;
  const k = id == 'mview' ? 'view' : id; S.x[k] = !!on;
  for (const o of ['P', 'L']) {
    const p = S['pos' + o]; if (p.x) delete p.x[k];
    if (on && !p[id] && !TBL[id]) p[id] = tbAuto(id, layView(o)); if (!on && !TBL[id]) delete p[id];
  }
  saveAll(); if (typeof buildTouch == 'function') buildTouch();
}

/* ---------- the thumb stick ---------- */
const layZone = pos => pos && pos.zone || [.5, 0];
/* the part of the screen where a thumb moves you; the rest looks around */
function inMoveZone(x, y, V = layView()) {
  const [zx, zt] = layZone(V.pos), f = x / V.W;
  return y >= V.H * zt && (tG('swap', V.pos) ? f > 1 - zx : f < zx);
}
const stkK = () => (S.pos.stk && S.pos.stk[2]) || 1;
function stkHome() {
  const s = $('stk'); s.classList.toggle('inv', !S.vis); s.style.setProperty('--k', stkK());
  if (tG('stick') == 'fixed' && TOUCH) { const r = tbRect('stk'); s.hidden = false; s.style.left = r.l + r.w / 2 + 'px'; s.style.top = r.t + r.h / 2 + 'px' } else s.hidden = true;
}

/* ---------- the buttons in a night ---------- */
const tOp = (id, pos = S.pos) => S.op * ((pos[id] && pos[id][3]) ?? 1), tSize = id => (S.pos[id] && S.pos[id][2]) || 1;
function place(x, id, V = layView()) { const r = tbRect(id, V); x.style.width = r.w + 'px'; x.style.height = r.h + 'px'; x.style.left = r.l + 'px'; x.style.top = r.t + 'px'; x.style.right = x.style.bottom = 'auto' }
/* the button that stops aiming: its own if you added one, else Pick up turns into it */
const stopBtn = () => TB.noaim || TB.act;
const TB_AIMS = {use: 1, throw: 1, oThrow: 1, oSight: 1, oFire: 1};
/* a finger on a button, and off it */
function tbDown(id, x) {
  IN.dv = 'touch'; const e = G.me; x._no = 0;
  switch (id) {
    case 'use': IN.touchUse = 1; useDown(); break;
    /* while you aim this is the Stop button */
    case 'act': if (aimState(e) && !TB.noaim) { stopAim(); x._no = 1; break } actDown(1); break;
    case 'jump': actOn('jump', 'touch', ''); break;
    case 'run': runDown(); break;
    case 'crouch': case 'mcrouch': crDown(); break;
    case 'throw': if (e.mon && !e.tool && e.state != 'hold') { if (jobHere('mgrab')) aimDown({job: 'mgrab'}) } else aimDown({job: 'athrow', toss: 1}); break;
    /* a tap aims until the next tap; held, it aims while you hold it */
    case 'aim': x._at = performance.now(); if (aimState(e)) { stopAim(); x._no = 1 } else aimDown({job: 'sight', tap: 1}); break;
    case 'mview': actOn('view', 'touch', ''); break;
    case 'torch': break;   // 48-torch torchTouchBtn
    default: actOn(id, 'touch', '');
  }
}
/* lost: the finger was taken away by the phone (a call, a gesture, a turned screen), not lifted: nothing fires or drops */
function tbUp(id, x, lost) {
  if (x._cx || lost) { stopAim(); IN.uk = null; if (lost) IN.ad = 0; x._cx = 0; stopBtn() && stopBtn().classList.remove('cx') }
  if (x._no) { x._no = 0; return }
  switch (id) {
    case 'use': useUp(); break;
    case 'act': actUp(); break;
    case 'run': IN.d.run = 0; break;
    case 'jump': IN.d.jump = 0; break;
    case 'crouch': case 'mcrouch': if (lost) IN.d.crouch = 0; crUp(); break;
    case 'throw': aimUp(); break;
    case 'aim': if (performance.now() - (x._at || 0) > 320) stopAim(); break;
    case 'mview': case 'torch': break;
    default: actOff(id, 'touch');
  }
}
const inBox = (r, x, y, m = 0) => x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m;
function buildTouch() {
  const T = $('touch');
  /* whatever a thumb was on is gone now: let it go first, or it would stay held down for good */
  for (const id in TB) if (TB[id]._dn) { TB[id]._dn = null; tbUp(id, TB[id], 1) }
  T.querySelectorAll('.tb').forEach(b => b.remove()); for (const k in TB) delete TB[k];
  document.body.classList.toggle('tc', TOUCH); if (!TOUCH || !G.me) return;
  const V = layView();
  for (const id of tBtns(G.me.mon)) {
    const x = el('button', 'tb'), D = TBT[id]; x.setAttribute('aria-label', D[1]); x.innerHTML = svg(D[0]); x.dataset.ic = D[0]; x.style.opacity = tOp(id); place(x, id, V);
    if (/^(torch|throw|aim|noaim)$/.test(id)) x.hidden = true;   // until they mean something (touchHud)
    let lx = 0, ly = 0;
    x.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); if (x._dn != null) return; x._dn = e.pointerId;
      try { x.setPointerCapture(e.pointerId) } catch (_) {}
      lx = e.clientX; ly = e.clientY; if (id != 'run') x.classList.add('on'); audioInit(); tbDown(id, x);
    });
    /* a thumb resting on a button can still look around (not on the torch button: a swipe on it raises or lowers the
       torch), and while it aims it can slide onto Stop: letting go there fires and throws nothing */
    x.addEventListener('pointermove', e => {
      if (x._dn != e.pointerId || !(e.buttons || e.pressure)) return;
      if (TB_AIMS[id] && aimState()) {
        const s = stopBtn(), c = s && !s.hidden && inBox(s.getBoundingClientRect(), e.clientX, e.clientY, 6);
        if (!!c != !!x._cx) { x._cx = c ? 1 : 0; s && s.classList.toggle('cx', !!c); if (c) try { navigator.vibrate && navigator.vibrate(14) } catch (_) {} }
      }
      if (id != 'torch') look(e.clientX - lx, e.clientY - ly, .0055);
      lx = e.clientX; ly = e.clientY;
    });
    const u = lost => e => { e.stopPropagation(); if (x._dn == null || e.pointerId != x._dn) return; x._dn = null; if (id != 'run') x.classList.remove('on'); tbUp(id, x, lost) };
    x.addEventListener('pointerup', u(0)); x.addEventListener('pointercancel', u(1)); x.addEventListener('lostpointercapture', u(1));
    if (id == 'torch') torchTouchBtn(x);
    T.append(x); TB[id] = x;
  }
  /* Get up is in every layout, but only on the screen when you are down (86b-ground-hud) */
  if (GH.btn) gupPlace();
  stkHome();
}
function gupPlace() { const b = GH.btn; if (b) { place(b, 'gup'); b.style.opacity = max(.5, tOp('gup')) } }
/* the last finger has left the screen: no button can still be down, whatever was missed */
for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => {
  if (e.touches && !e.touches.length) setTimeout(() => { for (const id in TB) if (TB[id]._dn != null) { TB[id]._dn = null; TB[id].classList.remove('on'); tbUp(id, TB[id], 1) } }, 60);
}, {capture: true, passive: true});

/* what the buttons show, every frame (86-hud-touch hud). ai: the Pick up button's icon for what is in front of you */
const tbIcon = (x, i) => { if (x && x.dataset.ic != i) { x.dataset.ic = i; x.innerHTML = svg(i) } };
function tbHide(x, h) { if (x && x.hidden != !!h) x.hidden = !!h }
function touchHud(me, ai, aimS) {
  if (!TB.use) return;
  tbIcon(TB.use, IN.thl ? 'throw' : useKind(me));
  /* Stop: Pick up while you aim, unless you gave Stop a button of its own */
  const stop = !!aimS && !TB.noaim;
  if (TB.act._st != stop) { TB.act._st = stop; TB.act.classList.toggle('stopb', stop); TB.act.setAttribute('aria-label', stop ? 'Stop aiming' : TBT.act[1]) }
  tbIcon(TB.act, stop ? 'stop' : ai); TB.act.classList.toggle('hot', !stop && ai != 'drop'); TB.act.classList.toggle('off', !stop && ai == 'drop' && !me.tool && !me.lt);
  if (TB.noaim) { tbHide(TB.noaim, !aimS); TB.noaim.classList.add('stopb') }
  if (TB.throw) {
    /* with empty hands it is the creature's Grab button */
    if (me.mon) { const q = me.tool || me.state == 'hold' ? 'throw' : 'grab'; tbIcon(TB.throw, q); TB.throw.setAttribute('aria-label', q == 'grab' ? 'Grab' : 'Throw'); tbHide(TB.throw, q == 'grab' && !jobHere('mgrab', 'touch')) }
    else tbHide(TB.throw, !thrown(me));
  }
  if (TB.aim) { const g = aimGun(me) && (me.tool.ammo > 0 || spareOf(me, me.tool.k) > 0), on = !!INM.aim; tbHide(TB.aim, !g); tbIcon(TB.aim, on ? 'stop' : 'sights'); TB.aim.classList.toggle('stopb', on); TB.aim.setAttribute('aria-label', on ? 'Stop aiming' : 'Aim') }
  if (TB.crouch) tbIcon(TB.crouch, ['stand', 'crouch', 'prone'][stance()]);
  if (TB.run) TB.run.classList.toggle('on', !!(IN.trun || IN.d.run));
  if (TB.sight) TB.sight.classList.toggle('on', me.pow > 0);
  if (TB.torch) torchTouchHud(TB.torch, me);
  /* a job's own button is bright while there is something for it to do (four times a second is plenty) */
  if (T0 - (touchHud.t || 0) > .25 || T0 < touchHud.t) {
    touchHud.t = T0;
    for (const id in TB) { const j = ACT[id] && ACT[id].job; if (j) TB[id].classList.toggle('off', !jobNow(j, me)) }
  }
}
/* would this job do anything right now */
function jobNow(j, e) {
  if (JBIT[j]) { if (j == 'climb') return e.mon && e.state == 'ok' && !e.tool && !!findTree(e, 1.3); if (j == 'finish') return e.state == 'hold'; const x = interactAs(e, JBIT[j]); return !!x }
  switch (j) {
    case 'sight': return aimGun(e) && e.tool.ammo > 0; case 'athrow': return !!thrown(e) || e.state == 'hold';
    case 'letgo': return e.state == 'tree'; case 'mrel': return e.state == 'hold'; case 'helm': return !!e.helm;
    case 'flash': return !!(e.lt && e.lt.k == 'flash'); case 'snuff': return !!(e.lt && e.lt.k == 'torch' && e.lt.lit);
    case 'getup': return /down|crawl/.test(e.state);
  }
  return useJob(e, useKind(e)) == j;
}
/* the keyboard and controller line about a throw (86-hud-touch hud) */
const throwTip = (j, verb) => '#' + jobLbl(j) + '|' + verb + '. ' + (S.aimToggle ? 'Press ' : 'Hold ') + jobLbl('athrow') + ' to aim a throw' + (S.aimToggle ? '' : ', let go to throw');
