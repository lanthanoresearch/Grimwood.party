/* ===== Changing your mind: calling off a wind-up =====
   (owner: "when you start loading on touchscreen, you can slide up to cancel. And on keyboard another key cancels, and
   the same for controller")
   Loading is anything held that goes off when you let go: the creature's loaded leap and its smash, a throw being aimed,
   a person's rock, a gun aimed with the touch button. Called off, nothing goes off, nothing is used up, and the next one
   can start at once.
   - Touch: the thumb slides up from the button by about the button's own height. An X above it lights up; letting go
     there calls it off, sliding back down goes on. Slid any other way the thumb turns the view, as it always did, and
     the bit of view the slide itself turned comes back.
   - Keyboard: a key of its own (Tab unless changed). Controller: the right stick pressed in
     (with which the monster roars the rest of the time). Run lowers a gun or calls
     off a throw as well (47b).
   The press is dropped here, on the page, and I.canc tells the simulation (40b hunCancel, monCancel): for a guest it goes
   to the host with the same input that says the button is up, so the host never sees a leap let go. */
const CXL = {btn: null, x0: 0, y0: 0, y: 0, z: 66, armed: 0, p0: 0, back: 0, t: 0, k: null, el: null, n: null, shown: 0};
/* what is loading now: 'leap', 'blow', 'throw', 'gun' (goes off when you let go), or 'aim', 'hit', 'work' (a gun held up,
   an empty hand, a wound being tied: letting go does little or nothing by itself), or null */
function loadKind(e) {
  if (!e || !playing() || paused || !alive(e)) return null;
  if (IN.thw && IN.rmb) return 'throw';
  if (e.mon) {
    if (IN.d.jump && e.state == 'ok' && e.ground) return 'leap';
    const a = e.anim, young = performance.now() - (IN.ut || 0) < 240;
    if (IN.d.atkh && e.state == 'ok' && (a && a.n == 'smash' ? a.rel == null && a.cx == null : young)) return 'blow';
    return null;
  }
  if (IN.uk == 'throw') return 'throw';
  if (IN.uk == 'gun' && IN.touchUse && !IN.d.auto) return 'gun';   // (the belt gun fires as long as it is held: 40b)
  if ((ctlOf('aim') ? INM.aim : IN.rmb) && gunUp(e)) return 'aim';
  if (e.use && (IN.d.bind || IN.d.act)) return 'work';
  if ((IN.uk == 'hit' && !e.tool || IN.uk == 'bulb') && !IN.uh) return 'hit';
  return null;
}
const LOADS = {leap: 1, blow: 1, throw: 1, gun: 1};
function cancelLoad() {
  const k = loadKind(G.me); if (!k) return false;
  if (k == 'leap') { IN.d.jump = 0; IN.e.jump = 0 }
  else if (k == 'work') { IN.d.bind = IN.d.act = 0; IN.aid = 0; IN.ad = 0 }
  else { IN.d.atkh = 0; IN.uk = null; IN.thw = 0; IN.rmb = 0; INM.aim = 0; IN.e.atk = IN.e.thr = 0 }
  IN.e.canc = 1;
  /* done it: you know how */
  if (LOADS[k]) cancelSeen(2);
  return true;
}
/* the controller's button: only something that is really loading, or it does what else is on it */
function padCancel() {
  const k = loadKind(G.me);
  return !!(k && (LOADS[k] || k == 'work' || k == 'hit' && performance.now() - IN.ut > 250)) && cancelLoad();
}

