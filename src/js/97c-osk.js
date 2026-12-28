/* ===== Typing and picking from a list with a controller =====
   A on a text box opens a small keyboard at the foot of the screen: names, game codes, chat, a search. The pad moves on it,
   A types, X deletes (held: goes on), Y is a space, the bumpers move in the text, the left trigger is capitals, the right
   one signs, Start is done and B puts it away. What is typed is shown above the keys, so the box may be anywhere.
   Only ever for a controller: a finger has its own keyboard.
   In a night the phone in your hand has the same keyboard on its own keys (96h phKeys): only the d-pad moves on it there, so
   that you still walk and look round, and B takes a word away before it puts the phone away.
   A (or Enter, with only a keyboard) on a list, as the birthday's, opens its choices as buttons. */
const OSK = {on: null, r: 0, c: 0, up: 0, sym: 0, box: null, rep: '', t: 0, del: 0, ph: false};
const OSK_ABC = ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm,.?'], OSK_SYM = ['1234567890', '!?@#&*()-_', '/\\:;"\'+=%$', '~[]{}<>^|€'];
const OSK_FN = [['up', 'Aa', 2], ['sym', '#+=', 2], ['space', 'Space', 2], ['del', 'Delete', 2], ['ok', 'Done', 2]];   // the bottom row: what it does, its word, how many keys wide
const oskCap = i => /characters/.test(i.getAttribute('autocapitalize') || '');
const oskRows = () => OSK.sym ? OSK_SYM : OSK_ABC;
/* what Done says: what Enter does in that box */
const oskWord = i => ({send: 'Send', search: 'Search', go: 'Go'})[i.getAttribute('enterkeyhint')] || (i.form ? 'Send' : 'Done');
/* the column a bottom key starts at, and the one under a column */
const oskFnAt = c => { let n = 0; for (let i = 0; i < OSK_FN.length; i++) { n += OSK_FN[i][2]; if (c < n) return i } return OSK_FN.length - 1 };

