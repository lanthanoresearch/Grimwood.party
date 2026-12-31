/* ===== Belt and Back in your fingers: the two buttons and the row of things held up (docs/work/slots.md; 39m-slots) =====
   The same on every device. Belt pressed: the thing used last, or put away again. Belt held: the things on the belt show
   with their pictures, one of them lit; whichever is lit when you let go comes out. Lit at first is what a press would have
   brought, so nobody has to know any of this.
     touch       slide onto one and let go (or tap one with another finger); slid far off, nothing happens
     mouse, keys move the mouse, turn the wheel, or press its number; 1 to 5 take one at any time
     controller  point with the right stick
   Your legs keep walking all the while. Only the choice is sent (I.sh, a number); the host does the rest. */
const BLT = {on: 0, open: 0, dev: '', t: 0, sel: -1, def: -1, L: [], el: null, v: [0, 0], n: 0}, BLT_HOLD = 230;
const SLOT_ICON = {flaregun: 'signal', flare: 'hflare', lmg: 'lmg'}, SLOT_PIC = {flash: 'flashlight'};
/* the picture of a thing: the character screen's (93d), or a sign of its own */
function slotPic(k) {
  const q = SLOT_PIC[k] || k; if (THPIC.of.includes(q)) return picEl(q, 'spc');
  const p = el('span', 'spc ic'); p.setAttribute('aria-hidden', 'true'); p.innerHTML = svg(SLOT_ICON[k] || 'grab'); return p;
}
const beltMine = () => { const e = G.me; return e && !e.mon && alive(e) && G.phase == 'play' ? e : null };
function beltDown(dev) {
  const e = beltMine(); if (!e || paused) return;
  Object.assign(BLT, {on: 1, open: 0, dev, t: performance.now(), sel: -1, def: -1, L: beltList(e), v: [0, 0]});
}
/* let go: a press, or whatever is lit */
function beltUp() {
  if (!BLT.on) return; const o = BLT.open, k = BLT.L[BLT.sel]; beltShut();
  if (!o) IN.e.sh = 1; else if (k) IN.e.sh = beltCode(k);
}
function beltShut() { BLT.on = BLT.open = 0; if (BLT.el) { BLT.el.remove(); BLT.el = null } document.body.classList.remove('blt'); for (const q in TB) TB[q].classList.remove('mkr') }
/* every frame (81-binds bindTick) */
function beltTick() {
  if (!BLT.on) return; const e = beltMine(); if (!e || paused || navUi() || BLT.dev != 'touch' && DEV == 'touch') { beltShut(); return }
  if (!BLT.open) { if (performance.now() - BLT.t > BLT_HOLD && BLT.L.length) beltOpen(e); return }
  const L = beltList(e); if (L.join() != BLT.L.join()) { const k = BLT.L[BLT.sel]; BLT.L = L; if (!L.length) { beltShut(); return } beltDraw(); beltSel(L.indexOf(k)) }
}
function beltOpen(e) {
  BLT.open = 1; const P = beltPlan(e); beltDraw(); BLT.def = max(0, BLT.L.indexOf(P ? P.k : '')); beltSel(BLT.def); document.body.classList.add('blt');
}
function beltDraw() {
  if (BLT.el) BLT.el.remove(); const w = BLT.el = el('div', 'bltp'), n = BLT.L.length, tc = BLT.dev == 'touch'; w.setAttribute('role', 'listbox'); w.setAttribute('aria-label', 'On your belt');
  const R = BLT.R = tc ? beltSpots(n) : beltArc(n);
  BLT.L.forEach((k, i) => {
    const b = el('div', 'bti'), r = R[i]; b.setAttribute('role', 'option'); b.setAttribute('aria-label', NAMES[k]); b.append(slotPic(k)); if (BLT.dev == 'kb') b.append(el('i', null, i + 1));
    b.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2] - r[0]}px;height:${r[3] - r[1]}px`;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); beltSel(i); beltUp() }); w.append(b);
  });
  (tc ? $('touch') : $('hud')).append(w);
  /* a button under one of them makes room meanwhile */
  if (tc) for (const q in TB) { const u = TB[q].getBoundingClientRect(); TB[q].classList.toggle('mkr', q != 'flare' && R.some(r => tlHit(r, [u.left, u.top, u.right, u.bottom], 1))) }
}
function beltSel(i) { BLT.sel = i; if (BLT.el) [...BLT.el.children].forEach((b, k) => { b.classList.toggle('on', k == i); b.setAttribute('aria-selected', k == i) }) }
/* a flat bow low on the screen: where it points is where the stick or the mouse goes */
const beltAng = (i, n) => n > 1 ? lerp(-1.22, 1.22, i / (n - 1)) : 0;
function beltArc(n) {
  const W = innerWidth, H = innerHeight, z = clamp(H * .11, 52, 72), rx = z * 2.35, ry = min(z * 1.45, H * .2), y0 = H - z * .5 - 18 + ry * cos(1.22);
  return BLT.L.map((k, i) => { const a = beltAng(i, n), x = W / 2 + sin(a) * rx, y = y0 - cos(a) * ry; return [x - z / 2, y - z / 2, x + z / 2, y + z / 2] });
}
/* round the button, big enough for a thumb: never over the thumb that walks, the attack button or the middle of the view. Best where
   nothing is at all; else other buttons make room for them */
function beltSpots(n, L = TLAY.L, see = k => TB[k] && TB[k].style.display != 'none') {
  const r = L.R.flare, all = Object.entries(L.R).filter(q => see(q[0])).map(q => q[1]), c = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const last = [L.T[0], L.T[2], L.T[3], r, L.R.use];/* (at any distance, in the end) */
  for (const [D0, far] of [[[...L.T, ...all], 210], [[...L.T, r, L.R.use], 210], [last, 210], [last, 1e9]]) for (const z of [62, 56, 50]) {
    const D = [...D0], o = []; for (let i = 0; i < n; i++) { const q = tlFree(z, z, c[0] - z / 2, c[1] - z / 2, D, L.B, 6); if (!q || hypot(q[0] + z / 2 - c[0], q[1] + z / 2 - c[1]) > far) break; o.push(q); D.push(q) }
    /* (from left to right as they always stand, so that a thumb learns them) */
    if (o.length == n) return o.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }
  return beltArc(n);
}
/* the finger that holds the button */
function beltSlide(e) {
  if (!BLT.open) return; const b = TB.flare.getBoundingClientRect(), x = e.clientX, y = e.clientY; let s = -1, d = 1e9;
  BLT.R.forEach((r, i) => { const q = hypot(x - (r[0] + r[2]) / 2, y - (r[1] + r[3]) / 2); if (q < d) { d = q; s = i } });
  const own = hypot(x - (b.left + b.right) / 2, y - (b.top + b.bottom) / 2);
  if (own < d) { s = own < b.width ? BLT.def : -1 } else if (d > (BLT.R[0][2] - BLT.R[0][0]) * 1.25) s = -1;
  if (s != BLT.sel) beltSel(s);
}
/* the mouse, and the controller's right stick (x right, y down) */
function beltPoint(dx, dy) { const x = BLT.v[0] + dx, y = BLT.v[1] + dy, l = hypot(x, y), k = l > 46 ? 46 / l : 1; BLT.v = [x * k, y * k]; if (l > 16) beltAim(x, y) }
function beltAim(x, y) {
  if (hypot(x, y) < .4) return; const a = clamp(atan2(x, -min(y, 0) + .001), -1.4, 1.4), n = BLT.L.length; let s = 0;
  for (let i = 1; i < n; i++) if (abs(beltAng(i, n) - a) < abs(beltAng(s, n) - a)) s = i;
  if (s != BLT.sel) beltSel(s);
}
const beltStep = d => beltSel(clamp(BLT.sel + d, 0, BLT.L.length - 1));
/* the numbers, unless you gave one of them to something else */
function beltDigit(code) {
  const m = /^(?:Digit|Numpad)([1-5])$/.exec(code), e = m && beltMine(); if (!e || paused || navUi()) return false;
  if (ACTS.some(A => jobShown(A) && bindHas('kb', A.id, code) && actLive(A.id))) return false;
  const k = beltList(e)[m[1] - 1]; if (k) { IN.e.sh = beltCode(k); if (BLT.on) beltShut() } return true;
}
/* the touch buttons: there while they have something to do, each with the picture of what it would bring */
function slotHud(me) {
  const on = !!me && !me.mon && alive(me), P = on && beltPlan(me), Q = on && backPlan(me), free = on && canUse(me) && !me.wsw, m = on && mainOf(me);
  slotBtn('flare', on && (P || BLT.on || beltList(me).length > 0), P ? P.away ? m && m.k || P.k : P.k : '', P && P.away && !m, free);
  slotBtn('sback', !!Q, Q ? (Q.in || Q.out || Q.small).k : '', Q && !Q.in, free);
}
function slotBtn(id, on, k, away, free) {
  const b = TB[id]; if (!b) return; const s = (on ? 1 : 0) + k + (away ? 1 : 0);
  if (b.dataset.sl != s) {
    const vis = b.style.display != 'none'; b.dataset.sl = s; b.style.display = on ? '' : 'none'; if (vis != !!on) TLAY.n++;/* the words move over: 86c hudPack */
    b.textContent = ''; if (k) b.append(slotPic(k)); b.insertAdjacentHTML('beforeend', '<i class="sg">' + svg(id == 'flare' ? 'belt' : 'sback') + '</i>'); b.classList.toggle('aw', !!away);
  }
  if (b.classList.contains('off') == !!free) b.classList.toggle('off', !free);
}
/* ---------- what you carry, by place: the pause screen ---------- */
function carryList(e) {
  if (!e || e.mon) return []; const p = pkOf(e), one = t => t.k, B = [], M = [], H = [];
  if (e.fh) H.push(e.fh.k); if (e.tool && !e.fh) H.push(e.tool.k); if (e.lt) H.push(e.lt.k);
  for (const k of beltList(e)) if (!H.includes(k)) B.push([k, k == 'flare' ? hfN(e) : k == 'fkit' ? kitN(e) : 1]);
  if (p.med > 0) M.push(['med', p.med]); if (pkTq(e) > 0) M.push(['tq', pkTq(e)]);
  const K = [e.back, e.fh ? e.tool : e.wt].filter(Boolean).map(t => [t.k, 1]);
  return [['Hands', H.map(k => [k, 1])], ['Chest', wkOn(e) ? [['walkie', 1]] : []], ['Back', K.filter(q => LONGT[q[0]])], ['Belt', [...K.filter(q => !LONGT[q[0]] && !B.some(b => b[0] == q[0])), ...B, ...M]]].filter(q => q[1].length);
}
/* in pictures, under the words of the night */
function carryShow(e) {
  const L = e && alive(e) ? carryList(e) : [], w = $('pcar'), s = JSON.stringify(L); w.hidden = !L.length; if (w.dataset.s == s) return; w.dataset.s = s; w.textContent = '';
  for (const [n, T] of L) { const r = el('div', 'pcr'), q = el('span'); q.setAttribute('role', 'list'); for (const [k, c] of T) { const i = el('span', 'pci'); i.setAttribute('role', 'listitem'); i.setAttribute('aria-label', NAMES[k] + (c > 1 ? ', ' + c : '')); i.title = NAMES[k]; i.append(slotPic(k)); if (c > 1) i.append(el('i', null, c)); q.append(i) } r.append(el('b', null, n), q); w.append(r) }
}
