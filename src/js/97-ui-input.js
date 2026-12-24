/* ===== Dialogs and the mouse =====
   The game only takes the mouse (pointer lock) while you are actually playing. Whenever a dialog or a screen is
   over the game (how to play, pause, settings, a question, the share popup, an update) the cursor stays free,
   so every button can be clicked. Pointer lock is asked for again only by a click into the game, or by the button
   that closes the dialog (a click is what browsers require anyway).
   Keys and the controller in every screen: 97b-nav. */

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