/* on: where its keys are drawn, if not in the box at the foot of the screen (the phone's own keys) */
function oskOpen(i, on) {
  if (OSK.on == i) return; if (OSK.on) oskClose(); if (!on) navMode('pad');
  let b = on || $('osk');
  if (!b) { b = el('div'); b.id = 'osk'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Keyboard'); b.hidden = true; document.body.append(b) }
  i.setAttribute('inputmode', 'none');   // a phone with a controller: its own keyboard stays away
  Object.assign(OSK, {on: i, box: b, ph: !!on, r: 1, c: 0, sym: 0, up: oskCap(i) ? 1 : !i.value && i.id != 'frQ' ? 2 : 0, rep: ''});   // (2: one capital, to begin with)
  try { i.focus({preventScroll: true}); i.setSelectionRange(i.value.length, i.value.length) } catch (e) {}
  b.hidden = false; if (!on) document.body.classList.add('osk'); oskDraw(); navRing(); navHints();
}
function oskClose() {
  if (!OSK.on) return; const i = OSK.on; OSK.on = null; OSK.ph = false; OSK.box.hidden = true; i.removeAttribute('inputmode'); document.body.classList.remove('osk');
  if (i.isConnected) i.dispatchEvent(new Event('change', {bubbles: true}));
  navRing(); navHints();
}
/* Done: put away, and what Enter does in that box (joins, sends, searches) */
function oskDone() {
  const i = OSK.on; if (!i) return; if (!OSK.ph) oskClose();
  if (i.form) { i.form.requestSubmit(); return }
  const e = new KeyboardEvent('keydown', {key: 'Enter', code: 'Enter', bubbles: true, cancelable: true}); e._nav = 1; i.dispatchEvent(e);
}
/* put s where the caret is (null: delete what is before it) */
function oskPut(s) {
  const i = OSK.on, v = i.value, a = i.selectionStart ?? v.length, z = i.selectionEnd ?? v.length;
  if (s == null) { if (!z) return; const k = a < z ? a : a - (Array.from(v.slice(0, a)).pop() || '').length; i.value = v.slice(0, k) + v.slice(z); i.setSelectionRange(k, k) }
  else {
    if (OSK.up) { s = s.toUpperCase(); if (OSK.up == 2) OSK.up = 0 }
    if (i.maxLength > 0 && v.length - (z - a) + s.length > i.maxLength) { OSK.box.classList.remove('no'); void OSK.box.offsetWidth; OSK.box.classList.add('no'); return }
    i.value = v.slice(0, a) + s + v.slice(z); i.setSelectionRange(a + s.length, a + s.length);
  }
  const end = i.selectionStart >= i.value.length;
  i.dispatchEvent(new Event('input', {bubbles: true}));
  /* a box that writes it its own way (capitals, a dash in a friend code): the caret stays at the end */
  if (end && i.isConnected) i.setSelectionRange(i.value.length, i.value.length);
  oskDraw();
}
function oskKey() {
  const {r, c} = OSK; if (r < 4) { oskPut(oskRows()[r][c]); return }
  const k = OSK_FN[oskFnAt(c)][0];
  if (k == 'up') oskCaps(); else if (k == 'sym') { OSK.sym = !OSK.sym; oskDraw() } else if (k == 'space') oskPut(' '); else if (k == 'del') oskPut(null); else oskDone();
}
function oskCaps() { if (!oskCap(OSK.on)) OSK.up = OSK.up ? 0 : 1; oskDraw() }
function oskMove(x, y) {
  if (y) OSK.r = (OSK.r + y + 5) % 5;
  if (x) {
    if (OSK.r < 4) OSK.c = (OSK.c + x + 10) % 10;
    else { const i = (oskFnAt(OSK.c) + x + OSK_FN.length) % OSK_FN.length; OSK.c = OSK_FN.slice(0, i).reduce((s, f) => s + f[2], 0) }
  }
  oskDraw();
}
function oskDraw() {
  const b = OSK.box, i = OSK.on; if (!i) return; b.textContent = '';
  if (!OSK.ph) b.append(oskLine(i));
  const g = el('div', 'oskg');
  oskRows().forEach((R, y) => [...R].forEach((ch, x) => g.append(el('b', OSK.r == y && OSK.c == x ? 'on' : null, OSK.up ? ch.toUpperCase() : ch))));
  const at = oskFnAt(OSK.c);
  OSK_FN.forEach(([f, w, n], j) => {
    const e = el('b', 'fn ' + f + (OSK.r == 4 && at == j ? ' on' : '') + (f == 'up' && OSK.up || f == 'sym' && OSK.sym ? ' set' : ''), f == 'ok' ? oskWord(i) : w); e.style.gridColumn = 'span ' + n;
    if (f == 'del') e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 5.500H21v13H8.500L2.500 12zM11.500 9l6 6M17.500 9l-6 6"/></svg>';
    if (OSK.ph && f == 'space') e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.500v5h16v-5"/></svg>';
    if (OSK.ph && f != 'ok') e.prepend(navGlyph({up: 6, sym: 7, space: 3, del: 2}[f]));   // the phone has no line of buttons under it (what sends is on its screen)
    g.append(e);
  });
  b.append(g); const c = b.querySelector('.oskc'); if (c) c.scrollIntoView({block: 'nearest', inline: 'nearest'});
}
/* what is typed, above the keys */
function oskLine(i) {
  const t = el('div', 'oskt'), v = i.value, k = i.selectionStart ?? v.length, s = el('span', 'osks');
  if (v) s.append(v.slice(0, k), el('i', 'oskc'), v.slice(k)); else s.append(el('i', 'oskc'), el('span', 'oskp', i.placeholder || i.getAttribute('aria-label') || ''));
  t.append(s); if (i.maxLength > 0 && i.maxLength < 25) t.append(el('small', null, v.length + ' / ' + i.maxLength));   // (a name, a code; never a message: owner msg 160)
  return t;
}
/* the last word goes (B on the phone) */
function oskWordDel() {
  const i = OSK.on, v = i.value, k = i.selectionStart ?? v.length; i.value = v.slice(0, k).replace(/\S+\s*$|\s+$/, '') + v.slice(k); const n = i.value.length - (v.length - k); i.setSelectionRange(n, n);
  i.dispatchEvent(new Event('input', {bubbles: true})); oskDraw();
}
/* the buttons, while it is up (97b navPad) */
function oskPad(B, was, g, dt) {
  const i = OSK.on; if (!OSK.ph && (!i.isConnected || !navShown(i))) { oskClose(); return }   // its screen went away under it
  const P = k => B[k] && !was[k], sx = OSK.ph ? 0 : g.axes[0] || 0, sy = OSK.ph ? 0 : g.axes[1] || 0, s = max(abs(sx), abs(sy)) > .55;
  const x = B[15] ? 1 : B[14] ? -1 : s && abs(sx) > abs(sy) ? Math.sign(sx) : 0, y = x ? 0 : B[13] ? 1 : B[12] ? -1 : s ? Math.sign(sy) : 0, d = x + ',' + y;
  if (!x && !y) OSK.rep = ''; else if (OSK.rep != d) { OSK.rep = d; OSK.t = .34; oskMove(x, y) } else if ((OSK.t -= dt) <= 0) { OSK.t = .09; oskMove(x, y) }
  if (P(2)) { OSK.del = .4; oskPut(null) } else if (B[2] && (OSK.del -= dt) <= 0) { OSK.del = .06; oskPut(null) }
  if (P(3)) oskPut(' ');
  if ((P(4) || P(5)) && !OSK.ph) { const k = clamp((i.selectionStart ?? 0) + (P(5) ? 1 : -1), 0, i.value.length); i.setSelectionRange(k, k); oskDraw() }
  if (P(6) || P(11)) oskCaps(); if (P(7)) { OSK.sym = !OSK.sym; oskDraw() }   /* (P(11): a click of the right stick) */
  if (P(0)) oskKey(); else if (P(1) && !OSK.ph) oskClose();
}

/* ---------- a list to pick from (a select), as buttons in a small box of their own ---------- */
function oskPick(s) {
  const w = el('div', 'dlgw navpick'), d = el('div', 'dlg'); w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', s.getAttribute('aria-label') || '');
  const h = el('header', 'vh'), k = el('button', 'back'); k.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg><span>Back</span>';
  const done = () => { w.remove(); if (s.isConnected) navFocus(s, true); navKeep() }; k.onclick = done; h.append(k, el('h2', null, s.getAttribute('aria-label') || '')); d.append(h);
  const L = el('div', 'nplist'); L.setAttribute('role', 'radiogroup'); d.append(L); w.append(d);
  [...s.options].forEach((o, i) => { if (o.disabled) return; const b = el('button', 'sm', o.textContent); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i == s.selectedIndex); b.onclick = () => { s.selectedIndex = i; for (const t of ['input', 'change']) s.dispatchEvent(new Event(t, {bubbles: true})); done() }; L.append(b) });
  document.body.append(w); const on = L.querySelector('[aria-checked=true]') || L.firstElementChild; navKeep(); if (on) navFocus(on, true);
}
