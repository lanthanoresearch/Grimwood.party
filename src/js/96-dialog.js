/* ===== Small dialogs: "Reset your look?", the share link, anything that needs a yes or no =====
   One dialog at a time, over everything else. Esc, the controller's B button, or tapping outside it is Cancel. */
const DLG = {on: null};
/* o: {title, text, body (a node), buttons: [[label, 'big'|'sm'|'txt', fn]], cancel: fn, cls} -> true if it is showing.
   A button's fn may return false to keep the dialog open. */
function dlgOpen(o) {
  const w = $('dlg'); if (!w) return false;
  if (DLG.on) dlgClose(true);
  const d = w.firstElementChild; d.className = 'dlg' + (o.cls ? ' ' + o.cls : '');
  $('dlgT').textContent = o.title || ''; $('dlgP').textContent = o.text || ''; $('dlgP').hidden = !o.text;
  const B = $('dlgB'); B.textContent = ''; if (o.body) B.append(o.body); B.hidden = !o.body;
  const R = $('dlgR'); R.textContent = '';
  for (const [t, c, fn] of o.buttons || [['Close', 'big']]) {
    const b = el('button', c || 'sm', t);
    b.onclick = () => { const keep = fn && fn() === false; if (!keep) dlgClose() };
    R.append(b);
  }
  DLG.on = {o, focus: document.activeElement};
  w.hidden = false; freePtr();
  if (w.hidden || getComputedStyle(w).display == 'none') { DLG.on = null; return false }
  /* o.focus: an element, or the index of one of the buttons (keys and controllers start there; touch focuses nothing) */
  const byIx = typeof o.focus == 'number', f = (byIx ? R.children[o.focus] : o.focus) || R.querySelector('.big') || R.lastElementChild;
  if (f && (DEV != 'touch' || o.focus && !byIx)) setTimeout(() => f.focus({preventScroll: true}), 30);
  return true;
}
/* closing by any way that is not one of its buttons counts as Cancel */
function dlgClose(silent) {
  const w = $('dlg'), on = DLG.on; if (!w || !on) return;
  DLG.on = null; w.hidden = true;
  if (!silent && on.cancelled && on.o.cancel) on.o.cancel();
  if (on.focus && on.focus.focus && on.focus.isConnected && DEV != 'touch') on.focus.focus({preventScroll: true});
}
const dlgCancel = () => { if (DLG.on) { DLG.on.cancelled = 1; dlgClose() } };
$('dlg').addEventListener('pointerdown', e => { if (e.target == $('dlg')) dlgCancel() });
addEventListener('keydown', e => { if (DLG.on && e.code == 'Escape' && !document.querySelector('.navpick')/* a list over it: 97c */) { e.preventDefault(); e.stopImmediatePropagation(); dlgCancel() } }, true);