/* ---------- the thumb ---------- */
const CXL_UP = .95;   // how far up, in button heights
function cxDown(x, e) {
  if (CXL.btn) return;
  const r = x.getBoundingClientRect();
  CXL.btn = x; CXL.id = e.pointerId; CXL.x0 = e.clientX; CXL.y0 = CXL.y = e.clientY; CXL.z = max(44, r.height); CXL.armed = 0; CXL.p0 = IN.pitch; CXL.back = 0;
}
/* the thumb moved on its button: turns the view (as it always did) as far as the slide up goes, and arms the cancel */
function cxMove(x, e, lx, ly) {
  if (x !== CXL.btn || e.pointerId != CXL.id) { look(e.clientX - lx, e.clientY - ly, .0055, 'touch'); return }
  const load = !!loadKind(G.me), top = load ? CXL.y0 - CXL.z * CXL_UP : -1e9, y = max(e.clientY, top);
  look(e.clientX - lx, y - CXL.y, .0055, 'touch'); CXL.y = y;
  const up = CXL.y0 - e.clientY, side = abs(e.clientX - CXL.x0);
  if (up <= 0) CXL.p0 = IN.pitch;
  const was = CXL.armed; CXL.armed = load && up > CXL.z * CXL_UP * (was ? .75 : 1) && side < up * 1.2 ? 1 : 0;
}
/* let go: true if that called it off */
function cxUp(x, e) {
  if (x !== CXL.btn || e.pointerId != CXL.id) return false;
  const a = CXL.armed; CXL.btn = null; CXL.armed = 0;
  if (!a || !cancelLoad()) return false;
  CXL.back = .3; return true;
}

/* ---------- what the screen shows ---------- */
/* the hint only the first few times on each way of playing */
const cxDev = () => TOUCH ? 'touch' : DEV == 'pad' ? 'pad' : 'kb';
function cancelSeen(n) { const o = CXL.n || (CXL.n = store.get('cxh', {})), d = cxDev(); if ((o[d] || 0) < 5) { o[d] = (o[d] || 0) + n; store.set('cxh', o) } }
/* the line where the prompts are (86-hud-touch hud), or '' */
function cancelHint() {
  if (!CXL.shown) return '';
  return TOUCH ? '~Slide up to cancel' : '#' + bindLbl('cancel') + '|Cancel';
}
function cancelHud(dt) {
  const k = loadKind(G.me), L = k && LOADS[k];
  if (k !== CXL.k) { if (CXL.shown) cancelSeen(1); CXL.k = k; CXL.t = 0; CXL.shown = 0 }
  CXL.t += dt;
  if (L && !CXL.shown && CXL.t > .35 && ((CXL.n || (CXL.n = store.get('cxh', {})))[cxDev()] || 0) < 5) CXL.shown = 1;
  /* the view the slide turned comes back */
  if (CXL.back > 0) { CXL.back -= dt; IN.pitch = damp(IN.pitch, CXL.p0, 16, dt) }
  /* the X above the thumb; a button it would cover makes room */
  const b = CXL.btn; if (b && !b.isConnected) { CXL.btn = null; CXL.armed = 0 }
  const on = TOUCH && CXL.btn && !!CXL.armed;   // only once the thumb slides up: a hold alone is not a cancel
  if (!on) { if (CXL.el && !CXL.el.hidden) { CXL.el.hidden = true; for (const q in TB) TB[q].classList.remove('mkr') } return }
  if (!CXL.el) { const s = CXL.el = el('div', 'cxs'); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg>'; s.hidden = true }
  const s = CXL.el; if (!s.isConnected) $('touch').append(s);
  if (s.hidden) {
    const r = b.getBoundingClientRect(), z = max(40, min(56, r.height * .72)), x = r.left + r.width / 2, y = max(z / 2 + 6, r.top + r.height / 2 - r.height * 1.3);
    s.style.width = s.style.height = z + 'px'; s.style.left = x + 'px'; s.style.top = y + 'px'; s.hidden = false;
    for (const q in TB) { const u = TB[q].getBoundingClientRect(); TB[q].classList.toggle('mkr', TB[q] !== b && u.right > x - z / 2 - 4 && u.left < x + z / 2 + 4 && u.bottom > y - z / 2 - 4 && u.top < y + z / 2 + 4) }
  }
  s.classList.toggle('on', !!CXL.armed);
}
