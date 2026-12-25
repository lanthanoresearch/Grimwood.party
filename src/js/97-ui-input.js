/* ===== Dialogs and the mouse =====
   The game only takes the mouse (pointer lock) while you are actually playing. Whenever a dialog or a screen is
   over the game (how to play, pause, settings, a question, the share popup, an update) the cursor stays free,
   so every button can be clicked. Pointer lock is asked for again only by a click into the game, or by the button
   that closes the dialog (a click is what browsers require anyway).
   Keyboard: arrows move between the buttons of the dialog on top, Enter or Space presses, Esc is the default way out. */

/* something is over the game that needs the cursor */
function uiBlocked() {
  if (typeof DLG != 'undefined' && DLG.on) return true;
  for (const id of ['how', 'pause', 'set', 'adv', 'more', 'fr', 'ach', 'news', 'edit', 'end', 'wait', 'warn', 'menu', 'play', 'lobby', 'hist', 'line', 'chP']) {
    const e = $(id); if (e && !e.hidden) return true;
  }
  const u = $('upd'); if (u && !u.hidden && !u.classList.contains('banner')) return true;
  return false;
}
/* let go of the mouse now, and do not treat it as the player leaving the game (no pause from pointerlockchange) */
function freePtr() {
  try { if (typeof G != 'undefined') G.hadLock = 0 } catch (e) {}
  try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock() } catch (e) {}
}
/* a lock request that was already on its way when a dialog opened lands after it: give the mouse straight back */
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement && uiBlocked()) freePtr() });

/* arrow keys inside dialogs and small screens: the same spatial focus moves as the controller's D-pad (padNav) */
const NAV_ROOTS = ['dlg', 'more', 'ach', 'news', 'fr', 'how', 'pause', 'warn', 'wait', 'end', 'hist', 'line', 'adv', 'lobby'];
addEventListener('keydown', e => {
  if (!/^Arrow/.test(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
  const t = e.target;
  if (t && (t.tagName == 'INPUT' && t.type != 'button' || t.isContentEditable)) return;
  if (t && t.closest && t.closest('[data-arrows]')) return;   // a control that uses the arrows itself (a tab list, a portrait to turn)
  const top = NAV_ROOTS.map($).find(x => x && !x.hidden) || (!$('play').hidden && !$('pRole').hidden ? $('pRole') : null);   // (the public game's question, 94f)
  if (!top) return;
  /* the dialog is always the one on top; otherwise only the screen that is showing */
  if (typeof DLG != 'undefined' && DLG.on && top.id != 'dlg') return;
  e.preventDefault(); e.stopPropagation();
  const x = e.code == 'ArrowRight' ? 1 : e.code == 'ArrowLeft' ? -1 : 0, y = e.code == 'ArrowDown' ? 1 : e.code == 'ArrowUp' ? -1 : 0;
  const L = [...top.querySelectorAll('button:not(.lza),input,a.lzgo,.lzv')].filter(b => b.offsetParent && !b.disabled);
  if (!L.includes(document.activeElement)) { (top.querySelector('.big:not([hidden])') || L[0])?.focus(); return }
  padNav(x, y);
}, true);
